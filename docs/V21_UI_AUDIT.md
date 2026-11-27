# Capacity Planner V2.1 — Implementation & UI/UX Audit

**Baseline Git Checkpoint**: Tag `v2.0-pre-v21-checkpoint` (`2b00f96`, built atop V2.0 `d12cc0e`)  
**Frozen Phase 6 Engine Verification**: All 10 entries in `ENGINE_SHA256.json` verified identical (`SHA256 match: True 10`) after final edit. Zero edits made to `engine/`, `evidence/`, trained models, or API schemas.

---

## 1. Source-Verified Scientific Semantic Corrections (P0)

Before changing UI copy, every suspected semantic issue was verified against `engine/inference6.py`, `engine/phase5.py`, and `engine/hardening.py`:

| Issue | Source Evidence | V2.0 Behavior | V2.1 Resolution |
|---|---|---|---|
| Residual band provenance | `engine/hardening.py` (`lock`) computes `residual90` from `np.abs(d[k] - d['physics_'+k])` on the synthetic F15 validation set, not historical telemetry | Operations chart footnote & tooltip said `"historical validation residuals"` (`backend/engine_service.py` said `"historical synthetic residuals"`) | Replaced across `frontend/src/lib/format.ts` (`RESIDUAL_RANGE_NOTE`), `OperationsPage.tsx`, `ForecastLabPage.tsx`, `EvidenceCenterPage.tsx`, and `backend/engine_service.py` with `"90th-percentile synthetic validation residual range; not a confidence interval"`. |
| `advance_2h` option semantics | `engine/phase5.py:20` (`sim`) sets transfer window eligibility `t >= np.maximum(0, eta - adv)`; `1.5 h` setup and weather limits still apply | Labeled `"Advance Transfer (-2 h)"`, implying guaranteed earlier transfer | Updated `OPTION_LABELS.advance_2h` and `backend/engine_service.py` to `"Advance vessel ETA by 2 h (scenario)"` with engine-accurate description; option ID `advance_2h` preserved. |
| 24 h horizon censoring | `engine/phase5.py:16`, `inference6.py` censor `full` and `release` at `H = 24` h | `ForecastLabPage.tsx` raw matrix (`lines 592–601`) and chart tooltip (`line 116`) formatted `24.00` without `(capped)` | Applied `formatHorizonHours()` (`"24.00 h (capped)"` when `>= 23.999`) to all `full` and `release` outputs across `OperationsPage.tsx`, `ForecastLabPage.tsx`, and `DecisionsPage.tsx`, and marked point-estimate gap as lower bound (`>= X.XX h`) when release is capped (`describePointGap`). |
| Alert `"Clear"` wording | `engine/inference6.py` evaluates 4 h `t0` physics/guarded risk only (`risk4`) | `OperationsPage.tsx:569` and `ForecastLabPage.tsx:400,403` showed `"Clear"` | Replaced via `formatAlertState()` with `"No 4 h alert"` / `"4 h alert active"`, paired with explicit copy that no 4 h alert never implies operational clearance or zero risk beyond 4 h. |
| OOD & raw LightGBM score | `engine/inference6.py` checks marginal min/max bounds (`R['bounds']`) and outputs raw `score` (`0.0002` on F1C OOD) | `ForecastLabPage.tsx` displayed `0.0002` at `32px` hero scale | Demoted raw score to secondary `text-base` beside `"Uncalibrated model score"`, moved rescue (`0.43`) and balanced (`0.407`) thresholds to secondary detail text, and stated marginal screening is not validated OOD detection. |
| F15 zero logged WOW | `evidence/phase3/metocean_integrated.csv` has 2 partial-logged DDR hours in F15 and `0.00 h` logged WOW | `MetoceanPage.tsx:471` showed `0.00 h` under `"Logged WOW hours"` without coverage caveat | Added inline caveat `"0 logged WOW hours; see partial coverage"` whenever `totalWowH === 0`. |
| Evidence split vs chart contradiction | `EvidenceCenterPage.tsx` displayed a split dropdown alongside a chart hardcoded to `fresh` | Chart stayed fixed on `fresh` even when `validation` / `stress_new` / `structural` was selected | Bound Phase 6 chart dynamically to `benchTable` and `splitFilter` without pooling splits; `"All splits"` explicitly labels the chart `"reference split: fresh"`. |

---

## 2. Before / After Layout & Route Improvements

