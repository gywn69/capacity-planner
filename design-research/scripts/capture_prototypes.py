"""Serve design-research offline, capture typography benchmark + 3 prototype variants, and run axe/interaction audits."""

from __future__ import annotations

import functools
import http.server
import json
import socketserver
import threading
from pathlib import Path
from typing import Any

from playwright.sync_api import Page, sync_playwright

ROOT_DIR = Path(__file__).resolve().parents[2]
DR_DIR = ROOT_DIR / "design-research"
ECHARTS_JS = ROOT_DIR / "frontend" / "node_modules" / "echarts" / "dist" / "echarts.min.js"
AXE_JS = ROOT_DIR / "frontend" / "node_modules" / "axe-core" / "axe.min.js"

TYPO_DIR = DR_DIR / "typography-benchmark"
PROTO_DIR = DR_DIR / "prototypes"
SHOTS_DIR = PROTO_DIR / "screenshots"

VIEWPORTS = [
    ("1440x900", 1440, 900),
    ("1280x800", 1280, 800),
    ("768x1024", 768, 1024),
    ("390x844", 390, 844),
]

VARIANTS = [
    ("variant-a-precision", "Variant A: Precision (Geist Sans · Linear + Vercel)"),
    ("variant-b-daylight-glass", "Variant B: Daylight Glass (Inter Variable · Apple + Stripe)"),
    ("variant-c-spatial-intelligence", "Variant C: Spatial Intelligence (IBM Plex Sans · Esri + Grafana)"),
]


class ResearchHandler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path: str) -> str:
        clean = path.split("?", 1)[0].split("#", 1)[0]
        if clean == "/vendor/echarts.min.js":
            return str(ECHARTS_JS)
        return super().translate_path(path)

    def log_message(self, format: str, *args: Any) -> None:  # noqa: A002
        return


class ReusableTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True


def start_server() -> tuple[ReusableTCPServer, int]:
    handler = functools.partial(ResearchHandler, directory=str(DR_DIR))
    srv = ReusableTCPServer(("127.0.0.1", 0), handler)
    port = srv.server_address[1]
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv, port


def run_axe(page: Page, axe_source: str, label: str) -> dict[str, Any]:
    page.evaluate(axe_source)
    res = page.evaluate(
        "async () => await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } })"
    )
    severe = [
        {
            "id": v["id"],
            "impact": v.get("impact"),
            "help": v["help"],
            "nodes": [n.get("target") for n in v.get("nodes", [])[:3]],
        }
        for v in res["violations"]
        if v.get("impact") in ("critical", "serious")
    ]
    return {"label": label, "severe_count": len(severe), "severe": severe, "total_violations": len(res["violations"])}


