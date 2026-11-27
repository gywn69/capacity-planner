"""Compile EXTRACTED_DESIGN_TOKENS.json directly from collected reference metrics.json files."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parents[2]
REF_DIR = ROOT_DIR / "design-research" / "references"
OUT_PATH = ROOT_DIR / "design-research" / "EXTRACTED_DESIGN_TOKENS.json"

# Visual estimates strictly separated from DOM-measured values, based on direct screenshot inspection.
VISUAL_ESTIMATES: dict[str, dict[str, Any]] = {
    "linear-refresh": {
        "polarity": "Dark editorial hero (#08090A canvas) with subtle radial vignette",
        "surface_model": "Hairline-bounded architectural grid lines in purple-tinted dark indigo on matte black",
        "navigation_pattern": "Single-row top bar with brand mark, 6 text links, subtle vertical rule, Log in, pill Sign up CTA; collapses to 2-line hamburger on 390px",
    },
    "vercel-geist-typography": {
        "polarity": "High-key daylight (#FAFAFA outer rail / #FFFFFF content surface)",
        "surface_model": "Zero drop shadows; 1px subtle grey hairlines divide sticky sidebar, header, and spec tables",
        "typography_hierarchy": "Clear functional split between Heading (negative tracking), Button, Label (with explicit tabular numeral variant), and Copy (generous line-height)",
    },
    "vercel-design-guidelines": {
        "polarity": "Dark monochrome documentation sheet (#0A0A0A) with crisp high-contrast off-white text (#EDEDED)",
        "surface_model": "Single-column centered reading measure with inline monospace code pills",
    },
    "vercel-font": {
        "polarity": "Daylight specimen canvas (#FAFAFA) with floating top pill switcher (Sans / Serif / Mono / Pixel)",
        "typography_hierarchy": "Metric grid overlay explicitly marks cap height (710), x-height (530), baseline (0), and descender (-150)",
    },
    "grafana-play": {
        "polarity": "Dark telemetry workspace (#040608 / #111217) with high-saturation gradient hero (blue-to-orange) on Play home",
        "table_and_chart_patterns": "Left accordion sidebar (240px est.), top breadcrumb + Ctrl+K search bar, compact dense tables with inline colored bar-gauge cells",
        "responsive_defect_observed": "At 390x844, hero heading clips past right edge of banner card",
    },
    "esri-vessel-traffic": {
        "polarity": "Deep maritime navy basemap (#0A1D37 est.) with luminous green/cyan track density",
        "surface_model": "Full-bleed canvas with minimal floating controls: top-left zoom stack, bottom temporal stepper (06 2025), vertical category filter list with active green dot",
    },
    "stripe-dashboard-charts": {
        "polarity": "Light documentation shell (#FFFFFF main, #F6F9FC est. right topic rail) showcasing light-mode Stripe Dashboard screenshots",
        "chart_typography_and_legends": "Embedded screenshots show: top-left metric label + large tabular value ($1,260.00) + muted comparison ($0.00 yesterday); sparse horizontal gridlines; right-aligned faint Y-axis labels ($1.5K, $1K, $500, 0); no heavy legend boxes when single-series",
    },
    "apple-hig-materials": {
        "polarity": "Crisp white documentation surface (#FFFFFF) with light grey top utility bar",
        "surface_model": "Two-tier header (Developer global + Design sub-nav), searchable left sidebar tree, right On This Page anchor list, translucent glass documented as foreground-to-background separation layer",
    },
    "carbon-data-table": {
        "polarity": "Light grey shell (#F4F4F4) paired with white specification panels and IBM Blue (#0F62FE) active accents",
        "navigation_and_table_patterns": "48px top bar, 256px left tree with 3px left active bar, underlined tab strip (Guidelines / Specifications / Code / Accessibility), compact 48px-default / 32px-compact row height spec",
    },
}


def main() -> None:
    refs: dict[str, Any] = {}
    for p in sorted(REF_DIR.glob("*/metrics.json")):
        raw = json.loads(p.read_text(encoding="utf-8"))
        slug = raw["slug"]
        desk = raw.get("desktop", {})
        refs[slug] = {
            "source_url": raw["requested_url"],
            "final_url": raw["final_url"],
            "accessed_at_utc": raw["accessed_at_utc"],
            "http_status": raw["http_status"],
            "access_status": raw["access_status"],
            "title": raw["title"],
            "measured": {
                "loaded_fonts": desk.get("loadedFonts", []),
                "typography": desk.get("typography", {}),
                "surfaces": desk.get("surfaces", {}),
                "layout": desk.get("layout", {}),
                "tables": desk.get("tables", []),
                "inputs": desk.get("inputs", []),
                "charts": desk.get("charts", {}),
                "root_css_vars_sample": desk.get("rootVars", {}),
                "interactions": raw.get("interactions", {}),
                "mobile_390x844": raw.get("mobile", {}),
            },
            "visual_estimates": VISUAL_ESTIMATES.get(slug, {}),
        }

    payload = {
        "schema_note": "Directly measured DOM/CSS computed values under 'measured'; screenshot-derived qualitative/visual notes strictly isolated under 'visual_estimates'. No design tokens were fabricated.",
        "reference_count": len(refs),
        "references": refs,
    }
    OUT_PATH.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(f"Wrote {OUT_PATH} covering {len(refs)} references")


if __name__ == "__main__":
    main()
