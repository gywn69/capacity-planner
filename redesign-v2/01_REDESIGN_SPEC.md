# Capacity Planner — V2 UI/UX redesign specification

**Direction:** North Sea Daylight / Light Glass Engineering Workstation  
**Scope:** active presentation specification for a clean rebuild of the six-route Phase 7 prototype using the restored frozen engine; no new model training or new operational authority.  
**Source of truth:** the restored engine and research artifacts, prior Phase 7 README and nine before screenshots in `reference/`. This document supersedes the previous dark visual direction, not scientific constraints or existing functional requirements. All new layout values are design proposals, not measured characteristics of the current app.

## 1. Product intent and jobs

Primary persona: offshore drilling/logistics planner. Secondary: drilling/geology engineer, marine coordinator, HSSE reviewer, research judge. Answer in order: (1) what is the scenario risk? (2) when does storage fill versus first simulated discharge? (3) which option is selected by the locked sandbox policy and why? (4) what is uncertain or outside training support? (5) what evidence supports the result? Actual operation stays HOLD, HSSE unknown. The interface is a research demonstrator, not telemetry, vessel routing, or an authorization tool.

Design principle: **one question per view, one dominant visual, one primary action per context.** Put decision-critical summary before technical detail; do not remove evidence, merely disclose it progressively. Aim for engineering precision without the look of a debugging console. Do not add a landing page, fake user profile, marketing hero, AI chat, new product claims, or decorative offshore photography.

## 2. Non-negotiable integrity contract

- Preserve routes `/`, `/forecast`, `/geology`, `/metocean`, `/decisions`, `/evidence`, API schemas, state across navigation, preset load/reset/import, stale-result state, all real inference and evidence downloads.
- `engine/`, `ENGINE_SHA256.json`, trained models, policy, research CSVs and raw data are immutable. No hardcoded UI output replacing inference. Do not refit/recalculate benchmarks or change option ordering semantics to force a preferred result. Cost sensitivity stays separate from frozen engine and cannot change its guarded pick.
- All actual operational decisions remain HOLD, actual HSSE unknown, even when the hypothetical checklist is fully fulfilled. No actionable GO status. Persistent readable global `Synthetic sandbox` and `Actual decision: HOLD`. In historical pages show `Historical record` / `ERA5 reanalysis` prominently; no live claims.
- Full means no-transfer time-to-full. First discharge is not vessel arrival or complete capacity release. Blocked potential inflow equivalent is not rig downtime or NPT. 24 h censored targets: preserve actual engine output, display `24 h (capped)` when applicable; never imply exact event at horizon. Residual bands are validation residual ranges, not confidence intervals. No trajectory unless obtained from the actual engine trace; event markers and bands are sufficient.
- LightGBM score 0–1 is uncalibrated research signal, not probability. In-support means marginal range screening only, not certified model reliability. OOD raw AI is research-only; show violating keys and fallback. Global SHAP is aggregate Phase 5 evidence, not current run attribution.
- 27 historical drilling intervals, 198.78 m³ nominal geometry; F1C conflict 1560–1660 m MD and uncovered 1364–1380 m. 50 t transferred is not 50 m³ or capacity. 274 hourly ERA5 records are retrospective. 74.75 h historical no-drill is not all NPT or recoverable savings. No invented AIS, routes, capacity, safe DP thresholds or lithology.
- Keep exact 20-key input contract: `diam, rop, age, load, wash, bulk, route, cap, fill, rate, rate_prev, eta, transfer_rate, booked, wind, wave, wind_slope, wave_slope, wind_limit, wave_limit`. Only paired weather envelopes (12,3), (15,4). `rate` drives physics; geology calculator changes rate only through explicit apply. Case selection does not silently change scenario. Invalid fill >= cap must remain rejected.
- All four options and raw/filtered benchmark tables remain accessible. Data provenance and research limitations visible near the data, detailed definitions through accessible disclosure. Negative delta = option minus baseline, reduction. Baseline delta = 0; absolute cost and emissions in separate labelled columns/expanded detail. Check actual API before fixing any display mismatch. No mathematical changes.

