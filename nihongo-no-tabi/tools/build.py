"""Builds jlpt/data.js from the open word and kanji lists plus the notes in jlpt/source.
Usage: python3 tools/build.py <open-anki-jlpt-decks folder> <kanji-data folder>"""
import csv, json, re, sys, pathlib
anki, kd = map(pathlib.Path, sys.argv[1:3]); root = pathlib.Path(__file__).resolve().parent.parent
FIX = {('反る', 'かえる'): (['そる'], 'to warp; to bend back'), ('～人', 'じん'): None, ('～人', 'にん'): (['にん', 'じん'], 'counter for people; person from (a country)'), ('～中', 'じゅう'): None, ('～中', 'ちゅう'): (['ちゅう', 'じゅう'], 'during; in the middle of; throughout'), ('～時', 'とき'): None, ('いただく', '頂く'): (['いただく'], 'receive; eat; drink (humble)'), ('～回', 'かい'): (['かい'], 'counter for times something happens'), ('方', 'かた'): (['かた', 'ほう'], 'person (polite); way of doing'), ('嫌', 'いや'): (['いや'], 'unpleasant; not wanting to (na-adj)'), ('背', 'せい'): (['せ', 'せい'], 'back; height'), ('戸', 'と'): (['と'], 'sliding door; door'), ('鳥', 'とり'): (['とり'], 'bird'), ('横', 'よこ'): (['よこ'], 'side; next to; width'), ('表', 'おもて'): (['おもて'], 'front; outside'), ('変', 'へん'): (['へん'], 'strange; odd (na-adj)'), ('内', 'うち'): (['うち'], 'inside; within'), ('為', 'ため'): (['ため'], 'for the sake of; because of'), ('都', 'と'): (['と'], 'Tokyo as a metropolis'), ('様', 'よう'): (['よう'], 'way; seeming like'), ('程', 'ほど'): (['ほど'], 'extent; about; so much that'), ('舟', 'ふね'): (['ふね'], 'small boat'), ('腕', 'うで'): (['うで'], 'arm; skill'), ('筋', 'すじ'): (['すじ'], 'muscle; line; storyline'), ('梅', 'うめ'): (['うめ'], 'plum; plum blossom'), ('柄', 'え'): (['え'], 'handle'), ('奥', 'おく'): (['おく'], 'the back; the inner part'), ('課', 'か'): (['か'], 'section of a company; lesson'), ('額', 'がく'): (['がく'], 'sum of money; picture frame'), ('影', 'かげ'): (['かげ'], 'shadow'), ('陰', 'かげ'): (['かげ'], 'shade; behind the scenes'), ('株', 'かぶ'): (['かぶ'], 'shares; tree stump'), ('勘', 'かん'): (['かん'], 'intuition; sixth sense'), ('傷', 'きず'): (['きず'], 'wound; scratch'), ('旧', 'きゅう'): (['きゅう'], 'old; former'), ('訓', 'くん'): (['くん'], 'Japanese reading of a kanji'), ('軍', 'ぐん'): (['ぐん'], 'army; troops'), ('恋', 'こい'): (['こい'], 'romantic love'), ('氷', 'こおり'): (['こおり'], 'ice'), ('極', 'ごく'): (['ごく'], 'extremely; very'), ('腰', 'こし'): (['こし'], 'lower back; hips'), ('境', 'さかい'): (['さかい'], 'border; boundary'), ('丸', 'まる'): (['まる'], 'circle'), ('密', 'みつ'): (['みつ'], 'dense; close'), ('胸', 'むね'): (['むね'], 'chest; heart'), ('基', 'もと'): (['もと'], 'basis; foundation'), ('素', 'もと'): (['もと'], 'base; ingredient mix'), ('陸', 'りく'): (['りく'], 'land'), ('異', 'い'): (['い'], 'difference; something odd'), ('縁', 'えん'): (['えん'], 'bond; connection; fate'), ('損', 'そん'): (['そん'], 'loss; disadvantage'), ('玉', 'たま'): (['たま'], 'ball; coin'), ('弾', 'たま'): (['たま'], 'bullet'), ('仲', 'なか'): (['なか'], 'terms between people; relationship'), ('端', 'はし'): (['はし'], 'edge; end'), ('羽', 'はね'): (['はね'], 'feather; wing'), ('灯', 'ひ'): (['ひ'], 'lamp; light'), ('仏', 'ほとけ'): (['ほとけ'], 'Buddha; the dead'), ('街', 'まち'): (['まち'], 'city streets; shopping area'), ('並', 'なみ'): (['なみ'], 'ordinary; regular size'), ('斜', 'はす'): (['はす'], 'slant; diagonal'), ('印', 'しるし'): (['しるし'], 'mark; sign')}
SKIP = {'ごらんなさい', 'だと', 'とって', 'なんなり', 'イェス', 'サンキュー', 'セックス', 'ビールス', '具わる', '副', '口吟む', '嘲笑う', '屎尿', '弛み', '弛む', '強', '情無い', '掛～', '損う', '断える', '清ます', '真ん円い', '突っ突く', '蒸溜', '～合せ', '～掛け', 'あみもの', 'こうよう もみじ', 'しかく しかくい', '×', 'ひゃっかじてん', '田ぼ', '浮ぶ', '引受る', '売行き', '湯飲', '陽射', '腰掛', '瓶詰', '人差指', 'タイア', '大凡', '傾らか', '剥す', '凭れる', '喧しい', '萎む', 'かしょ', 'お～', '御～', '回る、回す', 'いくら～ても'}
hooks = dict(l.rstrip('\n').split(' ', 1) for f in ('hooks-n3', 'hooks') for l in open(root / f'jlpt/source/{f}.txt', encoding='utf-8') if l.strip())
han = re.compile(r'[一-龯々]'); MEAN = dict(x.split(' ', 1) for x in '''名 name; famous|力 power; strength|工 craft; work|夕 evening|文 sentence; writing|正 correct|元 origin; former|公 public|切 cut|方 direction; way|止 stop|兄 older brother|台 stand; counter for machines|用 use; business|代 substitute; generation|字 letter; character|町 town|不 not; un-|同 same|考 think; consider|自 oneself|体 body|作 make|図 drawing; plan|弟 younger brother|近 near|青 blue; green|有 have; exist|京 capital city|妹 younger sister|姉 older sister|画 picture; stroke|知 know|室 room|通 pass through; commute|教 teach|理 reason; logic|楽 music; fun|服 clothes|物 thing|度 degree; occurrence|発 departure; emit|転 roll; turn|親 parent; close|別 separate; different|注 pour; pay attention|洋 ocean; Western|勉 effort|悪 bad|野 field; plain|料 fee; ingredients|映 reflect; project|私 I; private|帰 return home|春 spring|計 measure; plan|英 England; brilliant|曜 day of the week|品 goods; quality|堂 hall|試 try; test|験 test; effect|質 quality; substance|着 wear; arrive|風 wind; style|動 move|地 ground|答 answer|家 house; home|建 build|飯 meal; cooked rice|才 talent; years old|王 king|内 inside|太 fat; thick|引 pull|他 other|号 number; signal|平 flat; ordinary|打 hit|申 say (humble)|礼 thanks; bow|交 mix; exchange|光 light; shine|回 times; turn|当 hit; the one in question|米 rice; America|化 change into|両 both|全 whole; all|向 face; direction|曲 bend; tune|次 next|直 straight; fix|活 lively; active|点 point; mark|科 subject; department|首 neck; head|欠 lack|由 reason|民 the people|付 attach|失 lose|必 without fail|未 not yet|末 end|記 write down|組 group; assemble|支 support; branch|君 you; Mr (junior)|対 opposite; versus|局 office; bureau|役 role; duty|投 throw|番 turn; number|数 number; count|所 place|具 tool|受 receive|和 harmony; Japanese|定 fix; decide|実 real; fruit|苦 suffer; bitter|表 surface; express|部 part; department|乗 ride|客 guest; customer|相 each other; aspect|美 beautiful|負 lose; bear|談 talk|要 need; main point|勝 win|速 fast|配 hand out|酒 alcohol|進 advance|葉 leaf|路 road|鳴 cry; ring|横 side|調 investigate; tune|頭 head|最 most|争 fight; compete|伝 pass on; tell|好 like|成 become; complete|老 old age|位 rank; position|初 first|利 profit; use|努 effort|労 labour|命 life; order|放 let go; release|昔 long ago|育 raise; grow|指 finger; point|神 god; spirit|追 chase|良 good|便 convenient; post|働 work|庭 garden|流 flow|消 put out; disappear|都 capital; metropolis|商 trade|深 deep|球 ball|陽 sun; positive|悲 sad|期 period|歯 tooth|港 harbour|登 climb|亡 die; gone|合 fit; match|予 in advance|返 return|宿 inn|想 idea; imagine|感 feel|暗 dark|様 manner; Mr or Ms (polite)|福 good fortune|殺 kill|然 so; naturally|選 choose|願 wish; request|情 feeling|疑 doubt|例 example|参 visit (humble); take part|完 complete|念 thought; care|折 fold; snap|望 hope; view|束 bundle|残 remain|約 promise; about|性 nature; sex|格 status; rule|能 ability|術 art; skill|晴 clear weather|列 row; line|式 ceremony; style|信 trust|単 single; simple|変 change; strange|昨 last; yesterday|晩 evening|園 garden; park|係 person in charge|取 take|守 protect; keep|幸 happiness|面 face; surface|喜 be glad|治 cure; govern|辞 word; resign|政 politics|留 stay; stop|険 steep; risky|危 danger|存 exist; know|原 origin; plain|果 result; fruit|因 cause|識 know; recognise|非 not; un-|官 government official|察 observe; guess|警 warn; guard|覚 remember; wake|説 explain; theory|告 tell; announce|種 kind; seed|達 reach; (plural)|類 kind; sort|等 equal; etc.|座 sit; seat|洗 wash|許 permit; forgive|加 add|容 contain; appearance|易 easy|財 wealth|徒 follower; on foot|得 gain|連 link; take along|困 be in trouble|機 machine; chance|余 surplus|難 difficult|確 certain|在 exist; be located|産 give birth; produce|倒 fall over; knock down|議 discuss|論 argue; theory|経 pass through; manage|済 finish; settle|判 judge; seal|務 duty|権 right; authority|件 matter; case|断 cut off; refuse|任 entrust; duty|責 blame; responsibility|解 solve; undo|際 occasion; edge|認 recognise; admit|過 pass; exceed|寝 sleep|置 put|値 value; price|観 view; observe|吸 breathe in; suck|状 condition; letter|収 take in; income|規 rule|割 divide; break|師 teacher; master|備 prepare; equip|優 gentle; excellent|宅 home|現 present; appear|呼 call|違 differ|供 offer; accompany|限 limit|与 give|渡 cross; hand over|抜 pull out|候 climate; candidate|構 build; mind|慣 get used to|満 full|掛 hang|居 be; live|突 poke; sudden|招 invite|段 step; stage|腹 belly|退 retreat; leave|迷 be lost|訪 visit|怒 get angry|途 way; road|給 supply; pay|冷 cold; cool|処 deal with; place|婦 woman; wife|程 extent|精 spirit; fine|絶 cut off; absolutely|杯 cup; cupful|積 pile up|寄 come near; drop in|怖 scary|恐 fear|遊 play|適 suitable|更 change; still more|浮 float|越 go over|背 back; height|除 remove|幾 how many|散 scatter|似 resemble|探 search|迎 welcome|祖 ancestor|雑 miscellaneous|賛 agree; praise|込 crowded; put in|欲 want; desire|閉 close|否 deny; no|暮 get dark; live|誤 mistake|降 come down; get off|勤 work for|刻 carve; time|遅 late; slow|破 tear; break|互 each other|彼 he; that|払 pay|舞 dance|頼 ask; rely on|戻 go back|抱 hug; hold|緒 beginning; together|御 (honorific)|到 arrive|髪 hair|疲 get tired|歳 years old|偶 by chance; even number|偉 great; admirable|頂 receive (humble); top|忙 busy|若 young|石 stone|声 voice|草 grass|助 help|決 decide|泳 swim|落 fall|顔 face|共 together|息 breath|寒 cold|反 against; anti-|熱 heat; fever|皆 everyone|求 request; seek|夫 husband|法 law; method|遠 far|箱 box|笑 laugh|関 connection; barrier|薬 medicine|側 side|席 seat|敗 defeat|常 usual|愛 love|報 news; report|静 quiet|煙 smoke|続 continue|飛 fly|害 harm|夢 dream|妻 wife|犯 crime|罪 guilt|制 system; control|資 funds; resources|増 increase|費 expense|示 show|職 job|演 perform|差 difference|景 scenery|捕 catch|痛 pain|眠 sleep|靴 shoes|娘 daughter|貧 poor|押 push|盗 steal|富 wealth|窓 window|恥 shame|逃 run away|吹 blow'''.split('|'))
BARE = set('亜汰呂炉覇荘剰壌幕伎斎随轄凹羅蛮欄勲摂緯朱拘釈叙郡猟稿棋阿嘉擬嘱矯丹肖拙諒駿傑媒祥')  # their other kun readings are ones nobody meets today
PLUS = dict(x.split(':') for x in '奈:な,井:い,巴:ともえ,馨:かぐわしい,棺:ひつぎ,卯:う,亥:い,茄:なす,鶏:とり,凹:へこむ'.split(','))
EG, SOUND, NAMES = {}, {}, set()  # kanji that no word of the lists uses bring an example word of their own
for f in ('kanji-n2', 'kanji-n1', 'kanji-n1-more', 'kanji-names'):  # kanji sound|meaning|hook|sound story|example word
    for l in open(root / f'jlpt/source/{f}.txt', encoding='utf-8'):
        if l[0] in '@\n': continue
        k, x = l.rstrip('\n').split(' ', 1); s, MEAN[k], hooks[k], _, *eg = x.split('|')
        if eg: w = re.match(r'(.+?)（([ぁ-ん]+)） (.+)$', eg[0]); assert w and k in w[1], l; EG[k] = list(w.groups()); SOUND[k] = s
        if f == 'kanji-names': NAMES.add(k)
