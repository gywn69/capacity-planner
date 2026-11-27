"""Allowlisted evidence dataset loader, CSV null-preserving parser, and benchmark summaries."""

from __future__ import annotations

import csv
import json
import math
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parents[1]

EVIDENCE_REGISTRY: dict[str, dict[str, Any]] = {
    # Phase 3 historical logs, geology, metocean, and spatial evidence
    "episodes": {
        "rel_path": "evidence/phase3/episodes.csv",
        "title": "Volve F15 / F1C No-Drill Episodes",
        "category": "phase3",
        "evidence_class": "Historical DDR log extract (with unknown inventory/capacity/release fields)",
        "limitations": "4 episodes totaling 74.75 h no-drill; not all avoidable downtime; initial fill, capacity, and release UTC are null.",
        "downloadable": True,
        "format": "csv",
    },
    "activity_clean": {
        "rel_path": "evidence/phase3/activity_clean.csv",
        "title": "Cleaned Daily Drilling Report Activity Log",
        "category": "phase3",
        "evidence_class": "Historical DDR activity log with report/field locators",
        "limitations": "126 activity intervals across F15 and F1C; operational remarks only, no waste tank sensor log.",
        "downloadable": True,
        "format": "csv",
    },
    "activity_gaps": {
        "rel_path": "evidence/phase3/activity_gaps.csv",
        "title": "Logged Activity Time Gaps",
        "category": "phase3",
        "evidence_class": "Derived audit from DDR timestamps",
        "limitations": "Captures unlogged gap duration between sequential DDR activity entries.",
        "downloadable": True,
        "format": "csv",
    },
    "daily_reconciliation": {
        "rel_path": "evidence/phase3/daily_reconciliation.csv",
        "title": "Daily Depth Reconciliation",
        "category": "phase3",
        "evidence_class": "Historical DDR daily depth summary",
        "limitations": "Reconciles reported 24 h drilled distance against interval sum.",
        "downloadable": True,
        "format": "csv",
    },
    "drilling_intervals": {
        "rel_path": "evidence/phase3/drilling_intervals.csv",
        "title": "Drilling Intervals & Nominal Hole Volume",
        "category": "phase3",
        "evidence_class": "Historical DDR intervals + nominal cylinder geometry calculation",
        "limitations": "27 intervals (14 F15 at 12.25 in, 13 F1C at 17.5 in; 198.78 m3 nominal). Nominal hole volume is not actual waste volume.",
        "downloadable": True,
        "format": "csv",
    },
    "formation_tops": {
        "rel_path": "evidence/phase3/formation_tops.csv",
        "title": "Formation Marker Correlation",
        "category": "phase3",
        "evidence_class": "Historical geological marker correlation (Phase 2)",
        "limitations": "F15 formation correlation is marker-based, not direct cuttings lithology observation.",
        "downloadable": True,
        "format": "csv",
    },
    "lithology_segments": {
        "rel_path": "evidence/phase3/lithology_segments.csv",
        "title": "F1C Lithology Segments & Conflict Audit",
        "category": "phase3",
        "evidence_class": "Historical DDR lithShowInfo mapped to drilling intervals",
        "limitations": "F1C only. Includes uncovered 1364-1380 m MD and overlap_conflict 1560-1660 m MD.",
        "downloadable": True,
        "format": "csv",
    },
    "lith_show_info": {
        "rel_path": "evidence/phase3/lithShowInfo_clean.csv",
        "title": "Cleaned DDR Lithology Show Records",
        "category": "phase3",
        "evidence_class": "Historical DDR lithShowInfo entries",
        "limitations": "Raw lithology descriptions per report, showing overlap across F1C report 8 and report 10.",
        "downloadable": True,
        "format": "csv",
    },
    "fluid_clean": {
        "rel_path": "evidence/phase3/fluid_clean.csv",
        "title": "Drilling Mud Fluid Reference",
        "category": "phase3",
        "evidence_class": "Historical DDR fluid check records",
        "limitations": "Mud density (e.g. 1.40 sg oil-based mud) is fluid density, not cuttings bulk density.",
        "downloadable": True,
        "format": "csv",
    },
    "logistics_events": {
        "rel_path": "evidence/phase3/logistics_events.csv",
        "title": "Historical Vessel & Waste Transfer Events",
        "category": "phase3",
        "evidence_class": "Historical DDR logistics log",
        "limitations": "Slurry transfer distinct from skip delivery; F1C 50 t (40 t + 10 t) is transferred mass, not volume or capacity.",
        "downloadable": True,
        "format": "csv",
    },
    "metocean_integrated": {
        "rel_path": "evidence/phase3/metocean_integrated.csv",
        "title": "Synchronized ERA5 Reanalysis & DDR WOW Log",
        "category": "phase3",
        "evidence_class": "ECMWF ERA5 hourly reanalysis + DDR waiting-on-weather minutes",
        "limitations": "274 hourly records (168 F15, 106 F1C). Retrospective reanalysis, not live forecast or DP clearance limit.",
        "downloadable": True,
        "format": "csv",
    },
    "era5_corrected": {
        "rel_path": "evidence/phase3/era5_corrected.csv",
        "title": "Corrected ECMWF ERA5 Hourly Series",
        "category": "phase3",
        "evidence_class": "ECMWF ERA5 hourly reanalysis",
        "limitations": "Corrected wind direction calculation across 274 hourly samples.",
        "downloadable": True,
        "format": "csv",
    },
    "well_locations": {
        "rel_path": "evidence/phase3/well_locations.csv",
        "title": "Volve Wellbore Coordinates (SODIR FactPages)",
        "category": "phase3",
        "evidence_class": "Public regulatory wellbore reference (ED50 UTM31 + WGS84)",
        "limitations": "Wells F-15 (NPD 6184) and F-1 C (NPD 7405) are ~9.5 m apart at 91 m water depth; context only, no AIS/routes.",
        "downloadable": True,
        "format": "csv",
    },
    "replay_summary": {
        "rel_path": "evidence/phase3/replay_summary.csv",
        "title": "Phase 3 Conditioned Replay Summary",
        "category": "phase3",
        "evidence_class": "Conditioned synthetic replay",
        "limitations": "Conditioned on observed stop/resume windows; not independent field validation.",
        "downloadable": True,
        "format": "csv",
    },
    "rop_hindcast": {
        "rel_path": "evidence/phase3/rop_hindcast.csv",
        "title": "Retrospective ROP Hindcast",
        "category": "phase3",
        "evidence_class": "Retrospective interval-to-interval ROP persistence check",
        "limitations": "25 transitions across F15 and F1C; naive constant-rate baseline only.",
        "downloadable": True,
        "format": "csv",
    },
    # Phase 4 benchmarks
    "phase4_alarm": {
        "rel_path": "evidence/phase4/alarm_summary.csv",
        "title": "Phase 4 Alarm Benchmark",
        "category": "phase4",
        "evidence_class": "Synthetic simulation (12,096 scenarios)",
        "limitations": "Synthetic capacity and weather thresholds across 12,096 simulated scenarios.",
        "downloadable": True,
        "format": "csv",
    },
    "phase4_decision": {
        "rel_path": "evidence/phase4/decision_summary.csv",
        "title": "Phase 4 Decision Policy Benchmark",
        "category": "phase4",
        "evidence_class": "Synthetic simulation (12,096 scenarios)",
        "limitations": "Illustrative proxy cost/CO2 models over synthetic stop hours.",
        "downloadable": True,
        "format": "csv",
    },
    "phase4_economic": {
        "rel_path": "evidence/phase4/economic_sensitivity.csv",
        "title": "Phase 4 Economic Sensitivity Grid",
        "category": "phase4",
        "evidence_class": "Synthetic sensitivity sweep (162 parameter combinations)",
        "limitations": "Sensitivity grid over synthetic stop outcomes.",
        "downloadable": True,
        "format": "csv",
    },
    "phase4_paired": {
        "rel_path": "evidence/phase4/paired_summary.csv",
        "title": "Phase 4 Paired Weather vs Schedule Comparison",
        "category": "phase4",
        "evidence_class": "Synthetic paired experiment (12,096 scenarios)",
        "limitations": "Compares weather-aware vs schedule-only policy on identical latent draws.",
        "downloadable": True,
        "format": "csv",
    },
    "phase4_weather": {
        "rel_path": "evidence/phase4/weather_summary.csv",
        "title": "Phase 4 Weather Method MAE Summary",
        "category": "phase4",
        "evidence_class": "Synthetic weather window test",
        "limitations": "Compares persistence, trend, and ensemble on capped hours.",
        "downloadable": True,
        "format": "csv",
    },
    # Phase 5 benchmarks
    "phase5_alarm": {
        "rel_path": "evidence/phase5/alarm_benchmark.csv",
        "title": "Phase 5 Alarm Benchmark",
        "category": "phase5",
        "evidence_class": "Synthetic ML benchmark (validation/test/stress)",
        "limitations": "Scenario counts: validation 4,000, test 6,000, stress 3,000.",
        "downloadable": True,
        "format": "csv",
    },
    "phase5_decision": {
        "rel_path": "evidence/phase5/decision_summary.csv",
        "title": "Phase 5 Decision Summary",
        "category": "phase5",
        "evidence_class": "Synthetic ML policy benchmark",
        "limitations": "Ungated ML policies compared on proxy cost and CO2.",
        "downloadable": True,
        "format": "csv",
    },
    "phase5_learning_curve": {
        "rel_path": "evidence/phase5/learning_curve.csv",
        "title": "Phase 5 Learning Curve",
        "category": "phase5",
        "evidence_class": "Synthetic training size curve",
        "limitations": "Validation blocked-time MAE across 1k-20k training scenarios.",
        "downloadable": True,
        "format": "csv",
    },
    "phase5_matched_fpr": {
        "rel_path": "evidence/phase5/matched_fpr_classifier.csv",
        "title": "Phase 5 Matched-FPR Classifier Summary",
        "category": "phase5",
        "evidence_class": "Synthetic classifier threshold calibration (threshold=0.407)",
        "limitations": "Balanced FPR threshold calibrated on F15 validation set.",
        "downloadable": True,
        "format": "csv",
    },
    "phase5_regression": {
        "rel_path": "evidence/phase5/regression_benchmark.csv",
        "title": "Phase 5 Regression Benchmark",
        "category": "phase5",
        "evidence_class": "Synthetic regression benchmark (4 option records per scenario)",
        "limitations": "Row counts reflect option records (n=16,000 / 24,000 / 12,000), not independent scenarios.",
        "downloadable": True,
        "format": "csv",
    },
    "phase5_shap": {
        "rel_path": "evidence/phase5/shap_importance.csv",
        "title": "Phase 5 Aggregate SHAP Feature Importance",
        "category": "phase5",
        "evidence_class": "Global aggregate SHAP on Phase 5 LightGBM model",
        "limitations": "Aggregate Phase 5 reference in mean |SHAP| hours only; not per-run attribution.",
        "downloadable": True,
        "format": "csv",
    },
    # Phase 6 hardened validation benchmarks
    "phase6_regression": {
        "rel_path": "engine/regression_validation.csv",
        "title": "Phase 6 Regression Validation",
        "category": "phase6",
        "evidence_class": "Frozen Phase 6 validation (4,000 scenarios x 4 options = 16,000 option records per split)",
        "limitations": "Physics achieves lowest MAE on all 3 targets in fresh F1C set; n=16,000 denotes option records, not independent scenarios.",
        "downloadable": True,
        "format": "csv",
    },
    "phase6_alarm": {
        "rel_path": "engine/alarm_validation.csv",
        "title": "Phase 6 Alarm Validation",
        "category": "phase6",
        "evidence_class": "Frozen Phase 6 t0 4 h alarm benchmark (4,000 scenarios per split)",
        "limitations": "Guarded OR equals physics in all 3 fresh F1C splits (0/12,000 outside support rescued). Balanced AI is research only.",
        "downloadable": True,
        "format": "csv",
    },
    "phase6_decision": {
        "rel_path": "engine/decision_validation.csv",
        "title": "Phase 6 Decision Policy Validation",
        "category": "phase6",
        "evidence_class": "Frozen Phase 6 decision benchmark (4,000 scenarios per split)",
        "limitations": "Guarded policy switches 0/12,000 on fresh F1C sets; Pure ML is worse than Physics in 2,172/4,000 fresh scenarios.",
        "downloadable": True,
        "format": "csv",
    },
    "phase6_interval_coverage": {
        "rel_path": "engine/interval_coverage.csv",
        "title": "Phase 6 Residual Band Coverage",
        "category": "phase6",
        "evidence_class": "Frozen Phase 6 90th-percentile validation residual audit",
        "limitations": "Release half-width is 14.0 h; empirical coverage drops to 80.48% under structural stress.",
        "downloadable": True,
        "format": "csv",
    },
    "phase6_support_audit": {
        "rel_path": "engine/support_audit.csv",
        "title": "Phase 6 Marginal Support Audit",
        "category": "phase6",
        "evidence_class": "Marginal min/max range audit on F1C splits",
        "limitations": "All 12,000 fresh F1C test scenarios fail at least one marginal bound (primarily weather/slopes).",
        "downloadable": True,
        "format": "csv",
    },
    "phase6_gate": {
        "rel_path": "engine/gate_validation.csv",
        "title": "Phase 6 Cost Switch Gate Grid",
        "category": "phase6",
        "evidence_class": "30-rule validation sweep for locked_policy.json",
        "limitations": "Selected margin=0, allow=2 on F15 validation (<=5% worse constraint).",
        "downloadable": True,
        "format": "csv",
    },
    "phase6_alarm_gate": {
        "rel_path": "engine/alarm_gate_validation.csv",
        "title": "Phase 6 Alarm Rescue Gate Grid",
        "category": "phase6",
        "evidence_class": "102-threshold sweep for rescue_threshold=0.43",
        "limitations": "Calibrated on F15 validation set with FPR <= physics + 0.5 percentage points.",
        "downloadable": True,
        "format": "csv",
    },
    "phase6_matched_fpr": {
        "rel_path": "engine/matched_fpr_classifier.csv",
        "title": "Phase 6 Matched-FPR Classifier Summary",
        "category": "phase6",
        "evidence_class": "Frozen classifier at threshold 0.407",
        "limitations": "Research-only metric on F1C splits because all F1C scenarios are outside marginal support.",
        "downloadable": True,
        "format": "csv",
    },
    "volve_raw_zip": {
        "rel_path": "evidence/raw/Volve_extracted_reports.zip",
        "title": "Original Extracted Volve DDR Reports Archive",
        "category": "raw",
        "evidence_class": "Original supplied WITSML/DDR report archive",
        "limitations": "Raw JSON report extracts for Volve 15/9-F-15 and 15/9-F-1 C.",
        "downloadable": True,
        "format": "zip",
    },
}


