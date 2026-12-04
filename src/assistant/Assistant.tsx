import { Icon } from "../components/Icon";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useStudio } from "../state/studio";
import { contextFor, labels, schemaKey, type Field } from "./context";
import { responseParts } from "./response";
import { Suggestion } from "./Suggestion";
const actions = [
  "Bina pertanyaan SQL",
  "Terangkan pertanyaan",
  "Baiki kesalahan SQL",
  "Optimumkan pertanyaan",
  "Terangkan pelan pelaksanaan",
  "Analisis hasil",
];
type Turn = {
  id: number;
  question: string;
  text: string;
  stamp: string;
  complete: boolean;
  tokens?: number;
};
const headers = {
  "X-Vela-Client": "studio",
  "Content-Type": "application/json",
};
export function Assistant({
  insert,
  settings,
}: {
  insert: () => void;
  settings: ReactNode;
}) {
  const s = useStudio();
  const [ready, setReady] = useState(false),
    [checking, setChecking] = useState(false),
    [fields, setFields] = useState<Field[]>([]),
    [prompt, setPrompt] = useState(""),
    [preview, setPreview] = useState(""),
    [turns, setTurns] = useState<Turn[]>([]),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState("");
  const [previous, setPrevious] = useState(false);
  const request = useRef<AbortController | null>(null),
    composer = useRef<HTMLTextAreaElement>(null),
    seq = useRef(0);
  const stamp = useMemo(
      () => schemaKey({ dataset: s.dataset, schema: s.schema }),
      [s.dataset, s.schema],
    ),
    payload = JSON.stringify({
      prompt: prompt.trim(),
      context: {
        ...contextFor(s, fields),
        ...(previous && turns.at(-1)?.complete
          ? { previous: turns.at(-1)!.text.slice(0, 900) }
          : {}),
      },
    });
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    setPreview("");
    request.current?.abort();
  }, [stamp, s.resultIndex, s.results, s.sql, s.error]);
  async function connect() {
    setChecking(true);
    try {
      const r = await fetch("/api/assistant/status", {
        headers,
        signal: AbortSignal.timeout(3000),
        cache: "no-store",
      });
      if (!r.ok || !(await r.json()).ready) throw Error();
      setReady(true);
      setStatus("Model setempat tersedia.");
    } catch {
      setReady(false);
      setStatus(
        "Sambungan gagal. Mulakan model dan gateway VELA, kemudian cuba lagi.",
      );
    } finally {
      setChecking(false);
    }
  }
  async function send() {
    if (!ready || request.current || preview !== payload || !prompt.trim())
      return;
    const ctrl = new AbortController();
    request.current = ctrl;
    const timeout = setTimeout(() => ctrl.abort(), 95000),
      id = ++seq.current;
    const update = (patch: Partial<Turn>) =>
      setTurns((old) =>
        old.map((turn) => (turn.id === id ? { ...turn, ...patch } : turn)),
      );
    setTurns((old) => [
      ...old.slice(-7),
      { id, question: prompt, text: "", complete: false, stamp },
    ]);
    setPrompt("");
    setPreview("");
    setBusy(true);
    setStatus("Sedang menjana…");
    try {
      const response = await fetch("/api/assistant/chat", {
        method: "POST",
        headers,
        body: preview,
        signal: ctrl.signal,
      });
      if (response.status === 429)
        throw Error("Had permintaan dicapai. Cuba lagi selepas satu minit.");
      if (response.status === 400)
        throw Error(
          "Permintaan ditolak. Kurangkan konteks atau buang kelayakan akses.",
        );
      if (!response.ok || !response.body) {
        setReady(false);
        throw Error("Model tidak tersedia. Semak sambungan dan cuba lagi.");
      }
      const reader = response.body
        .pipeThrough(new TextDecoderStream())
        .getReader();
      let buffer = "",
        text = "",
        done = false;
      while (!done) {
        const part = await reader.read();
        if (part.done) break;
        buffer += part.value;
        let at: number;
        while ((at = buffer.indexOf("\n")) >= 0) {
          const event = JSON.parse(buffer.slice(0, at));
          buffer = buffer.slice(at + 1);
          if (event.done) {
            done = true;
            update({ complete: true, tokens: event.tokens });
            break;
          }
          if (
            typeof event.text !== "string" ||
            text.length + event.text.length > 10000
          )
            throw Error("Respons tidak lengkap.");
          text += event.text;
          update({ text });
        }
      }
      if (!done) throw Error("Respons terputus. Cuba lagi.");
      setStatus("Jawapan selesai.");
    } catch (error) {
      if (error instanceof TypeError && !ctrl.signal.aborted) setReady(false);
      setStatus(
        ctrl.signal.aborted
          ? "Penjanaan dihentikan."
          : error instanceof TypeError
            ? "Sambungan terputus. Semak sambungan dan cuba lagi."
            : error instanceof Error
              ? error.message
              : "Permintaan gagal.",
      );
    } finally {
      clearTimeout(timeout);
      ctrl.abort();
      request.current = null;
      setBusy(false);
    }
  }
  return (
    <div className="ai-desk">
      <header>
        <div className="ai-title">
          <span className="assistant-mark">
            <Icon name="bolt" />
          </span>
          <h2>Pembantu VELA</h2>
        </div>
        <small className={ready ? "ai-online" : ""}>
          {ready ? "llama.cpp · Setempat" : "Luar talian"}
        </small>
      </header>
      {!ready && (
        <section className="ai-connect">
          <h3>Sambungkan model setempat</h3>
          <p>Mulakan gateway VELA pada komputer yang menjalankan model.</p>
          <button disabled={checking} onClick={() => void connect()}>
            {checking ? "Menyemak…" : "Semak sambungan"}
          </button>
        </section>
      )}
      {ready && (
        <details open={!turns.length || undefined}>
          <summary>Tindakan pantas</summary>
          <div className="ai-actions">
            {actions.map((a) => (
              <button
                disabled={busy}
                key={a}
                onClick={() => {
                  setPrompt(a + ". ");
                  setPreview("");
                  composer.current?.focus();
                }}
              >
                {a}
              </button>
            ))}
          </div>
        </details>
      )}
      {turns.length > 0 && (
        <section aria-label="Sejarah perbualan" className="ai-thread">
          {turns.map((t) => (
            <article key={t.id}>
              <h3>Anda</h3>
              <p className="ai-question">{t.question}</p>
              <h3>Pembantu VELA</h3>
              {(t.complete
                ? responseParts(t.text)
                : [{ type: "text", value: t.text }]
              ).map((part, i) =>
                part.type === "sql" ? (
                  <Suggestion
                    key={i}
                    sql={part.value}
                    stamp={t.stamp}
                    insert={insert}
                  />
                ) : (
                  <p key={i}>{part.value}</p>
                ),
              )}
              <small>
                {t.complete
                  ? t.tokens !== undefined
                    ? t.tokens + " token"
                    : "Selesai"
                  : busy && t.id === seq.current
                    ? "Sedang menjana…"
                    : "Respons tidak lengkap"}
              </small>
            </article>
          ))}
          <button
            disabled={busy}
            onClick={() => {
              setTurns([]);
              setPrevious(false);
              setPreview("");
              setStatus("Perbualan dikosongkan.");
            }}
          >
            Kosongkan perbualan
          </button>
          <button
            disabled={busy}
            onClick={() => {
              setPrompt(turns[turns.length - 1].question);
              setPreview("");
              composer.current?.focus();
            }}
          >
            Cuba semula
          </button>
        </section>
      )}
      {ready && (
        <details>
          <summary>
            Konteks dikongsi · {fields.length + Number(previous)}
          </summary>
          {(Object.keys(labels) as Field[]).map((k) => (
            <label key={k}>
              <input
                type="checkbox"
                checked={fields.includes(k)}
                disabled={busy}
                onChange={() => {
                  setFields((old) =>
                    old.includes(k) ? old.filter((f) => f !== k) : [...old, k],
                  );
                  setPreview("");
                }}
              />
              {labels[k]}
            </label>
          ))}
          {turns.length > 0 && (
            <label>
              <input
                type="checkbox"
                disabled={busy}
                checked={previous}
                onChange={(e) => {
                  setPrevious(e.target.checked);
                  setPreview("");
                }}
              />
              Jawapan terakhir (900 aksara)
            </label>
          )}
        </details>
      )}
      {settings}
      <label className="ai-label" htmlFor="ai-message">
        Mesej anda
      </label>
      <textarea
        id="ai-message"
        ref={composer}
        aria-label={
          ready
            ? "Mesej kepada Pembantu VELA"
            : "Mesej kepada Pembantu VELA, belum tersedia"
        }
        placeholder={
          ready
            ? "Tanya tentang SQL atau skema…"
            : "Sambungkan model untuk bertanya"
        }
        disabled={!ready || busy}
        maxLength={1500}
        value={prompt}
        onChange={(e) => {
          setPrompt(e.target.value);
          setPreview("");
        }}
      />
      {preview === payload && preview && (
        <section>
          <h3>Pratonton permintaan setempat</h3>
          <pre>{JSON.stringify(JSON.parse(preview), null, 2)}</pre>
          <small>Hanya mesej dan konteks di atas akan dikongsi.</small>
        </section>
      )}
      {busy ? (
        <button onClick={() => request.current?.abort()}>
          Hentikan penjanaan
        </button>
      ) : (
        <button
          className="ai-primary"
          aria-label={
            (preview === payload
              ? "Sahkan dan hantar"
              : "Semak sebelum hantar") + " · Hantar mesej kepada pembantu"
          }
          disabled={!ready || !prompt.trim()}
          onClick={() =>
            preview === payload ? void send() : setPreview(payload)
          }
        >
          {preview === payload ? "Sahkan dan hantar" : "Semak sebelum hantar"}
        </button>
      )}
      <p role="status">
        {status ||
          "Konteks kekal pada peranti sehingga anda mengesahkan perkongsian."}
      </p>
    </div>
  );
}
