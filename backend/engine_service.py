"""Thread-bounded wrapper around the frozen Phase 6 computational engine."""

from __future__ import annotations

import asyncio
import hashlib
import json
import sys
import threading
from pathlib import Path
from typing import Any, Callable

ROOT_DIR = Path(__file__).resolve().parents[1]
ENGINE_DIR = ROOT_DIR / "engine"
MANIFEST_PATH = ROOT_DIR / "ENGINE_SHA256.json"
POLICY_PATH = ENGINE_DIR / "locked_policy.json"

_INFER_SEMAPHORE = threading.BoundedSemaphore(2)
_infer_fn: Callable[[dict[str, float]], dict[str, Any]] | None = None
_engine_error: str | None = None
_manifest_cache: dict[str, str] | None = None
_policy_cache: dict[str, Any] | None = None


class EngineUnavailableError(RuntimeError):
    """Raised when frozen engine artifacts or inference function are unavailable."""


def verify_manifest() -> tuple[bool, dict[str, dict[str, str | bool]], str | None]:
    """Verify SHA-256 checksums of all immutable engine artifacts in ENGINE_SHA256.json."""
    global _manifest_cache
    if not MANIFEST_PATH.exists():
        return False, {}, f"Missing manifest at {MANIFEST_PATH}"

    manifest: dict[str, str] = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    _manifest_cache = manifest
    details: dict[str, dict[str, str | bool]] = {}
    all_ok = True
    for rel_path, expected in manifest.items():
        target = ROOT_DIR / rel_path
        if not target.exists():
            all_ok = False
            details[rel_path] = {"expected": expected, "actual": "missing", "match": False}
            continue
        actual = hashlib.sha256(target.read_bytes()).hexdigest()
        matched = actual == expected
        if not matched:
            all_ok = False
        details[rel_path] = {"expected": expected, "actual": actual, "match": matched}
    return all_ok, details, None if all_ok else "One or more engine artifact checksums failed verification."


def _load_locked_policy() -> dict[str, Any]:
    global _policy_cache
    if _policy_cache is None:
        _policy_cache = json.loads(POLICY_PATH.read_text(encoding="utf-8"))
    return _policy_cache


def init_engine() -> None:
    """Verify frozen checksums and import inference6.infer once without running training mains."""
    global _infer_fn, _engine_error
    if _infer_fn is not None:
        return
    try:
        ok, _, err = verify_manifest()
        if not ok:
            _engine_error = err or "Engine manifest verification failed."
            return
        engine_str = str(ENGINE_DIR.resolve())
        if engine_str not in sys.path:
            sys.path.insert(0, engine_str)
        import inference6  # type: ignore import-not-found

        _infer_fn = inference6.infer
        _load_locked_policy()
        _engine_error = None
    except Exception as exc:  # pragma: no cover - defensive runtime guard
        _infer_fn = None
        _engine_error = f"Failed to initialize frozen engine: {exc}"


def _sync_infer_bounded(params: dict[str, float]) -> dict[str, Any]:
    with _INFER_SEMAPHORE:
        assert _infer_fn is not None
        return _infer_fn(params)


async def run_inference(params: dict[str, float]) -> dict[str, Any]:
    """Execute frozen inference6.infer under bounded concurrency."""
    if _infer_fn is None:
        init_engine()
    if _infer_fn is None:
        raise EngineUnavailableError(_engine_error or "Frozen inference engine is unavailable.")
    return await asyncio.to_thread(_sync_infer_bounded, params)


def get_health() -> dict[str, Any]:
    """Return engine availability, version, and verified SHA-256 metadata."""
    if _infer_fn is None and _engine_error is None:
        init_engine()
    ok, details, err = verify_manifest()
    manifest_digest = hashlib.sha256(MANIFEST_PATH.read_bytes()).hexdigest() if MANIFEST_PATH.exists() else None
    return {
        "status": "ok" if (_infer_fn is not None and ok) else "degraded",
        "mode": "SYNTHETIC_SANDBOX",
        "actual_decision": "HOLD",
        "actual_hsse": "unknown",
        "engine_available": _infer_fn is not None and ok,
        "engine_version": "phase6-locked",
        "manifest_verified": ok,
        "manifest_sha256": manifest_digest,
        "model_sha256": details.get("engine/models.joblib", {}).get("actual"),
        "policy_sha256": details.get("engine/locked_policy.json", {}).get("actual"),
        "inference_sha256": details.get("engine/inference6.py", {}).get("actual"),
        "horizon_h": 24,
        "step_min": 15,
        "error": _engine_error or err,
    }


