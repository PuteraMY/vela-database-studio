# Phase 2C evidence

## Before

- [Desktop workspace](before/desktop.png)
- [Tablet workspace](before/tablet.png)
- [Mobile workspace](before/mobile.png)
- [Assistant dock](before/assistant.png)

## After

- [Desktop workspace, 1440px](after/desktop-1440.png)
- [Tablet workspace, 768px](after/workspace-768.png)
- [Tablet Inspector after scrolling to the final operator and replay controls](after/tablet-inspector-replay.png)
- [Tablet workspace, 1099px](after/workspace-1099.png)
- [Breakpoint workspace, 1100px](after/workspace-1100.png)
- [Wide workspace, 1920px](after/workspace-1920.png)
- [Mobile workspace, 360px](after/mobile-360.png)
- [Mobile workspace, 390px](after/mobile-390.png)
- [Mobile results grid](after/mobile-results-390.png)
- [Editor](after/editor.png), [results grid](after/results.png), and [Inspector](after/inspector.png)
- [Assistant glass](after/assistant-panel-glass.png) and [solid fallback](after/assistant-panel-solid.png)
- [Command palette](after/command-palette.png)
- [Parallax, glass toggle, and dock interaction recording (5.56s)](after/video/parallax-glass-dock.webm)

The browser capture script is `tools/capture-phase2c.ts`. Screenshots and the video are actual Chromium recordings of the running product. Nothing in this evidence folder is a generated mockup.

## Review and performance

- [Design audit and evidence-based review rubric](design-audit.md)
- [Three rendered passes and supplementary mobile fix](refinement-log.md)
- [Ten paired production browser profiles against the Phase 2B commit](performance/)
- Measurements: Chromium 158, unthrottled local production previews, ten alternating baseline/Phase 2C pairs. Each run profiles one 1440px desktop and one 390px mobile flow with the same 100k-row SQL/virtualized-scroll workload. See `TESTING.md` for the median and limits.