BETTER = {'ロケット': 'rocket', 'グランド': 'sports ground; playing field', 'コンセント': 'power outlet; socket', 'カンニング': 'cheating in an exam', 'サイン': 'signature; autograph; sign', 'コード': 'cord; code; chord', 'カラー': 'color; collar', 'フォーム': 'form; foam', 'ソース': 'sauce; source', 'フロント': 'front desk; front', 'パス': 'pass; path', 'スマート': 'slim; stylish', 'ポーズ': 'pose; pause'}  # what the borrowed word really means in Japanese, most common sense first
LEVELS = ('n5', 'n4', 'n3', 'n2', 'n1')
out = {'words': {}, 'kanji': {}, 'grammar': {}, 'hooks': hooks}; seen = set()
for lv in LEVELS:
    rows = []
    for r in csv.DictReader(open(anki / f'src/{lv}.csv', encoding='utf-8')):
        e, k, m = r['expression'].strip(), r['reading'].strip(), r['meaning'].strip()
        e = {'終る': '終わる', '曲る': '曲がる', '代る': '代わる'}.get(e, e)  # today’s spelling
        if e in SKIP or not m: continue
        e = re.split(r'[;、]', e)[0].strip(); e = re.sub(r'\s*\((?:かん|する|マーケット|タイム)\)', '', e)
        if '(' in e or (e.startswith('～') and not han.search(e)): continue  # endings are taught as grammar
        ks = [re.sub(r'\(.*?\)|[～\s]', '', x) for x in re.split(r'[;、]', k)]; ks = [x for x in ks if x]
        fix = FIX.get((e, ks[0] if ks else k), 0)
        if fix is None: continue
        if fix: ks, m = fix
        m = BETTER.get(e, m)
        if not e.endswith('する'): ks = [x[:-2] if x.endswith('する') and len(x) > 3 else x for x in ks]
        m = re.sub(r'\s*\((?:n|v|adj)\)', '', re.sub(r'^[- ]+', '', m)).replace('~ ', '').replace(' ~', '').replace('~', '').strip(' ,;')
        m = '; '.join(x.strip() for x in re.split(r'[;,](?![^(]*\))', m)[:3] if x.strip())
        if not ks or not m or re.search(r'[^ぁ-んァ-ヶー]', ''.join(ks)) or e in seen: continue
        seen.add(e); rows.append([e, '・'.join(ks) if han.search(e) else '', m])
    out['words'][lv] = rows
