"""Stage local SIL OFL 1.1 webfont assets for offline typography benchmarks and prototypes."""

from __future__ import annotations

import re
import shutil
import urllib.request
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[2]
FONTS_DIR = ROOT_DIR / "design-research" / "assets" / "fonts"
PLEX_SANS_SRC = ROOT_DIR / "frontend" / "node_modules" / "@fontsource" / "ibm-plex-sans" / "files"
PLEX_MONO_SRC = ROOT_DIR / "frontend" / "node_modules" / "@fontsource" / "ibm-plex-mono" / "files"

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"


def fetch_google_font_latin(css_url: str, family_slug: str) -> list[str]:
    req = urllib.request.Request(css_url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=20) as resp:
        css_text = resp.read().decode("utf-8")

    blocks = re.findall(r"/\*\s*([^*]+?)\s*\*/\s*@font-face\s*\{([^}]+)\}", css_text, flags=re.S)
    rules: list[str] = []
    downloaded_idx = 0
    for subset, body in blocks:
        if subset.strip() != "latin":
            continue
        url_match = re.search(r"url\((https://[^)]+\.woff2)\)", body)
        if not url_match:
            continue
        woff_url = url_match.group(1)
        downloaded_idx += 1
        filename = f"{family_slug}-latin-var-{downloaded_idx}.woff2"
        out_file = FONTS_DIR / filename
        font_req = urllib.request.Request(woff_url, headers={"User-Agent": UA})
        with urllib.request.urlopen(font_req, timeout=20) as font_resp:
            data = font_resp.read()
        assert len(data) > 4000, f"Downloaded font {filename} unexpectedly small ({len(data)} bytes)"
        out_file.write_bytes(data)

        patched_body = body.replace(woff_url, f"./{filename}")
        # Normalize family name so prototypes can cleanly address "Inter Variable" and "Geist Sans".
        if family_slug == "inter":
            patched_body = re.sub(r"font-family:\s*'[^']+';", "font-family: 'Inter Variable';", patched_body)
        elif family_slug == "geist":
            patched_body = re.sub(r"font-family:\s*'[^']+';", "font-family: 'Geist Sans';", patched_body)
        rules.append(f"/* {subset.strip()} */\n@font-face {{{patched_body}}}")
    assert rules, f"No latin @font-face blocks found for {family_slug}"
    return rules


def copy_plex_fonts() -> list[str]:
    rules: list[str] = []
    for weight in (400, 500, 600, 700):
        src = PLEX_SANS_SRC / f"ibm-plex-sans-latin-{weight}-normal.woff2"
        assert src.exists(), f"Missing {src}"
        dst_name = src.name
        shutil.copy2(src, FONTS_DIR / dst_name)
        rules.append(
            f"@font-face {{\n"
            f"  font-family: 'IBM Plex Sans';\n"
            f"  font-style: normal;\n"
            f"  font-weight: {weight};\n"
            f"  font-display: swap;\n"
            f"  src: url('./{dst_name}') format('woff2');\n"
            f"}}"
        )
    for weight in (400, 500, 600):
        src = PLEX_MONO_SRC / f"ibm-plex-mono-latin-{weight}-normal.woff2"
        assert src.exists(), f"Missing {src}"
        dst_name = src.name
        shutil.copy2(src, FONTS_DIR / dst_name)
        rules.append(
            f"@font-face {{\n"
            f"  font-family: 'IBM Plex Mono';\n"
            f"  font-style: normal;\n"
            f"  font-weight: {weight};\n"
            f"  font-display: swap;\n"
            f"  src: url('./{dst_name}') format('woff2');\n"
            f"}}"
        )
    return rules


def main() -> None:
    FONTS_DIR.mkdir(parents=True, exist_ok=True)
    all_rules: list[str] = []
    all_rules.extend(copy_plex_fonts())
    all_rules.extend(
        fetch_google_font_latin(
            "https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,100..900&display=swap",
            "inter",
        )
    )
    all_rules.extend(
        fetch_google_font_latin(
            "https://fonts.googleapis.com/css2?family=Geist:wght@100..900&display=swap",
            "geist",
        )
    )
    css_out = FONTS_DIR / "fonts.css"
    css_out.write_text("\n\n".join(all_rules) + "\n", encoding="utf-8")
    files = sorted(p.name for p in FONTS_DIR.glob("*.woff2"))
    print(f"Staged {len(files)} .woff2 files and {css_out.name}: {files}")


if __name__ == "__main__":
    main()
