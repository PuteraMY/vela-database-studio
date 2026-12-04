# Progress

## Phase 1 frontend maintenance

The isolated Phase 1 branch starts at integration commit `31d113e`. Results and the replay inspector now use one statement selection, including DDL. The viewport sizes the rendered row window and resets scroll and sort when the active statement changes. Table disclosures retain their state through filtering. Schema shortcuts, drawer focus return and explicit editor focus cover keyboard and mobile navigation.

The screenshot pairs and benchmark comparisons are in the [Phase 1 evidence](evidence/phase1/README.md). The [testing record](TESTING.md) records the release gates and the cross-spawn 7.1.2 security update.

## Engine milestones

Current milestone: P1C-2C controlled CPU/GC profiling on `feat/vela-p1c2c-controlled-profiling`, based on verified P1C-2B `ff22873c11d7ed1595125081f60df958cb394b7e`. Local verification/profiling is complete; no production engine or planner threshold changes. Target P1C-2B; preserve PRs #1–#7/main.

| Tier | Status | Verified boundary |
| --- | --- | --- |
| P0 — engine and playground | Complete with the documented SQL subset and limitations | Handwritten parser/evaluator, atomic constraints, pull operators, Worker execution, responsive studio, comparison, CSV, snippets and three P0 labs. All four core gates pass. |
| P1A — physical pages and B+tree | Implemented and locally verified | Fixed byte pages, deterministic pager, full insert/delete/rebalance/range operations, invariant checks and snapshot adapter. Independent of SQL. |
| P1B-1 — SQL index maintenance | Implemented and locally verified | Stable IDs, normalized SQL keys, real catalog trees, atomic DML and consistency diagnostics. |
| P1B-2A — internal index reads | Implemented and locally verified | Lifetime-scoped handles, stable-ID directory resolution, actual B+tree exact/range reads and fail-fast cursors. |
| P1B-2B — safe indexed SELECT | Implemented and locally verified | Single-column equality, original predicate, deterministic selection, truthful trace and P0 fallback. |
| P1C-1 — streaming equality | Implemented and locally verified | Existing exact cursor, downstream LIMIT/OFFSET, accurate consumed-entry trace and recursive cleanup. |
| P1C-2A — bounded access planning | Implemented and locally verified | Positive bounded-prefix evidence may select early scan; all other eligible queries retain streaming indexes. |
| P1C-2B — planner investigation | Locally verified investigation checkpoint | Repeated four-way measurements, A/A control and 26 additional regression tests; production engine/thresholds unchanged. |
| P1C-2C — controlled profiling | Locally verified profiling checkpoint | CPU/heap/GC instrumentation, balanced process trials and uncertainty reporting; no performance fix claimed. |
| Remaining P1 | Not started | No general optimizer/statistics, estimated EXPLAIN, indexed joins or tree visualizer. |
| P2 — transactions, WAL, MVCC | Not started | Snippet IndexedDB storage is not database persistence. Transaction commands are rejected. |
| P3 — advanced SQL | Not started | No subqueries, CTEs, set operations or windows. Fuzz/benchmark tooling is available for P0. |

## P1C-2C verified profiling checkpoint