def run_typography_benchmark(page: Page, base_url: str) -> dict[str, Any]:
    page.set_viewport_size({"width": 1440, "height": 900})
    page.goto(f"{base_url}/typography-benchmark/index.html", wait_until="networkidle")
    page.wait_for_function("() => window.__BENCHMARK_READY__ === true", timeout=15000)
    page.wait_for_timeout(400)

    page.screenshot(path=str(TYPO_DIR / "typography-1440x900.png"), full_page=False)
    page.screenshot(path=str(TYPO_DIR / "typography-1440-full.png"), full_page=True)

    metrics = page.evaluate(
        """() => {
          const loaded = [];
          const seen = new Set();
          for (const f of document.fonts) {
            if (f.status === 'loaded') {
              const k = `${f.family}|${f.weight}`;
              if (!seen.has(k)) { seen.add(k); loaded.push({ family: f.family, weight: f.weight }); }
            }
          }
          const cols = [...document.querySelectorAll('.specimen-col')].map((col) => {
            const id = col.dataset.fontId;
            const probe = (name) => {
              const el = col.querySelector(`[data-probe="${name}"]`);
              if (!el) return null;
              const r = el.getBoundingClientRect();
              const s = getComputedStyle(el);
              const range = document.createRange();
              range.selectNodeContents(el);
              const textRect = range.getBoundingClientRect();
              return {
                boxW: Math.round(r.width * 10) / 10,
                textW: Math.round(textRect.width * 10) / 10,
                h: Math.round(r.height * 10) / 10,
                fontFamily: s.fontFamily,
                fontSize: s.fontSize,
                lineHeight: s.lineHeight,
              };
            };
            const tr = col.querySelector('tbody tr');
            const tbl = col.querySelector('table');
            return {
              fontId: id,
              colHeightPx: Math.round(col.getBoundingClientRect().height),
              tableHeightPx: tbl ? Math.round(tbl.getBoundingClientRect().height) : null,
              tableRowHeightPx: tr ? Math.round(tr.getBoundingClientRect().height) : null,
              probes: {
                heading: probe('heading'),
                subtitle: probe('subtitle'),
                prose: probe('prose'),
                kpiFull: probe('kpi-full'),
                kpiRelease: probe('kpi-release'),
                kpiBlocked: probe('kpi-blocked'),
                digits: probe('digits'),
              },
            };
          });
          return {
            loadedFonts: loaded,
            desktopOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
            columns: cols,
          };
        }"""
    )

    page.set_viewport_size({"width": 390, "height": 844})
    page.wait_for_timeout(350)
    page.screenshot(path=str(TYPO_DIR / "typography-390x844.png"), full_page=False)
    metrics["mobileOverflow"] = page.evaluate(
        "() => document.documentElement.scrollWidth > document.documentElement.clientWidth"
    )
    (TYPO_DIR / "typography_metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    return metrics


def audit_variant(page: Page, base_url: str, slug: str, axe_source: str) -> dict[str, Any]:
    out_dir = SHOTS_DIR / slug
    out_dir.mkdir(parents=True, exist_ok=True)

    console_errors: list[str] = []
    page_errors: list[str] = []

    def on_console(msg: Any) -> None:
        if msg.type == "error":
            console_errors.append(msg.text)

    def on_pageerror(err: Any) -> None:
        page_errors.append(str(err))

    page.on("console", on_console)
    page.on("pageerror", on_pageerror)

    try:
        page.set_viewport_size({"width": 1440, "height": 900})
        page.goto(f"{base_url}/prototypes/{slug}/index.html", wait_until="networkidle")
        page.wait_for_function("() => window.__PROTOTYPE_READY__ === true", timeout=15000)
        page.wait_for_timeout(450)

        viewport_metrics: dict[str, Any] = {}
        for vp_name, w, h in VIEWPORTS:
            page.set_viewport_size({"width": w, "height": h})
            page.wait_for_timeout(450)
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(150)
            page.screenshot(path=str(out_dir / f"{vp_name}-viewport.png"), full_page=False)
            page.screenshot(path=str(out_dir / f"{vp_name}-full.png"), full_page=True)

            vp_data = page.evaluate(
                """() => {
                  const box = (sel) => {
                    const el = document.querySelector(sel);
                    if (!el) return null;
                    const r = el.getBoundingClientRect();
                    return { top: Math.round(r.top + scrollY), bottom: Math.round(r.bottom + scrollY), h: Math.round(r.height), w: Math.round(r.width) };
                  };
                  return {
                    innerW: innerWidth,
                    innerH: innerHeight,
                    scrollW: document.documentElement.scrollWidth,
                    clientW: document.documentElement.clientWidth,
                    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
                    scrollH: document.documentElement.scrollHeight,
                    riskBox: box('#risk-headline'),
                    chartCanvas: box('#timeline-canvas'),
                    kpiFull: box('#kpi-full-val'),
                    guardedCallout: box('#guarded-summary-title'),
                    comparisonTable: box('.desktop-table-wrap, #mobile-option-cards'),
                  };
                }"""
            )
            viewport_metrics[vp_name] = vp_data

        # Axe checks at 1440 and 390
        page.set_viewport_size({"width": 1440, "height": 900})
        page.wait_for_timeout(300)
        axe_results = [run_axe(page, axe_source, "1440x900-default")]

        page.set_viewport_size({"width": 390, "height": 844})
        page.wait_for_timeout(300)
        axe_results.append(run_axe(page, axe_source, "390x844-default"))

        # Interactive verification at 1440x900
        page.set_viewport_size({"width": 1440, "height": 900})
        page.wait_for_timeout(250)
        interactions: dict[str, Any] = {}

        # Toggle residual bands
        page.locator("#toggle-bands-btn").click()
        interactions["toggleResidualBands"] = page.locator("#toggle-bands-btn").get_attribute("aria-pressed") == "false"
        page.locator("#toggle-bands-btn").click()

        # Toggle data table fallback
        page.locator("#toggle-chart-table-btn").click()
        interactions["toggleChartTable"] = not page.locator("#timeline-fallback").is_hidden()
        page.locator("#toggle-chart-table-btn").click()

        # Expand option row
        page.locator("[data-expand-opt='reserve_2m3']").first.click()
        interactions["expandRow"] = page.get_by_text("Pure ML (research):").first.is_visible()

        # Open editor drawer -> axe -> edit fill -> verify Stale -> Reset -> Close
        page.locator("[data-open-editor]").first.click()
        page.wait_for_timeout(200)
        axe_results.append(run_axe(page, axe_source, "1440x900-editor-open"))
        fill_inp = page.locator("#field-fill")
        fill_inp.fill("4.5")
        interactions["editTriggersStale"] = not page.locator("#stale-banner").is_hidden()
        page.locator("[data-close-editor]").first.click()
        page.locator("#reset-btn").click()
        interactions["resetClearsStale"] = page.locator("#stale-banner").is_hidden()

        # Open Import JSON -> axe -> Escape closes
        page.locator("#open-import-btn").click()
        page.wait_for_timeout(150)
        axe_results.append(run_axe(page, axe_source, "1440x900-import-open"))
        page.keyboard.press("Escape")
        page.wait_for_timeout(150)
        interactions["escapeClosesImport"] = page.locator("#import-dialog").is_hidden()

        # Switch to OOD F1C preset -> Load -> Run forecast -> screenshot
        page.locator("#preset-select").select_option("ood_f1c")
        page.locator("#load-preset-btn").click()
        page.locator("[data-run-forecast]").first.click()
        page.wait_for_timeout(350)
        interactions["oodFallbackVisible"] = "Outside support (4 keys)" in (page.locator("#support-state-badge").text_content() or "")
        interactions["oodCappedVisible"] = "24.00 h (capped)" in (page.locator("#kpi-release-val").text_content() or "")
        interactions["oodHoldVisible"] = "Actual decision: HOLD" in (page.locator("header").text_content() or "")
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(150)
        page.screenshot(path=str(out_dir / "1440x900-ood.png"), full_page=False)

        loaded_fonts = page.evaluate(
            "() => [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family}:${f.weight}`))]"
        )

        return {
            "slug": slug,
            "loadedFonts": loaded_fonts,
            "consoleErrors": console_errors,
            "pageErrors": page_errors,
            "viewports": viewport_metrics,
            "axe": axe_results,
            "interactions": interactions,
        }
    finally:
        page.remove_listener("console", on_console)
        page.remove_listener("pageerror", on_pageerror)


def build_comparison_board(page: Page, viewport_tag: str, width: int, height: int) -> None:
    cards_html = []
    for slug, title in VARIANTS:
        img_uri = (SHOTS_DIR / slug / f"{viewport_tag}-viewport.png").as_uri()
        cards_html.append(
            f"""
            <div class="board-card">
              <div class="board-cap">{title} · {viewport_tag}</div>
              <img src="{img_uri}" alt="{title} at {viewport_tag}" />
            </div>
            """
        )
    html = f"""<!doctype html>
    <html><head><meta charset="utf-8" />
    <style>
      body {{ margin: 0; padding: 20px; background: #E9EEF3; font-family: "IBM Plex Sans", system-ui, sans-serif; color: #13263A; }}
      h1 {{ margin: 0 0 14px; font-size: 20px; }}
      .grid {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; align-items: start; }}
      .board-card {{ background: #FFF; border: 1px solid #CBD7E3; border-radius: 10px; overflow: hidden; }}
      .board-cap {{ padding: 10px 12px; font-size: 13px; font-weight: 700; border-bottom: 1px solid #CBD7E3; background: #F7FAFC; }}
      img {{ display: block; width: 100%; height: auto; }}
    </style></head>
    <body>
      <h1>Capacity Planner Operations Variant Comparison ({viewport_tag} native viewport)</h1>
      <div class="grid">{''.join(cards_html)}</div>
    </body></html>"""

    tmp_html = SHOTS_DIR / f"_board_{viewport_tag}.html"
    tmp_html.write_text(html, encoding="utf-8")
    board_w = 2100 if width >= 1200 else 1320
    page.set_viewport_size({"width": board_w, "height": 900})
    page.goto(tmp_html.as_uri(), wait_until="load")
    page.wait_for_timeout(300)
    page.screenshot(path=str(SHOTS_DIR / f"comparison-{viewport_tag}.png"), full_page=True)
    tmp_html.unlink(missing_ok=True)


def main() -> None:
    assert ECHARTS_JS.exists(), f"Missing {ECHARTS_JS}"
    assert AXE_JS.exists(), f"Missing {AXE_JS}"
    axe_source = AXE_JS.read_text(encoding="utf-8")

    srv, port = start_server()
    base_url = f"http://127.0.0.1:{port}"
    print(f"Serving design-research offline at {base_url}")

    try:
        with sync_playwright() as pw:
            try:
                browser = pw.chromium.launch(channel="chrome", headless=True)
            except Exception:
                browser = pw.chromium.launch(channel="msedge", headless=True)

            ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
            ctx.route(
                "**/*",
                lambda r: r.continue_()
                if r.request.url.startswith((base_url, "data:", "blob:", "file:"))
                else r.abort(),
            )
            page = ctx.new_page()

            typo_metrics = run_typography_benchmark(page, base_url)
            print("Typography benchmark captured:", len(typo_metrics["columns"]), "columns")

            variant_results = []
            for slug, _ in VARIANTS:
                res = audit_variant(page, base_url, slug, axe_source)
                variant_results.append(res)
                severe_total = sum(a["severe_count"] for a in res["axe"])
                overflows = [k for k, v in res["viewports"].items() if v["overflow"]]
                print(
                    f"[{slug}] fonts={res['loadedFonts']} severe_axe={severe_total} "
                    f"overflows={overflows} interactions={res['interactions']}"
                )

            build_comparison_board(page, "1440x900", 1440, 900)
            build_comparison_board(page, "390x844", 390, 844)
            browser.close()

        (PROTO_DIR / "prototype_metrics.json").write_text(
            json.dumps({"typography": typo_metrics, "variants": variant_results}, indent=2),
            encoding="utf-8",
        )
        print(f"Saved metrics to {PROTO_DIR / 'prototype_metrics.json'}")
    finally:
        srv.shutdown()
        srv.server_close()


if __name__ == "__main__":
    main()
