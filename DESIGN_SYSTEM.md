# VELA design system

The existing visual language is retained. This is a database instrument panel, with dense information and visible engine activity; it is not a marketing page or a new design direction.

The refreshed original Anthropic frontend-design skill was reviewed against this brief. Its instruction to honor the client's explicit direction applies: VELA keeps the required dark/teal palette, uppercase micro-labels, mono data and thin rules. The schema → SQL → results → execution flow is the subject-specific organizing idea. Screenshot critique focuses on readable hierarchy, controlled density and meaningful states rather than adding decorative effects or a marketing hero.

## Foundations

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#090C12` | Workspace background |
| `--panel` | `#0F1520` | Editor/results surfaces |
| `--raised` | `#161E2D` | Elevated interactions and selected rows |
| `--border` | `#222C3D` | Thin dividers and boundaries |
| `--text` | `#E8EDF5` | Main text |
| `--muted` | `#8795AB` | Supporting labels |
| `--primary` | `#2EE6C5` | Run action, focus, active state |
| `--blue` | `#5B9DFF` | Data flow and scan operators |
| `--amber` | `#FFB547` | Keys, differences, tier availability |
| `--error` | `#FF5C7A` | Errors |
| `--space-unit` | `8px` | Base layout rhythm; micro typography uses optical exceptions |
| `--radius-control` | `3px` | Controls; panels stay at or below 4px |
| `--focus-ring` | `2px solid var(--primary)` | Visible keyboard focus |
| `--motion-feedback` | `200ms` | Interaction feedback |
| `--motion-explain` | `600ms` | Explanatory animation |
| `--ease-out` | `cubic-bezier(.16,1,.3,1)` | New purposeful transitions |

Manrope is used for UI; JetBrains Mono for SQL, values, counts and timings. Font assets are bundled locally, Latin subset only. Numeric displays use tabular figures. SVG icons are handwritten; graphs use actual engine traces. Existing fixed surface shades are optical variants, not competing copies of the primary color tokens.

## Components and states

- `Dialog`: native modal focus isolation, explicit initial focus, Escape close, return focus to trigger. Keep dialogs on one primary task.
- `Results`: loading, empty, error, message, result and comparison states. A difference table shows statement/row/column coordinates and both values, bounded to 20 differences. Table values are escaped React text.
- Virtual spacer rows reserve scroll height but remain visually hidden; they must not paint moving empty data surfaces or contribute spurious large layout shifts. Visible result rows remain rendered and accessible.
- `Inspector`: automatically activated ARIA tabs support arrows/Home/End. More than two scan nodes expand the graph's scrollable canvas instead of clipping nodes.
- `Schema`: table disclosure, typed columns, real row counts and index definitions. Preview actions maintain AA contrast.
- `Editor`: CodeMirror syntax colors, line numbers, real execution diagnostics, schema completions, accessible scroll region and teal focus indicator.

Results and inspector tabs use the same `navigateTabs` helper. Controls retain custom CSS; no component library or chart dependency was introduced.

## Responsive adoption

At 1100px and above: schema on the left, editor/results in the center, inspector right. At 768–1099px: schema drawer and inspector below results. Below 768px: one panel at a time, five bottom tabs, fixed run action, 44px controls, horizontally scrollable results with a sticky first data column. Swiping panel backgrounds changes panels; editing and table horizontal scrolling keep their native behavior.

Use the actual screens at 360/768/1100/1440, not only CSS inspection. Automated axe checks cover initial desktop/mobile layouts. Keyboard, touch-target geometry, reduced-motion and no-page-overflow tests complement the audit. This does not claim complete assistive-technology certification.

All CSS animation/transition is disabled under `prefers-reduced-motion: reduce`. Plan replay is a recorded explanation, explicitly labeled as such; it is not a claim of a suspended live query.

## Migration policy

Adopt semantic tokens when touching a component, preserving established visual hierarchy and behavior. Avoid large styling rewrites merely to replace every optical shade. A new state requires loading/error/empty behavior, keyboard interaction and a real viewport check. Final screenshots and command evidence are linked from TESTING.md.

## Phase 2B refinement

The 2026-12-04 owner-approved mockup review led to a compact three-column studio shell: schema tree, SQL editor/results stack, and a docked side panel. The Inspector and future Assistant share an ARIA tablist. Dock switching supports arrows, Home and End; the narrow-screen bottom navigation has a dedicated Assistant destination. SQL editor and grid surfaces stay opaque.

The Assistant pane describes its Phase 3 status without simulated output or a disabled prompt control. The owner-approved glass exception is limited to this pane and existing contextual/floating surfaces. It has visible translucent tint, blur, a fine lit edge, solid fallback and user toggle. Pointer effects update only a decorative lighting layer, ease back to rest and are disabled under reduced motion or the user setting. No continuous motion is used.

At desktop widths, the schema column is 248–270px and the dock is 326–360px; the center remains fluid. Tablet keeps the schema drawer and puts Inspector/Assistant beneath results. Mobile shows one workspace pane at a time, adds Assistant to bottom navigation, and keeps the sticky Run action. Dense table and schema type were increased slightly while retaining compact data density. Mobile caption line heights remain fixed at 18px to preserve Phase 2 CLS work.

## Phase 2C refinement

The Phase 2C layer refines the established VELA palette instead of introducing a second brand. Current browser tokens in `src/phase2c.css` are `--bg: #080e13`, `--panel: #101922`, `--raised: #17232e`, `--surface-low: #0b131a`, `--surface-high: #131f29`, teal `--primary: #40dfc0`, and low-contrast `--edge-soft` / `--edge-light` separators. Panel shadow uses one ambient shadow and one inner edge. Corner radii remain 3–4px; the main work area is distinguished by surface value and spacing, not repeated high-contrast borders.

The Assistant glass state layers a tinted translucent surface, 24px backdrop blur, a subtle edge highlight, and two decorative depth planes. Its solid fallback removes backdrop filtering and returns to an opaque panel. The command palette and native dialog use a restrained frosted surface. SQL editor, results grid, schema tree, and Inspector graph remain opaque. Glass and motion controls are separate settings.

Typography keeps locally bundled Manrope and JetBrains Mono. Body copy and data labels use 11–14px sizes, with 9–10px reserved for true metadata; SQL uses 14px on desktop and 13px on mobile. Data values remain tabular and the editor retains CodeMirror syntax and keymaps.

At mobile widths, Results Grid tabs and export controls form separate rows; status and execution time remain distinct. Header sort controls and visible export actions meet the 44px touch target minimum. Tablet pages stack the editor, results, and Inspector in reading order; mobile shows one panel at a time and keeps the Run action fixed in the workspace bar.

The Phase 2C review log links actual browser screenshots for desktop, tablet, mobile, editor, grid, Inspector, Assistant glass/solid comparison and command palette. Motion evidence is a short Playwright browser recording. These are implemented product screenshots, not generated mockups; see `evidence/phase2c/README.md`.