- Verified clean local/remote P1C-2B and open PR #7 with both checks successful. Worked detached from the exact base until all gates/profiling completed, then created the dedicated branch. No subagents, engine/UI changes, dependencies, services or shared-skill edits.
- Added `profile:planner`, tested statistical/profile analysis helpers and runtime allocation-sampling verification. The smoke run completed timing, CPU and heap capture on 1k rows. Two initial tool/test TypeScript errors (GC entry annotation and test matrix shape) were corrected before final gates.
- `npm run verify`: skills/typecheck/lint, **722/722 unit tests in 16 files** (105.34s), build (3.11s), all passed. Focused profiling tests **14/14**. `npm run test:production`: **66/66**, zero skipped/flaky/unexpected; curated **100/100**; fuzz **5000/5000**, seed 355866; audit zero advisories. Valid completed gates were retained across the session interruption; unchanged source/tool hashes were checked.
- `npm run profile:planner` passed 18 timing and six diagnostic processes on identical 100k fixtures, using all six version orders, fixed heap/seed/CPU affinity, 30 warmup and 25 measured batches per workload/process. All 34,200 timed query results and source counts passed assertions. Two CPU/heap profiles per version capture 480 further query executions; profile windows check row counts plus complete boundary results. Engine/tool hashes remained unchanged.
- No-LIMIT median/p95 ms: P1C-1 **51.668/80.975**, P1C-2A **50.013/72.465**, P1C-2B **51.418/92.089**. Paired process-median ratios: A/C1 **0.962 [0.884,1.048]**, identical-code B/A **1.027 [0.962,1.098]**. No reproducible planner regression or justification to change thresholds; residual variance remains.
- All 450 no-LIMIT samples overlap GC (median 7.475/6.996/7.390 ms). Allocation sampling estimates 35.20–35.24 MiB/query across all six profiles. Common hotspots are qualification/source/projection, codec, row validation and GC; no new planner allocation hotspot. Timing/GC correlation is observational and historical causation remains unconfirmed.
- Full methodology, tails, CPU/GC caveats and integration recommendation: BENCHMARK.md. Evidence: `evidence/p1c2c-profiling.json`, `evidence/p1c2c-verification.json`; raw logs/profiles in `artifacts/p1c2c*`. Remote CI is separate and reported with the PR. Stop here: no merge/deploy/general optimizer/P2/P3.

## P1C-2B verified investigation checkpoint (historical)

- Verified the exact P1C-2A commit, remote branch and PR #6 ancestry/checks before branching. Added `benchmark:calibration` and 26 regression tests; all production engine/UI/storage/Worker code, dependencies and skill sources are unchanged. No subagents.
- Historical no-LIMIT 62.157 → 79.531 ms was not reproduced consistently. New P1C-1/P1C-2A/candidate medians: **49.139 / 45.355 / 54.934 ms**. P1C-2A and candidate have identical engine hashes; the A/A variation prevents a causal calibration claim. Keep the existing thresholds and accurate execution trace. Detailed medians/p95/variance and all samples are in BENCHMARK.md / `evidence/p1c2b-calibration.json`.
- Focused testing initially found two test-only assumptions about SQLite's unordered OR/LIMIT output. Adding explicit ORDER BY corrected these; the final new suite passed **26/26**. `npm run verify` then passed skills integrity/typecheck/lint, **708/708 units in 14 files** (90.09s), and build (3.25s).
- `npm run test:production`: **66/66** (78.84s), zero skipped/flaky/unexpected. `npm run curated`: **100/100**. `npm run fuzz`: **5000/5000**, seed 355866, zero mismatches. `npm audit --json`: zero advisories. The added distribution tests compare 144 SQL cases to scan/SQLite and repeat each auto decision three times, alongside the existing 1,000 seeded indexed-SQL comparisons.
- `npm run benchmark:calibration` completed 12 fresh sequential processes: exact P1C-1, exact P1C-2A, unchanged candidate, forced scan; 100k rows, three trials, 10 warmups/15 measured queries per workload/trial. All 1,800 measured queries passed full-result/access assertions. Completed artifacts survived session interruption and their engine/harness hashes were reverified, so this expensive run was reused. No production code changed after measurement. Scoped planner benchmarking replaces unrelated legacy point/join reruns.
- Logs/hashes: `artifacts/p1c2b-*`, `evidence/p1c2b-verification.json`. GitHub CI is separate from these local results and reported on the stacked PR. Stop after this investigation checkpoint; no merge/deploy, general optimizer or P2/P3. Recommended next work requires authorization: controlled profiling/reproducibility before broader planner rules.

## P1C-2A verified checkpoint (historical)

