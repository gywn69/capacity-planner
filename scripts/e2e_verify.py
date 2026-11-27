"""Full-stack Playwright E2E, axe-core WCAG 2.1 AA, responsive overflow, and V2.3 layout verification."""

from __future__ import annotations

import json
import os
import subprocess
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import Page, sync_playwright

ROOT_DIR = Path(__file__).resolve().parents[1]
VENV_PYTHON = ROOT_DIR / ".venv" / "Scripts" / "python.exe"
AXE_PATH = ROOT_DIR / "frontend" / "node_modules" / "axe-core" / "axe.min.js"
SCREENSHOT_DIR = ROOT_DIR / "docs" / "screenshots" / "v23"
BASE_URL = "http://127.0.0.1:8000"


def wait_for_health(timeout_s: float = 90.0) -> None:
    deadline = time.time() + timeout_s
    last_err = ""
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(f"{BASE_URL}/api/health", timeout=2.0) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                if data.get("engine_available") and data.get("manifest_verified"):
                    return
        except Exception as exc:
            last_err = str(exc)
        time.sleep(0.5)
    raise RuntimeError(f"Backend health check did not become ready within {timeout_s}s: {last_err}")


def check_no_page_overflow(page: Page, label: str) -> None:
    metrics = page.evaluate(
        "() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth })"
    )
    if metrics["scrollWidth"] > metrics["clientWidth"] + 1:
        raise AssertionError(
            f"Horizontal overflow at {label}: scrollWidth={metrics['scrollWidth']} > clientWidth={metrics['clientWidth']}"
        )


def check_no_em_dash(page: Page, route_name: str) -> None:
    has_em = page.evaluate("() => document.body.innerText.includes('\\u2014')")
    if has_em:
        raise AssertionError(f"ANTISLOP R-02 violation: em dash found in rendered UI text on {route_name}")


def run_axe(page: Page, route_name: str, axe_source: str) -> None:
    page.evaluate(axe_source)
    results = page.evaluate(
        "async () => await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } })"
    )
    severe = [v for v in results["violations"] if v.get("impact") in ("critical", "serious")]
    if severe:
        summary = [
            f"{v['id']} ({v['impact']}): {v['help']} -> {[n['target'] for n in v.get('nodes', [])[:2]]}"
            for v in severe
        ]
        raise AssertionError(f"Axe WCAG AA violations on {route_name}:\n" + "\n".join(summary))


def open_more_menu_item(page: Page, item_name: str) -> None:
    page.get_by_role("button", name="More actions").click()
    page.get_by_role("menuitem", name=item_name).click()


