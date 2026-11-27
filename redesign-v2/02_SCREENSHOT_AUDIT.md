# Capacity Planner — Surgical screenshot audit (V2)

Basis: nine screenshots and the implemented README supplied by the project owner. This is a visual/UX audit, not a source-code or live interaction audit. Screenshot file dimensions are not necessarily original viewport dimensions: the supplied Evidence image is 917×2048 and mobile image is 292×2048, apparently scaled full-page captures. Breakpoints below use filenames and README viewport labels, not a claim of exact rendered CSS font sizes. Severity: P0 = semantic/safety or blocking usability; P1 = major UX/readability; P2 = polish. Reproduce suspected bugs in the real app before modifying presentation. Existing data/function behavior must stay intact.

## A. Cross-cutting findings

| ID | Priority | What is visible | Surgical fix | Test |
|---|---|---|---|---|
| G01 | P1 | Dark blue surfaces dominate every screen, with little differentiation between content, utility and navigation. | Light daylight canvas; restrained glass for navigation and overlays; solid chart/table surfaces. | Compare actual before/after viewport screenshots; legible at normal zoom. |
| G02 | P1 | Cards have similar borders, corners and heading treatment; nearly all panels compete equally. | Flat page headings, 1 dominant analysis panel, smaller secondary content, no nested border unless functional. | One clear visual entry point and primary action per page. |
| G03 | P1 | Tiny-looking captions, dense long descriptions, monospace numbers and lengthy precision dominate. | Larger type scale, plain-language labels, tabular sans for values, 1–2 decimals display only, details disclosure. | Raw values/export unchanged; all definitions available. |
| G04 | P1 | Persistent synthetic/HOLD tags are useful but repeated orange/red boxes in multiple rows amplify noise. | Keep global text status and near decisions; group redundant per-row status into explicit shared invariant only if every row still inspectable and tested. | Actual HOLD unmistakable in all relevant views including mobile and exports. |
| G05 | P1 | Chart visual treatment is uniform across very different tasks; some large blank plot areas and overlapping event labels. | Shared light chart theme; task-specific composition; direct labels, usable chart margins, data table toggle. | No overlapping axis/legend/event labels; keyboard-accessible data fallback. |
| G06 | P1 | Navigation and engine metadata occupy an entire rail; active scenario name truncates. | Simplify to task groups, context tooltip/accessible full name, move hash details to disclosure. | Six routes preserved; keyboard focus and accessible menu. |
| G07 | P1 | Inputs, conclusions, assumptions, and technical trace compete in same view. | Separate draft vs last result; progressive disclosure for advanced inputs, raw model data and source keys. | Stale state, reset/import, case selection and run semantics unchanged. |

## B. Operations desktop — `ops-1440.png`

Keep: actual risk alert, no-transfer time-to-full, first simulated discharge, blocked equivalent, guarded pick, explicit run, four options, and all inputs.

| ID | Priority | Observation | Change |
|---|---|---|---|
| O01 | P1 | Header + toolbar + metrics use three rectangular horizontal blocks; there is no distinct risk narrative. | Flat heading, compact preset toolbar, one risk summary + metric strip. Put guarded pick and actual HOLD near summary. |
| O02 | P1 | Right rail shows a long input form with 13–16 decimal digits; repeated min/max notes dominate. | Basic controls grouped by purpose, formatted summary, precision-preserving draft editor; advanced drawer/disclosure. Range hints on demand or for out-of-range inputs, not hidden errors. |
| O03 | P0 | In response comparison, Baseline shows 81.57 M IDR and 3303.5 kg under columns labelled Delta Cost/Delta CO2, while option rows show signed differences (e.g. −0.47 M). This appears to mix absolute and delta semantics. | Verify response and actual DOM. Present baseline delta as 0.00 and 0.0, or separate absolute and delta columns for every row. Preserve exact response data; no formula changes. |
| O04 | P0 | Timeline legend shows blue/green residual bands while plotted ranges appear cyan/amber; chart meanings become harder to decode. | Reuse matching actual series fills/outline and markers in legend; explain residual bands as residual ranges, not confidence intervals. Verify at each viewport. |
| O05 | P1 | Timeline has a lot of padding/unused height around four lanes. | Tighter plot, lane labels and legend outside plot where needed, threshold label avoid lane collision; keep chart large enough. |
| O06 | P1 | Current example outputs 0.95 h, 8.50 h, 20.39 h are useful but don't immediately communicate the comparison. | Explicit label: `Storage projected to fill before first simulated discharge` if full<release for the current run. Show no-transfer and simulated nature. Do not call time difference downtime. |

