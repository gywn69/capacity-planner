"""Capture viewport + full-page screenshots of every route for before/after UI audits.

Usage: python scripts/capture_ui_screens.py docs/screenshots/v23
Starts the local FastAPI app (serving frontend/dist), blocks external network,
and writes PNGs plus a layout_metrics.json with first-fold geometry and typography telemetry.
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import Page, sync_playwright

ROOT_DIR = Path(__file__).resolve().parents[1]
VENV_PYTHON = ROOT_DIR / ".venv" / "Scripts" / "python.exe"
BASE_URL = "http://127.0.0.1:8000"

VIEWPORTS = [
    ("1440", 1440, 900),
    ("1280", 1280, 800),
    ("768", 768, 1024),
    ("390", 390, 844),
    ("320", 320, 640),
]

ROUTES = [
    ("forecast", "AI Forecast Lab"),
    ("geology", "Geology"),
    ("metocean", "Offshore Metocean"),
    ("decisions", "Decisions & HSSE"),
    ("evidence", "Evidence Center"),
]


def wait_for_health(timeout_s: float = 240.0) -> None:
    deadline = time.time() + timeout_s
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(f"{BASE_URL}/api/health", timeout=2.0) as resp:
                if json.loads(resp.read().decode("utf-8")).get("engine_available"):
                    return
        except Exception:
            pass
        time.sleep(0.5)
    raise RuntimeError("backend not ready")


def ops_metrics(page: Page) -> dict:
    return page.evaluate(
        """() => {
          const box = (el) => {
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return {
              top: Math.round(r.top + scrollY),
              bottom: Math.round(r.bottom + scrollY),
              height: Math.round(r.height),
              visibleInViewport: r.bottom <= innerHeight,
            };
          };
          const canvas = document.querySelector('main canvas');
          const firstKpi = document.querySelector('[data-testid="ops-first-kpi"]');
          const guarded = document.querySelector('[data-testid="ops-guarded-callout"]');
          const headings = [...document.querySelectorAll('main h2')];
          const cmp = headings.find((h) => /Response comparison|option comparison/i.test(h.textContent || ''));

          const h1 = document.querySelector('main h1');
          const h2 = document.querySelector('main h2');
          const kpiVal = document.querySelector('[data-testid="ops-first-kpi"] p:nth-of-type(2)');
          const bodyP = document.querySelector('main p');
          const td = document.querySelector('main table td');

          const glassCount = [...document.querySelectorAll('.glass-surface')].filter((el) => {
            const st = getComputedStyle(el);
            return st.display !== 'none' && el.getBoundingClientRect().height > 0;
          }).length;

          const loadedFonts = [...document.fonts]
            .filter((f) => f.status === 'loaded')
            .map((f) => f.family.replace(/["']/g, ''));

          return {
            viewport: { w: innerWidth, h: innerHeight },
            scrollHeight: document.documentElement.scrollHeight,
            scrollWidth: document.documentElement.scrollWidth,
            horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
            firstKpi: box(firstKpi),
            firstChart: box(canvas),
            guardedCallout: box(guarded),
            comparisonHeading: box(cmp),
            glassSurfaceCount: glassCount,
            interLoaded: loadedFonts.includes('Inter Variable'),
            emDashCount: (document.body.innerText.match(/\\u2014/g) || []).length,
            computedTypography: {
              h1Px: h1 ? parseFloat(getComputedStyle(h1).fontSize) : null,
              h2Px: h2 ? parseFloat(getComputedStyle(h2).fontSize) : null,
              kpiPx: kpiVal ? parseFloat(getComputedStyle(kpiVal).fontSize) : null,
              bodyPx: bodyP ? parseFloat(getComputedStyle(bodyP).fontSize) : null,
              tablePx: td ? parseFloat(getComputedStyle(td).fontSize) : null,
            },
          };
        }"""
    )


def main() -> None:
    out_dir = ROOT_DIR / (sys.argv[1] if len(sys.argv) > 1 else "docs/screenshots/v23")
    out_dir.mkdir(parents=True, exist_ok=True)
    server = subprocess.Popen(
        [str(VENV_PYTHON), "-m", "uvicorn", "backend.main:app", "--host", "127.0.0.1", "--port", "8000"],
        cwd=str(ROOT_DIR),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.STDOUT,
    )
    metrics: dict = {}
    try:
        wait_for_health()
        with sync_playwright() as pw:
            try:
                browser = pw.chromium.launch(channel="chrome", headless=True)
            except Exception:
                browser = pw.chromium.launch(channel="msedge", headless=True)
            ctx = browser.new_context(viewport={"width": 1440, "height": 900})
            ctx.route(
                "**/*",
                lambda r: r.continue_()
                if r.request.url.startswith((BASE_URL, "data:", "blob:"))
                else r.abort(),
            )
            page = ctx.new_page()
            page.goto(f"{BASE_URL}/", wait_until="networkidle")
            page.get_by_text("0.95 h").first.wait_for(timeout=15000)
            page.wait_for_timeout(600)

            for name, w, h in VIEWPORTS:
                page.set_viewport_size({"width": w, "height": h})
                page.wait_for_timeout(500)
                page.evaluate("window.scrollTo(0, 0)")
                page.screenshot(path=str(out_dir / f"ops-{name}-viewport.png"), full_page=False)
                page.screenshot(path=str(out_dir / f"ops-{name}-full.png"), full_page=True)
                metrics[f"ops-{name}"] = ops_metrics(page)

            page.set_viewport_size({"width": 1440, "height": 900})
            page.wait_for_timeout(400)
            for slug, link in ROUTES:
                page.get_by_role("link", name=link, exact=True).first.click()
                page.wait_for_timeout(1200)
                page.evaluate("window.scrollTo(0, 0)")
                page.screenshot(path=str(out_dir / f"{slug}-1440-viewport.png"), full_page=False)
                page.screenshot(path=str(out_dir / f"{slug}-1440-full.png"), full_page=True)
                metrics[f"{slug}-1440"] = {
                    "scrollHeight": page.evaluate("document.documentElement.scrollHeight"),
                    "horizontalOverflow": page.evaluate(
                        "document.documentElement.scrollWidth > document.documentElement.clientWidth + 1"
                    ),
                    "emDashCount": page.evaluate("(document.body.innerText.match(/\\u2014/g) || []).length"),
                }
                page.set_viewport_size({"width": 390, "height": 844})
                page.wait_for_timeout(500)
                page.screenshot(path=str(out_dir / f"{slug}-390-viewport.png"), full_page=False)
                metrics[f"{slug}-390"] = {
                    "horizontalOverflow": page.evaluate(
                        "document.documentElement.scrollWidth > document.documentElement.clientWidth + 1"
                    ),
                }
                page.set_viewport_size({"width": 1440, "height": 900})
                page.wait_for_timeout(400)

            # OOD F1C preset -> AI Forecast Lab
            page.get_by_role("link", name="Operations", exact=True).first.click()
            page.wait_for_timeout(500)
            page.locator("#preset-select").select_option("ood_f1c")
            page.get_by_role("button", name=re.compile(r"^Load")).first.click()
            with page.expect_response(lambda r: r.url.endswith("/api/forecast") and r.request.method == "POST"):
                page.get_by_role("button", name=re.compile(r"Run forecast")).first.click()
            page.wait_for_timeout(800)
            page.evaluate("window.scrollTo(0, 0)")
            page.screenshot(path=str(out_dir / "ops-ood-1440-viewport.png"), full_page=False)
            page.get_by_role("link", name="AI Forecast Lab", exact=True).first.click()
            page.wait_for_timeout(1200)
            page.screenshot(path=str(out_dir / "forecast-ood-1440-viewport.png"), full_page=False)
            page.screenshot(path=str(out_dir / "forecast-ood-1440-full.png"), full_page=True)
            browser.close()
        (out_dir / "layout_metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
        print(json.dumps(metrics, indent=2))
        print(f"Screenshots written to {out_dir}")
    finally:
        server.terminate()
        try:
            server.wait(timeout=5)
        except subprocess.TimeoutExpired:
            server.kill()


if __name__ == "__main__":
    main()
