#!/usr/bin/env python3
"""Writes ../one-life-one-planet/index.html from Madrid Libre's page, so the two never drift apart.

The page borrows the game through <base>, keeps its own saved progress (a prefix on every storage key) and loads
one-life-one-planet/js/planet.js before the game. Run it after editing madrid-libre/index.html."""
import re
from pathlib import Path

root = Path(__file__).resolve().parents[2]
html = (root / 'madrid-libre/index.html').read_text()
URL = 'https://pablomartinezpancorbo.github.io/one-life-one-planet/'
ABOUT = 'Madrid as it is today, and as it could be: earn your living, win your neighbours over and pay for changes that appear on real roofs.'

def swap(pattern, new, count=1):
    global html
    html, n = re.subn(pattern, lambda m: new, html, count=count)
    assert n, pattern

swap(r'<meta charset="utf-8">', '<meta charset="utf-8"><base href="../madrid-libre/">\n'
     "<script>/* its own saved games: every storage key gets a prefix */(() => { const p = 'one-life:', S = Storage.prototype; for (const m of ['getItem', 'setItem', 'removeItem']) { const f = S[m]; S[m] = function (k, ...a) { return f.call(this, p + k, ...a) } } })()</script>")
swap(r'<title>.*?</title>', '<title>One Life, One Planet</title>')
swap(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{URL}">')
swap(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{ABOUT}">')
swap(r'<meta name="claude:search" content="[^"]*">', f'<meta name="claude:search" content="One Life, One Planet is a browser game about doing right by the only life we have, set in a true-scale Madrid. {ABOUT}">')
for tag in ('og:title', 'twitter:title'):
    html = re.sub(rf'(<meta (?:property|name)="{tag}" content=")[^"]*', r'\1One Life, One Planet', html)
for tag in ('og:description', 'twitter:description'):
    html = re.sub(rf'(<meta (?:property|name)="{tag}" content=")[^"]*', lambda m: m[1] + ABOUT, html)
html = re.sub(r'(<meta property="og:url" content=")[^"]*', lambda m: m[1] + URL, html)
swap(r'<main id="title"><h1>Madrid Libre</h1><p>.*?</p>', f'<main id="title"><h1>One Life, One Planet</h1><p>{ABOUT}</p>')
swap(r'<script type="module" src="js/game.js">', '<script type="module" src="../one-life-one-planet/js/planet.js"></script>\n<script type="module" src="js/game.js">')
out = root / 'one-life-one-planet/index.html'
out.write_text(html)
print('wrote', out)
