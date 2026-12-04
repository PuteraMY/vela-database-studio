# Phase 2B design QA

## Visual comparison

The attached owner-approved 1280×720 workspace mockup was available and reviewed. It establishes the schema / editor-and-results / right-side-tools hierarchy. Before and after references are actual Chromium captures at `before/desktop.png` and `after/desktop-workspace.png`; area and responsive captures are indexed in `README.md`.

| Audit area | Baseline finding | Resolution and evidence |
| --- | --- | --- |
| Composition | Extra-wide gutters and tall stacked bars weakened workspace density. | Refined chrome and column proportions; [`after/desktop-workspace.png`](after/desktop-workspace.png). |
| Assistant | Floating presentation obscured work and appeared disconnected. | Shared right dock with Inspector/Assistant tabs; no essential control overlap; [`after/desktop-assistant-glass.png`](after/desktop-assistant-glass.png). |
| AI honesty | Disabled composer risked implying an operational service. | Removed it; explicit unavailable / Phase 3 state, no generated conversation or simulated response. |
| Data readability | Schema/result typography was small in the supplied reference comparison. | Slightly increased dense tree/grid typography while preserving mono data and virtualization; [`after/results-grid.png`](after/results-grid.png). |
| Glass | Glass and solid surfaces were hard to distinguish; parallax moved important content. | Limited translucent blur, edge highlight and lighting to the dock; CSS decorative light only. Solid toggle fallback shown at [`after/assistant-solid.png`](after/assistant-solid.png). |
| Small screens | Floating Assistant did not fit mobile navigation. | Dedicated bottom-nav destination and fixed Run action; captures at [`after/mobile-360.png`](after/mobile-360.png) and [`after/mobile-390.png`](after/mobile-390.png). |
| Inspector | Plan details needed to remain tied to actual engine output. | Existing engine-derived plan retained; [`after/inspector-plan.png`](after/inspector-plan.png). |

## Automated checks

- Both Playwright suites: 96/96; seven viewport widths include 360, 390, 768, 1099, 1100, 1440 and 1920 px.
- Axe WCAG 2.1 A/AA scan passed on base desktop/mobile workspace and Assistant panel.
- Keyboard focus and arrow-key switching between dock tabs; reduced-motion mode; glass-off fallback; editor/results geometry stable during Assistant parallax are automated regressions.
- All existing engine, worker, results virtualization/sorting, and replay behavior remain covered by the pre-existing tests; no engine or worker source was changed.

## Performance and known limits

Five paired, alternating production profiles show mobile median CLS improving from 0.00383 to 0.00281 after stabilizing the Run button width. Desktop median CLS changed from 0.00483 to 0.00515; this small increase is not hidden and remains a recheck item. Frame p95 median remained 16.8 ms mobile and changed 16.8 to 16.7 ms desktop. See [profile method and per-run evidence](README.md#paired-browser-profiles).

Automated axe checks do not substitute for manual screen-reader review. Only Chromium on the supplied Linux environment was exercised; field Core Web Vitals and physical iOS/Android, Safari and Firefox remain unverified. Final visual acceptance is the project owner's decision; no self-awarded 10/10 score is claimed.