allk = json.load(open(kd / 'kanji.json', encoding='utf-8'))
for lv in LEVELS:
    n = int(lv[1]); used = [(e, k.split('・')) for x in LEVELS[:max(3, LEVELS.index(lv) + 1)] for e, k, _ in out['words'][x]]  # harder words add no readings to the easier cards
    here = {c for e, _, _ in out['words'][lv] for c in e}
    rows = []
    for c, v in allk.items():
        if v.get('jlpt_new') != n or n == 1 and c not in here and c not in EG: continue
        if c in EG:
            hira = lambda t: ''.join(chr(ord(x) - 96) if 'ァ' <= x <= 'ヶ' else x for x in t)
            on = [hira(r) for r in v['readings_on']]; kun = [r for r in (re.sub(r'[.\-]', '', r) for r in v['readings_kun']) if (r in EG[c][1] or c not in BARE) and c + r not in ('潟がた', '塚づか', '棚だな')] + ([PLUS[c]] if c in PLUS else []); wk = [r.lstrip('!^') for r in v.get('wk_readings_kun') or [] if r[0] != '^']
            read = [r for r in dict.fromkeys(([SOUND[c]] if SOUND[c] != '~' else []) + [r for r in on + sorted(kun, key=len, reverse=True) if r in EG[c][1]] + [r for r in kun if any(w and r.startswith(w) for w in wk)][:1] + ([PLUS[c]] if c in PLUS else []))]
            read = [r for r in read if r in (SOUND[c], PLUS.get(c)) or not any(r != o and r in o for o in read)] or [EG[c][1]]
            rows.append([c, '・'.join(read[:3]), MEAN[c], v['strokes']]); continue
        kun = list(dict.fromkeys(re.sub(r'[.\-]', '', x) for x in v['readings_kun'] if not x.startswith('-')))[:3]
        mine = [k for e, ks in used if c in e for k in ks]; seen_in = lambda r: any(r in k or r[:-1] and len(r) > 2 and k.startswith(r[:-1]) for k in mine)
        read = [r for r in dict.fromkeys(v['readings_on'][:2] + kun) if seen_in(r) and r[-1] != 'ッ' and r[-1] != 'っ'] or [*v['readings_on'][:1], *kun[:1]]  # only readings these words really use
        rows.append([c, '・'.join(read), MEAN.get(c) or '; '.join(x.lower() for x in v['meanings'][:2]), v['strokes']])
    out['kanji'][lv] = rows
