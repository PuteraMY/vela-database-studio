# Phase 1 frontend verification

The reference is `31d113ea1fc021b254df846e8ca1cf656cad29fb`. Both builds use its locked dependencies. Each screenshot pair repeats the same actions on a fresh production-preview page in local Chromium 156 with reduced motion and loaded fonts.

| Viewport | Interaction | Before | After |
| --- | --- | --- | --- |
| Desktop, 1440 × 960 | Select the first SELECT in a three-statement batch. The recorded plan now includes its sort and limit. | [Desktop](before/desktop.png) | [Desktop](after/desktop.png) |
| Tablet, 768 × 900 | Open the schema drawer and search for `  PENDAFTARAN  `. The matching disclosure and count are visible. | [Tablet](before/tablet.png) | [Tablet](after/tablet.png) |
| Mobile, 360 × 800 | Select the middle CREATE TABLE result. The statement picker remains available. | [Mobile](before/mobile.png) | [Mobile](after/mobile.png) |

## Performance measurements

Linux x64, AMD EPYC 9V74, two-core CPU quota, 8 GiB memory limit, Node 24.22.3. The browser harness used Playwright Chromium 158.0.8127.18 on the two production builds. It measured one unthrottled run per viewport with a 100,000-row query and 60 scripted scroll steps.

| Browser metric | Desktop before | Desktop after | Mobile before | Mobile after |
| --- | ---: | ---: | ---: | ---: |
| Query round trip, ms | 420.1 | 387.7 | 358.3 | 362.4 |
| Frame interval p95, ms | 16.8 | 16.8 | 16.7 | 16.7 |
| Scripted workload CLS | 0.0041 | 0.0077 | 0.0061 | 0.0219 |
| DOM rows at the end of scrolling | 13 | 15 | 17 | 19 |

The mobile round trip and CLS increased in these samples. One observation per configuration on shared hardware cannot establish a speedup or a regression rate. The 100k-row browser test separately verifies a bounded DOM, final row visibility and a layout shift score below 0.1. [Baseline browser profile](before/browser-profile.json) · [Branch browser profile](after/browser-profile.json)

| SQL workload, 100k-row fixture | Baseline median, ms | Branch median, ms | Harness target, ms |
| --- | ---: | ---: | ---: |
| Primary-key point predicate, full scan | 112.026 | 116.295 | <5 |
| Aggregate scan | 143.326 | 149.337 | <1000 |
| Materialize all rows | 245.018 | 256.195 | — |
| Two-table join, 100k × 100 | 2432.331 | 2576.764 | <1000 |

The full-scan point predicate and join missed their existing targets in both builds. The benchmark validates result correctness independently of those timing targets. The source tree for the engine is identical across both runs. These timings include parsing through materialization and exclude browser rendering.

Both checkouts ran `npm run benchmark`, including the paired indexed/forced-scan workloads at 1k, 10k and 100k rows. The branch also completed the repository's internal index-read, streaming, planner, 12-process calibration and full P1C-2C CPU/GC profiling comparisons. Those last protocols use the historical revisions pinned by their respective harnesses. The full profiler completed 18 timing and six diagnostic processes. [Baseline measurements](before/benchmarks.txt) · [Branch and historical comparisons](after/benchmarks.txt)

## Security gate and repeated measurements

The 7.1.2 cross-spawn update affects ESLint's development dependency. A clean install and full npm audit returned zero findings. Every file in the rebuilt production output matched the accepted `0a99032` build byte for byte.

Five paired runs of `tools/browser-profile.ts` compared the integration and patched builds on the same machine and browser. Each run used a fresh page per viewport. The order of the two builds alternated between pairs. The table gives the median of the five observations, including the median of the per-run frame p95 values.

| Metric | Desktop integration | Desktop patched | Mobile integration | Mobile patched |
| --- | ---: | ---: | ---: | ---: |
| 100k-row query round trip, ms | 373.4 | 355.2 | 388.7 | 367.8 |
| Frame interval p95, ms | 16.7 | 16.8 | 16.8 | 16.7 |
| Startup CLS | 0.00411 | 0.00768 | 0.00611 | 0.02195 |
| Full workload CLS | 0.00411 | 0.00768 | 0.00611 | 0.02195 |

On mobile, the higher CLS was already present before the first user input. A separate 390 × 844 startup probe held the two bundled font families and released them in either order. Loading Manrope grew the Phase 1 caption heading from 15 to 18 px, the caption from 34 to 37 px and moved the editor's top from y=206 to y=209. JetBrains Mono alone left the Phase 1 caption height at 34 px. The older integration caption grew from 27 to 29 px after both fonts loaded.

Ten additional startup traces alternated an unmodified control with a browser-only 18 px line height on the caption heading and count. Chromium attributed editor movement to all five control runs and none of the five fixed-line-height runs. Median startup CLS fell from 0.02195 to 0.00570 while the final caption height stayed at 37 px. Other shift entries included the query controls and CodeMirror gutter. The shipped stylesheet retains the accepted Phase 1 styling. These are local lab observations. [Individual runs and font-load geometry](security-gate-performance.json)

The repository scan/join and indexed SQL benchmarks passed all result assertions after the clean install. The full-scan point predicate (117.264 ms median) and 100k × 100 join (2515.350 ms median) still exceed their historical timing targets.