## 3. Reference synthesis (do not clone)

| Reference | Adopt | Do not adopt |
|---|---|---|
| Linear refresh https://linear.app/now/behind-the-latest-design-refresh | calm navigation, alignment, restrained hierarchy, consistent header actions | issue tracker layout verbatim |
| Apple Materials https://developer.apple.com/design/human-interface-guidelines/materials | glass as functional navigation/control layer, legible surfaces | fake refraction, blur behind dense content |
| Grafana time series https://grafana.com/docs/grafana/latest/visualizations/panels-visualizations/visualizations/time-series/ | units, annotations, distinct series, synchronized axes | monitoring wall or giant grid of widgets |
| IBM Carbon tables https://www.carbondesignsystem.com/building-blocks/core/components/data-table/specifications | row density, toolbar, header alignment | installing a second component framework |
| WCAG 2.2 https://www.w3.org/TR/WCAG22/ | AA contrast, keyboard, focus, reflow, target size | claim compliance solely from automated tests |

Keep current React 19 / TS / Vite / Tailwind / Radix / ECharts / Leaflet / Lucide / IBM Plex fonts; use existing components before adding dependencies. Taste Skill for art direction, UI/UX Pro Max for audit, Impeccable for critique if already installed. Existing `AGENTS.md`, `ANTISLOP.md`, `DESIGN.md`, `COMPETITION-GUIDE.md` still govern. Do not install extra effect libraries just to implement glass. No external network required for default demo.

## 4. Visual system — light, cool, controlled

Semantic tokens (CSS custom properties; map existing Tailwind aliases to these). Values are targets, adjust only to pass actual contrast on composites.

```css
:root {
  color-scheme: light;
  --canvas: #F1F5F9;
  --canvas-cool: #E7EFF4;
  --surface: #FFFFFF;
  --surface-subtle: #F7FAFC;
  --glass: rgba(255,255,255,.82);
  --glass-strong: rgba(255,255,255,.94);
  --line: #D6E0E9;
  --control-line: #71869A;
  --ink: #13263A;
  --ink-secondary: #40566C;
  --ink-muted: #52677B;
  --brand: #086E80;
  --brand-hover: #065B6B;
  --brand-soft: #E3F1F3;
  --physics: #08788A;
  --pure-ml: #6250AE;
  --hybrid: #94600B;
  --discharge: #94600B;
  --danger: #A12A35;
  --danger-soft: #FCEAEC;
  --warning: #855108;
  --warning-soft: #FFF3DA;
  --success: #176849;
  --success-soft: #E7F4ED;
  --focus: #185ED0;
  --radius-panel: 16px;
  --radius-control: 10px;
  --shadow-panel: 0 2px 8px rgba(19,38,58,.045), 0 12px 32px rgba(19,38,58,.04);
}
```

