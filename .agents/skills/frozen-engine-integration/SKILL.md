---
name: frozen-engine-integration
description: Use when implementing API, model inference, scenario input, fallback or economic comparison.
---
# frozen-engine-integration
Read docs/ENGINE_CONTRACT.md and engine/inference6.py. Run smoke script; preserve model checksums. Load only bundled model. Use strict exact 20 numeric keys, safe API errors, no retraining. Output mapping from infer unchanged; all HOLD; show OOD and censoring. Test both presets, invalid inputs and true network execution. Do not simulate backend with fixtures in shipped UI.