- One bounded-work decision after unchanged eligibility: for large non-unique equality LIMIT 1, choose scan only after a match is observed in at most eight initial values; otherwise retain streaming. No global selectivity estimate/full scan for planning. Trace explains decisions and separates prefix reads from executor rows.
- `npm run verify` passed skills/typecheck/lint, **682/682** units (24 new), build. Focused 165/165 preceded the last text case. Production **66/66**, curated **100/100**, fuzz **5000/5000** passed, zero final skips/flaky cases. All original streaming tests and 1,000 seeded SQL comparisons remain passing. One initial test-only union property type error was corrected before final gates.
- `npm run benchmark:planner` passed contemporaneous predecessor/planned/scan assertions. 100k duplicate LIMIT 1 median (P1C-1 / planned / forced scan): **0.497 / 0.252 / 0.228 ms**. All control scenarios and variability are retained in BENCHMARK.md / `evidence/p1c2a-verification.json`. Scoped planner benchmark executed; unrelated legacy benchmark modes were not rerun.
- Work alone; unchanged dependencies, SQL eligibility/parser/evaluator, cursor/storage/DML/Worker/UI. Branch targets P1C-1; preserve PRs #1–#5/main. No merge/deploy/P1C-2B/P2/P3. Remote CI is recorded separately with the PR.

## P1C-1 verified checkpoint (historical)

- Streams the existing exact cursor through original WHERE/downstream operators. LIMIT/OFFSET and DISTINCT control demand; blocking operators consume required input. Recursive cleanup prevents cursor leaks and unsafe operator reuse.
- Skills/typecheck/lint/build passed; **658/658** units (36 new), **66/66** production browser, **100/100** curated and **5000/5000** fuzz passed. Existing 1,000 seeded SQL comparisons remain active. No skipped/flaky final tests.
- `npm run benchmark:streaming` passed predecessor/current/scan assertions with two warmups/nine rotated samples. 100k duplicate LIMIT 1: **17.626 ms before / 0.257 ms streaming / 0.113 ms scan**. Validated entries fall from 10,000 eagerly collected references to one consumed entry.
- Samples, caveats and exact sources are recorded under `evidence/p1c1-*` and BENCHMARK.md. Work alone; no new service/dependency/skill, merge/deployment or P1C-2 work. New branch targets P1B-2B; PRs #1–#4/main preserved. Remote CI is reported separately on the PR.

## P1B-2B verified checkpoint (historical)

- `npm run verify`: skills integrity, typecheck, lint, **622/622** unit tests (60.03s), build passed. Includes **1,000** seeded auto/forced-scan/SQLite comparisons and physical B+tree execution proof.
- Production browser: **66 distinct passing cases** = 62 retained passes plus four corrected new cases (9.8s). Initial four failures were new-test `img` locators against the existing `group` role; no application change. Typecheck/lint passed again after the test-only correction. Valid expensive core/build/browser results were reused after interruption.
- `npm run curated`: **100/100**; `npm run fuzz`: **5000/5000**, seed 355866, zero mismatches.
- `npm run benchmark`: both asserted SQL harnesses completed. At 100k rows, unique equality **0.398 ms indexed / 179.092 ms scan** medians. Common-key LIMIT 1 **20.554 / 0.135 ms**; eager exact lookup is a documented limitation. Full samples/methodology: BENCHMARK.md and `evidence/p1b2b-*`.
- Local Git ancestry/remote heads verified: main and PR #1–#3 branches unchanged. New branch targets P1B-2A; no merge/deploy, subagents, new dependencies, shared-skills changes or P1C work. Remote CI is distinct from local gates and reported on the stacked PR.
- Next authorized-by-new-request work would be P1C: define a bounded logical/physical planning contract and estimated-vs-actual trace semantics before adding cost/index-range/join rules. This checkpoint stops at P1B-2B.

## Previous P1B-2A verified commands (historical)

