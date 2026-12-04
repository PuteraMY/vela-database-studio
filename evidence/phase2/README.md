# VELA Phase 2 visual and performance evidence

All images and the WebM are captured from the built Phase 2 app in Chromium 158. The [Phase 1 desktop screenshot](../phase1/after/desktop.png) is the before reference; the images below show the completed Phase 2 UI.

## Browser screenshots

- [Desktop workspace](desktop-workspace.png)
- [Results Grid](results-grid.png)
- [Inspector execution plan](inspector.png)
- [Tablet workspace, 768 px](tablet-workspace.png)
- [Mobile workspace, 390 px](mobile-workspace.png)
- [Mobile Results Grid, 390 px](mobile-results.png)
- [Mobile workspace, 360 px](mobile-360-workspace.png)
- [AI Assistant panel with glass](assistant-glass-enabled.png)
- [AI Assistant panel with solid fallback](assistant-glass-disabled.png)
- [AI Assistant parallax and lighting](assistant-parallax.png)
- [Mobile AI Assistant panel](mobile-assistant.png)
- [Command palette](command-palette.png)
- [Short recording of pointer parallax and glass toggling](video/parallax-motion.webm)

The AI panel explicitly says its capabilities arrive in Phase 3. Its prompt control is disabled and no fake conversation, response, or inference is present. The owner-approved VELA mockup was not available in the repository or provided links; the existing teal identity remains the visual reference.

## Paired browser profiles

Five alternating-order pairs compared verified Phase 1 commit `85b39297e2f026299529a61079d0910cac70d03b` with Phase 2, using production previews, Chromium 158.0.8127.18, Linux x64, AMD EPYC 9V74, a two-core CPU quota, 8 GiB memory, and no CPU/network throttling. Each fresh page loaded the bundled fonts, ran the 100,000-row Worker/render workload, and sampled 60 virtual-grid scroll frames. The table reports the median of five runs for each viewport. Raw measurements are in [`performance/`](performance/).

| Metric | Phase 1, 1440 px | Phase 2, 1440 px | Phase 1, 390 px | Phase 2, 390 px |
| --- | ---: | ---: | ---: | ---: |
| Startup and workload CLS | 0.00768 | 0.00483 | 0.02195 | 0.00383 |
| 100k-row query round trip, ms | 373.2 | 365.3 | 369.7 | 377.6 |
| Frame interval p95, median per run, ms | 16.8 | 16.7 | 16.7 | 16.7 |
| Worst sampled frame interval across five runs, ms | 33.3 | 33.3 | 50.1 | 16.8 |
| Event Timing maximum, median per run, ms | 40 | 40 | 48 | 40 |
| Startup to app ready, ms | 374.4 | 307.8 | 230.8 | 247.3 |

The fixed 18 px caption heading and row-count line height reduces the repeated mobile CLS median by 82.6% (0.02195 to 0.00383). Query round trip stayed within the spread of the five unthrottled runs; its mobile median was 7.96 ms higher in Phase 2, so these observations do not support a speedup claim. The event metric is a lab maximum, not field INP. The frame sample is bounded test workload evidence, not a sustained 60 fps guarantee. All ten runs recorded zero browser errors.

The repository's 100,000-row SQL benchmark was also run on unchanged Phase 1 engine source. These single runs are not enough to attribute small timing differences to the UI branch.

| SQL workload | Phase 1 median, ms | Phase 2 median, ms | Existing target |
| --- | ---: | ---: | --- |
| Primary-key point predicate, full scan | 116.295 | 111.943 | <5 ms, not met in either run |
| Aggregate scan | 149.337 | 162.780 | <1000 ms, met in both runs |
| Materialize 100,000 rows | 256.195 | 263.039 | No timing target |
| Join 100,000 × 100 rows | 2576.764 | 2430.739 | <1000 ms, not met in either run |

Both existing timing-target misses remain visible; this frontend phase makes no SQL engine performance claim. The Phase 2 benchmark command also completed indexed equality comparisons at 1k, 10k and 100k rows with correct output cardinalities. Raw reports: [`sql-benchmark.json`](performance/sql-benchmark.json) and [`indexed-select-benchmark.json`](performance/indexed-select-benchmark.json).

## Limits

Only Chromium on the supplied Linux environment was measured. These are local lab results, without device/network throttling or field telemetry. Safari, Firefox, real touch devices, screen-reader conformance, and field Core Web Vitals remain unverified. No production deployment was made.