- Canvas: one subdued static radial/linear wash from pale blue/gray to near white, no moving background, no random orbs, no noise texture needed. Do not force `overflow-x:hidden` to hide layout bugs.
- Glass: use for shell navigation, utility header, floating scenario drawer/filter bar. `background: var(--glass); backdrop-filter: blur(16px); border: 1px solid rgba(255,255,255,.8);` plus subtle separation edge if needed. Provide solid white fallback via `@supports`; reduce/disable transparency on preference where supported; keep content above readable surfaces. Avoid nested filters and whole page fixed blur. Tables, axes, critical alert, chart tooltips, dense forms and modal content are opaque or near opaque.
- Shadows: only at panel, overlay and elevated control hierarchy; do not outline every sub-block. Avoid multiple cards within a card, giant rounded pills, neon gradients, glass on chart plot areas. Radius 14–18 panels; 8–10 controls; 6 statuses. Status color comes with text/icon. Red only critical risk/HOLD, amber caution, teal selection, green hypothetical fulfilled only. Never use green to imply actual clearance.
- Keep bundled IBM Plex Sans; weight 400/500/600/700. IBM Plex Mono only exact identifiers, hashes and code; tabular sans for most metrics. Page title 28–30px/1.18, section 18px/1.35, body 14px/1.55 (15–16 on mobile where useful), table 13–14px, metadata 12px minimum, metric 34–40px (28–32 mobile), field labels 13–14px. No ultra-small all-caps technical paragraphs. 1–2 decimals display for physical quantities, preserve full raw precision in draft state/export/inspect raw; do not round persisted values implicitly.
- 4px grid: 4/8/12/16/20/24/32/40. Desktop main gutter 28–32px, panel padding 20–24px, gap 20–24px. Tablet 20px, phone 16px, gap 12–16px. Table default row 44–48px, compact optional 36px. Buttons 40–44px, touch 44px recommended. Icons 18–20px consistent strokes.
- Accessibility: normal text ≥4.5:1, large text ≥3:1, meaningful UI graphics/boundaries ≥3:1 where required. Focus-visible 2px focus ring + offset, no focus trap leak, labelled dialogs and charts, no color-only state. `--line` only decorative, not sole control boundary. Respect `prefers-reduced-motion`, transitions 120–180ms only on interaction, no count-up animation for research numbers.

## 5. App shell and responsive architecture

Desktop >=1280: fixed/sticky left rail 220–232px; content min-width:0; top context bar 64px. Nav has three groups by task without changing six routes: Work (Operations, AI Forecast Lab, Decisions & HSSE), Context (Geology, Offshore Metocean), Research (Evidence Center); retain route identities. Active state soft teal inset with icon/text and indicator, not full heavy outline. Bottom `Engine details` disclosure includes phase/hash/horizon and run metadata; keep full data inspectable. Header shows Capacity Planner wordmark, current mode, actual HOLD, last result timestamp, context menu. Keep global safety status visible without squeezing page title. No avatar/notification icons without functionality.

Desktop layout 12-column CSS grid with main content 8, utility 4 when enough space. 1024–1279: compact rail 64–72px with tooltip/accessible labels or collapsible rail, 8/4 only if main plot >=520px and utility >=280px. 768–1023: full-width content, mobile menu, summary 2x2, single column analysis; editor via sheet. <=767: 16px margin, drawer menu, one-column logical flow, key metric summary 2x2 only if labels fit, no tiny type. Mobile menu and edit buttons 44px. Use bottom sticky action only if it does not hide status or content; ensure safe-area and scroll padding. Table scrolling confined to labelled table container; critical four options have mobile cards/summary instead of relying on horizontal scroll. Chart fallback list/table always accessible. 320, 390, 768, 1024, 1280, 1440 viewports. Judge first view 1440x900: context, result summary, main event plot, and guarded option/CTA visible without scroll for current preset. Mobile first view: context/status, risk/first two key times, run/edit actions. Do not shrink content to achieve fit.

## 6. Screen blueprints

### 6.1 Operations `/` — scenario-to-decision

Primary job: run scenario, see risk and compare options. Page title `Operations` / subheading `Scenario planning · 24 h horizon`. Context toolbar: scenario preset select, explicit load, Run forecast (one primary), Reset and Import JSON as secondary/overflow. Show active result run time and stale indicator separate from draft changes. Preserve all 20 inputs. Use right rail 300–340px basic input summary with Edit scenario; expanded groups Inventory, Vessel, Metocean, Geology & rate; advanced hidden by default but accessible. On smaller screens use Radix Sheet/dialog with Apply/Close that retains draft, and Run forecast explicit. Do not auto-run on edit. Validation errors associated with fields.

