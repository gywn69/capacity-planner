# 02-build-engine-and-shell

Read MASTER_PROMPT.md and relevant docs before this stage. Respect project rules and preserve frozen engine.

Implement P0 vertical slice: FastAPI strict request schema and whitelist evidence endpoints; call frozen infer, return unchanged result. Test both fixtures, invalid values and HOLD. Scaffold React/Vite TS with real API client, route shell, semantic design tokens, shared scenario state. Implement Operations preset load, edit, run, result and stale/error handling. Run build and E2E smoke. Do not start model training. If runtime unavailable, report and do not fake success.

Use the V2 light token system from redesign-v2/01_REDESIGN_SPEC.md from the first implementation. Do not build the old dark theme.
