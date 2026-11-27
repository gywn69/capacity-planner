# Claims ledger — Phase 6

## Prior-art check (27 Nov 2026)
- WO2022245411A1: https://patents.google.com/patent/WO2022245411A1/en — already describes estimated free cuttings storage capacity and remaining drilling time/feet using geometry and formation-density data. Do not claim first time-to-full forecasting.
- SPE-192793-MS: https://twma.co.uk/media/fztf5jd2/adipec_2018_paper_-_spe-192793-ms_-_drilling_waste_management_-_solutions_that_optimise_drilling_reduce_well_cost_and_improve_environmental_performance.pdf — indexed abstract/excerpts describe skip-and-ship weather/logistics downtime and alternative offshore processing. Full manuscript not audited in Phase 6. Not evidence of our savings.
- Managing offshore drill cuttings waste for improved sustainability: https://www.sciencedirect.com/science/article/abs/pii/S0959652617314907 — abstract describes multicriteria sustainability decision support, including technical, occupational health, economic and environmental dimensions. Do not claim first multi-criteria waste decision support.
- Data-driven real-time prediction of cutting's transport index in directional wellbores: https://doi.org/10.1016/j.ptlrs.2025.11.010 — indexed abstract describes hybrid ML for downhole transport index; different prediction target. Do not claim first hybrid ML for drill cuttings.
- Halliburton case: https://www.halliburton.com/en/resources/cuttings-management-system-saves-operator-406k — provider-reported example of integrated drying/storage and vessel management. Not an independent benchmark of our system.
Target differentiation: a reproducible scenario-based integration of geological waste inflow, weather-dependent transfer availability, physics/AI risk advisory, and conditional response ranking with explicit uncertainty and eligibility constraints. No exhaustive patent search, freedom-to-operate opinion or global novelty claim.

## Allowed claims
- Historical reports and ERA5 supply problem context; synthetic cases support model development.
- Seven models trained in Phase 5. New Phase 6 test uses frozen model weights; 12k new synthetic scenarios, not real incidents.
- Physics wins blocked-time MAE in all three Phase 6 new sets. Balanced classifier has modestly better recall than physics on each new set, but research only outside support.
- Guarded policy has zero switches across new tests because marginal training support fails. This demonstrates fallback activation, not superiority or safety.
- Cost/time/CO2 reductions only in synthetic conditional cases. All actual decisions HOLD.

## Forbidden/unsupported claims
- Actual savings, actual NPT reduction, actual 99% accuracy, safe wind/wave threshold, validated field AI, independently verified global novelty, calibrated actual inventory or ISO tank mass. 50 t reported transfer is not capacity. 74.75 h historical no-drill intervals are not entirely recoverable hours. No claiming that fallback ensures safe real operation.

## Team handoff priorities
Geology: obtain actual storage time series, nominal/effective capacity and waste measurement; test external historical well or campaign and as-issued weather forecast if available. Kesling: approved HSSE/DP limits, waste stream compatibility and transfer authorization, measured fuel factors and handling exposure. Business case: marginal cost vs released rig capacity, incremental vessel and reserve costs, fuel and implementation costs. All: independent review of official guidebook and evidence before submission. User brief weights: technical 30%, cost 25%, readiness 20%, safety/environment 15%, collaboration 10%; not an official rubric re-verification.