def _parse_csv_cell(raw: str) -> str | int | float | None:
    if raw is None:
        return None
    stripped = raw.strip()
    if stripped == "":
        return None
    try:
        # Keep strings containing non-numeric punctuation, ISO dates, or leading zeros like '001' intact
        if any(ch in stripped for ch in (":", "/", "#", "T")) or (
            len(stripped) > 1 and stripped.startswith("0") and not stripped.startswith("0.")
        ):
            return raw
        if "." not in stripped and "e" not in stripped.lower():
            return int(stripped)
        num = float(stripped)
        return num if math.isfinite(num) else None
    except ValueError:
        return raw


def read_csv_dataset(slug: str) -> dict[str, Any]:
    """Load an allowlisted CSV dataset preserving blank cells as None (JSON null)."""
    if slug not in EVIDENCE_REGISTRY:
        raise KeyError(slug)
    meta = EVIDENCE_REGISTRY[slug]
    if meta["format"] != "csv":
        raise ValueError(f"Dataset '{slug}' is binary ({meta['format']}); use /download endpoint.")
    file_path = ROOT_DIR / meta["rel_path"]
    if not file_path.exists():
        raise FileNotFoundError(f"Missing evidence file: {meta['rel_path']}")

    with file_path.open("r", encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        columns = list(reader.fieldnames or [])
        rows = [{col: _parse_csv_cell(row.get(col, "")) for col in columns} for row in reader]

    return {
        "name": slug,
        "title": meta["title"],
        "category": meta["category"],
        "source_file": meta["rel_path"],
        "evidence_class": meta["evidence_class"],
        "limitations": meta["limitations"],
        "downloadable": meta["downloadable"],
        "row_count": len(rows),
        "columns": columns,
        "rows": rows,
    }


def list_evidence_registry() -> list[dict[str, Any]]:
    """Return registry metadata and exact row/byte counts for all allowlisted evidence items."""
    items = []
    for slug, meta in EVIDENCE_REGISTRY.items():
        path = ROOT_DIR / meta["rel_path"]
        exists = path.exists()
        row_count: int | None = None
        if exists and meta["format"] == "csv":
            with path.open("r", encoding="utf-8-sig", newline="") as handle:
                row_count = max(0, sum(1 for _ in handle) - 1)
        items.append(
            {
                "name": slug,
                "title": meta["title"],
                "category": meta["category"],
                "source_file": meta["rel_path"],
                "evidence_class": meta["evidence_class"],
                "limitations": meta["limitations"],
                "format": meta["format"],
                "downloadable": meta["downloadable"],
                "exists": exists,
                "size_bytes": path.stat().st_size if exists else 0,
                "row_count": row_count,
            }
        )
    return items


def get_download_path(slug: str) -> tuple[Path, str]:
    """Return validated filesystem path and filename for an allowlisted download."""
    if slug not in EVIDENCE_REGISTRY:
        raise KeyError(slug)
    meta = EVIDENCE_REGISTRY[slug]
    if not meta.get("downloadable"):
        raise PermissionError(f"Download disabled for '{slug}'.")
    path = (ROOT_DIR / meta["rel_path"]).resolve()
    if not path.is_relative_to(ROOT_DIR.resolve()) or not path.exists():
        raise FileNotFoundError(meta["rel_path"])
    return path, path.name


def get_benchmarks() -> dict[str, Any]:
    """Return split-separated Phase 4, Phase 5, and Phase 6 benchmarks plus balanced computed findings."""
    p4_alarm = read_csv_dataset("phase4_alarm")
    p4_dec = read_csv_dataset("phase4_decision")
    p4_paired = read_csv_dataset("phase4_paired")
    p4_weather = read_csv_dataset("phase4_weather")

    p5_reg = read_csv_dataset("phase5_regression")
    p5_alarm = read_csv_dataset("phase5_alarm")
    p5_dec = read_csv_dataset("phase5_decision")
    p5_lc = read_csv_dataset("phase5_learning_curve")
    p5_mfpr = read_csv_dataset("phase5_matched_fpr")
    p5_shap = read_csv_dataset("phase5_shap")
    p5_meta = json.loads((ROOT_DIR / "evidence/phase5/run_metadata.json").read_text(encoding="utf-8"))

    p6_reg = read_csv_dataset("phase6_regression")
    p6_alarm = read_csv_dataset("phase6_alarm")
    p6_dec = read_csv_dataset("phase6_decision")
    p6_cov = read_csv_dataset("phase6_interval_coverage")
    p6_sup = read_csv_dataset("phase6_support_audit")
    p6_gate = read_csv_dataset("phase6_gate")
    p6_mfpr = read_csv_dataset("phase6_matched_fpr")
    locked_policy = json.loads((ROOT_DIR / "engine/locked_policy.json").read_text(encoding="utf-8"))

    # Compute exact headline summary numbers from Phase 6 CSV rows (no hardcoded fiction)
    fresh_reg = [r for r in p6_reg["rows"] if r["split"] == "fresh"]
    fresh_reg_by_target = {}
    for target in ("full", "release", "blocked"):
        subset = {r["model"]: r["MAE"] for r in fresh_reg if r["target"] == target}
        fresh_reg_by_target[target] = subset

    p6_fresh_guarded = next(
        r for r in p6_dec["rows"] if r["split"] == "fresh" and r["policy"] == "guarded"
    )
    p6_stress_new_guarded = next(
        r for r in p6_dec["rows"] if r["split"] == "stress_new" and r["policy"] == "guarded"
    )
    p6_structural_guarded = next(
        r for r in p6_dec["rows"] if r["split"] == "structural" and r["policy"] == "guarded"
    )
    total_f1c_switches = (
        int(p6_fresh_guarded["switched_vs_physics"])
        + int(p6_stress_new_guarded["switched_vs_physics"])
        + int(p6_structural_guarded["switched_vs_physics"])
    )
    total_f1c_scenarios = (
        int(p6_fresh_guarded["n"])
        + int(p6_stress_new_guarded["n"])
        + int(p6_structural_guarded["n"])
    )
    p6_fresh_pure_ml = next(
        r for r in p6_dec["rows"] if r["split"] == "fresh" and r["policy"] == "pure_ml"
    )
    release_band_row = next(
        r for r in p6_cov["rows"] if r["split"] == "validation" and r["target"] == "release"
    )
    fresh_physics_alarm = next(
        r for r in p6_alarm["rows"] if r["split"] == "fresh" and r["policy"] == "physics"
    )
    fresh_balanced_alarm = next(
        r for r in p6_alarm["rows"] if r["split"] == "fresh" and r["policy"] == "AI_balanced"
    )

    summary_findings = [
        {
            "id": "physics_mae_lead",
            "title": "Physics leads MAE on all 3 fresh F1C targets",
            "value": (
                f"Full {fresh_reg_by_target['full']['physics']:.2f} h | "
                f"Release {fresh_reg_by_target['release']['physics']:.2f} h | "
                f"Blocked {fresh_reg_by_target['blocked']['physics']:.2f} h"
            ),
            "detail": (
                f"Across 16,000 option records (4,000 scenarios x 4 options), Physics MAE beats Pure ML "
                f"({fresh_reg_by_target['full']['pure_ml']:.2f} / {fresh_reg_by_target['release']['pure_ml']:.2f} / "
                f"{fresh_reg_by_target['blocked']['pure_ml']:.2f} h) and Hybrid on every fresh target."
            ),
            "source_file": "engine/regression_validation.csv",
        },
        {
            "id": "guarded_zero_switches",
            "title": "Guarded policy fallback on F1C splits",
            "value": f"{total_f1c_switches:,} / {total_f1c_scenarios:,} switches",
            "detail": (
                "All 12,000 fresh, stress_new, and structural F1C scenarios fall outside marginal F15 support "
                "(supported=0), so guarded policy stays identical to Physics."
            ),
            "source_file": "engine/decision_validation.csv",
        },
        {
            "id": "pure_ml_paired_worse",
            "title": "Pure ML paired regression risk",
            "value": f"{int(p6_fresh_pure_ml['worse_physics']):,} / {int(p6_fresh_pure_ml['n']):,} worse",
            "detail": (
                f"Although Pure ML reduces mean proxy cost (-{abs(float(p6_fresh_pure_ml['mean_delta_vs_physics_million'])):.3f} M IDR), "
                f"it produces worse paired decisions than Physics in {int(p6_fresh_pure_ml['worse_physics']):,} of "
                f"{int(p6_fresh_pure_ml['n']):,} fresh scenarios."
            ),
            "source_file": "engine/decision_validation.csv",
        },
        {
            "id": "residual_and_alarm_tradeoff",
            "title": "Wide release band and modest AI recall/FPR tradeoff",
            "value": f"+/-{float(release_band_row['half_width_h']):.1f} h release band",
            "detail": (
                f"90th-percentile validation residual half-width for first discharge is +/-{float(release_band_row['half_width_h']):.1f} h. "
                f"Balanced AI classifier (research only) lifts fresh recall from {float(fresh_physics_alarm['recall'])*100:.2f}% "
                f"to {float(fresh_balanced_alarm['recall'])*100:.2f}% at FPR {float(fresh_balanced_alarm['fpr'])*100:.2f}% "
                f"(vs Physics {float(fresh_physics_alarm['fpr'])*100:.2f}%)."
            ),
            "source_file": "engine/interval_coverage.csv & engine/alarm_validation.csv",
        },
    ]

    return {
        "summary_findings": summary_findings,
        "phase4": {
            "label": "Phase 4 · Synthetic Schedule & Weather Rules",
            "denominator_note": "12,096 simulated scenarios across matched schedule/weather rules.",
            "alarm_summary": p4_alarm,
            "decision_summary": p4_dec,
            "paired_summary": p4_paired,
            "weather_summary": p4_weather,
        },
        "phase5": {
            "label": "Phase 5 · Multi-Model ML Proof of Concept",
            "denominator_note": "Regression rows use 4 option records per scenario (n=16,000 validation / 24,000 test / 12,000 stress); alarm & decision rows use scenario counts (4,000 / 6,000 / 3,000).",
            "run_metadata": p5_meta,
            "regression_benchmark": p5_reg,
            "alarm_benchmark": p5_alarm,
            "decision_summary": p5_dec,
            "matched_fpr_classifier": p5_mfpr,
            "learning_curve": p5_lc,
            "shap_importance": p5_shap,
        },
        "phase6": {
            "label": "Phase 6 · Hardened Frozen Policy & Fresh F1C Stress Splits",
            "denominator_note": "4,000 scenarios per split; regression tables evaluate all 4 options (16,000 option records per split).",
            "locked_policy": {
                "enabled": locked_policy["enabled"],
                "margin": locked_policy["margin"],
                "allow": locked_policy["allow"],
                "rescue_threshold": locked_policy["rescue_threshold"],
                "balanced_threshold": locked_policy["balanced_threshold"],
                "residual90": locked_policy["residual90"],
            },
            "regression_validation": p6_reg,
            "alarm_validation": p6_alarm,
            "decision_validation": p6_dec,
            "interval_coverage": p6_cov,
            "support_audit": p6_sup,
            "gate_validation": p6_gate,
            "matched_fpr_classifier": p6_mfpr,
        },
    }
