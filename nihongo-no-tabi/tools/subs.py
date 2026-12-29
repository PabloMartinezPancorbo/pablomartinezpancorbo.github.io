# Subtitles that follow the voice: jlpt/subs.json holds every spoken line cut into words, with reading and meaning, and where each phrase starts and ends in the recordings.
# Needs node, ffmpeg, and: pip install fugashi unidic-lite. Lines come from source/shorts.txt, the talks and listening scenes in data.js, and the stories in practice.json.
import json, os, re, subprocess, sys, fugashi
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); J = os.path.join(R, 'jlpt'); tag = fugashi.Tagger()
D = json.loads(subprocess.run(['node', '-e', 'const fs=require("fs"),vm=require("vm"),c={};c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync("jlpt/data.js","utf8"),c);const d=c.JLPT;process.stdout.write(JSON.stringify({talks:d.talks,listening:d.listening,words:d.words}))'], cwd=R, capture_output=True, text=True, check=True).stdout); P = json.load(open(os.path.join(J, 'practice.json')))
hira = lambda s: ''.join(chr(ord(c) - 96) if 'ァ' <= c <= 'ヶ' else c for c in s); KAN = re.compile(r'[㐀-鿿々〆0-9０-９A-Za-z]'); bare = lambda t: re.sub(r'[\s　]+', '', t)
# readings the analyser gets wrong in these lines: whole words first. Also names and set phrases
NOTE = [x for x in open(os.path.join(R, 'tools', 'subs-fix.txt'), encoding='utf-8').read().split('\n') if x and x[0] != '#']; FIX = dict(x.split('~') for x in NOTE if x.count('~') == 1 and x[0] != '='); MEAN = dict(x[1:].split('~') for x in NOTE if x[0] == '='); SAY = {bare(a): (b, c) for a, b, c in (x.split('~') for x in NOTE if x.count('~') == 2)}
PART = {'は': 'as for', 'が': '(subject)', 'を': '(object)', 'に': 'to, at', 'で': 'at, by', 'へ': 'to', 'と': 'and, with', 'も': 'also', 'の': '’s, of', 'か': '?', 'ね': 'right?', 'よ': '!', 'から': 'from, because', 'まで': 'until', 'より': 'than', 'や': 'and', 'けど': 'but', 'けれど': 'but', 'ので': 'because', 'のに': 'even though', 'な': '…', 'なあ': '…', 'わ': '…', 'だけ': 'only', 'しか': 'only', 'ば': 'if', 'たら': 'if', 'ながら': 'while', 'でも': 'even, or', 'って': 'quoting', 'し': 'and', 'など': 'and so on', 'くらい': 'about', 'ぐらい': 'about', 'ほど': 'about', 'ん': '(explaining)', 'さ': '…', 'ずつ': 'each', 'ばかり': 'only', 'こそ': '(stress)', 'かな': 'I wonder', 'とか': 'and so on', 'なら': 'if', 'には': 'to, for', 'では': 'at, in', 'とは': 'called'}
short = lambda e: '' if '--' in e else re.split(r'[;,]', re.sub(r'\(.*?\)', '', e))[0].strip(' )'); LEX = {}
for lv in ('n1', 'n2', 'n3', 'n4', 'n5'):
    for w in D['words'][lv]:
        jp, kana, en = w[0], w[1], w[2]
        for k in {jp, *(jp.split('・'))}: LEX[k.replace('～', '')] = short(en)
        if not KAN.search(jp): LEX[jp] = short(en)
