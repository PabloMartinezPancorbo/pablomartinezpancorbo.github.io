# Meanings of the N4 to N1 words in Spanish, Russian, German and French, taken from JMdict.
# usage: python3 tools/jmdict_words.py entrypack.json cards.json   (JMdict as JSON lines, and the deck as written by engine.makeDeck)
import collections, json, os, re, sys
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'jlpt', 'source', 'lang'); JA = re.compile('[ぁ-んァ-ヶ一-龯～]')
STOP = {'the', 'and', 'for', 'something', 'with', 'one', 'etc', 'esp'}
bag = lambda s: set(re.findall(r'[a-z]{3,}', s.lower())) - STOP
hira = lambda s: ''.join(chr(ord(c) - 96) if 'ァ' <= c <= 'ヶ' else c for c in s)
def tidy(x, l):
    if l == 'rus':
        x = re.sub(r'\{[^}]*\}', '', x); x = re.sub(r'\(\([^)]*\)[^)]*\)', '', x); x = re.sub(r'^\s*(?:\d+\)|[а-г]\))\s*', '', x)
    x = re.sub(r'\([^()]*\)', '', x); x = re.sub(r'\([^()]*\)', '', x); x = re.sub(r'\[[^\]]*\]', '', x)
    x = re.sub(r'\s+', ' ', x).strip(' ,;:.-–=!'); x = re.sub(r'\s+([,;.])', r'\1', x)
    return '' if JA.search(x) or re.search(r'[(){}\[\]<>|/]|\d\)|см\.|ср\.|и т\. ?[пд]|и др|\b(?:etw|jmd|jmdn|jmdm)$|^(?:sich|se)$', x) or len(x) < 2 else x
def pick(groups, l, i):
    out = []
    for g in groups[i:i + 1] + groups[:1]:
        for t in g:
            for p in re.split(r';|(?<=\w), (?=\w)' if l == 'rus' else ';', t):
                p = tidy(p, l)
                if 1 < len(p) <= 38 and p.lower() not in [o.lower() for o in out]: out.append(p)
        if out: break
    return '; '.join(out[:2])
if __name__ == '__main__':
    ix = collections.defaultdict(list)
    for line in open(sys.argv[1], encoding='utf-8'):
        e = json.loads(line)
        for k in e.get('K', []) + e['R']: ix[k['t']].append(e)
    done = {x.rsplit('|', 12)[0] for f in ('words-n5.txt', 'ui.txt') for x in open(os.path.join(B, f), encoding='utf-8')}; res, left = {}, []
    for c in json.load(open(sys.argv[2], encoding='utf-8')):
        if c['type'] != 'word' or c['en'] in done: continue
        best = None
        for e in ix.get(c['jp'], []):
            if any(ord(x) > 0x4e00 for x in c['jp']) and not {hira(r['t']) for r in e['R']} & {hira(x) for x in c['readings']}: continue
            en = [s for s in e['S'] if any(not x.get('l') for x in s['G'])]; sc = [len(bag(c['en']) & bag(' '.join(x['t'] for x in s['G']))) for s in en]
            m = max(sc or [0]); i = sc.index(m) if m else 9
            if best is None or (m, -i) > best[:2]: best = (m, -i, e, len(en))
        row = {}
        if best and best[0] and -best[1] < 2:
            for l in ('spa', 'rus', 'ger', 'fre'):
                g = [x for x in ([x['t'] for x in s['G'] if x.get('l') == l] for s in best[2]['S']) if x]
                if g: row[l] = pick(g, l, -best[1] if len(g) == best[3] else 0)
        old = res.setdefault(c['en'], (0, {}))
        if best and best[0] > old[0]: res[c['en']] = (best[0], {**old[1], **{k: v for k, v in row.items() if v}})
    with open(os.path.join(B, 'words-jmdict.txt'), 'w', encoding='utf-8') as f:
        f.write('# English|es|ru|de|fr\n'); [f.write('|'.join([en] + [r.get(l, '') for l in ('spa', 'rus', 'ger', 'fre')]) + '\n') for en, (_, r) in res.items() if '|' not in en]
    n = len(res); print(n, {l: sum(1 for _, r in res.values() if r.get(l)) for l in ('spa', 'rus', 'ger', 'fre')})