| Command | Observed result |
| --- | --- |
| `npm run skills:verify` | Eight entrypoint hashes plus one license hash; one original Anthropic folder, seven legacy custom guides. |
| `npm run typecheck` | Passed, strict TypeScript. |
| `npm run lint` | Passed, zero warnings/errors. |
| `npm test` | 511/511 passed (443 existing + 68 P1B-2A); zero skipped. |
| `npm run build` | Passed; local fonts, Worker and SQLite WASM bundled. |
| `npm run test:production` | P1B-2A: 62/62 passed on the built app (1.3m); preserved from the pre-interruption run, no skips. |
| `npm run curated` | 100/100 explicit expected results matched VELA and SQLite. |
| `npm run fuzz` | 5,000/5,000 matched; seed 355866, 25 schemas, supported P0 syntax only. |
| `npm run benchmark` | P1B-2A: point/full scan 181.989 ms, aggregate 241.670 ms, nested-loop join 4245.250 ms medians; no indexed-SQL claim. |
| `npm audit --json` | Zero known advisory findings in the final locked tree. |
| `npx tsx tools/inspect-ui.ts` | No page overflow at 360/390/768/1100/1440; no collected page/console errors or warnings. |
| `npx tsx tools/browser-profile.ts` | Desktop/mobile production lab measurements saved; nonzero frame samples and no collected errors. |
| `git diff --check` | Passed before release commit. |

The final `npm run verify` ran skill integrity, typecheck, lint, all unit tests and build together after implementation and profiling-harness changes. Small reproducible evidence is checked into `evidence/`; full local logs and screenshots remain in `artifacts/`.

## Milestones and corrections

1. Created AGENTS.md, initialized git, implemented and committed the P0 engine/initial Worker playground. Original 203 tests and core gates passed.
2. Independent bounded testing found 18 semantic/validation regressions and 78 differential mismatches. Root fixed REAL affinity, comparison precedence, aliases, wildcard/ordinal validation, Unicode LIKE, boolean IS and SUBSTR bounds; committed those fixes.
3. Built and committed the responsive studio and actual iterator trace inspection. Completed browser verification and corrected twelve initial UI/accessibility rough edges, then additional export, graph and keyboard issues.
4. Read and copied the eight requested PuteraMY skills; verified their exact contents and committed the integration. Runtime catalog registration remains unverified. No new agents were used for this continuation.
5. Applied the skills to existing code: bounded LIKE, safe CSV export, typed comparison diffs, shared design tokens, keyboard tabs, larger plan graphs, dependency remediation, static headers and repeatable production QA.
6. Completed final local core/browser/differential checks, measured engine/browser performance and wrote the release documentation. At that milestone no production deployment or remote CI run had occurred; the later GitHub publication is recorded below.
7. Rechecked the user's updated official-source migration: only frontend-design changed among the original eight names. Verified its mirror against Anthropic, copied the complete two-file original folder including Apache-2.0 license, classified the other seven as legacy, and adapted local validation without modifying vendor files. Three negative tamper/missing-license probes passed. No shared-repository changes or extra skill installations occurred.

## Still unverified or unfinished

General optimizer/index access, P2/P3 behavior, six-lesson completeness, indexed performance targets, field Core Web Vitals, a sustained 60fps guarantee, manual screen-reader conformance, real-device/Safari/Firefox coverage, 500k browser stress performance, automatic skill catalog discovery and deployed-host headers remain unverified or absent. See REPORT.md for the full boundary and next ordered milestone.

## GitHub repository publication

