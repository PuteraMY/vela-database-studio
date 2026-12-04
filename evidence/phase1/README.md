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
