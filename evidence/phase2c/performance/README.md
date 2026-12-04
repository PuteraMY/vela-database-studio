# Phase 2C performance comparison

Ten alternating production preview pairs compared the verified Phase 2B commit `71aa1e8fb429c7e5ca4cf8185f6fb32ca047e711` against the Phase 2C build. Each pair ran the same desktop (1440×960) and mobile (390×844) script: load local fonts, generate 100k rows, query them through the actual Worker, render the virtual result window, then script 60 scroll positions. Browser: Playwright Chromium 158. No CPU/network throttling was applied.

| Viewport / median | Phase 2B | Phase 2C | Change |
| --- | ---: | ---: | ---: |
| Desktop ready (ms) | 308.8 | 278.3 | −30.5 |
| Desktop Worker/query/render round trip (ms) | 385.7 | 378.5 | −7.2 |
| Desktop initial/workload CLS | 0.00515 | 0.00468 | −0.00046 |
| Desktop p95 sampled frame interval (ms) | 16.7 | 16.7 | 0.0 |
| Desktop maximum Event Timing interaction sample (ms) | 64 | 80 | +16 |
| Desktop transferred resource bytes | 325,937 | 329,978 | +4,041 |
| Mobile ready (ms) | 238.8 | 242.0 | +3.2 |
| Mobile Worker/query/render round trip (ms) | 380.7 | 362.5 | −18.2 |
| Mobile initial/workload CLS | 0.00281 | 0.00261 | −0.00020 |
| Mobile p95 sampled frame interval (ms) | 16.7 | 16.7 | 0.0 |
| Mobile maximum Event Timing interaction sample (ms) | 56 | 64 | +8 |
| Mobile transferred resource bytes | 311,829 | 315,870 | +4,041 |

The measured 100k-row query round trip did not regress across the 10-pair median; p95 frame intervals stayed at approximately one 60Hz frame. The measured mobile CLS is slightly lower than the Phase 2B baseline. LayoutShift source inspection found CodeMirror's initial content inset/row measurement; the 20px CSS line geometry is now declared before editor mount and after fonts settle. The new responsive test confirms a fixed 20px row pitch and CLS below 0.005.

The maximum Event Timing sample is a lab interaction proxy, **not field INP**. A single 60-frame scroll script does not prove sustained 60fps, and unthrottled local Chromium on a shared 2-vCPU / 8-GiB container does not model physical devices or production traffic. There were no recorded browser console/page errors or long tasks in the paired profiles.

## Repository SQL benchmark

`npm run benchmark` completed on the unchanged Phase 2B engine source hash (`e0c2a2…`; artifact records matching start/end hashes). Main suite results:

| Workload | Median / p95 | Existing target | Result |
| --- | ---: | ---: | --- |
| 100k primary-key point predicate without explicit index | 112.5 / 114.3ms | <5ms | Not met; full scan of 100k rows |
| 100k aggregate scan | 148.5 / 197.8ms | <1000ms | Met |
| 100k result materialization | 237.5 / 260.6ms | None | Correctness passed |
| 100k×100 join | 2480.1 / 2604.6ms | <1000ms | Not met |

The paired indexed equality suite passed its result assertions at 1k, 10k, and 100k rows. At 100k, indexed-vs-forced-scan wall medians were 0.361 vs 142.829ms (existing unique key), 0.335 vs 130.317ms (missing unique key), 0.384 vs 131.471ms (four duplicate matches), and 51.558 vs 155.330ms (10% matches). For a 10%-match key with `LIMIT 1`, automatic access was 0.0569ms vs a 0.0389ms scan; this documented workload does not benefit from the existing selector. Phase 2C changes no engine policy or code.

Raw run artifacts are stored as `baseline-1.json`–`baseline-10.json` and `phase2c-1.json`–`phase2c-10.json`. The repository benchmark JSON remains in ignored `artifacts/benchmark*.json`; its summary above is tracked here to avoid committing generated full datasets.
