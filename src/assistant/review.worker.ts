import { reviewSql } from "./review";
import type { SchemaTable } from "../engine/types";
self.onmessage = (
  event: MessageEvent<{ sql: string; schema: SchemaTable[] }>,
) => self.postMessage(reviewSql(event.data.sql, event.data.schema));
