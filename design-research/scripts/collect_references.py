"""Collect native-resolution screenshots and measured DOM/CSS metrics from 9 public design references."""

from __future__ import annotations

import json
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from playwright.sync_api import Page, sync_playwright

ROOT_DIR = Path(__file__).resolve().parents[2]
REF_DIR = ROOT_DIR / "design-research" / "references"

REFERENCES = [
    ("linear-refresh", "https://linear.app/now/behind-the-latest-design-refresh"),
    ("vercel-geist-typography", "https://vercel.com/geist/typography"),
    ("vercel-design-guidelines", "https://vercel.com/design/guidelines"),
    ("vercel-font", "https://vercel.com/font"),
    ("grafana-play", "https://play.grafana.org/"),
    ("esri-vessel-traffic", "https://livingatlas.arcgis.com/vessel-traffic/"),
    ("stripe-dashboard-charts", "https://support.stripe.com/questions/dashboard-home-page-charts-for-business-insights"),
    ("apple-hig-materials", "https://developer.apple.com/design/human-interface-guidelines/materials"),
    ("carbon-data-table", "https://www.carbondesignsystem.com/building-blocks/core/components/data-table/specifications"),
]

EXTRACT_JS = r"""() => {
  const isVisible = (el) => {
    if (!el) return false;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };

  const sampleTypo = (selector, limit = 1) => {
    const els = [...document.querySelectorAll(selector)].filter(isVisible);
    return els.slice(0, limit).map((el) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        tag: el.tagName.toLowerCase(),
        text: (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 70),
        fontFamily: s.fontFamily,
        fontSize: s.fontSize,
        fontWeight: s.fontWeight,
        lineHeight: s.lineHeight,
        letterSpacing: s.letterSpacing,
        fontFeatureSettings: s.fontFeatureSettings,
        fontVariantNumeric: s.fontVariantNumeric,
        color: s.color,
        backgroundColor: s.backgroundColor,
        rect: { w: Math.round(r.width), h: Math.round(r.height) },
      };
    });
  };

  const loadedFonts = [];
  const seenFont = new Set();
  for (const f of document.fonts) {
    if (f.status === 'loaded') {
      const key = `${f.family}|${f.weight}|${f.style}`;
      if (!seenFont.has(key)) {
        seenFont.add(key);
        loadedFonts.push({ family: f.family, weight: f.weight, style: f.style, status: f.status });
      }
    }
  }

  const bgCounts = new Map();
  const borderSet = new Map();
  const shadowSet = new Set();
  const blurList = [];
  const allEls = [...document.querySelectorAll('body, header, nav, aside, main, section, article, div, button, table, th, td, input, select')].slice(0, 900);
  for (const el of allEls) {
    if (!isVisible(el)) continue;
    const s = getComputedStyle(el);
    if (s.backgroundColor && s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== 'transparent') {
      bgCounts.set(s.backgroundColor, (bgCounts.get(s.backgroundColor) || 0) + 1);
    }
    if (s.borderTopWidth !== '0px' && s.borderTopStyle !== 'none') {
      const bk = `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor} | r=${s.borderRadius}`;
      borderSet.set(bk, (borderSet.get(bk) || 0) + 1);
    }
    if (s.boxShadow && s.boxShadow !== 'none') {
      shadowSet.add(s.boxShadow);
    }
    const bf = s.backdropFilter || s.webkitBackdropFilter;
    if (bf && bf !== 'none') {
      blurList.push({
        tag: el.tagName.toLowerCase(),
        cls: (el.className || '').toString().slice(0, 60),
        backdropFilter: bf,
        backgroundColor: s.backgroundColor,
      });
    }
  }

  const rootVars = {};
  try {
    const rootStyle = getComputedStyle(document.documentElement);
    for (const sheet of document.styleSheets) {
      let rules;
      try { rules = sheet.cssRules; } catch { continue; }
      if (!rules) continue;
      for (const rule of rules) {
        if (rule.selectorText === ':root' && rule.style) {
          for (let i = 0; i < rule.style.length; i++) {
            const prop = rule.style[i];
            if (prop.startsWith('--') && Object.keys(rootVars).length < 100) {
              rootVars[prop] = rootStyle.getPropertyValue(prop).trim();
            }
          }
        }
      }
    }
  } catch {}

  const headerEl = [...document.querySelectorAll('header, [role="banner"]')].find(isVisible);
  const asideEl = [...document.querySelectorAll('aside, [role="complementary"], nav[aria-label*="side" i]')].find(isVisible);
  const mainEl = [...document.querySelectorAll('main, article, [role="main"]')].find(isVisible);
  const navLinks = [...document.querySelectorAll('header a, nav a')].filter(isVisible);

  const tables = [...document.querySelectorAll('table')].filter(isVisible).slice(0, 5).map((tbl) => {
    const th = tbl.querySelector('th');
    const td = tbl.querySelector('td');
    const tr = tbl.querySelector('tbody tr');
    return {
      rows: tbl.querySelectorAll('tr').length,
      cols: tbl.querySelectorAll('thead th, tr:first-child th, tr:first-child td').length,
      thStyle: th ? { fontSize: getComputedStyle(th).fontSize, fontWeight: getComputedStyle(th).fontWeight, padding: getComputedStyle(th).padding, bg: getComputedStyle(th).backgroundColor } : null,
      tdStyle: td ? { fontSize: getComputedStyle(td).fontSize, padding: getComputedStyle(td).padding, fontVariantNumeric: getComputedStyle(td).fontVariantNumeric } : null,
      rowHeightPx: tr ? Math.round(tr.getBoundingClientRect().height) : null,
    };
  });

  const canvases = [...document.querySelectorAll('canvas')].filter(isVisible).slice(0, 10).map((c) => {
    const r = c.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height), ariaLabel: c.getAttribute('aria-label') || null };
  });

  const svgs = [...document.querySelectorAll('svg')].filter(isVisible).filter((s) => {
    const r = s.getBoundingClientRect();
    return r.width >= 160 && r.height >= 100;
  }).slice(0, 8).map((s) => {
    const r = s.getBoundingClientRect();
    const texts = [...s.querySelectorAll('text')].slice(0, 10).map((t) => {
      const ts = getComputedStyle(t);
      return { text: (t.textContent || '').trim().slice(0, 30), fontSize: ts.fontSize, fontFamily: ts.fontFamily, fill: ts.fill };
    });
    return { w: Math.round(r.width), h: Math.round(r.height), textSamples: texts };
  });

  const inputs = [...document.querySelectorAll('input:not([type="hidden"]), select')].filter(isVisible).slice(0, 6).map((inp) => {
    const s = getComputedStyle(inp);
    const r = inp.getBoundingClientRect();
    return { tag: inp.tagName.toLowerCase(), type: inp.getAttribute('type') || '', h: Math.round(r.height), fontSize: s.fontSize, borderRadius: s.borderRadius, border: s.borderTop, bg: s.backgroundColor };
  });

  const htmlS = getComputedStyle(document.documentElement);
  const bodyS = getComputedStyle(document.body);

  return {
    title: document.title,
    textLength: (document.body.innerText || '').trim().length,
    viewport: { w: innerWidth, h: innerHeight },
    scroll: { scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, scrollHeight: document.documentElement.scrollHeight },
    loadedFonts: loadedFonts.slice(0, 40),
    typography: {
      body: sampleTypo('body', 1)[0] || null,
      h1: sampleTypo('h1', 2),
      h2: sampleTypo('h2', 3),
      h3: sampleTypo('h3', 2),
      p: sampleTypo('main p, article p, p', 3),
      code: sampleTypo('code, pre', 2),
      navLink: sampleTypo('header a, nav a', 3),
      button: sampleTypo('button', 3),
      th: sampleTypo('table th', 2),
      td: sampleTypo('table td', 2),
    },
    surfaces: {
      htmlBg: htmlS.backgroundColor,
      htmlBgImage: htmlS.backgroundImage !== 'none' ? htmlS.backgroundImage.slice(0, 180) : 'none',
      bodyBg: bodyS.backgroundColor,
      colorScheme: htmlS.colorScheme,
      topBackgrounds: [...bgCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14),
      topBorders: [...borderSet.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12),
      boxShadows: [...shadowSet].slice(0, 8),
      backdropFilters: blurList.slice(0, 10),
    },
    rootVars,
    layout: {
      headerHeightPx: headerEl ? Math.round(headerEl.getBoundingClientRect().height) : null,
      sidebarWidthPx: asideEl ? Math.round(asideEl.getBoundingClientRect().width) : null,
      mainRect: mainEl ? { w: Math.round(mainEl.getBoundingClientRect().width), h: Math.round(mainEl.getBoundingClientRect().height), padding: getComputedStyle(mainEl).padding } : null,
      visibleNavLinkCount: navLinks.length,
    },
    tables,
    inputs,
    charts: { canvases, largeSvgs: svgs },
  };
}"""


