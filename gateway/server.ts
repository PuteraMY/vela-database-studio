import { createServer, type IncomingMessage } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { pathToFileURL } from "node:url";
import {
  generate,
  providerHeaders,
  localOrigin,
  type Provider,
  type ChatInput,
} from "./provider";
import deployment from "../vercel.json";
const fields = new Set([
  "dataset",
  "schema",
  "sql",
  "diagnostic",
  "plan",
  "results",
  "previous",
]);
export function validate(value: unknown): ChatInput {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw Error();
  const obj = value as Record<string, unknown>;
  if (
    Object.keys(obj).length !== 2 ||
    typeof obj.prompt !== "string" ||
    !obj.prompt.trim() ||
    obj.prompt.length > 1500 ||
    !obj.context ||
    typeof obj.context !== "object" ||
    Array.isArray(obj.context)
  )
    throw Error();
  const context: Record<string, string> = {};
  for (const [k, v] of Object.entries(obj.context)) {
    if (!fields.has(k) || typeof v !== "string" || v.length > 3500)
      throw Error();
    context[k] = v;
  }
  const serialized = JSON.stringify(obj);
  if (
    serialized.length > 9500 ||
    /-----BEGIN [A-Z ]*PRIVATE KEY-----|Bearer\s+[a-zA-Z0-9._-]{8,}|(?:ghp_|github_pat_|sk-)[a-zA-Z0-9_-]{12,}/i.test(
      serialized,
    )
  )
    throw Error();
  return { prompt: obj.prompt, context };
}
async function body(req: IncomingMessage) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 24000) throw Error();
    chunks.push(chunk);
  }
  return validate(JSON.parse(Buffer.concat(chunks).toString()));
}
export function studioServer(
  provider: Provider = generate,
  deadlineMs = 90000,
) {
  let busy = false,
    starts: number[] = [];
  const root = resolve("dist");
  return createServer(
    { requestTimeout: 10000, headersTimeout: 8000 },
    async (req, res) => {
      const host = req.headers.host,
        port = req.socket.localPort;
      res.setHeader("Cache-Control", "no-store");
      for (const h of deployment.headers[0].headers)
        res.setHeader(h.key, h.value);
      const fail = (n: number) => {
        res.writeHead(n);
        res.end();
      };
      if (
        host !== "127.0.0.1:" + port ||
        req.socket.remoteAddress !== "127.0.0.1"
      )
        return fail(403);
      if (req.url?.startsWith("/api/assistant/")) {
        if (
          req.headers["x-vela-client"] !== "studio" ||
          (req.headers.origin && req.headers.origin !== "http://" + host)
        )
          return fail(403);
        if (req.url === "/api/assistant/status" && req.method === "GET") {
          try {
            const r = await fetch(localOrigin + "/v1/models", {
              headers: providerHeaders(),
              redirect: "error",
              signal: AbortSignal.timeout(1500),
            });
            res.setHeader("Content-Type", "application/json");
            res.end(
              JSON.stringify({
                ready:
                  r.ok &&
                  (await r.json()).data?.some(
                    (m: { id: string }) => m.id === "vela",
                  ) === true,
                provider: "llama.cpp",
              }),
            );
          } catch {
            fail(503);
          }
          return;
        }
        if (
          req.url !== "/api/assistant/chat" ||
          req.method !== "POST" ||
          req.headers.origin !== "http://" + host ||
          req.headers["content-type"] !== "application/json"
        )
          return fail(403);
        starts = starts.filter((t) => Date.now() - t < 60000);
        if (busy || starts.length >= 6) {
          res.setHeader("Retry-After", "60");
          return fail(429);
        }
        busy = true;
        starts.push(Date.now());
        const stop = new AbortController(),
          timer = setTimeout(() => {
            stop.abort();
            if (!req.complete) req.destroy();
          }, deadlineMs);
        res.on("close", () => stop.abort());
        try {
          let input: ChatInput;
          try {
            input = await body(req);
          } catch {
            return fail(400);
          }
          res.setHeader("Content-Type", "application/x-ndjson");
          for await (const event of provider(input, stop.signal)) {
            if (stop.signal.aborted) break;
            res.write(JSON.stringify(event) + "\n");
          }
          res.end();
        } catch {
          if (!res.headersSent) fail(503);
          else res.end('{"error":true}\n');
        } finally {
          clearTimeout(timer);
          stop.abort();
          busy = false;
        }
        return;
      }
      if (req.method !== "GET") return fail(405);
      try {
        const path = resolve(
          root,
          "." +
            decodeURIComponent(
              new URL(req.url || "/", "http://localhost").pathname,
            ),
        );
        const file = path === root ? resolve(root, "index.html") : path;
        if (!file.startsWith(root + sep)) return fail(403);
        const data = await readFile(file);
        const mime: Record<string, string> = {
          ".html": "text/html",
          ".js": "application/javascript",
          ".css": "text/css",
          ".svg": "image/svg+xml",
          ".woff2": "font/woff2",
          ".wasm": "application/wasm",
        };
        res.setHeader(
          "Content-Type",
          mime[extname(file)] || "application/octet-stream",
        );
        res.end(data);
      } catch {
        fail(404);
      }
    },
  );
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
)
  studioServer().listen(4317, "127.0.0.1", () =>
    console.log("VELA http://127.0.0.1:4317"),
  );
