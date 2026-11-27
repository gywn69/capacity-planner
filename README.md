# Capacity Planner V2 | IDEAS 2026 Phase 7 Prototype

**Descriptive Concept**: Hybrid AI-Based Drilling Waste Forecasting and Offshore Logistics Optimization System (`Capacity Planner`, North Sea Daylight workstation).

> **CRITICAL SCOPE NOTICE**: This application is a **local-first research demonstrator and synthetic sandbox (`SYNTHETIC_SANDBOX`)**. All actual operational decisions remain **`HOLD`** and all actual HSSE clearances remain **`unknown`**. It does not connect to live rig telemetry, issue operational weather forecasts, or authorize offshore waste transfers.

---

## 1. Architecture & Six Workspaces

- **Frozen Phase 6 Computational Engine (`engine/`)**: Immutable LightGBM models (`models.joblib`), discrete physics simulator (`inference6.py`, `hardening.py`, `phase5.py`), and locked policy bounds/thresholds (`locked_policy.json`), verified against `ENGINE_SHA256.json` on startup.
- **Backend API (`backend/`)**: FastAPI + Pydantic v2 strict 20-key numeric validation, bounded thread concurrency (`BoundedSemaphore(2)`), finite-JSON serialization (`allow_nan=False`), static allowlisted evidence/benchmark endpoints (`backend/evidence_registry.py`), and static SPA serving from `frontend/dist`.
- **Frontend Workstation (`frontend/`)**: React 19 + TypeScript + Vite + Tailwind CSS v4 North Sea Daylight semantic tokens + Apache ECharts + Leaflet (offline ED50 UTM31 graticule default, optional user-toggled OSM basemap) + Radix UI (`Dialog`, `Tabs`, `Tooltip`) + Lucide icons + bundled IBM Plex Sans & IBM Plex Mono fonts.

| Route | Workspace | Primary Purpose |
|---|---|---|
| `/` | Operations | Load presets or import 20-key JSON, edit inputs with preserved precision, run real `infer(params)`, inspect 4-lane 0-24 h timeline with 90th-percentile validation residual bands, and compare 4 matched response options. |
| `/forecast` | AI Forecast Lab | Inspect Physics vs Pure ML vs Hybrid estimates, exact OOD violating keys with automatic physics fallback, locked policy gate conditions, uncalibrated model score (`0-1`, not probability), and Phase 5 aggregate SHAP reference. |
| `/geology` | Geology | View Volve `15/9-F-15` and `15/9-F-1 C` downward Measured Depth (`MD`) well-log tracks, `1560-1660 m MD` lithology overlap conflict and `1364-1380 m MD` uncovered band, 27 drilling intervals (`198.78 m3`), and explicit geometric rate calculator. |
| `/metocean` | Offshore Metocean | Inspect 274 hourly ECMWF ERA5 reanalysis samples (`168` F15, `106` F1C) synchronized with DDR waiting-on-weather minutes, UTC/Local toggle, hypothetical weather envelopes, logistics event strip, and offline-first well coordinates map. |
| `/decisions` | Decisions & HSSE | Compare `baseline`, `advance_2h`, `reserve_2m3`, and `combined`, inspect zoomed Cost vs CO2 proxy Pareto frontier, test separate economic sensitivity, evaluate 7-row 3-state hypothetical HSSE checklist (`Actual HOLD` invariant), and export JSON/CSV snapshots. |
| `/evidence` | Evidence Center | Review 4 historical Volve no-drill episodes (`74.75 h`), split-separated Phase 4/5/6 benchmarks with balanced negative findings, prior-art ledger, and allowlisted raw file downloads (`Volve_extracted_reports.zip`). |

---

## 2. Installation, Startup & Verification Commands

### Prerequisites
- Python `3.13.x` (verified on `Python 3.13.15`)
- Node.js `22+` and npm (verified on `Node v24.18.0`, `npm 11.16.0`)
- Google Chrome or Microsoft Edge for Playwright verification

### Setup
```powershell
# 1. Create Python virtual environment and install pinned engine + API dependencies
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt

# 2. Install frontend dependencies (uses frontend/package-lock.json)
npm --prefix frontend install
```

### Run Locally (Built Single-Origin Demo Mode)
```powershell
# Build production frontend bundle into frontend/dist
npm --prefix frontend run build

# Start FastAPI backend serving /api and frontend/dist at http://127.0.0.1:8000
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```
Open `http://127.0.0.1:8000` in your browser.