def probe_hover_focus(page: Page) -> dict[str, Any]:
    out: dict[str, Any] = {}
    for label, selector in [("navLink", "header a:visible, nav a:visible"), ("button", "main button:visible, header button:visible")]:
        loc = page.locator(selector).first
        try:
            if loc.count() == 0:
                continue
            before = loc.evaluate("""(el) => {
              const s = getComputedStyle(el);
              return { text: (el.innerText || '').trim().slice(0, 40), color: s.color, bg: s.backgroundColor, border: s.borderTopColor, outline: s.outline, boxShadow: s.boxShadow };
            }""")
            loc.hover(timeout=2000)
            page.wait_for_timeout(150)
            hover = loc.evaluate("""(el) => {
              const s = getComputedStyle(el);
              return { color: s.color, bg: s.backgroundColor, border: s.borderTopColor, boxShadow: s.boxShadow };
            }""")
            loc.focus()
            page.wait_for_timeout(120)
            focus = loc.evaluate("""(el) => {
              const s = getComputedStyle(el);
              return { outline: s.outline, outlineOffset: s.outlineOffset, boxShadow: s.boxShadow, border: s.borderTopColor };
            }""")
            out[label] = {"before": before, "hover": hover, "focus": focus}
        except Exception as exc:
            out[label] = {"error": str(exc)}
    return out