for lv in LEVELS:
    rows = []
    for l in open(root / f'jlpt/source/grammar-{lv}.txt', encoding='utf-8'):
        p = l.rstrip('\n').split('|'); assert len(p) == 8, l
        assert len(re.findall(r'\[(.+?)\]', p[2])) == 1, l
        rows.append(p)
    out['grammar'][lv] = rows
out['kanjiWords'] = EG; out['names'] = ''.join(sorted(NAMES))
out['sentences'] = [l.rstrip('\n').split('|') for lv in LEVELS[:3] for l in open(root / f'jlpt/source/sentences-{lv}.txt', encoding='utf-8') if l.strip()]
out['examples'] = dict((x[0], x[1:]) for x in (l.rstrip('\n').split('|') for f in ('n1', 'n2') for l in open(root / f'jlpt/source/sentences-{f}.txt', encoding='utf-8') if l.strip()))  # word|sentence|English, from Tatoeba
out['examples'] = {w: x for w, x in out['examples'].items() if w in {r[0] for lv in ('n2', 'n1') for r in out['words'][lv]}}
bad = [x for x in out['sentences'] if len(x) not in (3, 4) or han.search(x[1])]; assert not bad, bad
out['wordHooks'] = dict(l.rstrip('\n').split(' ', 1) for l in open(root / 'jlpt/source/hooks-words.txt', encoding='utf-8') if l.strip())
out['pics'] = {}
for l in open(root / 'jlpt/source/pictures.txt', encoding='utf-8'):
    if l.strip(): e, w = l.rstrip('\n').split(' ', 1); out['pics'].update({x.strip(): e for x in w.split(',') if x.strip() not in out['pics']})
