import { parse } from "../engine/parser";
import { Database } from "../engine/database";
import type { SchemaTable } from "../engine/types";
export function reviewSql(sql: string, schema: SchemaTable[]) {
  try {
    if (sql.length > 4000) throw Error("SQL melebihi had semakan.");
    const statements = parse(sql);
    if (statements.length !== 1) throw Error("Semak satu pernyataan sahaja.");
    const statement = statements[0];
    const kind = statement.kind;
    if ("table" in statement) {
      const table = schema.find(
        (entry) => entry.name.toLowerCase() === statement.table.toLowerCase(),
      );
      if (!table) throw Error("Jadual sasaran tiada dalam skema.");
      const columns =
        kind === "update"
          ? statement.sets.map((set) => set.column)
          : "columns" in statement
            ? (statement.columns ?? [])
            : [];
      if (
        columns.some(
          (name) =>
            !table.columns.some(
              (c) => c.name.toLowerCase() === name.toLowerCase(),
            ),
        )
      )
        throw Error("Lajur sasaran tiada dalam skema.");
    }
    if (
      kind === "dropTable" &&
      !schema.some((t) => t.name.toLowerCase() === statement.name.toLowerCase())
    )
      throw Error("Jadual sasaran tiada dalam skema.");
    if (
      kind === "dropIndex" &&
      !schema.some((t) =>
        t.indexes.some(
          (i) => i.name.toLowerCase() === statement.name.toLowerCase(),
        ),
      )
    )
      throw Error("Indeks sasaran tiada dalam skema.");
    if (kind !== "select" && kind !== "explain")
      return {
        allowed: true,
        mutation: true,
        message:
          "Mengubah data atau skema. Sintaks dikenali. Kesan pada rekod belum disahkan.",
      };
    const db = new Database();
    db.restore({
      tables: schema.map(({ name, columns }) => ({ name, columns, rows: [] })),
      indexes: schema.flatMap((t) => t.indexes),
    });
    db.execute(sql);
    return {
      allowed: true,
      mutation: false,
      message:
        "Lulus semakan enjin pada skema kosong. Semak logik dan nilai sebelum menjalankan.",
    };
  } catch (error) {
    return {
      allowed: false,
      mutation: false,
      message: error instanceof Error ? error.message : "SQL tidak disokong.",
    };
  }
}
