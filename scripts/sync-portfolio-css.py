#!/usr/bin/env python3
"""Synchronise the self-contained CV stylesheet and scripts, or verify it with --check."""
import argparse
import base64
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
css_path = ROOT / "assets/portfolio.css"
html_path = ROOT / "index.html"

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    css = css_path.read_text(encoding="utf-8").rstrip()
    if "</style" in css.lower():
        raise SystemExit("Unsafe stylesheet closing tag")
    # CSS URLs are relative to assets/ in the source, but to / in the HTML.
    def rebase(match):
        raw = match.group(1).strip()
        quote = raw[0] if raw and raw[0] in ('"', "'") else ""
        value = raw[1:-1] if quote else raw
        if re.match(r"^(?:[a-zA-Z][a-zA-Z0-9+.-]*:|/|#)", value):
            return match.group(0)
        return "url(" + quote + "assets/" + value + quote + ")"
    css = re.sub(r"url\(([^)]*)\)", rebase, css)
    html = html_path.read_text(encoding="utf-8")
    pattern = r'(<style id="portfolio-css">\n).*?(\n  </style>)'
    updated, count = re.subn(pattern, lambda m: m[1] + css + m[2], html, flags=re.S)
    if count != 1:
        raise SystemExit("Expected exactly one embedded portfolio style block")
    for script_id, source_name in (("portfolio-runtime", "portfolio.js"), ("knot-runtime", "knot.js")):
        source = (ROOT / "assets" / source_name).read_text(encoding="utf-8").rstrip()
        if "</script" in source.lower():
            raise SystemExit("Unsafe script closing tag: " + source_name)
        pattern = r'(<script id="' + script_id + r'">\n).*?(\n  </script>)'
        updated, count = re.subn(pattern, lambda m: m[1] + source + m[2], updated, flags=re.S)
        if count != 1:
            raise SystemExit("Expected one embedded script: " + script_id)
    def embed_image(match):
        path = match.group(1)
        data = base64.b64encode((ROOT / path).read_bytes()).decode("ascii")
        return 'data-embedded-image="' + path + '" src="data:image/webp;base64,' + data + '"'
    updated, count = re.subn(r'data-embedded-image="(assets/papers/[a-z0-9-]+\.webp)" src="data:image/webp;base64,[A-Za-z0-9+/=]+"', embed_image, updated)
    if count != 3:
        raise SystemExit("Expected three embedded research figures")
    if args.check:
        if updated != html:
            raise SystemExit("Embedded assets are stale; run python3 scripts/sync-portfolio-css.py")
        print("Embedded CSS, scripts and research figures match canonical assets.")
    elif updated != html:
        html_path.write_text(updated, encoding="utf-8")
        print("Updated inline portfolio assets.")

if __name__ == "__main__":
    main()
