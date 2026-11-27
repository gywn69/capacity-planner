# Integration contract — frozen Phase 6
Read engine/inference6.py, phase5.py and example output JSON. All 20 keys exact; JSON numeric finite only, booleans invalid. Do not accept file uploads as executable code. Model is joblib/pickle: only load bundled trusted artifact, verify manifest; no external downloads. Python 3.13 used for pack smoke check; use pinned requirements. Do not run hardening.py/phase5.py main on app startup. Engine imports phase5/hardening as top-level modules; run with `engine/` on sys.path (absolute resolved path) or carefully wrap without altering original module code. Import once per worker, use bounded inference concurrency and handle exceptions. API should bind localhost by default. No production security claim.

| Key | Unit / role | Constraint |
|---|---|---|
| diam | inches | >0 |
| rop | m/h | >0 |
| age | hours since reference ROP | >=0 |
| load | fraction of planned drilling | (0,1] |
| wash | hole enlargement area multiplier | >0 |
| bulk | bulk volume multiplier | >0 |
| route | fraction routed to stream | [0,1] |
| cap | nominal storage m3 | >0 |
| fill | current observed/synthetic fill m3 | 0 <= fill < cap |
| rate | current observed/synthetic inflow m3/h | >0 |
| rate_prev | previous inflow m3/h | >0 |
| eta | planned arrival hours from evaluation | >=0 |
| wind | m/s | >=0 |
| wave | significant wave height m | >=0 |
| wind_slope | m/s/h | signed finite |
| wave_slope | m/h | signed finite |
| wind_limit | m/s hypothetical | paired 12 or 15 |
| wave_limit | m hypothetical | paired 3 or 4 |
| transfer_rate | m3/h | >0 |
| booked | booked discharge volume m3 | >0 |

Constraints above are existing inference validation. UI may warn about extremes; keep training min/max distinct from physical constraints. Range check is marginal, not calibrated OOD. All 12k F1C test scenarios outside support. Source `locked_policy.json` includes bounds; show actual violating keys and values. In-support demo `example_in_support.json`; OOD demo `example_input.json`. Inputs are synthetic, not actual historical inventory. `rate` directly drives physics, geological fields influence ML and optional calculator; do not silently imply physics uses them if rate unchanged. Model uses fixed 1.5h setup and a damped trend; no live weather query. Four fixed options. 24h horizon, 15m simulation step; t0 risk alert horizon 4h. `full` = potential time-to-full without transfer, `release` = first simulated discharge not full unloading/restart, `blocked` = rejected potential inflow equivalent hours not rig NPT. `actual_decision` always HOLD, `actual_hsse` unknown.

## Proposed API (agent implements, not existing)
- GET /api/health : engine available, version, manifest hash (no secrets).
- GET /api/presets : two fixtures with IDs, labels, provenance, params.
- GET /api/schema : units, constraints, bounds, option mapping, assumptions.
- POST /api/forecast : body exactly the 20-key JSON; Pydantic strict validation + engine validation, return `{run_id, evaluated_at_utc, engine_version, input, result}`. `result` is infer return unchanged. 422 for validation, 503 if model unavailable, 500 generic failure with run ID; no traceback to UI. Do not cache across mutated params; previous result marked stale. Use real inference for each run; no static response as success.
- GET /api/evidence/{name} : fixed allowlist from evidence registry, JSON (CSV null -> JSON null) or file downloads. No arbitrary path traversal. Prefer modest summaries, paginate large activity/benchmark data if needed. Raw zip explicit allowed download only.
- GET /api/benchmarks : Phase4/5/6 named summaries and metadata, not merged without split labels.
- Export JSON/CSV locally from last successful result, include inputs, source, timestamp, model version, HOLD, units, assumptions, warnings and results. No export of stale output without explicit old-run label.

## Output mapping
Read all exact fields from fixtures. `risk4.physics_alert`, `risk4.guarded_alert`, `risk4.ai_rescue_used`, `risk4.ai_score_uncalibrated_research`; display latter as model score (0–1), never probability/confidence. `outside_training_marginal_range` array, `ai_advisory_status`, `conditional_cost_min` per model, `guarded_sandbox_option`, `ai_policy_switch`. `options` has per-model `*_full_h`, `*_release_h`, `*_blocked_h`, `*_cost_proxy_million`, `*_co2_proxy_kg`, response cost/fuel, residual bands. Actual HOLD for every row. Bands clipped to 0..24, based on 90th percentile validation residual, not guaranteed coverage. AI outside support visible only in Research section. Gate from frozen policy: support + model agreement + cost conditions; do not recreate via frontend. `guarded_alert` OR rescue never cancels physics.

## Economic sensitivity separate from engine
Frozen cost proxy = 4 × blocked_h + response_cost_proxy_million. CO2 proxy = 2.7 × (60 × blocked_h + response_fuel_proxy_L). Values in million IDR and kg. Fixed response cost [0,.5,1.2,1.7], fuel [0,15,20,35]. Editable hypothetical assumptions calculate separate sensitivity for same predicted blocked values and fixed/user-labelled response parameters; do not relabel as engine policy, verified cost, or actual cash. Δ option minus baseline. Pareto dominance on two minimized proxy dimensions; equal vectors do not strictly dominate. No hardcoded carbon price. Unknown actual HSSE always HOLD, simulated eligibility can never change actual status.