LEX.update(MEAN)
def words(text):
    out = []; pre = ''; t = re.sub(r'[\s　]+', ' ', text).strip()
    # set phrases are cut out before the rest is analysed
    keys = sorted(SAY, key=len, reverse=True); pieces = re.split('(' + '|'.join((r'(?<![一二三四五六七八九十百千0-9])' if re.match('[一二三四五六七八九十百千0-9]', k) else r'(?<![^\s「『、。？！…])' if re.match('[ぁ-んァ-ヶ]', k) and not re.match('じゃ|では|でも|だ|です|かも|のよう|とおり|よう|も|ほう', k) else '') + r'\s*'.join(map(re.escape, k)) + ('(?!ら)' if k == 'いつか' else '') for k in keys) + ')', t) if keys else [t]
    for i, piece in enumerate(pieces):
        if not piece: continue
        if i % 2: piece = bare(piece); r, g = SAY[piece]; out.append([pre + piece, r if KAN.search(piece) else '', g, 's']); pre = ''; continue
        fresh = True; prevnum = False
        for w in tag(piece):
            s, f = w.surface, w.feature; p1, p2 = f.pos1, f.pos2; kana = hira(f.kana or s) if re.search(r'[ぁ-んァ-ヶ㐀-鿿々0-9]', s) else ''
            if s in FIX: kana = FIX[s]
            if p1 in ('補助記号', '記号', '空白') and not re.fullmatch(r'[0-9０-９A-Za-z]+', s):
                if s in '「『（(' or not out: pre += s
                else: out[-1][0] += s; out[-1][4:] = ['.']
                continue
            base = f.orthBase or s; g = '' if p2 == '数詞' else LEX.get(base) or LEX.get(s) or LEX.get(hira(f.kanaBase or '')) or LEX.get(f.lemma) or ''
            last = out[-1] if out and not fresh else None; closed = last is None or len(last) > 4
            verbish = last and last[3] in ('v', 'a')
            glue = not closed and ((s == 'でし' and last[0].endswith('ません')) or (last[3] == 'v' and s in ('だ', 'だら', 'で') and last[0][-1] == 'ん') or (p1 == '助動詞' and s not in ('です', 'だ', 'でし', 'だっ', 'でしょう', 'だろう', 'な') and last[3] != 'p') or (p1 == '助動詞' and s == 'た') or (p1 == '助詞' and p2 == '接続助詞' and s in ('て', 'で', 'ば', 'ちゃ', 'たり') and last[3] in ('v', 'a')) or (p1 == '助詞' and s in ('たり', 'だり')) or (p1 == '接尾辞') or (last[3] == 'n' and p1 == '名詞' and (p2 == '数詞' or f.pos3 == '助数詞可能')) or last[3] == 'o')
            kind = 'v' if p1 == '動詞' else 'a' if p1 == '形容詞' or (p1 == '助動詞' and s in ('でし', 'だっ')) else 'p' if p1 == '助詞' else 'n' if p2 == '数詞' else 'o' if p1 == '接頭辞' else 'd' if p1 == '助動詞' else 'w'
            if p1 == '助詞': g = PART.get(s, '')
            if p1 == '助動詞' and not glue: g = {'です': 'is', 'だ': 'is', 'でし': 'was', 'だっ': 'was', 'でしょう': 'probably', 'だろう': 'probably', 'じゃ': 'is'}.get(s, '')
            if glue: last[0] += s; last[1] += kana; last[2] = last[2] if last[3] not in ('o',) and last[2] else (LEX.get(bare(last[0])) or (g if last[3] == 'o' else '')); last[3] = kind if last[3] == 'o' else last[3] if kind not in ('v', 'a') else kind
            else: out.append([pre + s, kana, g, kind]); pre = ''
            fresh = False
    res = []
    for w in out:
        s, r, g, k = w[:4]; core = re.sub(r'[、。？！…「」『』（）〜～・]+', '', s); r = hira(r); g = LEX.get(core, '' if k == 'n' else g) if k not in ('p', 'd', 's') else g; res.append('~'.join([s, r if KAN.search(core) else '', g.replace('~', '').replace('|', '/'), 'p' if k == 'p' else '']))
    return res
beats = lambda s: len(re.findall(r'[ぁ-んァ-ヶー](?![ぁぃぅぇぉゃゅょァィゥェォャュョ])', s)) or 1
def reading(ws): return ''.join(w.split('~')[1] or re.sub(r'[^ぁ-んァ-ヶー、。？！…]', '', w.split('~')[0]) for w in ws)
def phrases(ws):  # [[beats, last word]…]: a phrase ends where the voice may pause
    out, n = [], 0
    for i, w in enumerate(ws):
        s, r = w.split('~')[:2]; n += beats(r or s)
        if re.search(r'[、。？！…]』?」?$', s) or i == len(ws) - 1: out.append(n); n = 0
    return out
