# BUILD_LOG — Capacity Planner V2 (North Sea Daylight Rebuild)

## Design Read & Operating Contract
- **Design Read**: Capacity Planner V2 offshore drilling-waste forecasting and logistics workstation for offshore planners, drilling/geology/marine engineers, HSSE reviewers, and competition judges, using the **North Sea Daylight** light glass visual system (`redesign-v2/01_REDESIGN_SPEC.md`, `redesign-v2/02_SCREENSHOT_AUDIT.md`), `ENERGY 2 / RHYTHM 2 / MOTION 1`.
- **Immutable Research Core**: `engine/`, `ENGINE_SHA256.json`, `evidence/`, `archive/` are untouched and verified on startup.
- **Invariant Guardrails**:
  - `SYNTHETIC_SANDBOX` mode everywhere; `actual_decision: "HOLD"` and `actual_hsse: "unknown"` across all views, options, and exports.
  - Exact 20-key input contract (`diam, rop, age, load, wash, bulk, route, cap, fill, rate, rate_prev, eta, transfer_rate, booked, wind, wave, wind_slope, wave_slope, wind_limit, wave_limit`) with paired weather envelopes `(12, 3)` or `(15, 4)` and `fill < cap`.
  - No em dashes (`—`), no fabricated metrics, no calibrated probability claims for `ai_score_uncalibrated_research`, no invented inventory curves, no fake AIS/routes.

## Architecture & File Tree (Planned)
- `backend/`: FastAPI + Pydantic v2 strict validation (`schemas.py`), frozen engine wrapper (`engine_service.py`), allowlisted null-preserving CSV/benchmark loader (`evidence_registry.py`), finite JSON SPA server (`main.py`), and `pytest` suite (`tests/test_api.py`).
- `frontend/`: React 19 + TypeScript + Vite + Tailwind CSS v4 semantic tokens + Apache ECharts + Leaflet (offline graticule default, user-toggled OSM) + Radix Dialog/Tabs/Tooltip + bundled IBM Plex Sans & IBM Plex Mono.
- `scripts/e2e_verify.py`: Full-stack Playwright Chromium E2E, `axe-core` WCAG 2.1 AA audit, responsive overflow checks, and screenshot capture.

---

## Milestone 1 — Discovery, Environment & Frozen Engine Smoke Test
- **Commands executed**:
  - `git init`, `git add -A`, `git commit -m "chore: baseline starter research assets"`
  - `python -m venv .venv`
  - `.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt` (Python 3.13.15; pinned `numpy==2.3.5`, `pandas==2.2.3`, `scikit-learn==1.8.0`, `lightgbm==4.6.0`, `xgboost==3.1.3`, `joblib==1.5.3`, `fastapi==0.115.12`, `uvicorn==0.34.2`, `pydantic==2.11.4`, `pytest==8.3.5`, `httpx==0.28.1`)
  - `.\.venv\Scripts\python.exe scripts/smoke_engine.py`
- **Actual Result**:
  - `example_input PASS research_only_outside_training_support reserve_2m3`
  - `example_in_support PASS eligible_for_sandbox_advisory reserve_2m3`
  - `Frozen engine checksum, fixtures, invalid input and HOLD: PASS`
- **Source Limitations Recorded**:
  - Historical Volve DDR logs (`episodes.csv`, 4 episodes / 74.75 h no-drill) have `null` initial inventory, capacity, and release UTC.
  - F1C `50 t` transferred mass (`logistics_events.csv`) cannot convert to volumetric tank capacity without measured bulk density.
  - F1C lithology includes uncovered `1364-1380 m MD` and `overlap_conflict` `1560-1660 m MD`; F15 uses Phase 2 marker correlation only.
  - 274 hourly ERA5 records (`168` F15, `106` F1C) are retrospective reanalysis, not live weather forecasts or DP limits.
  - Phase 6 validation shows Physics lowest MAE on all 3 fresh F1C targets, `0 / 12,000` guarded switches on F1C (all outside marginal support), and `+/-14.0 h` 90th-percentile release residual half-width.

---

## Milestone 2 — FastAPI Backend, V2 Daylight Tokens & App Shell
- **Changed / Added Files**:
  - `backend/__init__.py`, `backend/schemas.py`, `backend/engine_service.py`, `backend/evidence_registry.py`, `backend/main.py`, `backend/tests/__init__.py`, `backend/tests/test_api.py`, `pytest.ini`
  - `frontend/package.json`, `frontend/package-lock.json`, `frontend/tsconfig.json`, `frontend/vite.config.ts`, `frontend/eslint.config.js`, `frontend/index.html`
  - `frontend/src/styles/tokens.css`, `frontend/src/index.css`, `frontend/src/types/api.ts`, `frontend/src/lib/format.ts`, `frontend/src/lib/api.ts`, `frontend/src/lib/chartTheme.ts`, `frontend/src/context/ScenarioContext.tsx`, `frontend/src/components/ui/*`, `frontend/src/components/layout/AppShell.tsx`, `frontend/src/App.tsx`, `frontend/src/main.tsx`
- **Commands & Results**:
  - `.\.venv\Scripts\python.exe -m pytest -c pytest.ini backend/tests -v` -> **7 passed in 6.14s** (health/checksums, presets/schema, recursive fixture equivalence for both `example_in_support.json` and `example_input.json`, strict 422 rejections including `NaN`, 503 engine-unavailable handling, evidence allowlist + blank-to-null CSV parsing + exact row counts + raw zip download). Note: on Windows, Python `asyncio` loopback socketpair requires running `pytest` and `uvicorn` outside sandbox network isolation.
  - `npm --prefix frontend run typecheck` -> **0 errors**
  - `npm --prefix frontend run lint` -> **0 errors**
  - `npm --prefix frontend run build` -> **built `frontend/dist` in 29.03s**

---

## Milestones 3, 4 & 5 — All Six V2 Workspaces & Snapshot Export
- **Changed / Added Files**:
  - Milestone 3: `frontend/src/components/operations/ScenarioEditor.tsx`, `frontend/src/pages/OperationsPage.tsx`, `frontend/src/pages/ForecastLabPage.tsx`
  - Milestone 4: `frontend/src/pages/GeologyPage.tsx`, `frontend/src/components/metocean/WellMap.tsx`, `frontend/src/pages/MetoceanPage.tsx`, `frontend/src/pages/EvidenceCenterPage.tsx`
  - Milestone 5: `frontend/src/lib/exportSnapshot.ts`, `frontend/src/pages/DecisionsPage.tsx`, `frontend/src/App.tsx`, `frontend/src/lib/chartTheme.ts`, `scripts/e2e_verify.py`
- **Commands & Results**:
  - `npm --prefix frontend run typecheck` -> **0 errors**
  - `npm --prefix frontend run lint` -> **0 errors**
  - `npm --prefix frontend run build` -> **built `frontend/dist` in 1m 40s** (2288 modules transformed)


