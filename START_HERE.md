# Capacity Planner V2 | Restored Antigravity starter
This is a workspace handoff, NOT an implemented web app. Extract the ZIP; open the inner `Capacity_Planner_V2_Starter` folder in Google Antigravity. Do not open a parent directory containing unrelated projects. Use a new Git repository and keep the provided baseline files. No accounts, secret keys or external services required for core local demo.

## Quick start (Windows PowerShell)
1. Install Git, Node 22+ (check current supported version for chosen stack), and Python 3.13 in your own environment. Chrome/Edge for testing. Open the workspace terminal. Inspect `docs/SKILL_REPOSITORIES.md` before installing external skills. Local custom skills are already provided in `.agents/skills/`.
2. From the workspace root, run:
```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r engine/requirements.txt
.\.venv\Scripts\python.exe scripts/smoke_engine.py
```
Mac/Linux: `python3.13 -m venv .venv`, `.venv/bin/python -m pip install -r engine/requirements.txt`, `.venv/bin/python scripts/smoke_engine.py`.
3. Open `MASTER_PROMPT.md`, copy the entire contents to the Antigravity agent. Start in planning mode if available. Confirm it has read the files and passed the smoke check, then instruct it to execute milestones in sequence. If the agent stops after planning, use `prompts/02-build-engine-and-shell.md` etc. Do not ask it to invent a different product.
4. Review milestone output before continuing. Run final verification and local demo before any public deployment.

## What is provided
- Original user instructions, product-specific design override, PRD, API contract, evidence registry, QA and demo, staged prompts, workspace rule and four local skills.
- Exact Phase 6 engine, frozen policy, seven trained models, fixtures and benchmark data. Historical Phase 3 data, corrected ERA5 and Phase 4/5 summaries. Compact Phase 1–5 archives for reproducibility. Full Phase 5 132k dataset is not bundled (optional existing separate Full ZIP); no retraining required for UI.
- Third-party repo catalog and verified install instructions, not copies of third-party skills. They are optional, not a blocker.

## Non-negotiable scope
Research/synthetic sandbox only. No actual HSSE approval, no field-validated accuracy, no live fleet claims, no invented data. Engine always returns actual decision HOLD. Pure ML and hybrid estimates are exploratory; physics is primary. All 12k Phase 6 F1C test scenarios were outside training marginal ranges, so guarded policy fell back to physics. Source engine must remain intact; do not run phase5.py or hardening.py just to start the app. Never load arbitrary user-supplied joblib/pickle.

Product name remains the approved descriptive concept; UI short name `Capacity Planner` is a provisional label, not a brand decision. Default UI English (competition technical audience), local/UTC labels explicit. Indonesian explanatory copy optional after MVP. No fake login, subscriptions, or fleet telemetry. Deadline/rubric from team brief, not official guidebook reverified.

## Recovery note
This merges the original research starter with North Sea Daylight V2. The generated frontend/backend source is not recovered. Build it anew using MASTER_PROMPT.md. Previous screenshots and README are reference only. No dark-first implementation. Check Recycle Bin/Git before discarding any old files. Commit or back up each completed milestone.