```
[App context / sandbox / HOLD / last run]
[Operations                                  Run forecast]
[Preset + Load | Edit scenario | Reset / Import]
[Risk statement + context; actual HOLD; model support]
[Time to full] [First discharge] [Blocked equiv.] [Guarded option]
[Event comparison timeline (8 cols)     ][Scenario controls (4)]
[Guarded option summary / delta / view Decisions & HSSE]
[Response comparison (4 options)        ][Advanced inputs]
[Definitions / provenance]
```

Use true current fill/cap ratio only from scenario, optional accessible progress marker (do not call observed live). Use large readable 0.95 h vs 8.50 h for existing preset; show derived separation only if clearly labelled time difference between point estimates, not downtime. Show 20.39 h blocked equivalent without relabelling. Guarded option `Reserve +2 m³` with proxy −0.47 M IDR from existing example only as visual reference, dynamically bound in implementation. Timeline: four lanes, circle full, diamond discharge, distinct same-hue tinted bands, optional toggle `Show residual bands` default on; axis 0–24, labelled 4 h evaluation threshold and 24 h cap, no invented inventory curve. Legend match actual fill/stroke/marker exactly. Explain 90th percentile residual bands and wide discharge uncertainty; visible inline short note + expanded definition. On mobile show stacked option cards with full/discharge/blocked/delta, tap details, chart labels outside plot where needed. Fix baseline absolute-in-delta display if reproduced; baseline delta zero and optional absolute values separate.

### 6.2 AI Forecast Lab `/forecast` — inspect reliability

At top: support state, 4h t0 risk alert, model disagreement, active option/run. If OOD, banner `Physics fallback — AI research only` with violating features and their range/observed value in expansion. No probability ring. Score displayed `0.9995` (example) with `uncalibrated model score`. Use same semantics for supported scenario; marginal support not reliability certificate.

Primary chart: 3 horizontal target rows (full, first discharge, blocked equivalent), 3 series (physics teal, pure ML violet, hybrid ochre) with direct labels/tooltip and physics residual range on a separate subtle layer. Keep selected option tabs; on mobile switch target or stack with consistent 0–24 axis. Display 24h cap. `Model outputs` tab or disclosure contains all four options and exact values. `Policy & support` tab retains exact gate checks, switch flag, thresholds, key violations. `Aggregate SHAP reference` tab uses human feature names with raw keys tooltip, bar lengths, accessible data table, unit mean |SHAP| hours, Phase 5 not per-run. No LLM feature. Evidence link to validation.

### 6.3 Geology `/geology` — make it a well-log viewer

Top selector F-15 / F-1 C, small summary row diameter, interval count, total nominal rock volume, depth coverage. Main plot: downward measured depth axis, interval ROP stepped/bar track with real extent, adjacent lithology track with readable text/patterns. Optional adjacent nominal rock volume track only if calculated from real interval CSV and labelled per interval, not smooth curve. Clearly differentiate conflict band 1560–1660 and uncovered 1364–1380 on F1C using hatching + labels; legend for known/conflict/uncovered. F15 formation correlation not observed lithology. Link interval selection chart ↔ table when actual IDs match; preserve `Load to calc` explicit. Calculator right rail separate context (`Scenario defaults` vs `Loaded historical interval`). The historical case change must not silently reset calculator; show mismatch if applicable (F1C viewed, diameter 12.25 from F15-derived scenario). Units on inputs, sane display precision; computed nominal rock and estimated inflow distinct. `Apply estimated rate to scenario` explicit with stale state and clear notification. Mud log reference below calculator, conflict details in disclosure. Historical rows accessible with source IDs, filters/collapse details, no artificial stratigraphy.

### 6.4 Offshore Metocean `/metocean` — marine research view

