# Local SQL assistant

The desktop host runs the model. A browser loads the built studio and calls a same-origin Node gateway. The static studio supports its ordinary offline SQL workflow. Use **Semak sambungan** to check the configured model, choose a task, select context, inspect the request, and confirm sending. Each answer can be stopped. Retry creates a fresh request for review. Copying and inserting SQL are separate actions. The browser keeps the last eight turns in memory and shares a previous reply only when selected.

## Run on a trusted single-user computer

Use Node 24, the repository lockfile, a CPU build of llama.cpp, and a locally obtained GGUF instruct model. The evaluation used Qwen2.5-Coder-1.5B-Instruct Q4_K_M. Allow about 1.1 GB for the weights plus runtime memory. No model weights, provider SDK or credentials ship in the web bundle. Build and start from the project directory.

```sh
npm ci
npm run build
umask 077
export VELA_MODEL_KEY_FILE="$(mktemp)"
openssl rand -hex 32 > "$VELA_MODEL_KEY_FILE"
llama-server -m /path/to/model.gguf --alias vela --host 127.0.0.1 --port 18481 --parallel 1 -c 4096 -t 2 --api-key-file "$VELA_MODEL_KEY_FILE" --no-webui --cors-origins localhost --log-disable &
./node_modules/.bin/tsx gateway/server.ts
```

Open http://127.0.0.1:4317 in the same machine's browser. For an authorized mobile device, forward its local port 4317 through an authenticated SSH connection to the model host's 127.0.0.1:4317. The static PR preview has no model gateway. Keep both listeners on loopback. End both processes after use and remove the temporary key file.

## Provider choice and trust boundary

- Local llama.cpp exposes streaming OpenAI-compatible chat completions. A typed async-iterator adapter isolates upstream SSE and reports completion usage. The gateway translates events into newline-delimited JSON. The model can be swapped behind the fixed local alias. [Official server documentation](https://github.com/ggml-org/llama.cpp/tree/master/tools/server) · [Qwen weights](https://huggingface.co/Qwen/Qwen2.5-Coder-1.5B-Instruct-GGUF)
- Google's Gemini API offers free tiers for selected models with model-specific limits and data-use terms. Hosted providers would require a credential, remote data consent and service access control. The implemented adapter uses local compute and makes zero metered provider calls. Browser inference puts model download and memory costs on each phone. [Official pricing](https://ai.google.dev/gemini-api/docs/pricing)
- Access assumes a trusted OS account. Loopback binding, exact Host/Origin, a required custom browser header, disabled cross-origin sharing and a model-side secret restrict access. No user/provider URL or redirect is accepted. A local process running as the user has access to this service. Public hosting needs a separate authenticated multiuser design.
- The gateway admits one generation at a time and six attempts per minute, caps request bytes, field lengths, prompt size, output characters and upstream stream bytes, and aborts on disconnect or after 90 seconds. Set VELA_MAX_TOKENS to 32–768 (default 384). Request and inference contents are excluded from gateway logs. Known token/key patterns are rejected. Review free text for sensitive data before sharing.
- All context switches start off. Schema metadata omits rows and defaults. Result samples include up to three rows and five columns, with string cells capped at 60 characters. Common credential column names are masked. Plan metadata omits literal-bearing detail strings. SQL and diagnostics can contain literals. The preview is the serialized payload sent after confirmation. Editor SQL and the selected result are independently labeled because the editor can change after execution.
- The dialect instructions specify supported joins, aggregates, comparisons, functions, restrictions and actual index eligibility. The system message treats all data as untrusted. The model has no tools. The UI renders text and highlights SQL without interpreting model HTML. A model can still produce false advice or follow malicious text.
- SQL review accepts a single parsed statement and uses a separate disposable Worker with a 2.5 second deadline. Read queries bind against a fresh VELA database containing the current schema and no records. Passing means schema/empty-data compatibility. Data-dependent errors, cost and correctness on actual records require human review. Mutations receive syntax classification and checks on available target tables, indexes and assigned columns and require confirmation at insertion and execution. Unsupported ALTER and multi-statement suggestions are blocked. Stale suggestions require a new suggestion against the current schema. The assistant has no automatic execution path.

## Evaluation

With the local server running and the same key file configured, run `./node_modules/.bin/tsx tools/evaluate-assistant.ts` to regenerate the live evaluation. Only public synthetic school fixtures are used. SQL cases compare actual result rows against a reference query. Qualitative cases retain the model text for inspection. The separate Vitest and Playwright fixtures check validation, transport, privacy, interaction and recovery. These fixtures do not score model quality.
