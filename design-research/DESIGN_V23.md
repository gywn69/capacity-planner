# Capacity Planner V2.3 Design System Specification

**Status:** Synthesized Research Specification (Pending Variant Selection Before Global Migration)  
**Scope:** Original design system synthesized for Capacity Planner from the 9-reference benchmark (`EXTRACTED_DESIGN_TOKENS.json`), 3-font typography test (`TYPOGRAPHY_BENCHMARK.md`), and 3-variant Operations evaluation (`DESIGN_SYNTHESIS.md`).  
**Non-Negotiable Invariants:** Preserves all 6 routes (`/`, `/forecast`, `/geology`, `/metocean`, `/decisions`, `/evidence`), frozen Phase 6 engine (`engine/`, `ENGINE_SHA256.json`), exact 20-key input schema, `SYNTHETIC_SANDBOX` labeling, `Actual decision: HOLD`, and `Actual HSSE: unknown`.

---

## 1. Design Identity & Dials

- **Identity:** North Sea Daylight Engineering Workstation. High-clarity daytime operational surface built around decision-critical timing, marginal training support boundaries, and transparent uncertainty ranges.
- **Swap-Test Differentiator:** Asymmetric analytical timeline paired with an active metocean/flow envelope inspector, `0–4 h` alert window shading, circle-vs-diamond physical event markers, and non-negotiable `HOLD` governance chrome.
- **Dials:** `ENERGY 2` (structured technical contrast) · `RHYTHM 3` (asymmetric 8/4 analytical/inspector split + compact tables) · `MOTION 1` (120–150ms hover/focus transitions only; `animation: false` on static data plots; `prefers-reduced-motion` respected).

---

## 2. Color & Surface Tokens (CSS Custom Properties)

```css
:root {
  color-scheme: light;

  /* Canvas & Opaque Data Surfaces */
  --canvas: #ECF1F5;              /* Drafting slate-light ground (or #FAFAFA in Precision mode) */
  --surface: #FFFFFF;             /* Primary chart, table, and card surface (100% opaque) */
  --surface-head: #F5F8FB;        /* Structured panel header & table thead band */
  --surface-subtle: #F7FAFC;      /* Nested inset surface */
  --glass-header: rgba(255, 255, 255, 0.86); /* Optional sticky top bar only (max 1 element) */

  /* Borders & Controls */
  --line: #CBD7E3;                /* Hairline structural panel & table divider */
  --line-strong: #9FB2C4;         /* Card header & secondary button border */
  --control-line: #687E94;        /* Form input, select, & focusable control border (>=3:1 vs #FFFFFF) */

  /* Ink (All text pairs >= 4.5:1 on #FFFFFF and #F5F8FB) */
  --ink: #13263A;                 /* Primary headings, values, table strong cells */
  --ink-secondary: #3E5469;       /* Subtitles, table headers, captions */
  --ink-muted: #52677B;           /* Metadata labels, axis names, footnotes */

  /* Domain & Brand Roles (Max 3 cores + 1 accent per R-29) */
  --brand: #086E80;               /* North Sea Teal: primary CTA & active navigation */
  --brand-hover: #065B6B;
  --brand-soft: #E3F1F3;
  --brand-line: #B5DCE2;
  --physics: #08788A;             /* Time to full (no transfer) marker & series */
  --discharge: #94600B;           /* First simulated discharge marker & series */
  --pure-ml: #6250AE;             /* Research-only Pure ML series (Forecast Lab) */
  --hybrid: #94600B;              /* Research-only Hybrid series */

  /* Semantic Governance States */
  --danger: #A12A35;              /* HOLD badge, 4 h alert active, validation errors */
  --danger-soft: #FCEAEC;
  --danger-line: #E7B6BC;
  --warning: #855108;             /* Synthetic sandbox tag, OOD fallback, stale draft */
  --warning-soft: #FFF3DA;
  --warning-line: #E9C98E;
  --success: #176849;             /* Negative proxy delta reduction & verified checksums only */
  --focus: #185ED0;               /* 2px :focus-visible ring */

  /* Shape & Elevation */
  --radius-panel: 8px;            /* Architectural workstation panel radius */
  --radius-control: 6px;          /* Buttons, inputs, table container */
  --radius-badge: 4px;            /* Compact status badges */
  --shadow-panel: none;           /* Flat hairline separation on main canvas */
  --shadow-overlay: 0 12px 32px rgba(19, 38, 58, 0.14); /* Modals & slide-over drawers only */
}
```

### Material & Glass Restraint (ANTISLOP R-10 + Apple HIG)
- **Glass Dose Cap:** Maximum `1` blurred element (`header` sticky utility bar with `backdrop-filter: blur(16px)` and solid `#FFFFFF` `@supports` / `prefers-reduced-transparency` fallback), or `0` blurred elements (pure matte workstation).
- **Strictly Opaque:** All ECharts canvases, data tables, form inputs, modals, and critical `HOLD` / `4 h alert` banners remain `100%` opaque `#FFFFFF` or tinted semantic fills.

---

## 3. Typography System

Derived directly from `TYPOGRAPHY_BENCHMARK.md` and Vercel Geist's Label-vs-Copy separation:

- **Primary UI & Data Sans:** `"IBM Plex Sans", system-ui, sans-serif` (weights `400`, `500`, `600`, `700`) for `0%` table wrapping at narrow widths and crisp `l / I / 1 / O / 0` disambiguation.
- **Technical Monospace:** `"IBM Plex Mono", ui-monospace, monospace` (`400`, `500`, `600`) strictly for SHA-256 checksums, `run_id`, 20-key engine tokens (`wind_slope`, `wave_limit`), and well IDs.