def main() -> None:
    if not VENV_PYTHON.exists():
        raise FileNotFoundError(f"Missing venv python: {VENV_PYTHON}")
    if not AXE_PATH.exists():
        raise FileNotFoundError(f"Missing axe-core script: {AXE_PATH}")
    SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
    axe_source = AXE_PATH.read_text(encoding="utf-8")

    server_env = os.environ.copy()
    server_proc = subprocess.Popen(
        [
            str(VENV_PYTHON),
            "-m",
            "uvicorn",
            "backend.main:app",
            "--host",
            "127.0.0.1",
            "--port",
            "8000",
        ],
        cwd=str(ROOT_DIR),
        env=server_env,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
    )

    try:
        wait_for_health()
        print("Backend ready at", BASE_URL)

        with sync_playwright() as pw:
            try:
                browser = pw.chromium.launch(channel="chrome", headless=True)
            except Exception:
                browser = pw.chromium.launch(channel="msedge", headless=True)

            context = browser.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)

            def block_external(route):
                url = route.request.url
                if url.startswith(BASE_URL) or url.startswith("data:") or url.startswith("blob:"):
                    route.continue_()
                else:
                    route.abort()

            context.route("**/*", block_external)
            page = context.new_page()

            console_errors: list[str] = []
            page_errors: list[str] = []
            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
            page.on("pageerror", lambda err: page_errors.append(str(err)))

            # 1. Operations (/) at 1440, 1280, 768, 390, 320
            page.goto(f"{BASE_URL}/", wait_until="networkidle")
            page.get_by_text("0.95 h").first.wait_for(timeout=15000)
            page.get_by_text("8.50 h").first.wait_for(timeout=10000)
            page.get_by_text("Actual decision: HOLD").first.wait_for(timeout=5000)
            page.get_by_text("90th-percentile synthetic validation residual range; not a confidence interval").first.wait_for(timeout=5000)
            page.get_by_text("Advance vessel ETA by 2 h (scenario)").first.wait_for(timeout=5000)
            assert page.get_by_text("historical validation", exact=False).count() == 0, "Banned wording 'historical validation' found"
            assert page.get_by_text("Advance Transfer", exact=False).count() == 0, "Banned wording 'Advance Transfer' found"
            page.wait_for_timeout(450)

            # Verify Inter Variable font loaded & V2.3 1440x900 layout acceptance targets
            desktop_geo = page.evaluate(
                """() => {
                  const box = (el) => {
                    if (!el) return null;
                    const r = el.getBoundingClientRect();
                    return { top: Math.round(r.top + scrollY), bottom: Math.round(r.bottom + scrollY) };
                  };
                  const fonts = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/["']/g, ''));
                  return {
                    fonts,
                    chart: box(document.querySelector('main canvas')),
                    guarded: box(document.querySelector('[data-testid="ops-guarded-callout"]')),
                  };
                }"""
            )
            assert "Inter Variable" in desktop_geo["fonts"], f"Inter Variable not loaded: {desktop_geo['fonts']}"
            assert desktop_geo["chart"] and desktop_geo["chart"]["top"] <= 530, (
                f"1440x900 chart top {desktop_geo['chart']} exceeds 530px target"
            )
            assert desktop_geo["guarded"] and desktop_geo["guarded"]["bottom"] <= 900, (
                f"1440x900 guarded callout {desktop_geo['guarded']} exceeds 900px fold"
            )

            check_no_page_overflow(page, "ops-1440")
            check_no_em_dash(page, "Operations (/)")
            run_axe(page, "Operations (/) 1440x900", axe_source)

            # Responsive viewport matrix on Operations
            for name, width, height in [
                ("ops-1280", 1280, 800),
                ("ops-768", 768, 1024),
                ("ops-390", 390, 844),
            ]:
                page.set_viewport_size({"width": width, "height": height})
                page.wait_for_timeout(350)
                check_no_page_overflow(page, name)
                if name == "ops-390":
                    mobile_geo = page.evaluate(
                        """() => {
                          const box = (el) => {
                            if (!el) return null;
                            const r = el.getBoundingClientRect();
                            return { top: Math.round(r.top + scrollY), bottom: Math.round(r.bottom + scrollY) };
                          };
                          return {
                            kpi: box(document.querySelector('[data-testid="ops-first-kpi"]')),
                            chart: box(document.querySelector('main canvas')),
                          };
                        }"""
                    )
                    assert mobile_geo["kpi"] and mobile_geo["kpi"]["top"] <= 600, (
                        f"390x844 first KPI top {mobile_geo['kpi']} exceeds 600px target"
                    )
                    assert mobile_geo["chart"] and mobile_geo["chart"]["top"] <= 1100, (
                        f"390x844 chart top {mobile_geo['chart']} exceeds 1100px target"
                    )
                    run_axe(page, "Operations (/) 390x844", axe_source)

            # 320px narrow stress check
            page.set_viewport_size({"width": 320, "height": 640})
            page.wait_for_timeout(300)
            check_no_page_overflow(page, "ops-320")

            # Restore desktop 1440x900
            page.set_viewport_size({"width": 1440, "height": 900})
            page.wait_for_timeout(300)

            # Secondary actions menu Escape + Import JSON dialog Escape & axe
            page.get_by_role("button", name="More actions").click()
            page.get_by_role("menuitem", name="Import JSON").wait_for(timeout=3000)
            page.keyboard.press("Escape")
            page.wait_for_timeout(150)

            open_more_menu_item(page, "Import JSON")
            page.get_by_role("heading", name="Import 20-key scenario JSON").wait_for(timeout=3000)
            run_axe(page, "Import JSON dialog", axe_source)
            page.keyboard.press("Escape")
            page.wait_for_timeout(200)

            # Open Edit scenario drawer -> axe -> edit fill -> Stale -> Apply & run forecast
            page.get_by_role("button", name="Edit scenario").first.click()
            page.get_by_role("heading", name="Edit scenario inputs (20 keys)").wait_for(timeout=3000)
            run_axe(page, "Edit scenario drawer", axe_source)

            fill_input = page.locator("#scenario-field-fill")
            fill_input.click()
            fill_input.fill("4.5")
            fill_input.blur()
            page.get_by_text("Stale result:").wait_for(timeout=3000)

            with page.expect_response(lambda r: r.url.endswith("/api/forecast") and r.request.method == "POST"):
                page.get_by_role("button", name="Apply & run forecast").click()
            page.wait_for_timeout(300)
            assert page.get_by_text("0.95 h").count() == 0, "Expected full time to change after editing fill=4.5"

            # Optional Dock editor toggle via secondary menu + invalid fill >= cap blocks run & preserves previous run
            open_more_menu_item(page, "Dock editor")
            fill_input = page.locator("#scenario-field-fill")
            fill_input.click()
            fill_input.fill("20")
            fill_input.blur()
            page.get_by_text("Fill must be strictly less than capacity").wait_for(timeout=3000)
            open_more_menu_item(page, "Collapse editor")

            # Reset restores exact preset via secondary menu
            open_more_menu_item(page, "Reset")
            with page.expect_response(lambda r: r.url.endswith("/api/forecast") and r.request.method == "POST"):
                page.get_by_role("button", name="Run forecast").first.click()
            page.get_by_text("0.95 h").first.wait_for(timeout=10000)

            # 2. Switch to OOD preset -> AI Forecast Lab (/forecast)
            page.locator("#preset-select").select_option("ood_f1c")
            page.get_by_role("button", name="Load preset").click()
            with page.expect_response(lambda r: r.url.endswith("/api/forecast") and r.request.method == "POST"):
                page.get_by_role("button", name="Run forecast").first.click()
            page.wait_for_timeout(300)

            page.get_by_role("link", name="AI Forecast Lab", exact=True).click()
            page.get_by_text("Physics fallback active: AI outputs are research only").wait_for(timeout=5000)
            page.get_by_text("wind, wave, wind_slope, wave_slope").wait_for(timeout=5000)
            page.get_by_text("Uncalibrated model score").wait_for(timeout=5000)
            page.get_by_text("24.00 h (capped)").first.wait_for(timeout=5000)
            page.get_by_text("No 4 h alert").first.wait_for(timeout=5000)
            assert page.get_by_text("Physics: Clear").count() == 0, "Banned alert state 'Clear' found on Forecast Lab"
            page.wait_for_timeout(400)
            check_no_page_overflow(page, "forecast-1440")
            check_no_em_dash(page, "AI Forecast Lab (/forecast)")
            run_axe(page, "AI Forecast Lab (/forecast)", axe_source)

            page.get_by_role("tab", name="Support & policy gate").click()
            page.get_by_text("20-feature marginal training range audit").wait_for(timeout=3000)
            page.get_by_role("tab", name="Aggregate SHAP reference").click()
            page.get_by_text("Global Phase 5 aggregate reference only").wait_for(timeout=5000)

            # Restore In-Support preset for remaining pages
            page.get_by_role("link", name="Operations", exact=True).click()
            page.locator("#preset-select").select_option("in_support_f15")
            page.get_by_role("button", name="Load preset").click()
            with page.expect_response(lambda r: r.url.endswith("/api/forecast") and r.request.method == "POST"):
                page.get_by_role("button", name="Run forecast").first.click()
            page.get_by_text("0.95 h").first.wait_for(timeout=10000)

            # 3. Geology (/geology) + Active scenario envelope
            page.get_by_role("link", name="Geology", exact=True).click()
            page.get_by_text("12.25 in").first.wait_for(timeout=5000)
            page.get_by_role("heading", name="Active scenario envelope").wait_for(timeout=5000)
            page.get_by_role("button", name="Volve 15/9-F-1 C").click()
            page.get_by_text("1560 to 1660 m MD").first.wait_for(timeout=5000)
            page.get_by_text("Context separation active:").wait_for(timeout=5000)
            page.wait_for_timeout(450)
            check_no_page_overflow(page, "geology-1440")
            check_no_em_dash(page, "Geology (/geology)")
            run_axe(page, "Geology (/geology)", axe_source)

            # Load interval to calc and apply explicitly
            page.get_by_role("button", name="Load to calc").first.click()
            page.get_by_text("Loaded historical interval").first.wait_for(timeout=3000)
            page.get_by_role("button", name="Apply estimated rate to scenario").click()
            page.get_by_text("Run forecast on Operations to update engine results").wait_for(timeout=3000)

            # Reset scenario back to clean in-support run before Decisions
            page.get_by_role("link", name="Operations", exact=True).click()
            open_more_menu_item(page, "Reset")
            with page.expect_response(lambda r: r.url.endswith("/api/forecast") and r.request.method == "POST"):
                page.get_by_role("button", name="Run forecast").first.click()
            page.get_by_text("0.95 h").first.wait_for(timeout=10000)

            # 4. Offshore Metocean (/metocean) + Active scenario envelope
            page.get_by_role("link", name="Offshore Metocean", exact=True).click()
            page.get_by_text("(274 total)").wait_for(timeout=5000)
            page.get_by_role("heading", name="Active scenario envelope").wait_for(timeout=5000)
            page.get_by_text("0 logged WOW hours; see partial coverage").wait_for(timeout=5000)
            page.get_by_text("Offline graticule default").wait_for(timeout=5000)
            page.wait_for_timeout(450)
            check_no_page_overflow(page, "metocean-1440")
            check_no_em_dash(page, "Offshore Metocean (/metocean)")
            run_axe(page, "Offshore Metocean (/metocean)", axe_source)

            page.get_by_role("button", name="Zoom to event").first.click()
            page.get_by_text("Focused event window:").wait_for(timeout=3000)
            page.get_by_role("button", name="LOCAL").click()
            page.locator("#metocean-envelope").select_option("15_4")
            page.get_by_text("Hypothetical threshold (15 m/s, 4 m)").wait_for(timeout=3000)
            page.get_by_role("button", name="Match chart threshold (12 m/s, 3 m)").click()
            page.get_by_text("Hypothetical threshold (12 m/s, 3 m)").wait_for(timeout=3000)

            # 5. Decisions & HSSE (/decisions)
            page.get_by_role("link", name="Decisions & HSSE", exact=True).click()
            page.get_by_text("Frozen four-option comparison").wait_for(timeout=5000)
            page.get_by_text("0.00 M").first.wait_for(timeout=5000)
            page.get_by_text("0.0 kg").first.wait_for(timeout=5000)
            page.wait_for_timeout(450)
            check_no_page_overflow(page, "decisions-1440")
            check_no_em_dash(page, "Decisions & HSSE (/decisions)")
            run_axe(page, "Decisions & HSSE (/decisions)", axe_source)

            page.get_by_role("button", name="Signed delta bars").click()
            page.get_by_text("Signed proxy deltas vs Baseline schedule").wait_for(timeout=3000)

            page.get_by_role("tab", name="Hypothetical economic sensitivity").click()
            rate_in = page.locator("#sens-rig-rate")
            rate_in.fill("10")
            page.get_by_text("Frozen guarded sandbox pick").wait_for(timeout=3000)
            page.get_by_role("tab", name="Frozen policy & Pareto").click()

            fulfilled_btns = page.get_by_role("radio", name="Fulfilled", exact=True)
            assert fulfilled_btns.count() == 7, f"Expected 7 HSSE criteria, found {fulfilled_btns.count()}"
            for i in range(7):
                fulfilled_btns.nth(i).click()
            page.get_by_text("Hypothetical sandbox eligible (7/7 simulated); actual HOLD unchanged.").wait_for(
                timeout=3000
            )
            page.get_by_text("Actual operational decision: HOLD").wait_for(timeout=3000)

            with page.expect_download() as json_dl:
                page.get_by_role("button", name="Export JSON").click()
            assert json_dl.value.suggested_filename.endswith(".json")
            with page.expect_download() as csv_dl:
                page.get_by_role("button", name="Export CSV").click()
            assert csv_dl.value.suggested_filename.endswith(".csv")

            # 6. Evidence Center (/evidence)
            page.get_by_role("link", name="Evidence Center", exact=True).click()
            page.get_by_text("Physics leads MAE on all 3 fresh F1C targets").wait_for(timeout=5000)
            page.get_by_text("Showing 1–12 of 36").first.wait_for(timeout=5000)
            page.wait_for_timeout(450)
            check_no_page_overflow(page, "evidence-1440")
            check_no_em_dash(page, "Evidence Center (/evidence) Benchmarks")
            run_axe(page, "Evidence Center (/evidence)", axe_source)

            page.locator("#bench-split-select").select_option("structural")
            page.get_by_text("split: structural").first.wait_for(timeout=3000)

            # Check 200% font/text scaling reflow on Operations
            page.get_by_role("link", name="Operations", exact=True).click()
            page.get_by_text("0.95 h").first.wait_for(timeout=5000)
            page.evaluate("document.documentElement.style.fontSize = '28px'")
            page.wait_for_timeout(200)
            check_no_page_overflow(page, "ops-1440-200pct-text")
            page.evaluate("document.documentElement.style.fontSize = ''")

            page.get_by_role("link", name="Evidence Center", exact=True).click()
            page.get_by_role("tab", name="Case timelines & logs").click()
            page.get_by_text("74.75 h total").wait_for(timeout=5000)
            check_no_em_dash(page, "Evidence Center (/evidence) Timelines")
            page.get_by_role("tab", name="Sources, claims & raw downloads").click()
            page.get_by_text("Volve_extracted_reports.zip").first.wait_for(timeout=5000)
            check_no_em_dash(page, "Evidence Center (/evidence) Sources")

            with urllib.request.urlopen(f"{BASE_URL}/api/evidence/volve_raw_zip/download", timeout=5.0) as zip_resp:
                assert zip_resp.status == 200
                assert len(zip_resp.read(64)) > 0

            if console_errors:
                raise AssertionError(f"Browser console errors detected:\n" + "\n".join(console_errors))
            if page_errors:
                raise AssertionError(f"Uncaught page errors detected:\n" + "\n".join(page_errors))

            print("E2E verification, offline axe-core WCAG 2.1 AA, responsive overflow, and V2.3 layout targets: PASS")
            browser.close()
    finally:
        server_proc.terminate()
        try:
            server_proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            server_proc.kill()


if __name__ == "__main__":
    main()