Top: F15/F1C selector, timezone UTC/local, paired hypothetical envelope selector. Summary of selected dataset with actual computed wind/Hs stats, hours/record count, historical WOW distinction. Main visualization: shared time axis for wind, Hs, WOW minutes/h; linked brush, crosshair and tooltip across panels. Use wind teal/blue, Hs ochre or distinguishable blue, WOW plum/gray shaded bars; thresholds dashed, labelled hypothetical. Put vessel events in dedicated annotation strip instead of overlapping vertical words; cluster nearby markers with tooltip/list, preserve actual intervals/UTC. Default view full period, user zoom/restore. Missing/partial logs distinct from zero. No interpolate gaps unless source supports it. Add meaningful event click -> event detail and chart zoom if available, otherwise no fake click affordance. Map: real well locations, optional OSM via existing control, offline graticule default and readable axes; cluster/near-coincident label and ~9.5 m separation if supported by data. Context map for location only; no invented AIS, transfer paths, coastline, vessel positions. Keep coordinates, datum and NPD ID and links. On mobile chart height adjusted, legend wrap, timeline scroll/zoom within chart; map after chart/events. No map hero that steals attention from weather evidence.

### 6.5 Decisions & HSSE `/decisions` — compare, review, export

Top summary: guarded sandbox pick plus actual HOLD, reason and delta vs baseline; show model disagreement where applicable. No green recommended/approved label. Explicit option comparison all four; absolute cost and CO2, delta cost/CO2, full/discharge/blocked equivalent, response cost/fuel, pure/hybrid detail retained via expanded rows. Freeze one labelled baseline. Main plot cost-vs-CO2 Pareto on same proxy units, show data table fallback; clearly mark zoomed non-zero axes, tooltip both absolute and delta. Do not call non-dominated option safe. Sensitivity separate tab/rail `Hypothetical economics` with input grouping, reset defaults, side-by-side current sensitivity results; no changing locked policy. Show criteria checklist 7 rows with native/accessible three-state controls, summary `0/7 verified?` **never** imply real verification: use `Hypothetically fulfilled x/7` + unknown/not fulfilled counts. When all fulfilled, state `Hypothetical sandbox eligible; actual HOLD unchanged`. Keep field evidence required visible or expanded per row; do not move HOLD below the fold. Export JSON/CSV current result and preserve actual schema/source context. Show success notification only after real export succeeds. Phone: option cards, sensitivity collapsible, checklist stacked full labels and 3 controls accessible without page scroll sideways.

### 6.6 Evidence Center `/evidence` — research report with drill-down

Retain tabs `Case timelines & logs`, `Benchmarks (Phase 4/5/6)`, `Sources, claims & raw downloads`. Top of benchmark tab should show balanced summary: physics lowest fresh MAE (all 3), guarded switch 0/12,000 on Phase 6 F1C, pure ML paired worse 2,172/4,000 fresh scenarios, release residual half-width ±14 h, and balanced AI recall improvement with FPR cost. Use 3–4 key findings max plus link to full details. These figures come from README/CSV; bind or calculate from appropriate existing evidence files; distinguish 4,000 scenarios vs 16,000 option records. Select one phase/split/model view at a time, with explicit clear filters; chart summaries e.g. grouped MAE bars, recall/FPR comparison, paired policy outcomes. No aggregation across incompatible splits. All original benchmark rows available via accessible expandable or paginated tables, rows count, source filename, export/download if already supported. Use 10–15 rows default, compact density optional; sticky header within scroll, column sorting only if implemented, data table fallback. Raw source IDs and unfavorable outcomes must remain. Cases tab timeline episodes 6.5/14/48.25/6 h, distinct no-drill not NPT, historical data no inferred release. Sources tab source registry, claim type, assumption and limitations; raw zip link actual. No decorative dashboard metrics or accuracy headline unsupported by evidence.

## 7. Chart component system