| Role | Size / Line-Height | Weight | Tracking | Numeric Mode | Usage |
|---|---|---|---|---|---|
| `page-title` | `24px / 1.15` (`22px` dense) | `700` | `-0.02em` | Normal | Route H1 (`Operations`, `AI Forecast Lab`) |
| `section-title` | `15px / 1.3` | `600` | `-0.01em` | Normal | Panel headers (`Event comparison timeline`) |
| `kpi-metric` | `24px–28px / 1.15` | `600` | `-0.02em` | `tabular-nums` | `0.95 h`, `8.50 h`, `20.39 h` |
| `body` | `13.5px–14px / 1.5` | `400` | `0` | Normal | Risk descriptions, definitions, modal copy |
| `label` | `12px / 1.25` | `600` | `0` | `tabular-nums` | Form labels, table headers, KPI titles |
| `table-cell` | `12.5px–13px / 1.4` | `400` / `600` | `0` | `tabular-nums` | Option rows, signed deltas, residual bounds |
| `caption` / `footnote` | `11.5px–12px / 1.45` | `400` | `0` | `tabular-nums` | Source footnotes, constraints, range hints |

---

## 4. Layout, Navigation & Responsive Matrix

| Breakpoint | Navigation | Operations Composition | Touch & Overflow Guardrails |
|---|---|---|---|
| **Desktop Wide (`1440x900`)** | Sticky `50px` top bar + `68px` compact workstation rail (or `204px` expanded rail if chosen) | Risk strip -> `8/4` split (`Timeline + Policy Callout + 4-Option Table` left; `2x2 Telemetry + Active Envelope Inspector` right) | `0 px` horizontal overflow; primary timeline + KPIs + guarded pick visible above `900 px` fold |
| **Laptop (`1280x800`)** | Sticky `50px` top bar + `68px` compact rail | Same `8/4` split (`minmax(0, 8fr) minmax(300px, 4fr)`) | Entire 4-lane timeline (`451–675 px`) and `2x2` telemetry visible inside `800 px` |
| **Tablet (`768x1024`)** | Hamburger `Menu` drawer (`40–44px` hit target) | Single column: Risk strip -> `2x2` Telemetry -> Timeline -> Option cards (`2-col`) + `Full table` modal -> Collapsed `<details>` Envelope | No squished controls; `0 px` page overflow |
| **Phone (`390x844` & `320x640`)** | Hamburger `Menu` drawer + sticky bottom `Edit` (`44px`) & `Run forecast` (`44px`) bar | Vertical toolbar (`select` full width on row 1) -> Risk strip -> `2x2` KPIs (`1-col` at `<360px`) -> Timeline -> Stacked option cards -> Collapsed `<details>` Envelope | All buttons >= `44px` height; `0 px` horizontal page overflow |

---

## 5. Data Visualization & Table Rules

1. **ECharts Timeline (`Operations`):**
   - `4` horizontal lanes (`Combined`, `Reserve +2 m3`, `ETA -2 h`, `Baseline`), `0–24 h` fixed axis (`interval: 4`).
   - Subtle `0–4 h` evaluation zone shading (`rgba(161, 42, 53, 0.045)`) paired with dashed `#A12A35` `4 h threshold` line and dotted `#52677B` `24 h cap` line.
   - Dual shape encoding: circle (`#08788A`) for `Time to full (no transfer)`, rotated diamond (`#94600B`) for `First simulated discharge`, with collision-aware direct value labels (`24.00 h (capped)` when `>= 23.999`).
   - Residual bands toggleable (`Hide/Show residual ranges`), explicitly footnoted as `90th-percentile synthetic validation residual range; not a confidence interval`.
   - Accessible `Data table` toggle always available in the panel header.
2. **Comparison Tables (Carbon-Informed):**
   - `1px` crisp cell rules, `#F5F8FB` sticky/distinct `thead`, `8–10px` vertical padding (`~38–42px` row height), right-aligned `tabular-nums` on every numeric and signed-delta column.
   - Baseline delta pinned to unsigned `0.00 M` / `0.0 kg`; negative reduction deltas highlighted in `#176849`, increases in `#A12A35` (always paired with explicit `+` / `-` signs).
   - Expandable row details exposing response cost/fuel proxy and research-only `Pure ML` / `Hybrid` estimates.

---

## 6. Scientific Integrity & Anti-Slop Delivery Gate

Before migrating any production route in `frontend/src/` after variant approval, every change must pass:
- **Frozen Engine:** `scripts/smoke_engine.py` (`10 / 10` SHA-256 matches) and `pytest backend/tests` pass unchanged.
- **Wording & Invariants:** Zero em dashes (`—`) in UI copy; `Synthetic sandbox` and `Actual decision: HOLD` permanently visible; `24.00 h (capped)` preserved on all censored outputs; `Uncalibrated model score` and `Physics fallback` preserved on OOD runs.
- **Quality & Accessibility:** `npm --prefix frontend run typecheck`, `lint`, `test`, `build`, and `scripts/e2e_verify.py` (`0` critical/serious `axe-core` WCAG 2.1 AA violations, `0` console/page errors, `0` horizontal overflow at `1440`, `1280`, `768`, `390`, `320`, and `200%` text scaling).

---

## 7. Next Phase (Gated on User Direction Selection)

1. User reviews [comparison-1440x900.png](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/prototypes/screenshots/comparison-1440x900.png) and [comparison-390x844.png](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/prototypes/screenshots/comparison-390x844.png) and selects **Variant A**, **Variant B**, **Variant C**, or the **Hybrid Synthesis**.
2. Update `frontend/src/styles/tokens.css`, `index.css`, `AppShell.tsx`, and `chartTheme.ts` to match the chosen system.
3. Roll out across `/`, `/forecast`, `/geology`, `/metocean`, `/decisions`, and `/evidence`, followed by full `e2e_verify.py` and visual inspection.