def get_presets() -> list[dict[str, Any]]:
    """Return the two bundled synthetic demo presets with exact raw parameter precision."""
    in_support = json.loads((ENGINE_DIR / "example_in_support.json").read_text(encoding="utf-8"))
    ood_input = json.loads((ENGINE_DIR / "example_input.json").read_text(encoding="utf-8"))
    return [
        {
            "id": "in_support_f15",
            "label": "In-Support Synthetic Case (F15-Derived)",
            "case_basis": "F15",
            "support_expectation": "in_support",
            "source_file": "engine/example_in_support.json",
            "provenance": "Synthetic scenario inside marginal F15 training support; triggers 4 h physics risk alert.",
            "description": (
                "High initial fill (8.46 / 13.00 m3) and inflow (4.78 m3/h) reach projected no-transfer fill "
                "near 0.95 h before 8.50 h first simulated discharge, illustrating guarded option comparison."
            ),
            "params": in_support,
        },
        {
            "id": "ood_f1c",
            "label": "Out-of-Support Weather Shift (F1C-Derived)",
            "case_basis": "F1C",
            "support_expectation": "outside_support",
            "source_file": "engine/example_input.json",
            "provenance": "Synthetic scenario with severe wind/wave and slopes outside marginal F15 training support.",
            "description": (
                "Rough sea state (wind 18.50 m/s, Hs 5.17 m) exceeds training bounds on 4 metocean features, "
                "triggering automatic physics fallback and isolating raw AI outputs as research only."
            ),
            "params": ood_input,
        },
    ]


FIELD_METADATA: list[dict[str, Any]] = [
    {"key": "cap", "label": "Nominal storage capacity", "unit": "m3", "group": "Inventory", "tier": "basic", "constraint": "> 0", "step": 0.1},
    {"key": "fill", "label": "Current synthetic fill", "unit": "m3", "group": "Inventory", "tier": "basic", "constraint": "0 <= fill < cap", "step": 0.1},
    {"key": "rate", "label": "Current inflow rate", "unit": "m3/h", "group": "Inventory", "tier": "basic", "constraint": "> 0 (drives physics)", "step": 0.1},
    {"key": "rate_prev", "label": "Previous inflow rate", "unit": "m3/h", "group": "Inventory", "tier": "advanced", "constraint": "> 0", "step": 0.1},
    {"key": "eta", "label": "Planned vessel ETA", "unit": "h", "group": "Vessel", "tier": "basic", "constraint": ">= 0 (plus 1.5 h setup)", "step": 0.25},
    {"key": "transfer_rate", "label": "Nominal transfer rate", "unit": "m3/h", "group": "Vessel", "tier": "basic", "constraint": "> 0", "step": 0.25},
    {"key": "booked", "label": "Booked discharge volume", "unit": "m3", "group": "Vessel", "tier": "basic", "constraint": "> 0", "step": 0.5},
    {"key": "wind", "label": "Initial 10 m wind speed", "unit": "m/s", "group": "Metocean", "tier": "basic", "constraint": ">= 0", "step": 0.25},
    {"key": "wave", "label": "Initial significant wave height (Hs)", "unit": "m", "group": "Metocean", "tier": "basic", "constraint": ">= 0", "step": 0.1},
    {"key": "wind_slope", "label": "Wind trend slope", "unit": "m/s/h", "group": "Metocean", "tier": "advanced", "constraint": "finite", "step": 0.01},
    {"key": "wave_slope", "label": "Wave height trend slope", "unit": "m/h", "group": "Metocean", "tier": "advanced", "constraint": "finite", "step": 0.01},
    {"key": "wind_limit", "label": "Hypothetical wind limit", "unit": "m/s", "group": "Metocean", "tier": "basic", "constraint": "paired (12, 3) or (15, 4)", "step": 3},
    {"key": "wave_limit", "label": "Hypothetical wave Hs limit", "unit": "m", "group": "Metocean", "tier": "basic", "constraint": "paired (12, 3) or (15, 4)", "step": 1},
    {"key": "diam", "label": "Hole diameter", "unit": "in", "group": "Geology & rate", "tier": "advanced", "constraint": "> 0 (ML & calculator)", "step": 0.25},
    {"key": "rop", "label": "Rate of penetration (ROP)", "unit": "m/h", "group": "Geology & rate", "tier": "advanced", "constraint": "> 0 (ML & calculator)", "step": 0.5},
    {"key": "age", "label": "Hours since reference ROP", "unit": "h", "group": "Geology & rate", "tier": "advanced", "constraint": ">= 0", "step": 0.25},
    {"key": "load", "label": "Drilling load fraction", "unit": "fraction", "group": "Geology & rate", "tier": "advanced", "constraint": "(0, 1]", "step": 0.05},
    {"key": "wash", "label": "Hole enlargement multiplier", "unit": "multiplier", "group": "Geology & rate", "tier": "advanced", "constraint": "> 0", "step": 0.02},
    {"key": "bulk", "label": "Cuttings bulk multiplier", "unit": "multiplier", "group": "Geology & rate", "tier": "advanced", "constraint": "> 0", "step": 0.05},
    {"key": "route", "label": "Stream routing fraction", "unit": "fraction", "group": "Geology & rate", "tier": "advanced", "constraint": "[0, 1]", "step": 0.05},
]


