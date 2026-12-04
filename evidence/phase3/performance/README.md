# Paired studio performance

Five alternating pairs of production builds ran the repository browser profiler, on the Phase 2C base `588cc4b` and Phase 3 implementation `e5e6cb6`. Each Chromium process opened desktop and phone viewports, generated a synthetic 100,000-row dataset, ran the worker query and scrolled the virtualized grid through 60 positions. Numbers below are medians across five runs in each configuration. The interaction column is the median of the maximum observed browser Event Timing duration per run.

| Build | Width | Startup CLS | Query and render (ms) | Frame interval p95 (ms) | Interaction (ms) | Encoded resource bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| baseline | 1440 | 0.00468 | 409.9 | 16.8 | 80 | 329974 |
| baseline | 390 | 0.00261 | 373.4 | 16.8 | 64 | 315866 |
| candidate | 1440 | 0.00468 | 384.0 | 16.8 | 72 | 333564 |
| candidate | 390 | 0.00261 | 361.0 | 16.8 | 72 | 319456 |

These are local, unthrottled Chromium measurements on a shared AMD EPYC 9V74 host with a two-CPU quota. The core SQL workload ran with the Assistant closed. Device keyboard behavior and field responsiveness require device testing. The raw profiles include observed long tasks, frame samples and errors.

## Engine benchmark

`npm run benchmark` completed both the 100k fixture and paired indexed-equality runs, including result assertions. The harness recorded the same engine source hash before and after. Existing engine targets for point scans and the two-table join remain unmet.

| Query | Wall median (ms) | Wall p95 (ms) | Historical target |
| --- | ---: | ---: | --- |
| Primary-key point predicate | 126.3 | 218.7 | Missed |
| Aggregate scan | 158.5 | 163.3 | Met |
| 100k result materialization | 295.2 | 318.9 | No target |
| 100k × 100 two-table join | 2438.1 | 2692.8 | Missed |

[Raw engine measurements](engine.json) · [Paired indexed SELECT assertions and timings](indexed-select.json)