- Connected the user-created public repository `PuteraMY/vela-database-studio` as origin and aligned the local branch name to main.
- Merged its initial README/ignore/license commit into the existing seven local commits, preserving the owner's MIT license and both histories. Resolved README/ignore overlaps without engine changes.
- Pushed merge commit `9b58b91366ffb189ac565805a69a3f497b5d6bb1` to origin/main successfully. The engine, tests, dependencies and CI configuration are unchanged from the verified P0 commit.
- GitHub Actions run [43174807797](https://github.com/PuteraMY/vela-database-studio/actions/runs/43174807797) completed successfully: npm ci, all core gates, 268 unit tests, 62 browser tests, curated 100/100, fuzz 5000/5000, zero known audit vulnerabilities and artifact upload. Evidence: `evidence/github-ci.json`.
- CI emitted nonblocking dependency/action-runtime deprecation and npm lifecycle-policy notices; these are recorded separately from the passing browser console checks. No production deployment was performed.

## P1A checkpoint (historical)

- Seven independent storage modules and their format/API documentation live in `src/engine/storage/`. A tree owns actual fixed-size byte pages; no Map substitutes for its ordered index.
- 127 new tests cover physical codecs, pager allocation/reuse, atomic failure handling, duplicates/composites/NULLs, all structural changes, reverse/range cursors, image validation and a table-snapshot adapter.
- Model tests run 25 reproducible capacity/seed combinations with 1,000 operations each, comparing complete ordered contents against an independent reference list after batches. The large case inserts and then deletes 100,000 entries, validates between batches and ends at one empty leaf.
- Final local `npm run verify`: skills integrity, typecheck, lint, 395 unit tests and build pass. Final unit duration: 44.03s. P0 curated 100/100 and fuzz 5000/5000 also pass. Logs: `artifacts/p1a-*.log`; compact evidence: `evidence/p1a-verification.json`.
- No existing SQL execution, parser, catalog, EXPLAIN, Worker, UI, runtime dependency or CI configuration file was changed. No subagents or new skill installations were used.
- Local code is ready for the requested feature-branch push and PR; publication and exact CI status are reported with that checkpoint. No merge or deployment is authorized.
- The P1A checkpoint stopped there. Its next task, subsequently authorized as P1B-1, was: introduce stable row identities and SQL-normalized keys, then maintain physical indexes atomically with catalog and DML changes before enabling query access paths.

## P1B-1 checkpoint (historical)

- Verified local/remote P1A branch head before branching; no edits to P1A storage algorithms, SELECT execution, parser, expression evaluator, Worker protocol, UI, dependencies or CI configuration.
- Added `src/engine/indexes.ts` and integrated candidate identities/indexes into `Database` publication. Explicit CREATE/DROP INDEX and INSERT/UPDATE/DELETE now maintain real B+trees; table deletion cleans them up. Logical restore rebuilds trees atomically with new identity lifetimes.
- Added 48 focused tests, including five reproducible seeds with 400 DML attempts each, independent exact-content/ID/order comparisons, twin-instance determinism, key/page limits, NULL/BOOLEAN/UNIQUE cases and failed-statement byte equality. All P0/P1A tests remain included.
- First focused run found five test timeouts from expensive byte-array equality, with no semantic mismatch; exact hex serialization fixed comparison overhead. Final boundary suite: 48/48, 5.98s. Final core gate: 443/443, 58.34s, typecheck/lint/skills/build pass.
- Next P1B-2 task is a read-only stable-ID resolver and exact-key access contract with differential tests before planner integration. No P1B-2, WAL/MVCC, merge, deployment, subagent or new skill installation is included.
- Final release checks: production 62/62; curated 100/100; fuzz 5000/5000 (seed 355866). Benchmark completed with unchanged source during measurement; hardware and actual values are in BENCHMARK.md. Compact source-hashed evidence: `evidence/p1b1-verification.json`. Full logs remain under `artifacts/p1b1-*`. The commit/PR and remote CI status are reported at the GitHub checkpoint, not inferred from local passes.

## P1B-2A checkpoint

- Verified exact local/remote base, P1A parent and open PR #2 ancestry before branching. No existing PR branch, dependency, P1A storage algorithm, SELECT/binding helper, Worker protocol or UI file changed.
- Internal table/index handles prevent stale lifetime/cross-owner reads. ID directories derive solely from P1B-1 IDs and publish atomically with rows/indexes. Exact search and lazy ordered scans use real B+trees; each returned entry resolves and checks its current row. Successful publications invalidate cursors; failed statements preserve read state.
- 58 new physical/read tests include 900 seeded DML/reference-read steps (seeds 7, 2026, 3735928559), full/range/exact content checks, invariant batches, malformed/stale references, cleanup and instrumentation preventing table-scan fallback. Ten additional SQL/SQLite tests explicitly distinguish physical NULL lookup from SQL predicates.
- Focused suite: 116/116 in 6.88s. Final `npm run verify`: skills/typecheck/lint, 511/511 tests across nine files in 64.56s, build in 3.06s. The benchmark harness's initial filename-overload type error was fixed by specifying UTF-8 before final verification; no test skips or semantic failures.
- Stop after P1B-2A. Next P1B-2B starting point: a single-table equality index operator with differential SQL binding, residual predicate and fallback tests. No SELECT index execution, optimizer, persistence, transaction commands, subagents or new skill installations are included.
- Resume on 2026-11-13: preserved the passing 511-test core log/build and 62-test production-browser log from 2026-11-12. Latest source/test/tool modification precedes both logs; no application/config changes followed. No expensive local suite was rerun.
- Pending checks completed: curated 100/100; fuzz 5000/5000 (seed 355866); internal 10k/100k read benchmarks and existing SQL benchmark. At 100k rows, exact lookup plus four-row resolution median 0.072104 ms and 40-row bounded traversal 0.115886 ms. Full methodology/hardware/limits: BENCHMARK.md.
- Compact source-hashed evidence: `evidence/p1b2a-verification.json`, `p1b2a-verify.log` and both benchmark JSON files. Full logs remain in `artifacts/p1b2a-*`. Publication/remote CI status is reported in the stacked PR after it actually executes, not inferred from local passes.

## Phase 2 premium UI, glass and interactive motion

- Created `feat/vela-phase2-premium-ui-motion` from the verified, unmerged Phase 1 commit `85b39297e2f026299529a61079d0910cac70d03b`; the Phase 2 draft PR targets `feat/vela-phase1-frontend-stabilization`.
- Added a future-labeled, non-operational AI Assistant panel; selected glass overlays with a solid fallback and off switch; pointer-driven parallax and lighting confined to that panel; reduced-motion and disable-effects controls; accessible keyboard focus/escape behavior; and responsive target sizing.
- Fixed the mobile font-loading CLS by setting stable 18 px caption heading and count line heights. Five alternating Chromium profile pairs show startup/workload CLS changing from 0.02195 to 0.00383 at 390 px.
- Final local gates passed: skills/typecheck/lint/build and 722 unit tests, 94 development browser tests, 94 production browser tests, 100 curated SQLite comparisons, 5,000 fuzz cases, and zero npm audit findings. No dependency manifests, lockfiles, SQL engine, or Worker code changed.
- Captured actual desktop/tablet/mobile, Assistant/glass, Results Grid, Inspector and command palette screenshots plus a WebM parallax recording under `evidence/phase2/`. Full measurement methods and results are in that folder's README.
- The approved mockup was not available in the repository or supplied links; established VELA teal styling was retained. Browser evidence is Chromium/Linux only; manual screen-reader, real-device, Safari/Firefox, and field Core Web Vitals remain outstanding. No Phase 3 integration, merge or deployment was performed.

## Phase 2B product design refinement

- Created `feat/vela-phase2b-design-refinement` from verified Phase 2 baseline `0549cd145934ec4e0789470d0df0e150b6ab2934`; PR #17 was verified merged to the integration branch after this feature baseline was selected. Phase 2B is stacked to the Phase 2 branch and does not merge either branch.
- Compared actual running-app captures with the owner-attached 1280×720 mockup and Phase 2 screenshots. Refined workspace chrome/column proportions, compact schema/results typography, and replaced the floating Assistant overlay with a docked Inspector/Assistant tab panel. The Assistant is explicitly unavailable until Phase 3 and contains no fake dialogue or inference.
- Refreshed glass only on the Assistant dock, including a solid fallback/toggle. Pointer motion affects its decorative light layer, not SQL/result content. Reduced-motion and touch alternatives remain in effect. Mobile has a dedicated Assistant destination and stable-width sticky Run control.
- Added dock keyboard/focus, glass fallback, reduced-motion, parallax content-stability, viewport-width and mobile Run geometry regressions. Phase 2 editor, SQL engine/Worker, results sorting/virtualization and plan semantics were preserved. No runtime dependencies, lockfiles, engine, or Worker changed.
- Evidence in `evidence/phase2b/`: before/after desktop, tablet, mobile, editor, results, Inspector, Assistant/glass, command palette, 1920 px capture, actual 1.2 MB WebM interaction recording, design audit, design QA, and ten final paired performance profiles. Desktop profile viewport CLS median was 0.00483 → 0.00515 (+0.00032); mobile was 0.00383 → 0.00281 (-0.00102) after stabilizing Run button width. The initial mobile regression was investigated and initial profiles retained under `performance/pre-fix/`.
- Local final gates: verify (skills integrity, strict TypeScript, ESLint, 722/722 unit, production build); development and production Playwright 96/96 each; curated SQL 100/100; fuzz 5,000/5,000 seed 355866; npm audit zero findings; benchmark correctness assertions passed. Performance target misses remain the previously documented primary-key scan <5 ms and join <1000 ms targets. No remote Phase 2B CI run had yet been observed at this checkpoint.
- Browser QA used Chromium/Linux; no manual screen-reader, physical-device, Safari/Firefox, or field Web Vitals check. No merge, deployment, or Phase 3 inference is included.

## Phase 2C final design refinement

- Created `feat/vela-phase2c-final-design` from exact Phase 2B commit `71aa1e8fb429c7e5ca4cf8185f6fb32ca047e711`. PR #18 remains an open draft targeting Phase 2; both VELA quality-gate runs and the Vercel preview status were rechecked green. The Phase 2C draft is stacked to the Phase 2B branch; no merge or deployment is included.
- Completed three evidence-driven browser refinement passes plus a supplementary mobile/performance review. Reduced workspace border weight; refined VELA token elevations, Manrope/JetBrains scale, schema selection, SQL/editor spacing and result density; added a truthful context-aware but unavailable Assistant; refined the Inspector graph/replay geometry; and separated the mobile result toolbar so its status and time do not collide. See `evidence/phase2c/design-audit.md` and `refinement-log.md`.
- Glass is limited to the Assistant and selected dialog/command surfaces, has an opaque fallback and user toggle, and does not affect data panels. Pointer-responsive parallax acts only on two Assistant decorative planes. Reduced motion and the user motion toggle are honored. The Assistant makes no inference and shows no fabricated content.
- Investigated mobile CLS attribution to CodeMirror first-layout inset/row pitch. Declared consistent 20px content and line geometry before mount and in the theme. A browser regression checks all row steps and CLS <0.005 after local fonts settle.
- `npm run verify`: skills integrity, TypeScript, ESLint, 722/722 unit tests and production build pass. Development and production Playwright both pass 98/98. `npm run curated` passes 100/100; `npm run fuzz` passes 5,000/5,000 (seed 355866); `npm audit --audit-level=low` finds zero vulnerabilities.
- Ten paired production browser profiles against Phase 2B show median desktop/mobile initial CLS 0.00515/0.00281 → 0.00468/0.00261 and p95 sampled frame intervals 16.7/16.7ms → 16.7/16.7ms. Median 100k query/render round trip 385.7/380.7ms → 378.5/362.5ms. Details, limits, and raw JSONs: `evidence/phase2c/performance/`.
- `npm run benchmark` correctness passes. Primary-key point-scan target (<5ms) and 100k×100 join target (<1000ms) remain unmet; these are existing engine limits, and Phase 2C modifies no engine/Worker code. No dependencies, manifests or lockfiles changed.
- Before/after screenshots, final screens at 360/390/768/1099/1100/1440/1920px, tablet Inspector/replay capture, glass/solid panels, Results Grid, command palette, and actual 5.8s Playwright motion recording are under `evidence/phase2c/`. No generated mockup is used as implementation evidence.
- Remaining sign-off limits: no reference mockup file was available in the repository, browser evidence is Chromium/Linux only, and physical device/manual screen-reader/Safari/Firefox/field Core Web Vitals checks remain outstanding. Local gates pass; remote Phase 2C CI waits for the new draft PR.

## Phase 3 intelligent Assistant

Implemented the optional loopback inference gateway, authenticated llama.cpp adapter, explicit context preview, streaming dock and isolated SQL review on Phase 2C commit `588cc4b3aa6bac696a6eb8eb3f61064674c49df4`. The implementation commit is `e5e6cb69468ec973af3a04e8692843e5b7eed16b`. There are no engine, existing worker, dependency, lockfile or deployment configuration changes. The local school dataset provided the live evaluation inputs. Remaining constraints include model grounding, Malay-language consistency and single-user-only access. [Operation](ASSISTANT.md) · [Verification](TESTING.md) · [Responses and visual evidence](evidence/phase3/README.md)