def align(mp3, lines):  # where every phrase of a recording begins and ends: silences are matched to the pauses by how long each phrase should take
    f = os.path.join(J, 'audio', mp3 + '.mp3'); e = subprocess.run(['ffmpeg', '-i', f, '-af', 'silencedetect=noise=-36dB:d=0.12', '-f', 'null', '-'], capture_output=True, text=True).stderr; h, m, s = re.search(r'Duration: (\d+):(\d+):([\d.]+)', e).groups(); T = int(h) * 3600 + int(m) * 60 + float(s)
    st = [float(x) for x in re.findall(r'silence_start: (-?[\d.]+)', e)]; en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', e)]; en += [T] * (len(st) - len(en)); sil = [(max(0, a), b) for a, b in zip(st, en)]; a0 = sil.pop(0)[1] if sil and sil[0][0] < .05 else 0; z0 = sil.pop()[0] if sil and sil[-1][1] > T - .08 else T
    B = [b for l in lines for b in l]; N = len(B); talk = z0 - a0 - sum(b - a for a, b in sil if b - a > .25); rate = talk / sum(B); cuts = [(a0, a0), *sil, (z0, z0)]; M = len(cuts); INF = 1e9; ends = set(); k = 0
    for l in lines: k += len(l); ends.add(k)
    best = [[INF] * M for _ in range(N + 1)]; back = [[0] * M for _ in range(N + 1)]; best[0][0] = 0
    for i in range(1, N + 1):
        for j in range(1, M):
            gap = cuts[j][1] - cuts[j][0]; pen = 0 if j == M - 1 else max(0, .32 - gap) * (3 if i in ends else 1)
            for q in range(j):
                d = cuts[j][0] - cuts[q][1]
                for n in range(1, min(3, i) + 1):  # a comma is sometimes read straight through: up to three phrases in one breath
                    if best[i - n][q] >= INF: continue
                    if n > 1 and any(x in ends for x in range(i - n + 1, i)): break
                    w = sum(B[i - n:i]) * rate; c = best[i - n][q] + n * ((d - w) / (.22 + w * .35)) ** 2 + pen + .25 * (n - 1)
                    if c < best[i][j]: best[i][j] = c; back[i][j] = (q, n)
    if best[N][M - 1] >= INF: return None, INF
    j = M - 1; out = []
    i = N
    while i:
        q, n = back[i][j]; x, z = cuts[q][1], cuts[j][0]; tot = sum(B[i - n:i]); part = []
        for b in B[i - n:i]: y = x + (cuts[j][0] - cuts[q][1]) * b / tot; part.append([round(x, 2), round(y, 2)]); x = y
        out += part[::-1]; i -= n; j = q
    out.reverse(); res = []; k = 0
    for l in lines: res.append(out[k:k + len(l)]); k += len(l)
    r9 = sorted((z - a) / b for l, bs in zip(res, lines) for (a, z), b in zip(l, bs)); mid = r9[len(r9) // 2]; return res, best[N][M - 1] / N + 40 * max(0, mid - .19) + sum(abs(x / mid - 1) for x in r9) / N
films, L, times, bad = [], {}, {}, []
def add(t): L.setdefault(bare(t), words(t)); return bare(t)
for l in open(os.path.join(J, 'source', 'shorts.txt'), encoding='utf-8').read().split('\n'):
    if not l or l.startswith('# '): continue
    if l[0] == '#': i, lv, ja, en, at, who, pic = l[1:].split('|'); add(ja); films.append({'id': i, 'lv': lv, 'ja': ja, 'en': en, 'at': at, 'who': dict(x.split('=') for x in who.split(',')), 'pic': pic, 'lines': []})
    else: w, pic, ja, en = l.split('|'); add(ja); films[-1]['lines'].append([w, pic, ja, en])
for t in D['talks']: add(t['ja']); [add(l[2]) for l in t['lines']]
for x in D['listening']: [add(l[1]) for l in x.get('lines', [])]
for s in P['stories']:
    add(s['ja'])
    for q in s['qs']:
        ls = [re.sub(r'^(男|女)[:：]\s*', '', x) for x in q['au'].split('\n')]; [add(x) for x in ls]
        if q.get('mp3'):
            # the question may be read out before and after the talk
            add(q['q']); a, c = align(q['mp3'], [phrases(L[bare(x)]) for x in ls]); a2, c2 = align(q['mp3'], [phrases(L[bare(x)]) for x in [q['q'], *ls, q['q']]])
            if min(c, c2) < 1e8: times[q['mp3']] = {'q': int(c2 < c), 't': a2 if c2 < c else a}
            else: bad.append(q['mp3'])
            if '-a' in sys.argv: print(q['mp3'], round(c, 2), round(c2, 2))
json.dump({'films': films, 'lines': {k: '|'.join(v) for k, v in L.items()}, 'times': times}, open(os.path.join(J, 'subs.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(films), 'films', len(L), 'lines', len(times), 'recordings', 'not aligned:', bad, os.path.getsize(os.path.join(J, 'subs.json')), 'bytes')
if '-u' in sys.argv:
    u = {}
    for v in L.values():
        for x in v: a, r, g, p = x.split('~'); u.setdefault((re.sub(r'[、。？！…「」（）]+', '', a), r, g), 0)
    print(' '.join(f'{a}[{r}]{{{g}}}' for a, r, g in sorted(u) if r or g))
if '-v' in sys.argv:
    for k, v in L.items(): print(' '.join(x.split('~')[0] + (f"[{x.split('~')[1]}]" if x.split('~')[1] else '') + (f"({x.split('~')[2]})" if x.split('~')[2] and not x.endswith('~p') else '') for x in v))
