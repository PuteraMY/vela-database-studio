import { useEffect, useRef, useState } from "react";
import { useStudio } from "../state/studio";
import { schemaKey } from "./context";
import type { reviewSql } from "./review";
function SqlCode({ sql }: { sql: string }) {
  return (
    <pre>
      <code>
        {sql
          .split(
            /(\b(?:SELECT|FROM|WHERE|JOIN|GROUP|BY|ORDER|LIMIT|AS|INSERT|DELETE|UPDATE|DROP|COUNT|LEFT|ON|DESC|ASC)\b|'(?:''|[^'])*')/gi,
          )
          .map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))}
      </code>
    </pre>
  );
}
export function Suggestion({
  sql,
  stamp,
  insert,
}: {
  sql: string;
  stamp: string;
  insert: () => void;
}) {
  const state = useStudio(),
    stale = schemaKey(state) !== stamp;
  const [review, setReview] = useState<ReturnType<typeof reviewSql>>(),
    [notice, setNotice] = useState("");
  const worker = useRef<Worker | null>(null),
    timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(
    () => () => {
      worker.current?.terminate();
      clearTimeout(timer.current);
    },
    [],
  );
  function inspect() {
    worker.current?.terminate();
    clearTimeout(timer.current);
    setNotice("Sedang menyemak…");
    const w = new Worker(new URL("./review.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.current = w;
    const finish = (message: string) => {
      clearTimeout(timer.current);
      w.terminate();
      setNotice(message);
    };
    timer.current = setTimeout(() => finish("Semakan tamat masa."), 2500);
    w.onmessage = (e) => {
      setReview(e.data);
      finish("");
    };
    w.onerror = () => finish("Semakan gagal.");
    w.postMessage({ sql, schema: state.schema });
  }
  return (
    <section className="ai-sql">
      <SqlCode sql={sql} />
      <div>
        <button
          onClick={() =>
            void navigator.clipboard.writeText(sql).then(
              () => setNotice("SQL disalin."),
              () => setNotice("Salinan gagal."),
            )
          }
        >
          Salin SQL
        </button>
        <button disabled={stale} onClick={inspect}>
          Semak SQL
        </button>
        {review?.allowed && (
          <button
            disabled={stale || state.busy}
            onClick={() => {
              if (schemaKey(useStudio.getState()) !== stamp) return;
              if (
                !window.confirm(
                  (review.mutation
                    ? "Amaran: SQL ini mengubah data atau skema. "
                    : "") + "Gantikan kandungan editor dengan cadangan ini?",
                )
              )
                return;
              state.insertSuggestion(sql, stamp, review.mutation);
              insert();
            }}
          >
            Masukkan ke editor
          </button>
        )}
      </div>
      <small role="status">
        {stale
          ? "Skema telah berubah. Minta cadangan baharu."
          : notice || review?.message || "Belum disemak"}
      </small>
    </section>
  );
}
