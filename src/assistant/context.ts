import type { SchemaTable, QueryResult } from "../engine/types";
export const labels = {
  schema: "Skema",
  sql: "SQL editor",
  diagnostic: "Ralat",
  plan: "Pelan terpilih",
  results: "Sampel hasil",
} as const;
export type Field = keyof typeof labels;
type Snapshot = {
  dataset: string;
  schema: SchemaTable[];
  sql: string;
  error?: { message: string };
  results: QueryResult[];
  resultIndex: number;
};
export function schemaKey(s: Pick<Snapshot, "dataset" | "schema">) {
  return JSON.stringify([
    s.dataset,
    s.schema.map(({ name, columns, indexes }) => [name, columns, indexes]),
  ]);
}
export function contextFor(s: Snapshot, fields: Field[]) {
  const data: Record<string, string> = {};
  const result = s.results[s.resultIndex];
  for (const key of fields) {
    let value: unknown;
    switch (key) {
      case "schema":
        data.dataset = s.dataset;
        value = s.schema.slice(0, 12).map((t) => ({
          name: t.name,
          columns: t.columns.slice(0, 16).map((c) => ({
            name: c.name,
            type: c.type,
            primary: c.primary,
            references: c.references,
          })),
          indexes: t.indexes.slice(0, 8).map((i) => ({
            name: i.name,
            columns: i.columns,
            unique: i.unique,
          })),
        }));
        break;
      case "sql":
        value = s.sql.slice(0, 1800);
        break;
      case "diagnostic":
        value = s.error?.message.slice(0, 480);
        break;
      case "plan":
        value = result?.trace
          .slice(0, 10)
          .map(({ operator, ms, rowsIn, rowsOut, parent, id, access }) => ({
            id,
            parent,
            operator,
            ms,
            rowsIn,
            rowsOut,
            access: access?.kind,
          }));
        break;
      case "results":
        if (result)
          value = {
            columns: result.columns.slice(0, 5),
            rows: result.rows
              .slice(0, 3)
              .map((row) =>
                row
                  .slice(0, 5)
                  .map((v, index) =>
                    /passw|kata_laluan|secret|token|api.?key|credential/i.test(
                      result.columns[index],
                    )
                      ? "[disembunyikan]"
                      : typeof v === "string"
                        ? v.slice(0, 60)
                        : v,
                  ),
              ),
          };
        break;
    }
    if (value === undefined) continue;
    if (typeof value === "string") {
      data[key] = value;
      continue;
    }
    const limit = key === "schema" ? 2700 : 1800;
    if (Array.isArray(value)) {
      // Keep complete records when the metadata budget is exhausted.
      while (value.length && JSON.stringify(value).length > limit) value.pop();
    }
    const encoded = JSON.stringify(value);
    if (encoded.length <= limit) data[key] = encoded;
  }
  return data;
}