## C. Operations laptop — `ops-1280.png`

- L01 P1: persistent ~left rail + editor width compresses main analysis; chart and table lose room. Use compact rail or editor sheet when main plot cannot keep minimum 520 px. Keep visible active route labels via tooltip and accessible name.
- L02 P1: wide response table has many wrapped headers. Prioritize option, full/discharge/blocked, delta cost/CO2; put details in expanded rows or labelled local scroll. All columns still accessible.
- L03 P2: same information hierarchy as desktop, but size seems reduced rather than layout adapted. Use responsive grid, not scaling or reducing font. Verify 1280x800 actual viewport with risk + chart visible.

## D. Operations tablet — `ops-768.png`

- T01 P1: navigation is already collapsed and metrics 2x2; retain this useful behavior. Toolbar is still long and the stacked full-page screenshot has a long scroll before scenario inputs. Add clear Edit scenario sheet near preset while leaving full form accessible.
- T02 P1: table remains desktop-shaped; headers wrap and values occupy many columns. Use option summaries/cards or table with local scrolling and clear scroll affordance. Do not hide signed delta or actual HOLD.
- T03 P1: large chart legend and vertical stack add length; compact legend and chart responsive size with accessible data alternative. Preserve 4 h threshold and 24 h cap.

## E. Operations mobile — `ops-390.png`

- M01 P0: response table visibly cuts off right-side columns in supplied image. Cannot determine from screenshot whether local scroll works; verify. Provide mobile option summaries with cost/CO2 delta and HOLD directly visible, full table available separately. No page-wide horizontal overflow.
- M02 P1: metric group is vertically stacked with large scroll and technical labels; condense to risk summary, key times, guarded pick, blocked-equivalent (no omission). 2x2 only if 390px fits without shrinking type; at 320 use single column.
- M03 P1: scenario editor is very far down the page. Move edit entry near preset; use accessible sheet. Run and Edit easily reachable, no hidden apply or auto-run. Keep error states and status visible.
- M04 P1: chart legend and lanes crowd each other; on mobile prefer compact event list or chart with dedicated label space and collapsible raw data. No clipping. Preserve bands and semantics in accessible details.
- M05 P2: top context wraps to multiple rows, which is acceptable but compact; keep global HOLD and Sandbox, last run can be metadata disclosure. Use touch targets >=44px where feasible.

## F. AI Forecast Lab — `forecast-1440.png`

Keep exact support screen, policy gate, research score, option comparison, raw outputs and aggregate SHAP.

- A01 P1: support audit and policy gate dominate first fold as verbose nested boxes. Replace with clear `Model support` state, key violation count or marginal support text, and `Inspect support & policy` expansion. Keep detailed gate values and exact thresholds.
- A02 P0: score 0.9995 is a strong visual number that could be mistaken for probability if detached from label. Keep `Uncalibrated model score` immediately adjacent, no percentage, no confidence gauge. Do not imply AI authorization.
- A03 P1: model bars plus texture and residual bands compete. Use consistent color and marker/line distinctions, direct labels and thin band on separate layer. Avoid conflating model spread with uncertainty.
- A04 P1: all option raw values and SHAP shown in one scroll. Split into `Comparison`, `Support & policy`, `Aggregate SHAP` tabs; all 4 options inspectable. SHAP human labels + raw key, global reference not per-run.
- A05 P1: model disagreement appears in small text. Elevate physics vs ML/Hybrid guarded choice distinction; if OOD, fallback clearly shown before raw research outputs. Test both presets.

## G. Geology — `geology-1440.png`

Keep real interval tracks and overlap/uncovered evidence; nominal volume vs estimated inflow; explicit apply.

- GEO01 P1: plot resembles generic horizontal bars; lithology is mostly same-color bands and conflict strip. Design as actual well-log track: shared downward MD axis, ROP track, lithology labels/patterns, clear unknown/conflict. Use actual intervals only.
- GEO02 P0: F1C view selected but calculator shows 12.25 in scenario-default diameter (F15-derived), while F1C tab says 17.5 in. README says these contexts are separate by design; not necessarily a bug. Make source context explicit with visible `Scenario defaults` / `Historical interval loaded` and mismatch note. Never auto-overwrite rate or diameter by case tab.
- GEO03 P1: raw long source IDs make table wide and dense. Use concise locator label plus full source accessible in detail/copy; right-align quantities, units, interval selection. Keep source IDs intact.
- GEO04 P1: calculator inputs show excessive precision. Use formatted display without silent rounding, explicit Apply and stale notice. Keep nominal rock vs estimated cuttings rate distinct; mud density not cuttings bulk density.
- GEO05 P2: conflict card large and text-heavy. Keep prominent concise conflict notice plus detail expansion; don't erase ambiguous geology.