out['picFix'] = dict((x.split(' ') + [''])[:2] for x in (root / 'jlpt/source/picture-fixes.txt').read_text(encoding='utf-8').split('\n') if x)
out['parts'] = {l.split(' ')[0]: l.rstrip('\n').split(' ', 2)[1:] for l in open(root / 'jlpt/source/parts.txt', encoding='utf-8') if l.strip()}
lv = None
for l in open(root / 'jlpt/source/visuals.txt', encoding='utf-8'):
    l = l.strip()
    if l in LEVELS: lv, n = l, 0
    elif l: out['grammar'][lv][n].append(l); n += 1
lv = None
for l in open(root / 'jlpt/source/moves.txt', encoding='utf-8'):  # the moving picture for each pattern, in the same order: a kind from jlpt/motion.js, then its cast
    l = l.strip()
    if l in LEVELS: lv, n = l, 0
    elif l: out['grammar'][lv][n].append(l); n += 1
assert all(len(x) == 10 for lv in LEVELS for x in out['grammar'][lv]), [(lv, x[0], len(x)) for lv in LEVELS for x in out['grammar'][lv] if len(x) != 10][:4]
out['deeds'] = {w: l.split(' ')[0] for l in open(root / 'jlpt/source/deeds.txt', encoding='utf-8') if l.strip() for w in l.split()[1:]}  # words that act out their meaning
out['listening'] = json.load(open(root / 'jlpt/source/listening.json', encoding='utf-8'))
import hashlib
for x in out['listening']:  # answers are shown in a mixed order
    r = x['o'][x['a']]; x['o'] = sorted(x['o'], key=lambda y: hashlib.md5((x['id'] + y).encode()).hexdigest()); x['a'] = x['o'].index(r)

