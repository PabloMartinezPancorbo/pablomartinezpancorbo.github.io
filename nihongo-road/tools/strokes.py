"""Writes jlpt/strokes/0..15.json: the strokes of every kanji in the app, grouped into the parts a learner knows.
Usage: python3 tools/strokes.py <kanjivg folder>"""
import json, re, sys, pathlib, xml.etree.ElementTree as ET
root = pathlib.Path(__file__).resolve().parent.parent; src = pathlib.Path(sys.argv[1]) / 'kanji'; K = '{https://kanjivg.tagaini.net/}'
data = json.loads(re.search(r'const d = (\{.*\}); if', (root / 'jlpt/data.js').read_text(encoding='utf-8')).group(1))
html = (root / 'index.html').read_text(encoding='utf-8')
parts = {l.split(' ')[0] for l in open(root / 'jlpt/source/parts.txt', encoding='utf-8') if l.strip()}
tables = html[html.index('const n5Data'):html.index('function createKanaCard')]  # the kanji and words written in the page itself
han = set(re.findall(r'[一-龯]', json.dumps({k: data[k] for k in ('words', 'kanji', 'sentences', 'hooks')}, ensure_ascii=False) + tables))
short = lambda d: re.sub(r'\.0\b', '', re.sub(r'-?\d*\.\d+', lambda m: f'{float(m.group()):.1f}', d)).replace(' ', ',') if d else ''
def units(g, depth=0):  # [name, piece?, strokes]
    e, kids = g.get('element'), list(g); groups = [k for k in kids if k.tag.endswith('g')]
    paths = lambda n: [short(p.get('d')) for p in n.iter() if p.tag.endswith('path')]
    if depth and (e in parts or not groups): return [[e if e in parts else '', g.get('part'), paths(g)]]
    out = []
    for k in kids: out += units(k, depth + 1) if k in groups else [['', None, [short(k.get('d'))]]]
    return out
buckets = [{} for _ in range(16)]; miss = ''
for c in sorted(han):
    f = src / f'{ord(c):05x}.svg'
    if not f.exists(): miss += c; continue
    t = re.sub(r'<!DOCTYPE.*?\]>', '', f.read_text(encoding='utf-8'), flags=re.S); t = re.sub(r' xmlns(:kvg)?="[^"]*"', '', t).replace('kvg:', '')
    top = ET.fromstring(t.encode()); g = next(x for x in top.iter() if x.get('id') == f'{ord(c):05x}'); n, merged = 0, []
    for e, piece, p in units(g):  # a part drawn in two pieces, or loose strokes, become one group
        old = next((m for m in merged if m[0] == e and (piece or not e)), None)
        if old is None: old = [e, []]; merged.append(old)
        for d in p: old[1].append([n, d]); n += 1
    buckets[ord(c) % 16][c] = merged
out = root / 'jlpt/strokes'; out.mkdir(exist_ok=True)
for i, b in enumerate(buckets): (out / f'{i}.json').write_text(json.dumps(b, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
allb = {k: v for b in buckets for k, v in b.items()}; print(len(allb), 'kanji, missing', miss, sum((out / f'{i}.json').stat().st_size for i in range(16)) // 1024, 'KB')
named = [c for c, u in allb.items() if sum(1 for x in u if x[0]) >= 2]; print('two or more named parts', len(named)); from collections import Counter
print(Counter(x[0] for u in allb.values() for x in u if x[0] and x[0] not in parts).most_common(40))
for c in '休明語漢電休国間森働験': print(c, [(e, len(p)) for e, p in allb[c]])