One `chartTheme`/factory for ECharts. White plot, axes #52677B, decorative grid #D6E0E9 (dashed/light), meaningful line strokes ≥2px, markers 6–9px, labels 12–13px, high contrast tooltip with units + source + time/case where relevant. Physics teal / pure ML violet / hybrid ochre; discharge amber and full teal for timeline, residual bands same hue outline/tint (do not use inconsistent green legend). Never rely solely on color: marker, line style, direct label or text. Legend wraps without overlapping plots, adjust `grid.containLabel` and layout by viewport, verify ECharts resize on sidebar/drawer. 4h vs 24h labelled at different top/bottom positions if crowded. Use consistent time axis, no chart smoothing for observed point measurements unless clearly disclosed, no gradient masking uncertainty. Tables preserve exact raw units and precision with display formatting separate. Each chart has short interpretive caption and accessible equivalent table. No chart fabrication, no dynamic values drawn from example screenshot.

## 8. Component & microcopy map

Reusable components: AppShell, ContextBar, RouteHeading, ScenarioToolbar, SafetyStatus, MetricStrip, AnalysisPanel, ChartFrame, EvidenceNote, DataTable, ScenarioEditor, SupportAudit, OptionSummary, HSSEChecklist. Use existing implementations where possible, not duplicate wrappers. No requirement for exact names if repo uses other conventions. Visual priority: one primary action, flat supporting controls, secondary actions in toolbar/overflow with keyboard access. Status texts visible and explanatory. Replace raw variable labels in view with human wording, retain exact keys in details. Use tooltip/description for definitions not generic info badges. `Time-to-full (no transfer)`, `First simulated discharge`, `Blocked inflow equivalent`, `Guarded sandbox pick`, `Actual decision: HOLD`, `Historical ERA5 reanalysis`, `Hypothetical envelope`, `Marginal training support` are terminology guardrails. No "live", "safe", "authorized", "real savings", "99.95% certainty".

## 9. States, QA and acceptance

- Draft edit triggers stale indicator immediately; result and exports remain clearly tied to last run; never silently mix new draft and old output. Run pending prevents duplicate submits; preserve last result labelled pending/stale, errors clear; no fake load progress. Empty/unavailable evidence/chart states honest. Import failure actionable, no invalid fallback zero. Reset restores exact preset. No dead buttons/filters. Scope changes to frontend UI/presentation glue only; if API mismatch found, report and stop that change rather than modifying frozen logic.
- Before/after equivalence: capture actual same preset outputs and exports at full precision. Compare engine hashes, all four option outputs, scores, risk, switch, HOLD, all 20 values. Include supported and OOD fixtures, invalid `fill >= cap`, stale state, calculator apply, both envelopes, UTC/local, evidence filters, all 7 checklist states fulfilled, exports. Test delta label correctness and actual baseline zero delta; preserve existing absolute values separately. No unexplained result changes.
- README test commands: `.\.venv\Scripts\python.exe scripts/smoke_engine.py`, `.\.venv\Scripts\python.exe -m pytest backend/tests -v`, `npm --prefix frontend run typecheck`, `npm --prefix frontend run lint`, `npm --prefix frontend run build`, `python scripts/e2e_verify.py` (existing environment/runner). Do not edit tests to hide regressions. Add UI tests if needed, keep existing test intent.
- Browser audit all six routes at 1440x900, 1280x800, 768x1024, 390x844; 320px and 1024px stress. Capture actual viewport and full-page screenshot, check horizontal overflow, chart label overlap, keyboard focus/dialogs, table scroll, color contrast on actual composites, WCAG AA via axe + manual keyboard/reflow/reduced motion. Test offline default without map tiles/network. No certification solely from automated checks.
- Acceptance gate: first viewport answers risk/time/guarded option/actual HOLD at 1440; mobile answers risk and times without horizontal page scroll; all chart legends correspond; source/caveat reachable; no excessive borders/nesting; consistent tokens; no dead interactions; all baseline engine invariants pass. Do not declare complete without actual screenshots/tests; report blockers, before/after findings and changed files. Do not claim measured performance gains unless measured.
