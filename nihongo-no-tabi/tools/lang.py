# Builds jlpt/lang/<code>.json from jlpt/source/lang/*.txt. One line per text: English, then every language in the order of the first line.
import json, os, re
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'jlpt'); S = os.path.join(B, 'source', 'lang')
def rows(f):
    l = open(os.path.join(S, f), encoding='utf-8').read().split('\n'); codes = l[0].lstrip('# ').split('|')[1:]
    for x in l[1:]:
        if x: p = x.rsplit('|', len(codes)); assert len(p) == len(codes) + 1 and all(p), x; yield p[0], dict(zip(codes, p[1:]))
# ui.txt and words-n5.txt hold every language. The other files name their languages in the first line; a gap there means the text stays in English.
out, more = {}, {}
for f, k in (('ui.txt', 'ui'), ('words-n5.txt', 'w')):
    for en, t in rows(f):
        for c, x in t.items(): out.setdefault(c, {'ui': {}, 'w': {}})[k][en] = x
def extra(f, k):
    if not os.path.exists(os.path.join(S, f)): return
    l = open(os.path.join(S, f), encoding='utf-8').read().split('\n'); codes = l[0].lstrip('# ').split('|')[1:]
    for x in l[1:]:
        if not x or x[0] == '#': continue
        p = x.rsplit('|', len(codes)); assert len(p) == len(codes) + 1, x
        for c, v in zip(codes, p[1:]):
            if v and p[0] not in out[c]['ui'] and p[0] not in out[c]['w']: more.setdefault(c, {'ui': {}, 'w': {}})[k].setdefault(p[0], v)
for f in sorted(os.listdir(S)):
    if f.startswith('ui-'): extra(f, 'ui')
for f in sorted(os.listdir(S)):
    if f.startswith('words-') and f != 'words-n5.txt': extra(f, 'w')
for c, d in out.items():
    m = more.get(c, {'ui': {}, 'w': {}})
    for q in (d, m):
        for k in ('ui', 'w'):
            for en, x in q[k].items(): assert not set(re.findall(r'\{\d\}', x)) - set(re.findall(r'\{\d\}', en)), (en, c, x)
    for q, n in ((d, ''), (m, '-more')): json.dump(q, open(os.path.join(B, 'lang', c + n + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(c, len(d['ui']), len(d['w']), '+', len(m['ui']), len(m['w']))