def detect_restriction(status: int | None, title: str, text_sample: str) -> str:
    lower = f"{title}\n{text_sample[:1200]}".lower()
    if any(k in lower for k in ["just a moment", "verify you are human", "attention required", "cf-turnstile", "g-recaptcha"]):
        return "blocked_anti_bot_or_captcha"
    if any(k in lower for k in ["sign in to", "log in to", "403 forbidden", "access denied"]):
        return "blocked_auth_or_403"
    if status is not None and status >= 400:
        return f"http_{status}"
    return "accessible"


def collect_one(page: Page, slug: str, url: str) -> dict[str, Any]:
    out_dir = REF_DIR / slug
    out_dir.mkdir(parents=True, exist_ok=True)
    ts = datetime.now(timezone.utc).isoformat()
    page.set_viewport_size({"width": 1440, "height": 900})

    status: int | None = None
    final_url = url
    nav_error: str | None = None
    try:
        resp = page.goto(url, wait_until="domcontentloaded", timeout=35000)
        status = resp.status if resp else None
        final_url = page.url
        try:
            page.wait_for_load_state("networkidle", timeout=8000)
        except Exception:
            pass
        page.evaluate("() => document.fonts ? document.fonts.ready : Promise.resolve()")
        extra_wait = 4000 if slug in {"grafana-play", "esri-vessel-traffic"} else 2000
        page.wait_for_timeout(extra_wait)
    except Exception as exc:
        nav_error = str(exc)

    title = ""
    body_sample = ""
    try:
        title = page.title()
        body_sample = page.evaluate("() => (document.body && document.body.innerText || '').slice(0, 1500)")
    except Exception:
        pass

    access_status = "error" if nav_error and status is None else detect_restriction(status, title, body_sample)
    result: dict[str, Any] = {
        "slug": slug,
        "requested_url": url,
        "final_url": final_url,
        "accessed_at_utc": ts,
        "http_status": status,
        "access_status": access_status,
        "nav_error": nav_error,
        "title": title,
    }

    if access_status.startswith("blocked_") or access_status == "error":
        (out_dir / "metrics.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
        return result

    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(250)
    page.screenshot(path=str(out_dir / "desktop-1440x900.png"), full_page=False)

    scroll_h = page.evaluate("() => document.documentElement.scrollHeight")
    if scroll_h <= 7200:
        page.screenshot(path=str(out_dir / "desktop-1440-full.png"), full_page=True)
    else:
        page.screenshot(
            path=str(out_dir / "desktop-1440-full.png"),
            clip={"x": 0, "y": 0, "width": 1440, "height": 7200},
        )

    desktop_metrics = page.evaluate(EXTRACT_JS)
    interactions = probe_hover_focus(page)

    page.set_viewport_size({"width": 390, "height": 844})
    page.wait_for_timeout(1200)
    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(200)
    page.screenshot(path=str(out_dir / "mobile-390x844.png"), full_page=False)
    mobile_metrics = page.evaluate(
        """() => ({
          viewport: { w: innerWidth, h: innerHeight },
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
          scrollHeight: document.documentElement.scrollHeight,
          headerHeightPx: (() => {
            const h = document.querySelector('header, [role="banner"]');
            return h ? Math.round(h.getBoundingClientRect().height) : null;
          })(),
          visibleNavLinks: [...document.querySelectorAll('header a, nav a')].filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0 && getComputedStyle(el).display !== 'none';
          }).length,
        })"""
    )

    result["desktop"] = desktop_metrics
    result["interactions"] = interactions
    result["mobile"] = mobile_metrics
    (out_dir / "metrics.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
    return result


def main() -> None:
    REF_DIR.mkdir(parents=True, exist_ok=True)
    summary: list[dict[str, Any]] = []
    with sync_playwright() as pw:
        try:
            browser = pw.chromium.launch(channel="chrome", headless=True)
        except Exception:
            browser = pw.chromium.launch(channel="msedge", headless=True)

        context = browser.new_context(
            viewport={"width": 1440, "height": 900},
            device_scale_factor=1,
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        )
        page = context.new_page()

        for slug, url in REFERENCES:
            print(f"[{slug}] Collecting {url} ...", flush=True)
            info = collect_one(page, slug, url)
            print(
                f"[{slug}] status={info.get('http_status')} access={info.get('access_status')} title={info.get('title')!r}",
                flush=True,
            )
            summary.append(
                {
                    "slug": slug,
                    "requested_url": url,
                    "final_url": info.get("final_url"),
                    "http_status": info.get("http_status"),
                    "access_status": info.get("access_status"),
                    "title": info.get("title"),
                }
            )
            time.sleep(1.5)

        browser.close()

    (REF_DIR / "raw_summary.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(f"Done. Summary written to {REF_DIR / 'raw_summary.json'}")


if __name__ == "__main__":
    main()