### Visual Artifacts
- **Before (V2.0 baseline backup)**: `docs/screenshots/v21/before/` (`ops-1440-fold.png`, `ops-1440.png`, `ops-1280.png`, `ops-768.png`, `ops-390.png`, `forecast-1440.png`, `geology-1440.png`, `metocean-1440.png`, `decisions-1440.png`, `evidence-1440.png`)
- **After (V2.1 refined)**: `docs/screenshots/v21/after/` (viewport + full-page captures at `1440x900`, `1280x800`, `768x1024`, `390x844`, `320x640`, plus OOD F1C captures and `layout_metrics.json`) and updated primary `docs/screenshots/*.png`.

### Measured Operations Geometry (`docs/screenshots/v21/after/layout_metrics.json`)
| Viewport | `scrollWidth` (Overflow?) | `scrollHeight` | Timeline Canvas `top`–`bottom` | Key Structural Change |
|---|---|---|---|---|
| `1440x900` | `1440` (None) | `1373` px (down from `~2050` px in V2.0) | `550`–`780` px | Full 4-lane timeline AND `Locked policy selection` strip fit inside the 900 px first fold; eliminated the large left-side whitespace void created by the permanently docked 20-key input rail (now slide-over `Edit scenario` drawer by default, with optional `Dock editor` toggle). |
| `1280x800` | `1280` (None) | `1436` px | `550`–`780` px | 64 px compact icon rail + full-width analysis stack; timeline starts at `550` px with all 4 lanes readable on initial view. |
| `768x1024` | `768` (None) | `1680` px | `748`–`978` px | 2x2 KPI grid + full 4-lane timeline visible in first fold. |
| `390x844` | `390` (None) | `2279` px | `985`–`1215` px | Preset select + `Load preset` on row 1, secondary buttons on row 2, 2x2 KPI grid, sticky bottom `Edit` + `Run forecast` bar, zero squished controls. |
| `320x640` | `320` (None) | `2680` px | `1259`–`1489` px | Single-column KPI stack at `<360` px, zero clipping, zero horizontal page overflow. |

### Route-by-Route Summary
- **Global Visual System (`tokens.css`, `index.css`, `AppShell.tsx`, `StatusBadge.tsx`, `RouteHeading.tsx`, `ChartFrame.tsx`)**: Fixed the mid-page horizontal gradient seam by moving the gradient to root `html` (`background-repeat: no-repeat` over `var(--canvas)` `#F1F5F9`); unified panel (`12px`), control (`8px`), and badge (`6px`) radii and border tokens (`--*-line`); tightened header (`56px`) and desktop sidebar (`212px`); reduced repeated global `HOLD` pills on inner summary blocks.
- **Operations (`OperationsPage.tsx`, `ScenarioEditor.tsx`)**: Single primary `Run forecast` CTA on desktop (top right) and sticky bottom action bar on `<640px`; explicit draft-state badge (`Matches last run` / `Draft edited (stale)` / `Selected preset not loaded`); direct point labels (`0.95 h`, `8.50 h`, `24.00 h (capped)`) on timeline points; conditional baseline point-gap connector (`Gap 7.55 h (point est.)`) placed clear of the `4 h threshold` line and omitted on narrow edge-hugging gaps; mobile `Full table` Radix dialog.
- **AI Forecast Lab (`ForecastLabPage.tsx`)**: Reordered to active predictor -> why chosen (alert state, demoted uncalibrated score, gate) -> model disagreement -> comparison & evidence; explicit residual legend swatch; `formatHorizonHours` across all 3 models; global SHAP explicitly labeled non-per-run.
- **Geology (`GeologyPage.tsx`)**: Moved interval table below the 8/4 upper grid (eliminating the right-side void in V2.0); added 7-row pagination + search filter + `Show all` toggle; added direct F1C lithology labels where segment thickness allows without inferring missing F15 lithology; compact calculator input provenance strip.
- **Offshore Metocean (`MetoceanPage.tsx`, `WellMap.tsx`)**: 3-lane staggered event strip to prevent pin/label collision; visible linked dashed crosshair; explicit `Zoom to event` button per event row; `0 logged WOW hours; see partial coverage` on F15; offline ED50 UTM31 graticule remains default with `Platform` / `Regional North Sea` zoom toggle when optional OSM basemap is requested.
- **Decisions & HSSE (`DecisionsPage.tsx`)**: First-read guarded pick + 3 metrics (`Delta proxy cost`, `Delta proxy CO2e`, `Blocked inflow equiv.` with signed delta) + why-selected / model disagreement strip; separated Absolute vs Delta table columns; removed dashed Pareto connecting line (no false continuous frontier); added `Signed delta bars` toggle with `x = 0` reference; condensed 7-row HSSE checklist with expandable `Evidence` details and preserved `Actual HOLD` invariant.
- **Evidence Center (`EvidenceCenterPage.tsx`)**: Concise finding cards (`metric + summary + expandable Note + source file`); dynamic Phase 6 chart bound to `benchTable` and `splitFilter` without cross-split pooling; centered Y-axis label (`nameLocation: 'middle'`) preventing left clipping; unambiguous `Showing 1–12 of 36` pagination labels.

