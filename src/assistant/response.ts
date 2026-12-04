// Providers may return the requested SQL as a typed JSON object or fenced text.
export function responseParts(
  text: string,
): { type: "sql" | "text"; value: string }[] {
  if (text.trimStart().startsWith("{")) {
    try {
      const parsed: unknown = JSON.parse(text);
      if (
        parsed &&
        typeof parsed === "object" &&
        Object.keys(parsed).length === 1 &&
        "sql" in parsed &&
        typeof parsed.sql === "string"
      ) {
        return [{ type: "sql", value: parsed.sql }];
      }
    } catch {
      // Incomplete JSON and prose remain plain text.
    }
  }
  return text
    .split(/(```sql\s*[\s\S]*?```)/gi)
    .map((value, index) =>
      index % 2
        ? { type: "sql", value: value.replace(/^```sql\s*|```$/gi, "").trim() }
        : { type: "text", value },
    );
}
