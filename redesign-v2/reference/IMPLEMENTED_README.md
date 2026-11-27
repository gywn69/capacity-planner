# Capacity Planner | IDEAS 2026 Phase 7 Prototype

**Descriptive Concept**: Hybrid AI-Based Drilling Waste Forecasting and Offshore Logistics Optimization System (`Capacity Planner`, provisional UI label).

> **CRITICAL SCOPE NOTICE**: This application is a **local research demonstrator and synthetic sandbox (`SYNTHETIC_SANDBOX`)**. All actual operational decisions remain **`HOLD`** and all actual HSSE clearances remain **`unknown`**. It does not connect to live rig telemetry, issue operational weather forecasts, or authorize offshore waste transfers.

---

## 1. Architecture & Technology Stack

- **Frozen Phase 6 Computational Engine (`engine/`)**: Immutable LightGBM models (`models.joblib`), physics discrete simulator (`inference6.py`, `hardening.py`, `phase5.py`), locked policy thresholds/bounds (`locked_policy.json`), verified against `ENGINE_SHA256.json` on startup.
- **Backend API (`backend/`)**: FastAPI + Pydantic v2 strict 20-key input validation, bounded inference concurrency (`Semaphore(2)`), finite-JSON serialization (`allow_nan=False`), explicit allowlisted evidence/benchmark endpoints (`backend/evidence_registry.py`), and static SPA serving from `frontend/dist`.
- **Frontend Workstation (`frontend/`)**: React 19 + TypeScript + Vite + Tailwind CSS semantic tokens + Apache ECharts + Leaflet (optional OSM basemap with offline graticule default) + Radix UI (`Tabs`, `Dialog`) + Lucide icons + bundled IBM Plex Sans & IBM Plex Mono fonts.

### Implemented Routes
| Route | View | Primary Purpose |
|---|---|---|
| `/` | Operations | Select preset / edit 20 engine keys, run real `infer(params)`, view physics no-transfer full vs first discharge, 4 h t0 risk advisory, and compact option table. |
| `/forecast` | AI Forecast Lab | Inspect Physics vs Pure ML vs Hybrid across 4 options, exact OOD violating keys, policy gate audit, uncalibrated model score (`0-1`), and aggregate Phase 5 SHAP reference. |
| `/geology` | Geology | Historical Volve F15/F1C downward Measured Depth (`MD`) track, F1C `1560-1660 m MD` lithology overlap conflict, 27 drilling intervals (`198.78 m3`), and explicit geometric rate calculator. |
| `/metocean` | Offshore Metocean | 274 hourly ECMWF ERA5 reanalysis samples (168 F15, 106 F1C) synchronized with DDR WOW minutes, UTC/Local toggle, logistics markers, and offline/Leaflet spatial context. |
| `/decisions` | Decisions & HSSE | Compare `baseline`, `advance_2h`, `reserve_2m3`, `combined`, inspect Cost vs CO2 trade-offs & Pareto frontier, test separate economic sensitivity & 3-state HSSE checklist, export JSON/CSV snapshot. |
| `/evidence` | Evidence Center | 4 no-drill Volve episodes (`74.75 h`), Phase 4/5/6 split-separated benchmarks, balanced unfavorable findings, prior-art citations, and whitelisted file downloads (`Volve_extracted_reports.zip`). |

---

## 2. Installation, Startup & Verification Commands

### Prerequisites
- Python `3.13.x` (tested on `3.13.15`)
- Node.js `22+` and npm (tested on Node `v24.18.0`, npm `11.16.0`)
- Chrome or Edge for Playwright browser verification

### Setup
```powershell
# 1. Python virtual environment + pinned engine & API dependencies
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt

# 2. Frontend dependencies (creates/uses lockfile)
npm --prefix frontend install
```

### Run Locally (Built Single-Origin Demo Mode)
```powershell
# Build production frontend bundle into frontend/dist
npm --prefix frontend run build

# Start FastAPI backend serving /api and frontend/dist at http://127.0.0.1:8000
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

### Run Locally (Development Proxy Mode)
```powershell
# Terminal 1: FastAPI backend on port 8000
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000

# Terminal 2: Vite dev server on port 5173 proxying /api -> 127.0.0.1:8000
npm --prefix frontend run dev
```

### Run Tests & Verification
```powershell
# 1. Verify frozen Phase 6 SHA-256 checksums, fixtures, and HOLD invariant
.\.venv\Scripts\python.exe scripts/smoke_engine.py

# 2. Run backend API unit & contract tests (8 tests)
.\.venv\Scripts\python.exe -m pytest backend/tests -v

# 3. Frontend static typecheck, ESLint, and production build
npm --prefix frontend run typecheck
npm --prefix frontend run lint
npm --prefix frontend run build