---

## 3. Files Changed

- **Backend (copy/metadata strings only)**: `backend/engine_service.py`
- **Frontend Foundation & Components**: `frontend/package.json`, `frontend/src/styles/tokens.css`, `frontend/src/index.css`, `frontend/src/lib/format.ts`, `frontend/src/components/ui/ChartFrame.tsx`, `frontend/src/components/ui/RouteHeading.tsx`, `frontend/src/components/ui/StatusBadge.tsx`, `frontend/src/components/layout/AppShell.tsx`, `frontend/src/components/operations/ScenarioEditor.tsx`, `frontend/src/components/metocean/WellMap.tsx`
- **Frontend Pages**: `frontend/src/pages/OperationsPage.tsx`, `frontend/src/pages/ForecastLabPage.tsx`, `frontend/src/pages/GeologyPage.tsx`, `frontend/src/pages/MetoceanPage.tsx`, `frontend/src/pages/DecisionsPage.tsx`, `frontend/src/pages/EvidenceCenterPage.tsx`
- **Tests & Verification Scripts**: `frontend/tests/format.test.ts`, `scripts/e2e_verify.py`, `scripts/capture_ui_screens.py`

---

## 4. Executed Verification Results (After Final Edit)

| Check | Command | Result |
|---|---|---|
| Frozen engine smoke & HOLD invariant | `.venv/Scripts/python.exe scripts/smoke_engine.py` | **PASS** (`example_input` OOD `reserve_2m3`, `example_in_support` `reserve_2m3`, HOLD invariant) |
| Frozen SHA-256 manifest | `ENGINE_SHA256.json` verification | **PASS** (`10 / 10` exact matches) |
| Backend API contract tests | `.venv/Scripts/python.exe -m pytest -c pytest.ini backend/tests -v` | **PASS** (`7 passed` in `5.97s`) |
| TypeScript typecheck | `npm --prefix frontend run typecheck` | **PASS** (0 errors) |
| ESLint | `npm --prefix frontend run lint` | **PASS** (0 errors/warnings) |
| Frontend semantics & formatter unit tests | `npm --prefix frontend test` (`tests/format.test.ts`) | **PASS** (`6 passed, 0 failed`) |
| Production Vite build | `npm --prefix frontend run build` | **PASS** (built in `26.47s`) |
| Playwright E2E + offline axe-core WCAG 2.1 AA + 320px/200%-text reflow | `python scripts/e2e_verify.py` | **PASS** (0 critical/serious axe violations across all 6 routes plus open `Import JSON` dialog and `Edit scenario` drawer; 0 console/page errors; 0 horizontal overflow) |
| Screenshot & geometry capture | `python scripts/capture_ui_screens.py docs/screenshots/v21/after` | **PASS** (all viewport & full-page PNGs generated and visually inspected) |

---

## 5. Known Limitations & Notes

1. **First-fold `y` target**: On `1440x900`, the Operations timeline chart canvas begins at `y = 550 px` (card top `~440 px`) rather than `y = 380–430 px`, because the Risk Hero + 4 KPI cards sit above it; however, the entire 4-lane timeline (`bottom = 780 px`) AND the `Locked policy selection` callout bar fit comfortably within the 900 px first fold.
2. **Windows sandbox execution note**: FastAPI `TestClient` (Windows asyncio socketpair) and Playwright localhost binding require unsandboxed execution on Windows; all backend `pytest` and Playwright `e2e_verify.py` checks ran locally against `127.0.0.1:8000` with external network requests blocked in Chromium.
3. **Accessibility scope**: Automated `axe-core` WCAG 2.1 AA checks passed with 0 critical/serious violations across all 6 routes and open dialogs, and keyboard Escape/tab behavior was verified in E2E; automated scans do not replace full manual screen-reader testing.
4. **Scientific scope unchanged**: All data, models, thresholds, proxy costs (`4.0 M IDR/h`, `60 L/h`, `2.7 kg CO2e/L`), historical gaps (`null` tank capacities/release UTC), and `Actual decision: HOLD` / `Actual HSSE: unknown` invariants remain strictly preserved.
