import { useState, type RefObject, type KeyboardEvent } from "react";
import { useStudio } from "../state/studio";
import { Icon } from "./Icon";
import { datasetNames } from "../engine/datasets";
export function Schema({
  searchInput,
  onImport,
  onGenerate,
  onSelect,
}: {
  searchInput: RefObject<HTMLInputElement | null>;
  onImport: () => void;
  onGenerate: () => void;
  onSelect: () => void;
}) {
  const schema = useStudio((s) => s.schema),
    dataset = useStudio((s) => s.dataset),
    busy = useStudio((s) => s.busy);
  const [filter, setFilter] = useState("");
  const search = filter.trim().toLowerCase();
  const matches = (name: string) => name.toLowerCase().includes(search);
  const matchCount = schema.filter((table) => matches(table.name)).length;
  function navigateTables(event: KeyboardEvent<HTMLDivElement>) {
    if (
      !(event.target instanceof HTMLElement) ||
      event.target.tagName !== "SUMMARY"
    )
      return;
    const summaries = [
      ...event.currentTarget.querySelectorAll<HTMLElement>(
        "details:not([hidden]) > summary",
      ),
    ];
    const index = summaries.indexOf(event.target);
    switch (event.key) {
      case "ArrowDown":
        summaries[Math.min(index + 1, summaries.length - 1)]?.focus();
        break;
      case "ArrowUp":
        summaries[Math.max(index - 1, 0)]?.focus();
        break;
      case "Home":
        summaries[0]?.focus();
        break;
      case "End":
        summaries.at(-1)?.focus();
        break;
      case "ArrowRight":
      case "ArrowLeft": {
        const details = event.target.closest("details");
        if (details) details.open = event.key === "ArrowRight";
        break;
      }
      default:
        return;
    }
    event.preventDefault();
  }
  return (
    <>
      <div className="pane-heading">
        <span className="pane-title">
          <Icon name="database" size={16} />
          <span>Penjelajah skema</span>
        </span>
        <span
          className="micro-count"
          role="status"
          aria-label={`${matchCount} jadual sepadan`}
        >
          {matchCount}/{schema.length}
        </span>
      </div>
      <div className="schema-search">
        <Icon name="search" size={14} />
        <input
          ref={searchInput}
          aria-label="Cari jadual"
          placeholder="Cari jadual…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <kbd>/</kbd>
      </div>
      <div className="schema-root">
        <Icon name="database" />
        <strong>
          {datasetNames[dataset].toLowerCase().replaceAll(" ", "_")}
        </strong>
        <span className="live-dot" />
      </div>
      <div className="schema-tables" onKeyDown={navigateTables}>
        {schema.length === 0 ? (
          <div className="small-empty">Memuatkan skema…</div>
        ) : (
          schema.map((table, i) => (
            <details
              key={`${dataset}:${table.name}`}
              hidden={!matches(table.name)}
              open={i === 0 || table.name === "pendaftaran" || undefined}
            >
              <summary>
                <Icon name="chevron" size={12} className="disclosure" />
                <Icon name="table" size={14} />
                <span>{table.name}</span>
                <span className="table-count">
                  {table.rowCount.toLocaleString("ms-MY")}
                </span>
              </summary>
              <div className="column-list">
                {table.columns.map((c) => (
                  <div className="column-row" key={c.name}>
                    <span className={c.primary ? "key-icon" : "column-icon"}>
                      {c.primary ? (
                        <Icon name="key" size={12} />
                      ) : c.references ? (
                        <Icon name="link" size={12} />
                      ) : (
                        <span>⊞</span>
                      )}
                    </span>
                    <span>{c.name}</span>
                    <small>
                      {c.type === "INTEGER"
                        ? "int"
                        : c.type === "BOOLEAN"
                          ? "bool"
                          : c.type.toLowerCase()}
                    </small>
                  </div>
                ))}
                {table.indexes.map((i) => (
                  <div
                    className="schema-index"
                    key={i.name}
                    title={`Lajur indeks: ${i.columns.join(", ")}`}
                  >
                    <Icon name="bolt" size={12} />
                    <span>{i.name}</span>
                  </div>
                ))}
                <button
                  className="preview-table"
                  onClick={() => {
                    useStudio
                      .getState()
                      .setSql(`SELECT * FROM ${table.name} LIMIT 100;`);
                    onSelect();
                  }}
                >
                  <Icon name="arrow" size={12} />
                  Buka pertanyaan
                </button>
              </div>
            </details>
          ))
        )}
        {schema.length > 0 && matchCount === 0 && (
          <div className="small-empty">Tiada jadual sepadan.</div>
        )}
      </div>
      <div className="schema-actions">
        <button onClick={onImport} disabled={busy}>
          <Icon name="upload" />
          Import CSV
        </button>
        <button onClick={onGenerate} disabled={busy}>
          <Icon name="plus" />
          Jana data
        </button>
      </div>
      <div className="schema-foot">
        <span className="live-dot" />
        <span>Enjin dalam pelayar</span>
        <div>
          {schema.reduce((n, t) => n + t.rowCount, 0).toLocaleString("ms-MY")}{" "}
          baris <span>·</span> Dalam memori
        </div>
      </div>
    </>
  );
}
