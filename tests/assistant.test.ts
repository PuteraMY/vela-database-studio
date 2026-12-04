import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { describe, it, expect, afterEach, vi } from "vitest";
import { studioServer, validate } from "../gateway/server";
import { responseParts } from "../src/assistant/response";
import { generate } from "../gateway/provider";
import { reviewSql } from "../src/assistant/review";
import { contextFor, schemaKey } from "../src/assistant/context";
import { createDataset } from "../src/engine/datasets";
const db = createDataset("sekolah"),
  schema = db.schema();
const state = {
  dataset: "sekolah",
  sql: "SELECT * FROM pelajar",
  schema,
  results: db.execute("SELECT * FROM pelajar"),
  resultIndex: 0,
  error: { message: "sulit" },
};
afterEach(() => vi.unstubAllGlobals());
describe("assistant review", () => {
  it.each([
    "SELECT nama FROM pelajar",
    "SELECT COUNT(*) FROM kursus",
    "EXPLAIN ANALYZE SELECT nama FROM pelajar",
  ])("checks %s against only metadata", (sql) =>
    expect(reviewSql(sql, schema)).toMatchObject({
      allowed: true,
      mutation: false,
    }),
  );
  it.each([
    "SELECT unknown FROM pelajar",
    "SELECT * FROM invented",
    "DELETE FROM nonexistent_table",
    "UPDATE pelajar SET invented=1",
    "DROP INDEX nonexistent_index",
    "ALTER TABLE pelajar ADD age INT",
    "SELECT 1; DELETE FROM pelajar",
    "WITH x AS (SELECT 1) SELECT * FROM x",
    "EXPLAIN SELECT 1",
  ])("blocks %s", (sql) => expect(reviewSql(sql, schema).allowed).toBe(false));
  it.each([
    "INSERT INTO pelajar VALUES (1)",
    "UPDATE pelajar SET nama='a'",
    "DELETE FROM pelajar",
    "DROP TABLE kursus",
    "CREATE INDEX ix ON pelajar(nama)",
  ])("flags %s", (sql) => expect(reviewSql(sql, schema).mutation).toBe(true));
  it("recognizes provider JSON while preserving the SQL review boundary", () => {
    expect(responseParts('{"sql":"DELETE FROM pelajar"}')).toEqual([
      { type: "sql", value: "DELETE FROM pelajar" },
    ]);
    expect(
      responseParts('{"sql":"DELETE FROM pelajar","execute":true}')[0].type,
    ).toBe("text");
  });
  it("masks credential columns before constructing the request preview", () => {
    const result = {
      ...state.results[0],
      columns: ["api_key", "label"],
      rows: [["private", "example"]],
    };
    expect(
      JSON.parse(
        contextFor({ ...state, results: [result] }, ["results"]).results,
      ).rows,
    ).toEqual([["[disembunyikan]", "example"]]);
  });
  it("limits rows and separates every permission", () => {
    expect(contextFor(state, [])).toEqual({});
    expect(Object.keys(contextFor(state, ["schema"]))).toEqual([
      "dataset",
      "schema",
    ]);
    expect(JSON.parse(contextFor(state, ["results"]).results).rows.length).toBe(
      3,
    );
    expect(contextFor(state, ["diagnostic"])).toEqual({ diagnostic: "sulit" });
    expect(schemaKey(state)).not.toBe(schemaKey({ ...state, schema: [] }));
  });
});
describe("gateway", () => {
  it.each([
    { prompt: "x", context: { history: "private" } },
    { prompt: "x", context: { sql: "x".repeat(3501) } },
    { prompt: "x", context: {}, url: "remote" },
    { prompt: "Bearer abcdefghijk", context: {} },
  ])("rejects out-of-contract data", (body) =>
    expect(() => validate(body)).toThrow(),
  );
  it("rejects cross-origin requests and limits local generation", async () => {
    const server = studioServer(async function* () {
      yield { text: "fixture" };
      yield { done: true };
    });
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    try {
      const addr = server.address();
      if (!addr || typeof addr === "string") throw Error();
      const origin = "http://127.0.0.1:" + addr.port,
        url = origin + "/api/assistant/chat";
      const send = (site: string) =>
        fetch(url, {
          method: "POST",
          headers: {
            origin: site,
            "X-Vela-Client": "studio",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ prompt: "x", context: {} }),
        });
      expect((await send("https://unrelated.example")).status).toBe(403);
      for (let i = 0; i < 6; i++)
        expect(await (await send(origin)).text()).toContain('"done":true');
      expect((await send(origin)).status).toBe(429);
    } finally {
      server.closeAllConnections();
      server.close();
    }
  });
  it.each(["disconnect", "deadline"])(
    "cancels upstream on %s and releases the generation slot",
    async (reason) => {
      let markAcquired!: () => void, markReleased!: () => void;
      const acquired = new Promise<void>((r) => {
        markAcquired = r;
      });
      const released = new Promise<void>((r) => {
        markReleased = r;
      });
      let count = 0;
      const server = studioServer(
        async function* (_input, signal) {
          if (++count === 1) {
            markAcquired();
            await new Promise<void>((resolve) =>
              signal.addEventListener("abort", () => resolve(), { once: true }),
            );
            markReleased();
            throw Error("cancelled");
          }
          yield { done: true };
        },
        reason === "deadline" ? 100 : 3000,
      );
      await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
      try {
        const addr = server.address();
        if (!addr || typeof addr === "string") throw Error();
        const origin = "http://127.0.0.1:" + addr.port;
        const send = (signal?: AbortSignal) =>
          fetch(origin + "/api/assistant/chat", {
            method: "POST",
            headers: {
              origin,
              "X-Vela-Client": "studio",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ prompt: "x", context: {} }),
            signal,
          });
        const client = new AbortController();
        const first = send(client.signal).then(
          (r) => r.status,
          () => 0,
        );
        await acquired;
        if (reason === "disconnect") client.abort();
        await released;
        expect(await first).toBe(reason === "deadline" ? 503 : 0);
        expect(await (await send()).text()).toContain('"done":true');
      } finally {
        server.closeAllConnections();
        server.close();
      }
    },
  );
  it("treats a truncated provider stream as failure", async () => {
    const dir = mkdtempSync(tmpdir() + "/vela-key-"),
      file = dir + "/key";
    writeFileSync(file, "a".repeat(64), { mode: 0o600 });
    vi.stubEnv("VELA_MODEL_KEY_FILE", file);
    try {
      vi.stubGlobal(
        "fetch",
        async () =>
          new Response(
            'data: {"choices":[{"delta":{"content":"unfinished"}}]}\n',
          ),
      );
      await expect(
        (async () => {
          for await (const event of generate(
            { prompt: "x", context: {} },
            new AbortController().signal,
          ))
            void event;
        })(),
      ).rejects.toThrow("incomplete");
    } finally {
      vi.unstubAllEnvs();
      unlinkSync(file);
      rmdirSync(dir);
    }
  });
});
