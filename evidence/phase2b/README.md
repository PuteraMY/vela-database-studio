# Phase 2B visual and performance evidence

All `before/` and `after/` PNG files are browser captures of the running application, not generated mockups. The `before/desktop.png`, `before/tablet.png`, and `before/mobile.png` were recorded from the Phase 2 baseline before implementation. The final set was captured from the production build preview after the last UI and layout-shift fixes. Chromium 158 on the supplied Linux environment was used.

## Screenshots

- Desktop workspace and mockup comparison: [`before/desktop.png`](before/desktop.png) → [`after/desktop-workspace.png`](after/desktop-workspace.png)
- SQL editor: [`after/sql-editor.png`](after/sql-editor.png)
- Results grid: [`after/results-grid.png`](after/results-grid.png)
- Inspector execution plan: [`after/inspector-plan.png`](after/inspector-plan.png)
- Assistant panel on desktop: [`after/desktop-assistant-glass.png`](after/desktop-assistant-glass.png)
- Assistant glass enabled / solid fallback: [`after/assistant-glass.png`](after/assistant-glass.png) / [`after/assistant-solid.png`](after/assistant-solid.png)
- Command palette: [`after/command-palette.png`](after/command-palette.png)
- Tablet 768 px and 1099 px: [`after/tablet-768.png`](after/tablet-768.png), [`after/tablet-1099.png`](after/tablet-1099.png)
- Mobile 360 px and 390 px, including Assistant: [`after/mobile-360.png`](after/mobile-360.png), [`after/mobile-390.png`](after/mobile-390.png), [`after/mobile-assistant-390.png`](after/mobile-assistant-390.png)
- Wide desktop 1920 px: [`after/wide-1920.png`](after/wide-1920.png)
- Actual browser motion recording: [`after/video/parallax-motion.webm`](after/video/parallax-motion.webm)

The recording shows two pointer-driven lighting layers inside the Assistant dock, glass enable/disable, and switching back to Inspector. The editor, results, and controls remain stationary. Parallax affects only decorative gradients at different interpolated depths; it deliberately does not rotate or translate readable content.

## Paired browser profiles

Five alternating production-preview runs were collected for the Phase 2 baseline and Phase 2B using the same local Chromium host, 1440×960 desktop / 390×844 mobile viewports, no CPU or network throttling, a generated 100k-row Worker query, and 60 scripted virtual-grid scroll frames. Each JSON file contains both viewport samples. Runs recorded no page errors, console errors/warnings, or failed browser profile assertions.

| Viewport / median across 5 runs | Phase 2 baseline | Phase 2B | Change |
| --- | ---: | ---: | ---: |
| Mobile CLS | 0.00383 | 0.00281 | -0.00102 (-26.6%) |
| Desktop CLS | 0.00483 | 0.00515 | +0.00032 (+6.6%) |
| Mobile query + render round trip | 357.79 ms | 360.21 ms | +2.42 ms (+0.7%) |
| Desktop query + render round trip | 383.85 ms | 365.65 ms | -18.20 ms (-4.7%) |
| Mobile sampled frame interval p95 | 16.8 ms | 16.8 ms | no median change |
| Desktop sampled frame interval p95 | 16.8 ms | 16.7 ms | -0.1 ms |

Round-trip variation is expected in these unthrottled lab runs; small differences are not presented as statistically significant performance gains. Desktop CLS has a small increase that should be rechecked on target devices. The first Phase 2B profile round showed mobile CLS 0.00563; event-source investigation identified a variable-width Run button changing with execution state among the new workspace-action shifts. The button was given a stable 128 px mobile width and the paired five-run set was repeated. The measured mobile median is now below the Phase 2 baseline. The initial and final profile sets are preserved under `performance/pre-fix/` and `performance/` respectively.

CLS is the browser's maximum session-window lab value during this scripted startup/workload. It is not field Core Web Vitals. Frame p95 is based on a short interval sample during query/render and scripted scrolling, not a sustained 60 fps guarantee. Interaction timings are lab Event Timing samples, not field INP. The retained profile evidence files are `performance/baseline-1.json` through `baseline-5.json` and `performance/phase2b-1.json` through `phase2b-5.json`.

## Reproduction and verification boundary

`npm run test:e2e -- --workers=1` and `npm run test:production -- --workers=1` passed 96/96 each. `npm run verify`, `npm run curated`, `npm run fuzz`, and `npm audit --audit-level=low` passed; exact results are recorded in the PR and `TESTING.md`. No physical-device, Safari/Firefox, manual screen-reader, field telemetry, merge, or deployment claim is made.