## H. Offshore Metocean — `metocean-1440.png`

Keep synchronized 274 samples, UTC/local, hypothetical envelope selector, real events, offline map and optional OSM.

- MET01 P1: plot is technically useful but event markers overlap (vessel arrival and slurry transfer close together). Dedicated event strip, stacked labels or grouped marker with tooltip; preserve UTC and event interval. No invented activity.
- MET02 P1: three stacked charts could have better shared cursor/zoom and aligned labels. Use one common time axis with distinct units, WOW bars (minutes/hour), separate partial-coverage markers and threshold labels.
- MET03 P0: chart threshold labels must stay hypothetical; ERA5 not live forecast, DP clearance unknown. Keep this visibly in header/legend. Do not change to red/green safe-to-transfer calendar.
- MET04 P1: graticule feels like scatter plot; real wells ~9.5m apart and context data important. Improve offline grid coordinate labels, selected well, near-coincident explanation; optional actual basemap on user action, not default network requirement. No fake rig/vessel route or ocean map texture.
- MET05 P2: event table useful; convert to responsive timeline + exact table detail, retain DDR locator and distinction slurry transfer vs skips. 50 t mass only in applicable case, never volume.

## I. Decisions & HSSE — `decisions-1440.png`

Keep frozen four-option comparisons, Pareto, separate sensitivity, 7-row 3-state hypothetical checklist, exports.

- D01 P1: key decision is buried inside long table header; no standout guarded scenario recommendation. Lead with guarded pick plus delta vs baseline and actual HOLD, not authorization.
- D02 P0: Pareto plot uses zoomed non-zero axes with small explanatory note. Keep explicit axis zoom note near plot; tooltips values and units. No safety qualification or claim of real savings. Avoid misleading axes.
- D03 P1: table + chart + sensitivity all have equal weight. Main option comparison and Pareto first, sensitivity rail or separate tab clearly labeled hypothetical. Frozen outputs unaffected by inputs.
- D04 P1: checklist repeated 3-button groups are dense, especially mobile. Use accessible three-state segmented controls, stacked labels on phone; progress counts explicitly hypothetical. Keep all 7 criteria and required field evidence available. When all fulfilled, actual HOLD remains.
- D05 P1: export success banner appears as full-width outlined box. Use compact accessible status feedback only upon success, retain persistent export controls and result timestamp. Export current run not stale draft.

## J. Evidence Center — `evidence-1440.png`

Keep strongest part: unfavorable findings, all phase data, source registry, claims and raw downloads.

- E01 P1: four long benchmark tables rendered sequentially; user must scroll through dense rows to understand research. Start with balanced findings and chart overview, then selectable target/table, phase and split filters, pagination/expand. All rows still available.
- E02 P1: long amber findings block is dense. Use four concise findings, including physics advantage, guarded 0/12k, worse paired pure ML, ±14h uncertainty; classifier gain with FPR context. Never cherry-pick.
- E03 P0: row count `n=16,000` in regression tables vs `4,000` in policy comparisons could be misread as independent samples. Explicitly label option records vs scenarios, split types, synthetic not real observations. No mixed denominators or combined headline accuracy.
- E04 P1: raw variable names and precision impair reading. Human-friendly labels, exact column key in details, meaningful decimals, raw download and table source unchanged.
- E05 P2: tabs and filter bars should be calmer, sticky only where helpful, not another large panel. Clear active filters and row counts. No nonfunctional sort/filter controls.

## K. Priority implementation sequence

1. P0 semantic review (baseline delta, legend, geology context, mode/support/HSSE) + regression snapshot.
2. Global light tokens, shell, spacing, typography, common chart/table components.
3. Operations at 1440/390 first, visual checkpoint before rolling out. This is the most important judge demo route.
4. AI Forecast Lab, Geology, Offshore Metocean, Decisions, Evidence — page-specific hierarchy, all preserved.
5. Full test matrix, real screenshots, accessibility/manual checks, anti-slop audit, before/after notes. Do not declare success from a CSS change alone.