### Run Locally (Development Proxy Mode)
```powershell
# Terminal 1: FastAPI backend on port 8000
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000

# Terminal 2: Vite dev server on port 5173 proxying /api -> 127.0.0.1:8000
npm --prefix frontend run dev
```

### Run Verification Suite
```powershell
# 1. Verify frozen Phase 6 SHA-256 checksums, fixtures, invalid inputs, and HOLD invariant
.\.venv\Scripts\python.exe scripts/smoke_engine.py

# 2. Run backend API contract & evidence tests (7 tests)
.\.venv\Scripts\python.exe -m pytest -c pytest.ini backend/tests -v

# 3. Frontend TypeScript check, ESLint, and production build
npm --prefix frontend run typecheck
npm --prefix frontend run lint
npm --prefix frontend run build

# 4. Full-stack Playwright Chrome E2E + offline axe-core WCAG 2.1 AA + screenshots
python scripts/e2e_verify.py
```

---

## 3. Frozen Engine Contract & 20-Key Schema

- **Engine Version**: `phase6-locked`
- **Model Artifact (`engine/models.joblib`) SHA-256**: `99e71306bff4011c12d4ad54f7d38a0c0f8837cbb0ca2b41dcfef3c4a24142e3`
- **Locked Policy (`engine/locked_policy.json`) SHA-256**: `ea3ae9cb9e57e30fc997305b2e12a498d194cce623380c08e905cfd773ba280e`
- **Inference Script (`engine/inference6.py`) SHA-256**: `1ad098336fb914a2755a0b7c6b2121369448a09fb12d07e757c80f049235c37e`

| Group | Exact 20 Keys & Units | Constraints & Role |
|---|---|---|
| Inventory | `cap` (m3), `fill` (m3), `rate` (m3/h), `rate_prev` (m3/h) | `cap > 0`, `0 <= fill < cap`, `rate > 0`, `rate_prev > 0`. `rate` drives physics directly; `fill >= cap` is rejected for operator review (`HOLD`). |
| Vessel | `eta` (h), `transfer_rate` (m3/h), `booked` (m3) | `eta >= 0`, `transfer_rate > 0`, `booked > 0`. Physics enforces fixed `1.5 h` setup plus weather window before first discharge. |
| Metocean | `wind` (m/s), `wave` (m), `wind_slope` (m/s/h), `wave_slope` (m/h), `wind_limit` (m/s), `wave_limit` (m) | `wind >= 0`, `wave >= 0`, slopes finite. Only paired hypothetical envelopes `(12, 3)` or `(15, 4)` are supported. |
| Geology & Rate | `diam` (in), `rop` (m/h), `age` (h), `load` ((0, 1]), `wash` (>0), `bulk` (>0), `route` ([0, 1]) | Used by ML models and the optional Geology geometric calculator (`Apply estimated rate to scenario` updates draft `rate` explicitly). |

---

## 4. Source & Assumptions Ledger

- **Historical Logs (`evidence/phase3/`)**: Extracted from `Volve_extracted_reports.zip` (`15/9-F-15` Sept 2008 and `15/9-F-1 C` Feb 2014). 4 episodes total `74.75 h` no-drill (`6.5 h` F15, `14.0 / 48.25 / 6.0 h` F1C); historical initial inventory, effective skip/ISO capacity, and actual release timestamps are unknown (`null`). F1C `50 t` (`40 t + 10 t`) transferred mass cannot be converted to volumetric capacity without measured bulk density.
- **Geology (`drilling_intervals.csv`, `lithology_segments.csv`, `formation_tops.csv`, `fluid_clean.csv`)**: 27 historical drilling intervals (`198.78 m3` nominal hole volume). F1C includes `overlap_conflict` across `1560-1660 m MD` and `uncovered` `1364-1380 m MD`. F15 uses Phase 2 formation marker correlation only.
- **Metocean (`metocean_integrated.csv`, `era5_corrected.csv`, `well_locations.csv`)**: 274 hourly ECMWF ERA5 reanalysis samples (`168` F15, `106` F1C) synchronized with DDR WOW minutes. Retrospective reanalysis only, not an issued weather forecast or safe DP threshold.
- **Benchmarks (`evidence/phase4/`, `evidence/phase5/`, `engine/`)**: Phase 4 (`12,096` scenarios), Phase 5 (`33,000` scenarios x 4 options), Phase 6 (`4,000` F15 validation + `12,000` fresh F1C scenarios). Physics achieves lower MAE than Pure ML and Hybrid on all 3 fresh targets; `0 / 12,000` guarded switches occur on Phase 6 F1C splits because all fail marginal F15 support; Pure ML worsens `2,172 / 4,000` paired fresh decisions vs Physics.
- **Proxy Economics**: Frozen defaults (`4.0 M IDR/h` blocked, `60 L/h` fuel, `2.7 kg CO2e/L`, response costs `0 / 0.5 / 1.2 / 1.7 M IDR`, fuel `0 / 15 / 20 / 35 L`) are illustrative proxies over blocked-equivalent hours (`blocked_h`), not actual rig NPT or verified cash savings.

