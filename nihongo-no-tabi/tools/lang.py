# Builds jlpt/lang/<code>.json from jlpt/source/lang/*.txt. One line per text: English, then every language in the order of the first line.
import json, os, re
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'jlpt'); S = os.path.join(B, 'source', 'lang')
def rows(f):
    l = open(os.path.join(S, f), encoding='utf-8').read().split('\n'); codes = l[0].lstrip('# ').split('|')[1:]
    for x in l[1:]:
        if x: p = x.rsplit('|', len(codes)); assert len(p) == len(codes) + 1 and all(p), x; yield p[0], dict(zip(codes, p[1:]))
out = {}
for f, k in (('ui.txt', 'ui'), ('words-n5.txt', 'w')):
    for en, t in rows(f):
        for c, x in t.items():
            assert sorted(set(re.findall(r'\{\d\}', x)) - set(re.findall(r'\{\d\}', en))) == [], (en, c)
            out.setdefault(c, {'ui': {}, 'w': {}})[k][en] = x
for c, d in out.items(): json.dump(d, open(os.path.join(B, 'lang', c + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); print(c, len(d['ui']), len(d['w']))