def talks():  # longer listening: who, picture, line and English, then questions with the lines that answer them, then words to catch
    out = []
    for l in open(root / 'jlpt/source/talks.txt', encoding='utf-8'):
        l = l.rstrip('\n'); k, x = l[:2].strip(), l[2:].split('|')
        if k == '#': out.append(dict(zip(('id', 'lv', 'place', 'ja', 'en'), x), lines=[], qs=[], words=[]))
        elif k in ('m', 'f'): out[-1]['lines'].append([k, *x]); assert len(x) == 3, l
        elif k == '?': a, b = map(int, x[0].split('-')); o = x[2].split(';'); r = o[0]; o.sort(key=lambda y: hashlib.md5((x[1] + y).encode()).hexdigest()); out[-1]['qs'].append({'q': x[1], 'o': o, 'a': o.index(r), 'why': x[3], 'at': [a - 1, b]})
        elif k == '!': out[-1]['words'].append(x); assert len(x) == 3, l
    return out
out['talks'] = talks()
out['examTags'] = {a: [] if b == '-' else [x.strip().split(' ', 1) for x in b.split(';')] for a, b in (l.rstrip('\n').split('|') for l in open(root / 'jlpt/source/exam-tags.txt', encoding='utf-8') if l.strip() and l[0] != '#')}  # corrections to which cards an exam question tests
out['stops'] = [[*a.split(' '), b, c] for a, b, c in (l.rstrip('\n').split('|') for l in open(root / 'jlpt/source/stops.txt', encoding='utf-8') if l[0] != '#')]  # landmark, light, what it is in Japanese and in English
out['sheets'] = json.load(open(root / 'jlpt/source/sheets.json', encoding='utf-8'))
def exam(path):  # the right answer is written first; the options are then put in a fixed, mixed order
    import hashlib; secs, passage = [], ''
    for l in open(path, encoding='utf-8'):
        l = l.rstrip('\n')
        if l.startswith('## '): name, how = l[3:].split('|'); secs[-1]['mondai'].append({'label': name.split(' ')[0] + ' — ' + name.split(' ', 1)[1], 'instruction': how, 'qs': []})
        elif l.startswith('# '): secs.append({'label': l[2:], 'mondai': []})
        elif l.startswith('> '): passage = re.sub(r'\s*／\s*|　(?=[①-⑨A-D※])|\s*(?=※)', '\n', l[2:]).replace('】　', '】\n') if l.startswith('> 【') else re.sub(r' ／ |(?<=。)　+(?=B　)|(?<=。)　', '\n', l[2:])
        elif l:
            q, o, why = l.split('|'); o = o.split(';'); right = o[0]; o.sort(key=lambda x: hashlib.md5((q + x).encode()).hexdigest())
            secs[-1]['mondai'][-1]['qs'].append({'q': q, 'opts': o, 'ans': o.index(right), 'ex': why, **({'passage': passage} if passage else {})}); passage = ''
    return secs
out['examN3'] = exam(root / 'jlpt/source/exam-n3.txt'); out['examN4'] = exam(root / 'jlpt/source/exam-n4.txt'); out['examN2'] = exam(root / 'jlpt/source/exam-n2.txt'); out['examN1'] = exam(root / 'jlpt/source/exam-n1.txt'); out['examN2b'] = exam(root / 'jlpt/source/exam-n2-b.txt'); out['examN1b'] = exam(root / 'jlpt/source/exam-n1-b.txt')
out['scenes'] = json.load(open(root / 'jlpt/source/scenes.json', encoding='utf-8'))
(root / 'jlpt/data.js').write_text('// Built by tools/build.py. Word levels: Jonathan Waller (CC BY). Kanji readings and meanings: KANJIDIC, EDRDG (CC BY-SA 4.0). See CREDITS.md.\n(function (g) { const d = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '; if (typeof module === "object") module.exports = d; else g.JLPT = d })(this);\n', encoding='utf-8')
print({k: len(v) for k, v in out.items()})
