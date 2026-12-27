"""Builds jlpt/kanji.json, the data behind the kanji library: the sound of each kanji with its story, the parts and
where each one appears. Run after tools/build.py and tools/strokes.py.
Usage: python3 tools/kanji.py <kanji-data folder>"""
import json, pathlib, re, sys
root = pathlib.Path(__file__).resolve().parent.parent; src = root / 'jlpt/source'; kd = json.load(open(pathlib.Path(sys.argv[1]) / 'kanji.json', encoding='utf-8'))
hira = lambda t: ''.join(chr(ord(c) - 96) if 'ァ' <= c <= 'ヶ' else c for c in t)
strokes = {}
for f in (root / 'jlpt/strokes').glob('*.json'): strokes.update(json.load(open(f, encoding='utf-8')))
sounds, story, cur = [], {}, None
for l in open(src / 'sounds.txt', encoding='utf-8'):
    l = l.rstrip('\n')
    if l == '@kun': cur = None
    elif l.startswith('@'): s, pic, word, who = l[1:].split('|'); sounds.append([s, pic, word, who]); cur = s
    elif l: k, t = l.split(' ', 1); assert k not in story, k; story[k] = [cur or '', t]
for l in [l for f in ('kanji-n2', 'kanji-n1', 'kanji-n1-more', 'kanji-names') for l in open(src / f'{f}.txt', encoding='utf-8')]:
    l = l.rstrip('\n')
    if l.startswith('@'): sounds.append(l[1:].split('|'))
    elif l: k, x = l.split(' ', 1); s, _, _, t = x.split('|')[:4]; assert k not in story, k; story[k] = ['' if s == '~' else s, t]
parts = {l.split(' ')[0]: l.rstrip('\n').split(' ', 2)[1:] for l in open(src / 'parts.txt', encoding='utf-8') if l.strip()}
see = dict(l.rstrip('\n').split(' ', 1) for l in open(src / 'parts-see.txt', encoding='utf-8')); art = {}
for l in open(src / 'parts-art.txt', encoding='utf-8'): k, colour, paths = l.rstrip('\n').split(' ', 2); art[k] = [colour, paths]
# the second set is drawn on a 100 by 100 square that the strokes are centred in; @x,y,r is a circle and a leading ! means filled
TINT = dict(p='#ffe0c6', g='#d9efc9', z='#e3e4ec', b='#f1e0c6', s='#dde3ee', t='#ecdcc8', y='#ffeab0', r='#ffd6cf', v='#e4e0fb', w='#cfe8f8', u='#f4f2ec', o='#ffd2a6')
def eyes(paths):  # dots are drawn thicker, so they go in a piece of their own
    out, dots = [], []
    for p in paths.split('|'): dots += re.findall(r'M[-\d. ]+h1(?=M|$)', p); p = re.sub(r'M[-\d. ]+h1(?=M|$)', '', p); out += [p] if p not in ('', '!') else []
    return '|'.join(out + ([''.join(dots)] if dots else []))
circle = lambda m: 'M{0} {1}a{2} {2} 0 1 0 .1 0Z'.format(*[float(x) if '.' in x else int(x) for x in (m[1], str(float(m[2]) - float(m[3])), m[3])])
for l in open(src / 'parts-art-more.txt', encoding='utf-8'): k, tint, paths = l.rstrip('\n').split(' ', 2); art[k] = [TINT[tint], eyes(re.sub(r'@(-?[\d.]+),(-?[\d.]+),([\d.]+)', circle, paths)), 1]
made = {k: list(dict.fromkeys(u[0] for u in strokes[k] if u[0] in parts)) for k in story}; out = {}
for p in see:
    where = [k for k in story if p in made[k] and k != p]; own = strokes.get(p); pool = [k for k in strokes if any(u[0] == p for u in strokes[k])]
    if own: draw = [d for u in own for _, d in u[1]]
    else: k = min(pool, key=lambda k: sum(len(u[1]) for u in strokes[k])); draw = [d for _, d in next(u for u in strokes[k] if u[0] == p)[1]]
    out[p] = [see[p], where, draw, *art.get(p, [])]
missing = {p for k in made for p in made[k]} - set(see); assert not missing, missing
on = {k: [hira(r) for r in kd[k]['readings_on']] for k in story if k in kd}
(root / 'jlpt/kanji.json').write_text(json.dumps({'sounds': sounds, 'story': story, 'made': made, 'parts': out, 'on': on}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(len(story), 'kanji', len(sounds), 'sounds', len(out), 'parts', len(art), 'drawn')
