"""Backend API contract, fixture equivalence, and evidence integrity tests."""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend import engine_service
from backend.main import app

ROOT_DIR = Path(__file__).resolve().parents[2]
ENGINE_DIR = ROOT_DIR / "engine"


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


def _assert_close_recursive(actual: object, expected: object, path: str = "result") -> None:
    if isinstance(expected, bool) or expected is None or isinstance(expected, str):
        assert type(actual) is type(expected) and actual == expected, f"Mismatch at {path}: {actual!r} != {expected!r}"
    elif isinstance(expected, (int, float)):
        assert isinstance(actual, (int, float)) and not isinstance(actual, bool), f"Non-numeric at {path}"
        assert math.isclose(actual, expected, rel_tol=1e-7, abs_tol=1e-7), f"Float mismatch at {path}: {actual} vs {expected}"
    elif isinstance(expected, dict):
        assert isinstance(actual, dict) and set(actual) == set(expected), f"Keys mismatch at {path}"
        for key in expected:
            _assert_close_recursive(actual[key], expected[key], f"{path}.{key}")
    elif isinstance(expected, list):
        assert isinstance(actual, list) and len(actual) == len(expected), f"List mismatch at {path}"
        for idx, (a_item, e_item) in enumerate(zip(actual, expected)):
            _assert_close_recursive(a_item, e_item, f"{path}[{idx}]")
    else:  # pragma: no cover
        raise AssertionError(f"Unsupported type at {path}: {type(expected)}")


def test_health_and_checksums(client: TestClient) -> None:
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["engine_available"] is True
    assert data["manifest_verified"] is True
    assert data["engine_version"] == "phase6-locked"
    assert data["actual_decision"] == "HOLD"
    assert data["actual_hsse"] == "unknown"


def test_presets_and_schema_contract(client: TestClient) -> None:
    presets_resp = client.get("/api/presets")
    assert presets_resp.status_code == 200
    presets = presets_resp.json()["presets"]
    assert len(presets) == 2
    assert {p["id"] for p in presets} == {"in_support_f15", "ood_f1c"}

    schema_resp = client.get("/api/schema")
    assert schema_resp.status_code == 200
    schema = schema_resp.json()
    assert len(schema["fields"]) == 20
    assert len(schema["options"]) == 4


def test_forecast_in_support_fixture_equivalence_and_hold(client: TestClient) -> None:
    payload = json.loads((ENGINE_DIR / "example_in_support.json").read_text(encoding="utf-8"))
    expected = json.loads((ENGINE_DIR / "example_in_support_output.json").read_text(encoding="utf-8"))

    resp = client.post("/api/forecast", json=payload)
    assert resp.status_code == 200
    body = resp.json()
    assert body["engine_version"] == "phase6-locked"
    assert body["input"] == {k: float(v) for k, v in payload.items()}

    result = body["result"]
    _assert_close_recursive(result, expected)
    assert result["actual_decision"] == "HOLD"
    assert result["actual_hsse"] == "unknown"
    assert all(opt["actual_decision"] == "HOLD" and opt["actual_hsse"] == "unknown" for opt in result["options"])
    assert result["outside_training_marginal_range"] == []
    assert result["risk4"]["physics_alert"] is True
    assert result["risk4"]["guarded_alert"] is True


def test_forecast_ood_fixture_equivalence_and_fallback(client: TestClient) -> None:
    payload = json.loads((ENGINE_DIR / "example_input.json").read_text(encoding="utf-8"))
    expected = json.loads((ENGINE_DIR / "example_output.json").read_text(encoding="utf-8"))

    resp = client.post("/api/forecast", json=payload)
    assert resp.status_code == 200
    result = resp.json()["result"]
    _assert_close_recursive(result, expected)
    assert set(result["outside_training_marginal_range"]) == {"wind", "wave", "wind_slope", "wave_slope"}
    assert result["ai_advisory_status"] == "research_only_outside_training_support"
    assert result["ai_policy_switch"] is False
    assert result["risk4"]["ai_rescue_used"] is False
    assert result["actual_decision"] == "HOLD"


def test_forecast_rejects_invalid_inputs_with_422(client: TestClient) -> None:
    base = json.loads((ENGINE_DIR / "example_in_support.json").read_text(encoding="utf-8"))

    bad_mutations = [
        {"fill": base["cap"]},
        {"fill": base["cap"] + 1.0},
        {"fill": -0.5},
        {"eta": -1.0},
        {"rate": 0.0},
        {"load": 0.0},
        {"load": 1.2},
        {"route": 1.5},
        {"wind_limit": 13.0, "wave_limit": 3.0},
        {"wind_limit": 12.0, "wave_limit": 4.0},
        {"rop": True},
        {"extra_key": 1.0},
    ]
    for mutation in bad_mutations:
        bad_payload = {**base, **mutation}
        resp = client.post("/api/forecast", json=bad_payload)
        assert resp.status_code == 422, f"Expected 422 for {mutation}, got {resp.status_code}"

    missing = dict(base)
    missing.pop("rate")
    assert client.post("/api/forecast", json=missing).status_code == 422

    # Non-finite string/NaN raw JSON test
    raw_nan = json.dumps({**base, "rate": 1.0}).replace('"rate": 1.0', '"rate": NaN')
    nan_resp = client.post("/api/forecast", content=raw_nan, headers={"Content-Type": "application/json"})
    assert nan_resp.status_code == 422


def test_forecast_returns_503_when_engine_unavailable(client: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    async def _fail(_: dict[str, float]):
        raise engine_service.EngineUnavailableError("Simulated missing model")

    monkeypatch.setattr("backend.main.run_inference", _fail)
    base = json.loads((ENGINE_DIR / "example_in_support.json").read_text(encoding="utf-8"))
    resp = client.post("/api/forecast", json=base)
    assert resp.status_code == 503
    assert resp.json()["detail"]["actual_decision"] == "HOLD"


def test_evidence_allowlist_counts_and_null_preservation(client: TestClient) -> None:
    # Encoded traversal and unknown dataset names are rejected by static allowlist
    assert client.get("/api/evidence/..%2F..%2Fetc%2Fpasswd").status_code == 404
    assert client.get("/api/evidence/%2e%2e").status_code == 404
    assert client.get("/api/evidence/nonexistent_dataset").status_code == 404

    episodes = client.get("/api/evidence/episodes").json()
    assert episodes["row_count"] == 4
    for row in episodes["rows"]:
        assert row["actual_initial_inventory"] is None
        assert row["actual_capacity"] is None
        assert row["actual_release_utc"] is None

    intervals = client.get("/api/evidence/drilling_intervals").json()
    assert intervals["row_count"] == 27
    assert intervals["rows"][0]["operator_rop_min"] is None

    lith = client.get("/api/evidence/lithology_segments").json()
    assert lith["row_count"] == 17
    assert lith["rows"][0]["lithology"] is None

    metocean = client.get("/api/evidence/metocean_integrated").json()
    assert metocean["row_count"] == 274

    wells = client.get("/api/evidence/well_locations").json()
    assert wells["row_count"] == 2

    benchmarks = client.get("/api/benchmarks").json()
    assert len(benchmarks["summary_findings"]) == 4
    assert benchmarks["phase6"]["regression_validation"]["row_count"] == 36
    assert benchmarks["phase5"]["shap_importance"]["row_count"] == 22

    raw_zip = client.get("/api/evidence/volve_raw_zip/download")
    assert raw_zip.status_code == 200
    assert raw_zip.headers["content-type"] == "application/zip"