def get_schema() -> dict[str, Any]:
    """Return complete engine contract, bounds, policy thresholds, options, and proxy assumptions."""
    policy = _load_locked_policy()
    bounds = policy["bounds"]
    fields = []
    for item in FIELD_METADATA:
        lo, hi = bounds[item["key"]]
        fields.append({**item, "training_min": lo, "training_max": hi})

    return {
        "engine_version": "phase6-locked",
        "horizon_h": 24,
        "step_min": 15,
        "t0_risk_horizon_h": 4,
        "setup_h": 1.5,
        "fields": fields,
        "paired_envelopes": [
            {"wind_limit": 12.0, "wave_limit": 3.0, "label": "Hypothetical Envelope A (12 m/s wind, 3 m Hs)"},
            {"wind_limit": 15.0, "wave_limit": 4.0, "label": "Hypothetical Envelope B (15 m/s wind, 4 m Hs)"},
        ],
        "locked_policy": {
            "enabled": policy["enabled"],
            "margin_million": policy["margin"],
            "allow_physics_disadvantage_million": policy["allow"],
            "rescue_threshold": policy["rescue_threshold"],
            "balanced_threshold": policy["balanced_threshold"],
            "residual90_h": policy["residual90"],
            "bounds": bounds,
        },
        "options": [
            {
                "option": "baseline",
                "label": "Baseline Schedule",
                "description": "Scheduled ETA with nominal synthetic capacity.",
                "response_cost_proxy_million": 0.0,
                "response_fuel_proxy_L": 0.0,
            },
            {
                "option": "advance_2h",
                "label": "Advance vessel ETA by 2 h (scenario)",
                "description": "Scenario: shift planned vessel ETA 2 h earlier (still requires 1.5 h setup inside weather limits).",
                "response_cost_proxy_million": 0.5,
                "response_fuel_proxy_L": 15.0,
            },
            {
                "option": "reserve_2m3",
                "label": "Reserve +2 m3",
                "description": "Allocate 2 m3 synthetic buffer storage capacity.",
                "response_cost_proxy_million": 1.2,
                "response_fuel_proxy_L": 20.0,
            },
            {
                "option": "combined",
                "label": "Combined (-2 h + 2 m3)",
                "description": "Scenario: shift planned vessel ETA 2 h earlier and add 2 m3 buffer capacity.",
                "response_cost_proxy_million": 1.7,
                "response_fuel_proxy_L": 35.0,
            },
        ],
        "proxy_economics": {
            "blocked_cost_million_per_h": 4.0,
            "blocked_fuel_L_per_h": 60.0,
            "co2_kg_per_L": 2.7,
            "note": "Illustrative proxy parameters only; not verified rig NPT rates, vessel tariffs, or actual cash savings.",
        },
        "assumptions": [
            "Mode is SYNTHETIC_SANDBOX; all actual operational decisions remain HOLD and actual HSSE remains unknown.",
            "Time-to-full assumes no waste transfer and is capped at 24 h.",
            "First simulated discharge requires eta (minus 2 h if advanced) plus 1.5 h setup inside hypothetical weather limits, capped at 24 h.",
            "Blocked inflow equivalent is rejected potential inflow divided by potential rate, not rig downtime or NPT.",
            "Validation residual ranges are 90th-percentile synthetic validation residuals (full +/-2.95 h, release +/-14.00 h, blocked +/-7.26 h); not calibrated confidence intervals.",
        ],
    }
