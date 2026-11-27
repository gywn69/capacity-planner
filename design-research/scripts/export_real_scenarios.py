"""Export verified frozen Phase 6 scenario inference results for isolated prototypes."""

from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[2]
ENGINE_DIR = ROOT_DIR / "engine"
OUT_PATH = ROOT_DIR / "design-research" / "prototypes" / "data" / "scenarios.json"

sys.path.insert(0, str(ROOT_DIR))
sys.path.insert(0, str(ENGINE_DIR))

from backend.engine_service import FIELD_METADATA, get_presets, get_schema  # noqa: E402
from inference6 import infer  # noqa: E402


def assert_close(actual: object, expected: object, path: str = "result") -> None:
    if isinstance(expected, bool) or expected is None or isinstance(expected, str):
        assert type(actual) is type(expected) and actual == expected, f"Mismatch at {path}: {actual!r} != {expected!r}"
    elif isinstance(expected, (float, int)):
        assert isinstance(actual, (float, int)) and math.isclose(
            float(actual), float(expected), rel_tol=1e-9, abs_tol=1e-9
        ), f"Numeric mismatch at {path}: {actual!r} != {expected!r}"
    elif isinstance(expected, dict):
        assert isinstance(actual, dict) and set(actual) == set(expected), f"Key mismatch at {path}"
        for k in expected:
            assert_close(actual[k], expected[k], f"{path}.{k}")
    elif isinstance(expected, list):
        assert isinstance(actual, list) and len(actual) == len(expected), f"Length mismatch at {path}"
        for i, (a, b) in enumerate(zip(actual, expected)):
            assert_close(a, b, f"{path}[{i}]")


def main() -> None:
    manifest = json.loads((ROOT_DIR / "ENGINE_SHA256.json").read_text(encoding="utf-8"))
    verified_hashes: dict[str, str] = {}
    for rel_path, expected_sha in manifest.items():
        actual_sha = hashlib.sha256((ROOT_DIR / rel_path).read_bytes()).hexdigest()
        assert actual_sha == expected_sha, f"Checksum mismatch for {rel_path}"
        verified_hashes[rel_path] = actual_sha

    schema = get_schema()
    presets = get_presets()

    fixture_map = {
        "in_support_f15": ENGINE_DIR / "example_in_support_output.json",
        "ood_f1c": ENGINE_DIR / "example_output.json",
    }

    evaluated_presets: list[dict[str, object]] = []
    for preset in presets:
        pid = preset["id"]
        params = preset["params"]
        live_result = infer(params)
        expected_result = json.loads(fixture_map[pid].read_text(encoding="utf-8"))
        assert_close(live_result, expected_result, pid)
        assert live_result["actual_decision"] == "HOLD"
        assert live_result["actual_hsse"] == "unknown"
        assert all(opt["actual_decision"] == "HOLD" for opt in live_result["options"])
        evaluated_presets.append(
            {
                **preset,
                "result": live_result,
            }
        )

    payload = {
        "engine_version": schema["engine_version"],
        "horizon_h": schema["horizon_h"],
        "step_min": schema["step_min"],
        "t0_risk_horizon_h": schema["t0_risk_horizon_h"],
        "setup_h": schema["setup_h"],
        "manifest_verified": True,
        "manifest_count": len(verified_hashes),
        "model_sha256": verified_hashes.get("engine/models.joblib"),
        "policy_sha256": verified_hashes.get("engine/locked_policy.json"),
        "inference_sha256": verified_hashes.get("engine/inference6.py"),
        "fields": schema["fields"] if schema.get("fields") else FIELD_METADATA,
        "paired_envelopes": schema["paired_envelopes"],
        "locked_policy": schema["locked_policy"],
        "proxy_economics": schema["proxy_economics"],
        "assumptions": schema["assumptions"],
        "presets": evaluated_presets,
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(f"Wrote verified frozen scenarios to {OUT_PATH} ({len(evaluated_presets)} presets, {len(verified_hashes)} hashes)")


if __name__ == "__main__":
    main()