# 4. Full-stack Playwright Chromium E2E + axe-core WCAG 2.1 AA + responsive screenshots
python scripts/e2e_verify.py
```

---

## 3. Engine Contract & 20-Key Schema

- **Engine Version**: `phase6-locked`
- **Model Artifact**: `engine/models.joblib` (SHA-256: `99e71306bff4011c12d4ad54f7d38a0c0f8837cbb0ca2b41dcfef3c4a24142e3`)
- **Locked Policy**: `engine/locked_policy.json` (SHA-256: `ea3ae9cb9e57e30fc997305b2e12a498d194cce623380c08e905cfd773ba280e`)

| Group | Keys (Exact 20) | Units / Constraints |
|---|---|---|
| Geology & Rate | `diam` (in, >0), `rop` (m/h, >0), `age` (h, >=0), `load` ((0,1]), `wash` (>0), `bulk` (>0), `route` ([0,1]) | Geological fields feed ML and optional Geology rate calculator; `rate` drives physics directly. |
| Inventory | `cap` (m3, >0), `fill` (m3, 0 <= fill < cap), `rate` (m3/h, >0), `rate_prev` (m3/h, >0) | `cap` is nominal synthetic storage; full inventory (`fill >= cap`) is rejected for operator review (`HOLD`). |
| Vessel | `eta` (h, >=0), `transfer_rate` (m3/h, >0), `booked` (m3, >0) | Physics enforces fixed 1.5 h setup plus weather window before first discharge. |
| Metocean | `wind` (m/s, >=0), `wave` (m, >=0), `wind_slope` (m/s/h, finite), `wave_slope` (m/h, finite), `wind_limit` & `wave_limit` | Only paired hypothetical envelopes `(12, 3)` or `(15, 4)` are supported. |

---

## 4. Source & Assumptions Ledger

- **Historical Logs (`evidence/phase3/`)**: Extracted from `Volve_extracted_reports.zip` (`15/9-F-15` Sept 2008 and `15/9-F-1 C` Feb 2014). 4 episodes total `74.75 h` no-drill (`6.5 h` F15, `14.0/48.25/6.0 h` F1C); historical initial fill, effective skip/ISO capacity, and actual release times are unknown (`null`). F1C `50 t` transferred mass cannot be converted to volumetric capacity without measured bulk density.
- **Metocean (`metocean_integrated.csv`, `era5_corrected.csv`)**: 274 hourly ECMWF ERA5 reanalysis samples (168 F15, 106 F1C). Reanalysis is retrospective, not an issued weather forecast or safe DP threshold.
- **Benchmarks (`evidence/phase4/`, `evidence/phase5/`, `engine/`)**: Phase 4 (`12,096` scenarios), Phase 5 (`33,000` scenarios x 4 options), Phase 6 (`4,000` validation + `12,000` fresh F1C scenarios). Physics achieves lower MAE than Pure ML and Hybrid on all 3 fresh targets; 100% of Phase 6 F1C test scenarios fall outside marginal training support (`0 / 12,000` guarded switches).
- **Proxy Economics**: Frozen defaults (`4.0 M IDR/h`, `60 L/h`, `2.7 kg CO2e/L`, response costs `0 / 0.5 / 1.2 / 1.7 M IDR`, fuel `0 / 15 / 20 / 35 L`) are illustrative proxies over blocked-equivalent hours (`blocked_h`), NOT actual rig NPT or verified cash savings.

---

## 5. Competition Judge Demo Sequence (4 Minutes)

1. **0:00 - 0:35 (Historical Problem & Metocean Context)**: Open `/evidence` and `/metocean` to show Volve F15 (`6.5 h` no-drill) and F1C weather stops (`48.25 h`), why `50 t` transferred mass is not tank capacity, and ERA5 wind/`Hs` synchronized to DDR WOW minutes.
2. **0:35 - 1:35 (In-Support Forecast Execution)**: Open `/` (`In-Support Synthetic Case (F15-Derived)`), examine physics `0.95 h` time-to-full vs `8.50 h` first discharge, `risk4` alert, and `90th` residual bands (`±2.95 h` full, `±14.0 h` release). Edit `fill` to `4.5 m3` -> observe stale banner -> click `Run forecast` to execute real Python inference. Click `Reset`.
3. **1:35 - 2:25 (Options, Cost/CO2 Trade-Off & HSSE HOLD)**: Open `/decisions`, compare `baseline` vs `advance_2h`, `reserve_2m3`, and `combined` (`Delta Cost`, `Delta CO2`, `blocked_h`). Adjust economic sensitivity separately, mark simulated HSSE items, show that `Actual Decision: HOLD` never changes, and export a JSON/CSV evidence snapshot.
4. **2:25 - 3:10 (OOD Safety Fallback)**: Load `Out-of-Support Weather Shift (F1C-Derived)` on `/` and open `/forecast` to show exact violating keys (`wind`, `wave`, `wind_slope`, `wave_slope`), automatic physics fallback, and `Research Only` isolation of raw LightGBM outputs.
5. **3:10 - 4:00 (Balanced Benchmarks & Limitations)**: Open `/evidence` -> `Benchmarks (Phase 4 / 5 / 6)` to highlight balanced findings (Physics lower MAE on fresh targets, `0 / 12,000` guarded switches on F1C, `2,172 / 4,000` worse paired Pure ML decisions) and field calibration next steps.

---

## 6. Executed UI Screenshots

- [Operations Desktop (1440x900)](docs/screenshots/ops-1440.png)
- [Operations Laptop (1280x800)](docs/screenshots/ops-1280.png)
- [Operations Tablet (768x1024)](docs/screenshots/ops-768.png)
- [Operations Mobile (390x844)](docs/screenshots/ops-390.png)
- [AI Forecast Lab (1440x900)](docs/screenshots/forecast-1440.png)
- [Geology Track (1440x900)](docs/screenshots/geology-1440.png)
- [Offshore Metocean (1440x900)](docs/screenshots/metocean-1440.png)
- [Decisions & HSSE (1440x900)](docs/screenshots/decisions-1440.png)
- [Evidence Center (1440x900)](docs/screenshots/evidence-1440.png)

---

## 7. Known Limitations

- **No Field Calibration or Live Telemetry**: Inventory, capacity, and targets are synthetic simulations; historical skip/ISO capacities and release timestamps are unrecorded.
- **24 h Horizon Censoring & Imprecise Release Band**: Outcomes >= 24 h are censored (`24.0 h`); 90th-percentile validation residual half-width for first discharge is `14.0 h`.
- **No Production Deployment or HSSE Clearance**: Designed strictly as a local offline-capable research sandbox (`127.0.0.1`). All operational recommendations remain `HOLD`.