---

## 5. Competition Judge Demo Sequence (4 Minutes)

1. **0:00 - 0:35 (Historical Problem & Metocean Context)**: Open `/evidence` (`Case timelines & logs`) and `/metocean` to show Volve F15 (`6.5 h` no-drill) and F1C weather stops (`48.25 h`), why `50 t` transferred mass is not tank capacity, and ERA5 wind/`Hs` synchronized to DDR WOW minutes.
2. **0:35 - 1:35 (In-Support Forecast Execution)**: Open `/` (`In-Support Synthetic Case (F15-Derived)`), inspect `0.95 h` time-to-full vs `8.50 h` first discharge, `4 h` risk alert, and `90th`-percentile residual bands (`+/-2.95 h` full, `+/-14.00 h` release). Edit `fill` to `4.5`, observe the stale banner, click `Run forecast` to execute real Python inference, then click `Reset`.
3. **1:35 - 2:25 (Options, Cost/CO2 Trade-Off & HSSE HOLD)**: Open `/decisions`, compare `baseline` (`0.00 M / 0.0 kg` delta) vs `advance_2h`, `reserve_2m3`, and `combined`, inspect the zoomed Pareto frontier, adjust `Hypothetical economic sensitivity` separately, mark all 7 simulated HSSE criteria `Fulfilled` to verify `Actual decision: HOLD` never changes, and export JSON/CSV snapshots.
4. **2:25 - 3:10 (OOD Safety Fallback)**: Load `Out-of-Support Weather Shift (F1C-Derived)` on `/`, run forecast, and open `/forecast` to show violating keys (`wind`, `wave`, `wind_slope`, `wave_slope`), automatic physics fallback, `Research only` isolation of raw LightGBM outputs, and uncalibrated score `0.0002`.
5. **3:10 - 4:00 (Balanced Benchmarks & Geology Traceability)**: Open `/geology` (`F1C` `1560-1660 m MD` conflict track and explicit geometric rate apply) and `/evidence` (`Benchmarks (Phase 4/5/6)`) to highlight Physics MAE lead, `0 / 12,000` guarded F1C switches, and `2,172 / 4,000` worse paired Pure ML decisions.

---

## 6. Executed UI Screenshots

- [Operations First Fold 1440x900](docs/screenshots/ops-1440-fold.png)
- [Operations Desktop 1440x900](docs/screenshots/ops-1440.png)
- [Operations Laptop 1280x800](docs/screenshots/ops-1280.png)
- [Operations Tablet 768x1024](docs/screenshots/ops-768.png)
- [Operations Mobile 390x844](docs/screenshots/ops-390.png)
- [AI Forecast Lab 1440x900](docs/screenshots/forecast-1440.png)
- [Geology Track 1440x900](docs/screenshots/geology-1440.png)
- [Offshore Metocean 1440x900](docs/screenshots/metocean-1440.png)
- [Decisions & HSSE 1440x900](docs/screenshots/decisions-1440.png)
- [Evidence Center 1440x900](docs/screenshots/evidence-1440.png)

---

## 7. Known Limitations

- **No Field Calibration or Live Telemetry**: Storage capacities, initial fill levels, and targets are synthetic simulations; historical skip/ISO capacities and release timestamps are unrecorded (`null`).
- **24 h Horizon Censoring & Wide Release Band**: Outcomes >= 24 h are censored (`24.00 h (capped)`); 90th-percentile validation residual half-width for first simulated discharge is `+/-14.00 h`.
- **Local Research Sandbox Only**: Bound to `127.0.0.1` with no authentication, external deployment, or operational authority. All decisions remain `HOLD`.
