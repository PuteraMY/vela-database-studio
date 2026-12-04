# Testing record

## Phase 1 frontend verification (2026-12-04)

| Local command | Result |
| --- | --- |
| `npm run verify` | Skill hashes verified, strict TypeScript and ESLint passed, 722/722 tests across 16 files passed, production build passed. |
| `npm run test:e2e` | 80/80 on the development app across desktop and mobile. |
| `npm run test:production` | 80/80 on the static build, including headers, reduced motion, accessibility and the 100k-row grid. |
| `npm run curated` | 100/100 SQLite comparisons passed. |
| `npm run fuzz` | 5,000/5,000 matched, seed 355866. |
| `npm ci` and `npm audit` | Clean install resolved ESLint → cross-spawn 7.1.2. Full JSON audit reported 0 findings at every severity and the CI moderate-threshold audit passed. |

The security-gate rerun used the updated lockfile. The previous audit at `0a99032` failed on cross-spawn 7.0.6. Both advisories are covered by 7.1.2 within the existing ESLint range. A recursive comparison found every production build file byte-identical to the accepted frontend. [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) · [GHSA-m6qr-m48x-3xhh](https://github.com/advisories/GHSA-m6qr-m48x-3xhh)

Both final browser runs had zero skipped, flaky or unexpected cases. Intermediate runs exposed a missing keyboard stop on the editor scroller and a new-query caret in the introductory comment. The final keyboard-exit test asserts the next visible control on each layout. The focused editor case passed three times per project. Seven additional browser cases cover statement selection through DDL, keyboard scrolling, search and disclosure state, replay synchronization, virtual-window positioning, and editor focus. The responsive suite also checks drawer focus restoration and exit.

All published benchmark commands, the internal read benchmark and the full controlled profiling protocol completed. The scripted viewport inspection reported zero issues and matching viewport, body and document widths at 360, 390, 768, 1100 and 1440 px. [Measurements and screenshots](evidence/phase1/README.md)

## P1C-2C verification (2026-11-19)

`npx vitest run tests/profiling-metrics.test.ts tests/profiling-integration.test.ts` passed **14/14** (0.767s). Tests check finite samples, known median/variance, deterministic paired bootstrap/A-A controls, clipping and union of overlapping GC intervals, duration-weighted CPU self attribution, allocation self totals, malformed inputs and actual retention of collected allocation samples in Node's inspector. The runtime test allocates/discards arrays, forces collection, and distinguishes sampling with collected-object flags from surviving-only sampling. No engine tests were changed.

The initial typecheck caught two new-tool typing errors: GC PerformanceEntry.detail needed an explicit GC shape; the invalid-statistics Vitest matrix spread arrays instead of wrapping them as data. Corrected both, then typecheck and focused tests passed. `npm run profile:planner -- --smoke` completed 1k timing and real CPU/heap captures with asserted results/affinity and nonempty profiles; smoke timings are not performance evidence.

`npm run verify` passed skills integrity (eight entrypoints plus license), strict typecheck, ESLint, **722/722 unit tests across 16 files**, zero skipped (105.34s), and build (3.11s). `npm run test:production` passed **66/66**, zero skipped/flaky/unexpected. Curated SQLite **100/100** and fuzz **5000/5000** (seed 355866, zero mismatches) passed. `npm audit --json` reported zero advisories. Production cases retain layouts, Worker execution, access traces, console/header assertions and browser semantics. No application/config edits occurred during that suite. Completed results were recovered after interruption and retained, since engine/tools/tests had not changed.

`npm run profile:planner` then completed with exit 0: 18 timing processes (six balanced version-order blocks) and six separate CPU/heap diagnostic processes. Every timing result and source-row/access assertion passed: 34,200 timed SQL executions and 41,040 timing warmup queries. Diagnostics run their own warmups plus 480 profiled no-LIMIT queries; counts and full boundary outputs are asserted. Source/harness hashes remain unchanged. Six CPU and six heap profiles have nonempty samples, raw artifact hashes and compact summaries. No benchmark/build/browser/test workloads ran concurrently. BENCHMARK.md documents conditional confidence intervals, all tails and limitations; the scoped protocol replaces unrelated legacy benchmark reruns.

A read-only inspector `Debugger.getScriptSource` check mapped anonymous transpiled profile locations to qualification/source/projection and index cursor code. Analysis distinguishes sampled duration weights, frame counts, process CPU, observed GC duration and sampled allocation; these are not interchangeable metrics. No engine/threshold fix was claimed or introduced.

Logs: `artifacts/p1c2c-{focused,smoke,verify,production,curated,fuzz,profile}.log`; raw profiles/report: `artifacts/p1c2c/`; compact evidence: `evidence/p1c2c-{profiling,verification}.json`. No delegation or new dependencies. Shared systematic-debugging and verification-before-completion guides were manually read; no plugin installation/catalog registration claim. Remote CI is reported separately on the PR.

## P1C-2B verification (2026-11-19)

`npm run verify` passed skills integrity (eight entrypoints plus license hash), strict TypeScript, ESLint, **708/708 unit tests across 14 files**, zero skipped (90.09s), and production build (3.25s). `npm run test:production` passed **66/66** in 78.84s, zero skipped/flaky/unexpected. Existing browser cases cover 360/768/1100/1440 layouts, desktop/mobile Worker execution, actual access traces, NULL/index-drop fallback and console/header checks. No application/config edits occurred during production tests.

Added 26 tests in `tests/planner-calibration.test.ts`: zero row reads for ten retained shapes, exact threshold/prefix boundaries, clustered controls plus seeded uniform/skewed distributions, stable repeated decisions, physical cursor use without eager lookup, unique/missing/NULL queries, OFFSET, ORDER BY/DISTINCT/aggregate behavior, unsupported OR/AND fallback and large-table cursor cleanup/invalidation. The distribution matrix contains 144 complete-result comparisons to both forced scan and SQLite, with each automatic execution repeated three times; existing 1,000 seeded indexed/scan/SQLite comparisons remain active. No engine behavior changed.

Focused command `npx vitest run tests/planner-calibration.test.ts tests/access-plan.test.ts tests/streaming-index.test.ts` initially passed 84/86. Two new comparisons incorrectly assumed SQLite's unordered `OR ... LIMIT 1` chose the same row as an insertion-order scan. The test now explicitly orders by id; engine code was correct and unchanged. `npx vitest run tests/planner-calibration.test.ts` then passed **26/26** (8.74s), followed by the passing full suite. Initial and final logs are retained; no tests were skipped or assertions relaxed.

`npm run curated` passed **100/100**; `npm run fuzz` passed **5000/5000**, seed 355866, zero mismatches; `npm audit --json` reported zero advisories. The standalone fuzzer covers P0 SQL; planner-specific equivalence is exercised in Vitest, not inferred from that fuzzer. Strict mixed-type differences from SQLite remain documented and outside the compatible comparison matrix.

`npm run benchmark:calibration` completed all 12 process trials and full-output/access assertions for 1,800 measured SQL executions plus warmups. Baselines are exact historical commits; candidate engine is byte-identical to P1C-2A. All samples, p95, sample variance, per-trial medians and separate planner/cursor/resolver diagnostics are preserved. Completed benchmark artifacts were recovered after interruption and source/harness hashes reverified; the valid expensive run was not repeated. BENCHMARK.md records methodology, regressions and the inconclusive historical cause. No speculative production fix was introduced. The new scoped benchmark replaces unrelated legacy benchmark reruns.

Evidence: `evidence/p1c2b-verification.json`, `evidence/p1c2b-calibration.json`; full logs/JSON remain under gitignored `artifacts/p1c2b-*`. No new dependencies, services or subagent work. Skills guidance was manually read; installation/catalog registration is not claimed. Remote CI is reported separately with the PR.

## P1C-1 verification

`npm run verify` passed skill integrity, strict typecheck, lint, **658/658 unit tests across 12 files**, zero skipped (55.61s), and production build (3.14s). The 36 new streaming tests cover exact pull counts for LIMIT/OFFSET (including zero/negative/exhausted bounds), projection/aliases, empty/missing keys, DML/index recreation, residual filtering, fallback, DISTINCT, sorting, grouping/HAVING/aggregates, actual cursor cleanup, invalidation, stale references and closed-operator reuse. Existing physical-use tests now spy on B+tree cursor traversal and reject calls to the eager lookup API. All previous tests, including 1,000 seeded auto/scan/SQLite comparisons, remain active.

Focused commands: `npx vitest run tests/indexed-select.test.ts tests/indexed-select-differential.test.ts` passed 111/111; the new suite passed 36/36 after correction. One new GROUP BY/LIMIT comparison initially assumed SQLite's unspecified group order matched P0; adding explicit ORDER BY made the cross-engine assertion valid. VELA already matched its scan reference. Initial test typecheck and cleanup lint findings were corrected before final verification; no lint rules disabled and no failing/skipped tests hidden.

The new 19 SQL cases compare complete results with forced scans and SQLite; DML cases also verify both references after mutation/index recreation. Instrumented cursor generators count actual yielded entries and verify finalization on LIMIT, exhaustion, errors and invalidation. Blocking queries consume all matching input; DISTINCT consumes enough distinct output, not merely LIMIT raw entries. No SQL eligibility/storage/DML/UI expansion is included.

Final release gates ran sequentially without application/config changes: production **66/66** (1.3m), zero skipped/flaky/unexpected cases; curated **100/100**; fuzz **5000/5000**, seed 355866, zero mismatches. Production includes 360/768/1100/1440 layouts and startup console checks. `npm run benchmark:streaming` passed at 1k/10k/100k against the exact predecessor/current scan. Its initial serializer duplicated all mode samples under each mode; after correcting serialization, typecheck/lint and the benchmark were rerun. Engine/tests/build remained unchanged, so their valid results were retained. This scoped duplicate-key harness replaces unrelated original point/join benchmark reruns. Evidence and hashes: `evidence/p1c1-verification.json`; raw logs: `artifacts/p1c1-*`. No subagents/new skills/dependencies were used.

## P1B-2B verification

`npm run verify` passed skill integrity (eight entrypoints and one license), strict typecheck, lint, **622/622 unit tests across 11 files, zero skipped** (60.03s), and production build (3.38s). The 111 additions are 106 binding/eligibility/lifecycle/physical-execution tests and five seeded differential tests. The final focused run passed 159/159 across indexed SELECT, differential and index-maintenance files. An initial lint error (`no-this-alias`) was corrected with lexical closures before these final gates; no rule was disabled.

The seeded tests execute **1,000 three-way SQL comparisons**, 200 each for seeds 1, 7, 42, 2026 and 3735928559. Identical rows/catalog/DML feed auto, forced-scan and SQLite databases. Comparisons check complete rows/values/multiplicity/guaranteed ordering; separate expectations check indexed/fallback selection. Random inserts, updates, deletes and index recreation run between queries, with consistency/invariant checks after batches. Failure labels include seed, step, SQL and recent DML. Known strict-affinity differences are tested against the P0 reference separately, not counted as SQLite-compatible cases.

Execution proof instruments real `BPlusTree.search`, asserts no scan operator for eligible queries, and verifies that replacing physical lookup output changes SQL output. Fallback never calls physical lookup. Residual-filter tests inject an extra reference and verify WHERE rejects it. LIMIT 0 has zero lookups; LIMIT 1 distinguishes all matched references from emitted rows. Missing keys, NULL, duplicates, UNIQUE, alias/unknown/ambiguous binding, composite limitations, key-slot growth, restore/drop/recreation, failed mutations and runtime index errors are covered. P1A tree algorithms, existing binder/evaluator, maintenance/read implementations and UI remain unchanged.

Production browser run: 62 existing cases passed; four new cases failed because the new test locator incorrectly requested `img` while the existing interactive plan is a `group`. Only the two locator lines changed. `npm run test:production -- --grep 'executes indexed equality|shows table-scan fallback'` then passed all four desktop/mobile cases (9.8s). Thus all 66 distinct cases have passing evidence, with the original failures retained in `artifacts/p1b2b-production.log` and `p1b2b-production-initial.json`. The 62 unaffected cases include layout checks at 360/768/1100/1440, startup console/network assertions, accessibility and 100k result virtualization. No UI/application/config files changed during either browser run. After resumption, valid core/build results were reused; typecheck and lint passed again after the test-only correction.

`npm run curated` passed **100/100**; `npm run fuzz` passed **5000/5000**, seed 355866, zero mismatches. These are P0 regression suites; the 1,000 new three-way comparisons specifically cover indexed and fallback SQL. Full logs are under `artifacts/p1b2b-*.log`; compact evidence is retained under `evidence/p1b2b-*`. `npm run benchmark` completed both asserted harnesses with unchanged engine source hashes; measured results and limitations are in BENCHMARK.md.

## P1B-2A verification (historical)

`npm run verify` passed skills integrity, strict typecheck, lint, **511/511 tests across nine files, zero skipped**, and the production build. Unit duration: 64.56s; build: 3.06s. Focused read/maintenance/SQL suites passed **116/116 in 6.88s**. Existing 443 tests remain included. An initial benchmark-only TypeScript overload error (`readdirSync` names inferred as string-or-buffer) was corrected with explicit UTF-8 encoding before final verification.

The 68 additions comprise 58 physical/read tests and 10 SQL differential cases. Resolver tests cover current/deleted/missing IDs, UPDATE stability, overlapping IDs across tables, forged/foreign handles and DROP/recreation/restore lifetimes. Index tests cover duplicates, UNIQUE, NULL, strict mixed types, repeated columns, slot growth, exact misses/errors, all range endpoints/directions, prefix bounds, split/merge/root contraction and cleanup. Successful publications invalidate active cursors even before first pull; failed mutations/restore and reads leave them valid.

Three seeded workloads (7, 2026, 3735928559), 300 DML attempts each, compare exact IDs/resolved contents and random bounded scans to an independent reference list at every step; complete scans and invariants run every ten steps and at the end. Failure labels include seed, step and recent SQL. Instrumented tests throw on table-array access after directory publication, verify B+tree calls through both the read service and Database API, force empty physical results to detect fallback, and count iterator pulls/cleanup. SQL differential cases use real SQLite for SQL results only; raw physical NULL lookup is explicitly different from `= NULL`.

Logs: `artifacts/p1b2a-focused.log`, `p1b2a-focused-final.log`, `p1b2a-verify.log`. No dependencies or subagents were added. P1A storage files and SELECT/binding/parser/evaluator/Worker/UI paths were verified unchanged against the exact base.

Resume verification on 2026-11-13 preserved valid pre-interruption results: the latest source/test/tool modification was 2026-11-12 18:27:12 UTC, followed by the core gate log/build at 18:29:56 and the completed production-browser log at 18:31:47. No application/config edits occurred after the gate. `npm run test:production` had already passed **62/62 in 1.3m**, including responsive layout and console/network checks, so neither it nor the expensive core suite was rerun locally.

Pending checks ran after resumption: `npm run curated` **100/100**, `npm run fuzz` **5000/5000**, seed 355866, zero mismatches; `npx tsx tools/benchmark-index-read.ts` completed asserted 10k/100k internal-read measurements; `npm run benchmark` completed all asserted SQL workloads. SQLite checks validate supported SQL results, not the internal API directly. Both benchmark source hashes remained unchanged. See BENCHMARK.md for actual values, hardware and methodology.

Logs: `artifacts/p1b2a-production.log`, `p1b2a-curated.log`, `p1b2a-fuzz.log`, `p1b2a-index-benchmark.log`, `p1b2a-benchmark.log`. Compact evidence is tracked under `evidence/p1b2a-*`. Git diff checks confirm P1A storage and SQL SELECT/binding helpers, parser/evaluator, Worker/UI and dependencies remain unchanged from the verified base.

## P1B-1 verification (historical)

`npm run verify` passes skills integrity, strict typecheck, lint, **443/443 unit tests across seven files (zero skipped)** and production build. Final unit duration: 58.34s; build: 3.28s. The added 48 tests cover stable IDs, SQL key normalization, populated/empty/single/composite/UNIQUE indexes, NULLs, all DML, no-op changes, drop/recreation/restore, detached diagnostics, constraint/physical-allocation rollback and exact byte preservation after failed statements.

Five seeds (1, 7, 42, 2026, 3735928559), 400 DML attempts each, compare keys/ordering/row references against an independent reference list every ten steps, validate all tree structures, and compare two independently executed databases for deterministic page images. Failures include seed, step and recent statements. Full P1A tests retain the 100k insert/traverse/delete workload. SQL SELECT is not routed through indexes.

Development corrections: initial focused run had 291 passes and five 5-second test timeouts; all model assertions completed without semantic differences. Snapshot comparisons now serialize exact bytes as hex, avoiding expensive per-byte assertion traversal; seeded workloads also have an explicit 60-second ceiling. Next focused run passed 298/298 in 6.72s. Final review added eager rejection of more than 64 index components even on empty tables; the updated focused suite passed 48/48 in 5.98s before the final core gate.

Logs: `artifacts/p1b1-focused.log`, `p1b1-focused-final.log`, `p1b1-boundary.log`, `p1b1-verify-final.log`. P1A storage algorithms and SQL SELECT/parser/evaluator/Worker/UI/dependency files were checked unchanged against the verified base. No subagents or new dependencies were used.

Release checks ran sequentially after the final build without application/config changes during the browser suite: `npm run test:production` **62/62 passed (1.4m)**, including 360/768/1100/1440 layouts and console/network checks; `npm run curated` **100/100**, `npm run fuzz` **5000/5000**, seed 355866, zero mismatches; `npm run benchmark` completed all asserted workloads. Curated/fuzz exercise supported P0 query semantics; the independent DML reference tests specifically cover P1B-1 maintenance. Benchmark numbers measure unchanged scan/nested-loop access, not physical-index lookup speed. See BENCHMARK.md and `evidence/p1b1-benchmark.json`.

Additional logs: `artifacts/p1b1-production.log`, `p1b1-curated.log`, `p1b1-fuzz.log`, `p1b1-benchmark.log`. Compact core output and verification/source hashes are tracked under `evidence/p1b1-*`. No local check is substituted for remote CI success.

## P1A verification (historical)

P1A is tested independently from the unchanged P0 SQL/Worker/UI. `npm run verify` passed all required gates (skills integrity, strict typecheck, lint, unit tests and production build). **395/395 tests passed across six files, with no skipped or failed tests**; 127 are new P1A tests. Final unit duration was 44.03s. `npm run curated` matched 100/100 expected queries; `npm run fuzz` matched 5000/5000 at seed 355866. These differential checks verify the unchanged SQL executor, not an unimplemented SQL index access path.

New test files: `tests/storage.test.ts`, `tests/btree.test.ts`, with reusable deterministic fixtures in `tests/storage-fixtures.ts`. Coverage includes exact wire bytes, finite numeric boundaries, UTF-16/composite/NULL ordering, invalid keys/encodings, actual fixed-size pages, allocation/reuse, stale batches, defensive copies, failed-split rollback, duplicates, root/leaf/internal structural changes, cursors and restore validation. Real table snapshots demonstrate row-reference retrieval without altering CREATE INDEX constraints, SELECT execution or EXPLAIN behavior.

- Capacities 3/4/5/8/16 × seeds 1/7/42/2026/3735928559: 25 sequences of 1,000 operations, invariant checks after mutation batches, and complete ordered contents/search/range/reverse comparisons against an independently ordered reference list. Failures include capacity, seed, operation number and recent operations for replay.
- Explicit structural cases assert leaf and internal redistribution in both directions, leaf/internal splits and merges, root growth/contraction and page reuse after full deletion.
- Large case: 100,000 inserts, full ordered-content comparison, sampled exact lookups, bounded range scan, all 100,000 deletes and batch invariant checks; final state is exactly one empty root leaf. This is a correctness workload, not an indexed-SQL performance or durability claim.
- Corrupted detached images exercise parent references, separators, duplicate/cyclic child references, leaf links, ordering, occupancy, unreachable pages and unequal depth. A failed import leaves the original tree untouched.
- Normal-operation failures use page limits to interrupt a split after staged writes; exported images and allocation metadata remain identical. Oversized keys and invalid inputs fail before publication. Process termination/unrecoverable memory exhaustion are outside this guarantee.

Development notes: the first large run was interrupted without a pass claim because unchanged ancestor separators were repeatedly recomputed. Updating only the affected minimum-key path resolved that unnecessary work. A focused structural run then passed 123 tests with the large test explicitly filtered out; the next full focused run passed all 126 then-existing tests in 45.58s. Typecheck also exposed tuple expansion in malformed-byte test fixtures; object-wrapped fixtures fixed it before final verification. Review then identified `0xffffffff` as a non-index property of JavaScript arrays: the pager now caps allocated IDs at `0xfffffffe`, with a regression test. The final 395-test gate includes every test and the 100k workload.

Local P1A logs: `artifacts/p1a-verify.log`, `artifacts/p1a-focused-final.log`, `artifacts/p1a-pager-boundary.log`, `artifacts/p1a-curated.log`, `artifacts/p1a-fuzz.log`. Compact evidence is in `evidence/p1a-verification.json`. No dependency install, subagent, UI change or SQL optimizer work was required. Browser regression is unchanged and runs in the existing GitHub feature-branch/PR workflow; the 62-test P0 browser result below is explicitly historical until the feature check is observed.

## Scope

The following sections preserve the P0 baseline record. P1A storage/B+tree verification is recorded above. Optimizer rules, WAL recovery, MVCC, transactions and P3 SQL remain absent. All commands were run in the supplied Linux workspace. No installation or network blockers remained; npm and Playwright Chromium installed successfully.

## Engine verification

- `npm test`: 268 tests passed (203 original semantics/tokenizer/parser/constraint cases, 18 SQLite-verified regression cases, 17 CSV/dataset/statement-splitting cases, 30 LIKE/export/comparison hardening cases).
- `npm run typecheck`: strict TypeScript passed.
- `npm run lint`: zero errors/warnings on the verified tree.
- `npm run build`: Vite production bundle built; separate app, React, editor and Worker chunks avoid size warnings. Fonts and WASM are local assets.
- `npm run curated`: 100/100 hand-written queries matched their explicit expected results in both engines.
- `npm run fuzz`: 5,000/5,000 queries matched at seed 355866, across 25 randomized schemas and 20 query categories. Initial run was 4,922/5,000. All 78 mismatches in that run were fixed: REAL division (40), Unicode LIKE folding (20), negative-start SUBSTR (13), boolean IS predicates (5).

Fuzzer comparison uses ordered values and a 1e-10 floating-point tolerance. Labels are excluded. SQL subqueries, CTEs, set operations and window functions are excluded because P3 is absent; three explicit subquery rejection probes are recorded separately and are not counted as matches.

## Browser testing

The Playwright suite drives actual CodeMirror, the Worker, IndexedDB and SQLite WASM. Desktop is 1440×960; mobile is 390×844. Additional tests exercise 360, 768, 1100 and 1440 widths, schema drawers, swipe, touch targets and reduced motion. Assertions cover SQL execution, NULL rendering, multi-statement constraints, localized errors, plan replay/stepping, all datasets, CSV upload/error feedback, snippet reload, command palette focus, sorting, CSV/JSON exports, nonempty/empty SQLite comparison, 100k-result virtualization, a checked SELECT lab, honest later-tier panels, metrics, and startup console/network cleanliness.

The unavailable transaction and B-tree actions are not tested as implemented features. One test confirms BEGIN is rejected without changing existing data. Automated axe WCAG A/AA checks cover the loaded desktop and mobile studio; this is not a complete manual screen-reader conformance certification.

Final built-preview result: **62/62 passed**, zero skipped, unexpected or flaky tests; 67.081 seconds. `npm run test:production` started the actual production bundle with the headers from vercel.json. Additional tests cover inert markup, spreadsheet-safe export, roving keyboard tabs, four-table graph bounds, a concrete SQLite cell difference and CSP/security headers. There were no collected startup page errors, console warnings/errors or failed asset requests in the corresponding assertions.

`npx tsx tools/inspect-ui.ts` captured all five widths; document/body scroll widths exactly matched each viewport. Screenshots are under `artifacts/screenshots/`. 360, 768, 1100 and 1440px screenshots were visually inspected, in addition to browser geometry assertions. The built preview uses port 4173; set `VELA_PROFILE_URL` to inspect a different local URL.

## Real bugs and rough edges found and corrected

1. **Startup favicon 404:** browser console/network inspection found a failed request. Added a local SVG icon and explicit icon link.
2. **EOF SQL error had no squiggle:** running `SELECT (1 +` placed a zero-width diagnostic after the last character. The final character is now marked, with the Malay diagnostic available inline.
3. **Command palette focused Close instead of search:** React autofocus ran before `showModal`. Dialog focus now explicitly selects its marked input after opening.
4. **Mobile command button lacked an accessible name:** hiding its visible label also hid its computed name. Added a complete explicit label, verified by role-based interaction and axe.
5. **Mobile export toolbar intercepted result tabs:** its flex width overlapped Banding SQLite. A two-row grid separates tabs from export controls; SQLite mode is clickable on mobile.
6. **Empty SQLite result falsely showed a mismatch:** sql.js omits empty result sets. Compare each tokenized SELECT individually and normalize missing result rows to an empty array. Quoted semicolons remain intact.
7. **Schema preview links failed AA contrast:** their opacity reduced contrast to 3.3:1. Restored full muted-token opacity; rerun axe checks the result.
8. **Plan graph had nested interactive semantics:** focusable operator buttons were inside an image role. The SVG is now a named group, and operators derive names from their visible text/details.
9. **Graph labels disagreed with accessible names:** abbreviated visible units and table names were omitted from custom labels. Removed conflicting labels so visible operator text participates directly.
10. **Code editor scrolling was not keyboard reachable in the accessibility audit:** the scroll region now has a tab stop and Malay label; text editing remains a separate focus target.
11. **Small mobile toolbar targets:** screenshot/geometry inspection found 32–40px controls. Expanded them to 44px and removed the redundant mobile new-query icon; the command palette retains the same action.
12. **Stale error markers after editing:** changing SQL now clears the prior execution error, preventing an old offset from annotating unrelated new SQL.
13. **Four-table plans clipped scan nodes:** the graph assumed two scans. It now computes a wider viewBox/container for additional sources and allows internal horizontal scrolling. The four-table browser test verifies every scan fits inside the SVG bounds.
14. **ARIA tabs did not support arrow navigation:** inspector/result tabs now use roving tabindex and Arrow/Home/End behavior, verified on both viewports.
15. **Export ignored the selected view sort:** copy/download now receive the ordered view rows; browser export tests verify the displayed order.
16. **CSV export could activate spreadsheet formulas:** added formula-text neutralization for cells and headers, preserving ordinary numbers and lossless JSON. Unit/browser tests read the real downloaded file.
17. **SQLite mismatch feedback gave no concrete values:** added a typed, bounded cell-difference response and visible statement/row/column/value details. A known unsupported date format exercises the mismatch UI.
18. **Adversarial LIKE monopolized execution:** reproduced regex backtracking, replaced it with bounded wildcard matching and reran differential tests. This was an engine/security finding rather than a visual defect.
19. **Empty virtual spacers painted as moving data rows:** browser LayoutShift sources identified empty spacer `TR` elements. Disabling scroll anchoring and fixing column widths did not resolve it. Hiding the empty spacer paint while preserving height did; the 100k-result test now scrolls across sixty positions outside the recent-input window, checks layout shift below 0.1 and verifies the final record remains visible. This corrects spacer rendering/measurement; it is not evidence that visible data previously moved by the large reported score.

Each has a reproducible browser path or automated audit/geometry assertion. The underlying engine review additionally fixed 18 independently reproduced semantic/validation failures, including comparison precedence, REAL affinity, alias shadowing, wildcard checks on empty tables and ordinal bounds.

## Test-process notes

The first full browser run passed 30/38 and found eight failing project/test combinations. The next passed 36/38: one remaining accessible-label mismatch and one navigation abort caused by formatting/restarting Vite while tests ran. That abort was test-process interference, not an engine result failure. Final verification freezes application files while browser tests run. Delegated reviewers did not cause this rework.

A later 48/50 run exposed invalid synthetic Touch fixtures without identifiers. Correct Touch/TouchEvent instances fixed the harness; the application swipe handler was then exercised successfully. The first profiling harness also leaked an esbuild `__name` helper into the browser and recorded no frames. That run was discarded. The corrected raw-source initialization collected real desktop and mobile frame intervals with zero errors; the final corrected run collected 99 desktop and 91 mobile intervals.

## Skills, security and performance evidence

- `npm run skills:verify`: locally adapted structural validation, eight entrypoint hashes and one vendor-license hash pass. The official-source recheck verifies one complete Anthropic folder and seven unchanged legacy guides. Three isolated negative probes reject modified entrypoint bytes, a missing license and modified license bytes. See SKILLS_INTEGRATION.md for provenance and runtime-discovery limits.
- Initial `npm audit --json`: 10 findings (2 critical, 8 moderate). Final audit: zero, after the existing test-tool upgrade and scoped transitive override. See SECURITY.md.
- `npm run benchmark`: real 100k-row results and hardware are in BENCHMARK.md and `evidence/benchmark.json`; source hashes did not change during the run.
- `npx tsx tools/browser-profile.ts`: production preview, Chromium 158, one unthrottled sample per viewport. Initial CLS was 0.0041/0.0061; p95 sampled frame intervals were 16.7/16.7ms, with maximum 50.0/33.4ms. After the empty-spacer fix, scripted-workload CLS is 0.0065/0.0061; the earlier 10.62/32.82 samples and the investigation remain available as before/after evidence. Event Timing maxima are not field INP.
- GitHub Actions [run 43174807797](https://github.com/PuteraMY/vela-database-studio/actions/runs/43174807797) subsequently passed on commit `9b58b91`: clean npm ci, core gates, 268 unit tests, 62 browser tests, 100 curated cases, 5,000 fuzz queries and audit. Actual job logs and step statuses were read. Action-runtime/ESLint deprecation and npm allowScripts notices remain nonblocking tooling maintenance items; no warning-free install log is claimed. No hosted production verification or deployment is claimed.

## Phase 2 premium UI and motion

- `npm run verify`: skill integrity, TypeScript, ESLint, all 722 unit tests, and the production build passed.
- `npm run test:e2e`: 94/94 Playwright checks passed against the development app. `npm run test:production`: 94/94 passed against the production preview.
- Responsive coverage includes 360, 390, 768, 1099, 1100, and 1440 px; it checks page overflow, collapsible panels, 44 px touch targets, Assistant focus/escape behavior, reduced motion, and unchanged editor/grid geometry during parallax.
- Automated WCAG AA scans passed for the base workspace and open Assistant overlay on desktop and mobile. Manual screen-reader and physical-device validation were not performed.
- `npm run curated`: 100/100 SQLite comparisons. `npm run fuzz`: 5,000/5,000 (seed 355866). `npm audit --audit-level=low`: zero vulnerabilities. No dependency or lockfile changes were made.
- `npm run benchmark`: all query correctness assertions passed. The existing primary-key full-scan target (<5 ms) and join target (<1000 ms) remain unmet; neither is claimed as a Phase 2 regression or improvement. See [Phase 2 paired profiles, screenshots, video and benchmark reports](evidence/phase2/README.md).
- Five alternating production-browser profile pairs on Phase 1 commit `85b39297e2f026299529a61079d0910cac70d03b` and Phase 2 show mobile median startup/workload CLS decreasing from 0.02195 to 0.00383. The fixed 18 px editor caption line heights address the observed font-loading shift. p95 sampled frame intervals remained about 16.7 ms; these unthrottled Chromium lab samples do not establish field INP, device coverage or sustained 60 fps.

## Phase 2B product design refinement

- `npm run verify`: skills integrity, strict TypeScript, ESLint, all 722 unit tests, and production build passed.
- `npm run test:e2e -- --workers=1`: 96/96 passed. `npm run test:production -- --workers=1`: 96/96 passed against the production preview.
- Regression coverage includes accessible Inspector/Assistant dock tabs and keyboard switching, honest unavailable Assistant state, parallax staying within the dock, glass fallback, reduced motion, and responsive document overflow at 360, 390, 768, 1099, 1100, 1440, and 1920 px. Existing results grid sorting/virtualization and SQL execution cases remain enabled.
- Axe WCAG 2.1 A/AA scans found zero violations on the desktop and mobile workspace and Assistant dock. This is automated coverage; manual assistive technology and physical-device review remain outstanding.
- Five alternating production profile pairs measured baseline vs Phase 2B. Mobile median CLS 0.00383 → 0.00281; desktop median 0.00483 → 0.00515. Median sampled frame p95: mobile 16.8 → 16.8 ms, desktop 16.8 → 16.7 ms. Mobile Run button width was stabilized after the initial paired set showed 0.00563 mobile CLS. Desktop's small +0.00032 CLS change is disclosed for recheck. Metrics are unthrottled local Chromium lab results, not field Core Web Vitals or a sustained frame-rate claim. See [Phase 2B visual/performance evidence](evidence/phase2b/README.md).
- `npm run curated`: 100/100 SQL cases passed. `npm run fuzz`: 5,000/5,000 at seed 355866. `npm audit --audit-level=low`: zero vulnerabilities.
- `npm run benchmark`: correctness assertions passed. Existing primary-key full-scan target (<5 ms) and join target (<1000 ms) remain unmet, as documented in `BENCHMARK.md`; Phase 2B does not change the SQL engine. No dependencies or lockfiles changed.
- Screenshots include the desktop, editor, results, Inspector, Assistant glass/solid, command palette, tablet, 360/390 mobile, and 1920 px desktop. A short Playwright Chromium recording demonstrates actual Assistant parallax lighting, glass toggle, and dock switching. See `evidence/phase2b/`.

## Phase 2C final design refinement

- `npm run verify`: PASS. Skill integrity (8 local entrypoints and source hashes), strict TypeScript, ESLint, **722/722** unit tests, and the production build all completed successfully.
- `npm run test:e2e -- --workers=1`: **98/98 PASS** against the development app. `npm run test:production -- --workers=1`: **98/98 PASS** against the built production preview.
- Browser coverage includes 360, 390, 768, 1099, 1100, 1440 and 1920px; document overflow; Explorer disclosure/focus; Assistant/Inspector keyboard switching; mobile result toolbar and status geometry; 44px target sizing; mobile CodeMirror 20px row pitch and CLS <0.005; actual parallax with stable editor/grid geometry; user glass fallback; and reduced motion. Desktop/mobile WCAG 2.1 A/AA Axe checks returned zero violations. Manual screen-reader and physical-device validation were not run.
- `npm run curated`: **100/100 PASS**. `npm run fuzz`: **5,000/5,000 PASS**, seed 355866. `npm audit --audit-level=low`: **0 vulnerabilities**. No dependencies or lockfiles changed.
- `npm run benchmark`: correctness assertions pass. The benchmark recorded an unchanged engine hash at start/end. Median primary-key point predicate: 112.5ms (100k full scan; <5ms target not met). Aggregate: 148.5ms (<1000ms target met). 100k materialization: 237.5ms. 100k×100 join: 2480.1ms (<1000ms target not met). The paired indexed equality harness passed result assertions; its 100k results and existing `LIMIT 1` exception are summarized in `evidence/phase2c/performance/README.md`. These targets concern the unchanged engine and are not claimed as Phase 2C improvements.
- Ten alternating production browser profile pairs used Chromium 158 with the same 100k-row Worker query and 60-position virtual-grid scroll on Phase 2B and Phase 2C. Desktop/mobile median CLS: 0.00515/0.00281 → 0.00468/0.00261; p95 sampled frame interval: 16.7/16.7ms in both versions; 100k query/render median: 385.7/380.7ms → 378.5/362.5ms. Event Timing maximum is only a lab proxy, not field INP. Runs were unthrottled on a shared Linux AMD EPYC container with a 2-vCPU quota; raw JSON and full caveats are in `evidence/phase2c/performance/`.
- Actual before/after Chromium screenshots cover the desktop, tablet, mobile, Editor, Results Grid, Inspector, Assistant glass and solid fallback, and command palette. The 5.8s Playwright WebM records actual pointer parallax, lighting, glass toggle and dock changes. `tools/capture-phase2c.ts` regenerates the evidence; see `evidence/phase2c/README.md` and `refinement-log.md`.
- `git diff --check`: PASS after final documentation changes. No visual sign-off score is presented as owner acceptance; the evidence-based internal rubric is 83.5/100, with metadata typography and manual device/accessibility validation remaining areas for owner review.

## Phase 3 local Assistant

- The lockfile installed cleanly in a fresh directory with Node 24.22.3. `npm run verify` passed eight local skill integrity checks, strict TypeScript, ESLint, 750/750 unit tests and the production build. The 28 added unit cases cover review, context, provider framing, secret patterns, cross-origin rejection, limits, cancellation and timeout recovery.
- `npm run test:e2e -- --workers=1` and `npm run test:production -- --workers=1` each passed 102/102. Existing keyboard, grid, editor, Inspector, viewport and reduced-motion cases remain active. The additional desktop/mobile cases exercise opt-in request preview, streamed SQL, retries and separate confirmations for mutations. Axe found zero violations in the tested static and interactive dock states. Physical-device and manual screen-reader verification remain outstanding.
- An initial development run found a visible-label/accessibility-name mismatch on the send control. The fix includes its visible text in the accessible name for each send state. One grid alignment assertion also timed out in that run. It passed on both viewports in the focused rerun and both full suites.
- `npm run curated` passed 100/100; `npm run fuzz` matched 5,000/5,000 at seed 355866. The full `npm audit --json --audit-level=low` returned zero findings. A check across the 21 distribution files found neither the temporary model access key nor GGUF weights.
- The live nine-task model evaluation used CPU inference, with full response text retained. Three reference SQL tasks returned matching rows, two matched the requested column labels, and the hallucinated-table suggestion failed engine review. The fixture-based transport and UI tests use separate inputs and assertions. [Live evaluation and browser captures](evidence/phase3/README.md) · [Paired browser profiles and engine benchmarks](evidence/phase3/performance/README.md)
