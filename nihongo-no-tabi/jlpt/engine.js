/* The learning side of the Tokaido journey: the deck, the stations, spaced review and questions.
   No page code here, so it can be tested on its own. */
(function (root) {
'use strict';
const NAMES = '日本橋|Nihonbashi,品川|Shinagawa,川崎|Kawasaki,神奈川|Kanagawa,程ヶ谷|Hodogaya,戸塚|Totsuka,藤沢|Fujisawa,平塚|Hiratsuka,大磯|Ōiso,小田原|Odawara,箱根|Hakone,三島|Mishima,沼津|Numazu,原|Hara,吉原|Yoshiwara,蒲原|Kanbara,由比|Yui,興津|Okitsu,江尻|Ejiri,府中|Fuchū,丸子|Mariko,岡部|Okabe,藤枝|Fujieda,島田|Shimada,金谷|Kanaya,日坂|Nissaka,掛川|Kakegawa,袋井|Fukuroi,見附|Mitsuke,浜松|Hamamatsu,舞坂|Maisaka,新居|Arai,白須賀|Shirasuka,二川|Futagawa,吉田|Yoshida,御油|Goyu,赤坂|Akasaka,藤川|Fujikawa,岡崎|Okazaki,池鯉鮒|Chiryū,鳴海|Narumi,宮|Miya,桑名|Kuwana,四日市|Yokkaichi,石薬師|Ishiyakushi,庄野|Shōno,亀山|Kameyama,関|Seki,坂下|Sakashita,土山|Tsuchiyama,水口|Minakuchi,石部|Ishibe,草津|Kusatsu,大津|Ōtsu,三条大橋|Sanjō Ōhashi, Kyoto,大津|Ōtsu,草津|Kusatsu,守山|Moriyama,武佐|Musa,愛知川|Echigawa,高宮|Takamiya,鳥居本|Toriimoto,番場|Banba,醒井|Samegai,柏原|Kashiwabara,今須|Imasu,関ヶ原|Sekigahara,垂井|Tarui,赤坂|Akasaka,美江寺|Mieji,河渡|Gōdo,加納|Kanō,鵜沼|Unuma,太田|Ōta,伏見|Fushimi,御嵩|Mitake,細久手|Hosokute,大湫|Ōkute,大井|Ōi,中津川|Nakatsugawa,落合|Ochiai,馬籠|Magome,妻籠|Tsumago,三留野|Midono,野尻|Nojiri,須原|Suhara,上松|Agematsu,福島|Fukushima,宮ノ越|Miyanokoshi,藪原|Yabuhara,奈良井|Narai,贄川|Niekawa,本山|Motoyama,洗馬|Seba,塩尻|Shiojiri,下諏訪|Shimosuwa,和田|Wada,長久保|Nagakubo,芦田|Ashida,望月|Mochizuki,八幡|Yawata,塩名田|Shionada,岩村田|Iwamurada,小田井|Otai,追分|Oiwake,沓掛|Kutsukake,軽井沢|Karuizawa,坂本|Sakamoto,松井田|Matsuida,安中|Annaka,板鼻|Itahana,高崎|Takasaki,倉賀野|Kuragano,新町|Shinmachi,本庄|Honjō,深谷|Fukaya,熊谷|Kumagaya,鴻巣|Kōnosu,桶川|Okegawa,上尾|Ageo,大宮|Ōmiya,浦和|Urawa,蕨|Warabi,板橋|Itabashi,日本橋|Nihonbashi, Edo,深川|Fukagawa,千住|Senju,草加|Sōka,粕壁|Kasukabe,間々田|Mamada,室の八島|Muro no Yashima,日光|Nikkō,裏見の滝|Urami Falls,那須野|Nasuno,黒羽|Kurobane,雲巌寺|Unganji,殺生石|Sesshōseki,芦野|Ashino,白河の関|Shirakawa Barrier,矢吹|Yabuki,須賀川|Sukagawa,安積山|Mount Asaka,二本松|Nihonmatsu,信夫の里|Shinobu,飯坂|Iizaka,桑折|Kōri,白石|Shiroishi,岩沼|Iwanuma,名取川|Natori River,仙台|Sendai,多賀城|Tagajō,塩竈|Shiogama,松島|Matsushima,石巻|Ishinomaki,登米|Toyoma,一関|Ichinoseki,平泉|Hiraizumi,岩出山|Iwadeyama,尿前の関|Shitomae Barrier,尾花沢|Obanazawa,立石寺|Risshakuji,大石田|Ōishida,新庄|Shinjō,最上川|Mogami River,羽黒山|Mount Haguro,月山|Mount Gassan,湯殿山|Mount Yudono,鶴岡|Tsuruoka,酒田|Sakata,象潟|Kisakata,温海|Atsumi,鼠ヶ関|Nezugaseki,村上|Murakami,新潟|Niigata,弥彦|Yahiko,出雲崎|Izumozaki,直江津|Naoetsu,高田|Takada,糸魚川|Itoigawa,親不知|Oyashirazu,市振|Ichiburi,黒部|Kurobe,那古の浦|Nago Bay,金沢|Kanazawa,小松|Komatsu,那谷寺|Natadera,山中|Yamanaka,大聖寺|Daishōji,永平寺|Eiheiji,福井|Fukui,敦賀|Tsuruga,種の浜|Iro Beach,大垣|Ōgaki,広島|Hiroshima,宮島|Miyajima,呉|Kure,竹原|Takehara,大久野島|Ōkunoshima,三原|Mihara,尾道|Onomichi,因島|Innoshima,生口島|Ikuchijima,大三島|Ōmishima,来島海峡|Kurushima Strait,今治|Imabari,西条|Saijō,新居浜|Niihama,観音寺|Kan’onji,善通寺|Zentsūji,琴平|Kotohira,丸亀|Marugame,高松|Takamatsu,屋島|Yashima,直島|Naoshima,瀬戸大橋|Great Seto Bridge,児島|Kojima,倉敷|Kurashiki,岡山|Okayama,備前|Bizen,長船|Osafune,赤穂|Akō,姫路|Himeji,明石|Akashi,淡路島|Awaji Island,明石海峡|Akashi Strait,神戸|Kōbe,有馬|Arima,灘|Nada,西宮|Nishinomiya,堺|Sakai,高野山|Mount Kōya,関西空港|Kansai Airport,新世界|Shinsekai,道頓堀|Dōtonbori,梅田|Umeda,大阪駅|Ōsaka Station,大阪城|Ōsaka Castle,奈良|Nara,東大寺|Tōdai-ji,吉野|Yoshino,宇治|Uji,伏見|Fushimi,祇園|Gion,嵐山|Arashiyama,京都駅|Kyōto Station,比叡山|Mount Hiei,彦根|Hikone,白川郷|Shirakawa-gō,高山|Takayama,関|Seki,岐阜|Gifu,犬山|Inuyama,名古屋城|Nagoya Castle,名古屋|Nagoya,大須|Ōsu,豊田|Toyota,常滑|Tokoname,豊橋|Toyohashi,浜松|Hamamatsu,山梨|Yamanashi,富士|Fuji,河口湖|Lake Kawaguchi,箱根|Hakone,御殿場|Gotemba,江の島|Enoshima,鎌倉|Kamakura,横浜中華街|Yokohama Chinatown,みなとみらい|Minato Mirai,川崎|Kawasaki,さいたま新都心|Saitama,川越|Kawagoe,浅草|Asakusa,押上|Oshiage,秋葉原|Akihabara,原宿|Harajuku,渋谷|Shibuya,新宿|Shinjuku,芝公園|Shiba Park,豊洲|Toyosu,お台場|Odaiba,日本橋|Nihonbashi, Tokyo'.split(/,(?! )/).map(x => { const [jp, en] = x.split('|'); return { jp, en } });
const REGIONS = [{ id: 'kana', name: 'Kana', from: 1, to: 10, gate: 'Hakone' }, { id: 'n5', name: 'JLPT N5', from: 11, to: 31, gate: 'Arai' }, { id: 'n4', name: 'JLPT N4', from: 32, to: 53, gate: 'Kyoto' }, { id: 'n3a', name: 'JLPT N3, part 1', from: 55, to: 87, gate: 'Fukushima' }, { id: 'n3', name: 'JLPT N3, part 2', from: 88, to: 123, gate: 'Nihonbashi' }, { id: 'n2a', name: 'JLPT N2, part 1', from: 125, to: 156, gate: 'Hiraizumi' }, { id: 'n2', name: 'JLPT N2, part 2', from: 157, to: 191, gate: 'Ōgaki' }, { id: 'n1a', name: 'JLPT N1, part 1', from: 193, to: 236, gate: 'Ōsaka' }, { id: 'n1', name: 'JLPT N1, part 2', from: 237, to: 279, gate: 'Tokyo' }]; // out along the Tokaido, home along the Nakasendo, north with Basho, then through modern Japan from Hiroshima to Tokyo
const KYOTO = 54, EDO = 124, OGAKI = 192, END = 280;
const STEPS = [0, 1, 3, 7, 14, 30, 60, 120], KNOWN = 4, FIRST = '一二三四五六七八九十百千万日月火水木金土曜人口目耳手足男女子父母友上下中大小左右前後外入出山川花雨天空東西南北年時分今毎週午半間見聞言話読書語食飲行来帰会休学校先生本国円駅車電道気何名高安新古長多少白買立店魚社';
const HAN = /[\u3400-\u9fff]/, isHan = c => HAN.test(c);
const split = r => String(r || '').split(/[・/／、]/).map(x => x.trim()).filter(Boolean);

// ---------- romaji to hiragana, forgiving about spelling
const ROMA = {}; ('a あ i い u う e え o お ka か ki き ku く ke け ko こ sa さ shi し si し su す se せ so そ ta た chi ち ti ち tsu つ tu つ te て to と na な ni に nu ぬ ne ね no の ha は hi ひ fu ふ hu ふ he へ ho ほ ma ま mi み mu む me め mo も ya や yu ゆ yo よ ra ら ri り ru る re れ ro ろ wa わ wo を ga が gi ぎ gu ぐ ge げ go ご za ざ ji じ zi じ zu ず ze ぜ zo ぞ da だ di ぢ du づ de で do ど ba ば bi び bu ぶ be べ bo ぼ pa ぱ pi ぴ pu ぷ pe ぺ po ぽ sha しゃ shu しゅ sho しょ sya しゃ syu しゅ syo しょ cha ちゃ chu ちゅ cho ちょ tya ちゃ tyu ちゅ tyo ちょ ja じゃ ju じゅ jo じょ zya じゃ zyu じゅ zyo じょ jya じゃ jyu じゅ jyo じょ').split(' ').forEach((x, i, a) => { if (i % 2 === 0) ROMA[x] = a[i + 1] });
for (const [c, k] of Object.entries({ k: 'き', n: 'に', h: 'ひ', m: 'み', r: 'り', g: 'ぎ', b: 'び', p: 'ぴ' })) for (const [v, s] of [['a', 'ゃ'], ['u', 'ゅ'], ['o', 'ょ']]) ROMA[c + 'y' + v] = k + s;
function toKana(text, done) {
  let s = String(text || '').toLowerCase().normalize('NFC').replace(/ā/g, 'aa').replace(/ī/g, 'ii').replace(/ū/g, 'uu').replace(/ē/g, 'ee').replace(/ō/g, 'ou').replace(/[\s'’]/g, m => m === ' ' || m === '\u3000' ? '' : "'"), out = '';
  while (s) {
    if (!done && s === 'nn') { out += 'んn'; break } // the second n may start the next sound
    if (/^nn(?![aiueoy])/.test(s)) { out += 'ん'; s = s.slice(2); continue }
    if (/^n(?=[^aiueoyn'])/.test(s) || /^nn/.test(s) || (done && s === 'n')) { out += 'ん'; s = s.slice(1); continue } if (s.startsWith("n'")) { out += 'ん'; s = s.slice(2); continue }
    if (/^([bcdfghjkmpqrstwyz])\1/.test(s) || /^tch/.test(s)) { out += 'っ'; s = s.slice(1); continue }
    let hit = 0; for (const n of [3, 2, 1]) if (ROMA[s.slice(0, n)]) { out += ROMA[s.slice(0, n)]; s = s.slice(n); hit = 1; break } if (!hit) { out += s[0]; s = s.slice(1) }
  } return out;
}
const hira = t => String(t || '').replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96)).replace(/[\s'’。]/g, '');
// ぢ and づ sound like じ and ず, and a long o may be typed as ou or oo.
const VOWEL = {}; for (const [r, k] of Object.entries(ROMA)) VOWEL[k.slice(-1)] = ROMA[r.slice(-1)];
const loose = t => hira(t).replace(/(.)ー/g, (m, k) => k + (VOWEL[k] === 'お' ? 'う' : VOWEL[k] || 'ー')).replace(/んん/g, 'ん').replace(/ぢ/g, 'じ').replace(/づ/g, 'ず').replace(/([おこそとのほもよろをごぞどぼぽょ])[おー]/g, '$1う');

// ---------- the deck
// Finds a word in a sentence as a reader would: conjugated, and never as a piece of a longer word.
const ENDS = { う: 'わいえおっう', く: 'かきけこいっく', ぐ: 'がぎげごいぐ', す: 'さしせそす', つ: 'たちてとっつ', ぬ: 'なにねのんぬ', ぶ: 'ばびべぼんぶ', む: 'まみめもんむ', る: 'らりれろっまてたなすよる', い: 'いくか' };
function usedIn(w) {
  const bare = w.jp.replace(/～/g, ''), last = bare.slice(-1), stem = bare.slice(0, -1), han = '一-龯々', sounds = w.readings.map(r => hira(r.replace(/～/g, '')));
  if (w.jp[0] === '～') { const re = new RegExp('[一二三四五六七八九十百千何]' + bare); return l => bare !== '家' && bare !== '目' && bare !== '代' && re.test(l.s) }
  if (w.jp.slice(-1) === '～' || w.jp === 'では' || w.jp === 'ない') return () => false; // these are mostly pieces of grammar
  if (![...bare].some(isHan)) {
    const re = /^[ァ-ヶー]+$/.test(bare) ? new RegExp('(^|[^ァ-ヶー])' + bare + '($|[^ァ-ヶー])') : bare.length < 4 ? new RegExp('(^|[、。はがもをに])' + bare + '($|です|[はがをに、。と]|[^ぁ-ん])') : null;
    return l => re ? re.test(l.s) : l.s.includes(bare);
  }
  if (ENDS[last] && w.jp !== '近く' && w.jp !== '遠く') { const re = new RegExp('(^|[^' + han + '])' + stem + '[' + ENDS[last] + ']'), heard = k => sounds.some(r => [...ENDS[last]].some(x => k.includes(r.slice(0, -1) + x))); return l => re.test(l.s) && heard(l.h ??= hira(l.k)) }
  const re = new RegExp('(^|[^' + han + '])' + bare + (bare.length === 1 ? '($|です|でし|[はがをにでもとのへや、。])' : /[きぎしちびみり]$/.test(bare) ? '($|です|でし|[はがをもとの、。])' : /[ぁ-ん]$/.test(bare) ? '' : // 休み is a noun here, not the start of 休みます
     '($|[^' + han + ']|[' + han + '](?![' + han + ']))')); return l => re.test(l.s) && sounds.some(r => (l.h ??= hira(l.k)).includes(r));
}
const variant = (a, b) => { const x = [...a].filter(isHan), y = [...b].filter(isHan); return !x.length || !y.length || x.some(c => y.includes(c)) }; // きれい and 綺麗, but not 易しい and 優しい
// Adds the words and kanji that the study tables don't have yet.
function complete(d, lv, extra, both) {
  const known = new Map(); if (extra) for (const x of both) for (const o of x.vocabulary) for (const r of split(o.furi || o.word)) known.set(r, [...(known.get(r) || []), o]); const same = w => split(w[1] || w[0]).some(r => (known.get(r) || []).some(o => alike(o.meaning, w[2]) && variant(o.word, w[0])));
  if (!extra) return d; const words = new Set(both.flatMap(x => x.vocabulary.map(w => w.word))), kanji = new Set(both.flatMap(x => x.kanji.map(k => k.kanji)));
  return { kanji: [...d.kanji, ...extra.kanji[lv].filter(k => !kanji.has(k[0])).map(([kanji, furi, meaning]) => ({ kanji, furi, meaning }))], vocabulary: [...d.vocabulary, ...extra.words[lv].filter(w => !words.has(w[0]) && !same(w)).map(([word, furi, meaning]) => ({ word, furi, meaning }))] };
}
// kanji that no listed word uses are spread along the road between the others; the rarer ones outside the everyday list wait until halfway
const spread = (ks, kind) => { const by = [[], [], []]; for (const k of ks) by[kind(k)].push(k); return by.flatMap((l, n) => l.map((k, i) => [n === 2 ? .5 + (i + .5) / l.length / 2 : (i + .5) / l.length, k])).sort((a, b) => a[0] - b[0]).map(x => x[1]) };
function makeDeck({ kana, n5: a, n4: b, extra }) {
  const n5 = complete(a, 'n5', extra, [a, b]), n4 = complete(b, 'n4', extra, [a, b]), n3 = extra ? complete({ kanji: [], vocabulary: [] }, 'n3', extra, [n5, n4]) : { kanji: [], vocabulary: [] }, n2 = extra ? complete({ kanji: [], vocabulary: [] }, 'n2', extra, [n5, n4, n3]) : { kanji: [], vocabulary: [] }, n1 = extra && extra.kanji.n1 ? complete({ kanji: [], vocabulary: [] }, 'n1', extra, [n5, n4, n3, n2]) : { kanji: [], vocabulary: [] }, hooks = extra ? extra.hooks : {};
  const cards = [], byId = {}, add = c => { if (!byId[c.id]) { byId[c.id] = c; cards.push(c) } return c };
  const all = [...kana.basic, ...kana.dakuten, ...kana.combo]; for (const k of ['hiragana', 'katakana']) for (const x of all) add({ id: 'k:' + x[k], type: 'kana', region: 'kana', jp: x[k], romaji: x.romaji, other: x[k === 'hiragana' ? 'katakana' : 'hiragana'], script: k, say: x[k] });
  const own = extra?.kanjiWords || {}, named = extra?.names || '', at = new Map([n5, n4, n3, n2, n1].flatMap((d, i) => d.kanji.map(k => [k.kanji, i])).reverse()), seen = new Set();
  for (const [level, [region, d]] of [['n5', n5], ['n4', n4], ['n3', n3], ['n2', n2], ['n1', n1]].entries()) {
    const words = d.vocabulary.filter(w => !(at.get(w.word) <= level) && /* a word of one kanji is that kanji’s card, unless the kanji comes at a harder level */ !seen.has(w.word) && !(w.word === 'かばん') && seen.add(w.word)), count = {}, uses = k => count[k] || 0; for (const w of words) for (const k of new Set(w.word)) count[k] = (count[k] || 0) + 1;
    const rank = k => { const i = FIRST.indexOf(k.kanji); return region === 'n5' && i >= 0 ? i : 500 - uses(k.kanji) * 10 }, ks = spread([...d.kanji].map(k => [rank(k), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]), k => !own[k.kanji] ? 0 : named.includes(k.kanji) ? 2 : 1), out = [], mine = new Set(ks.map(k => k.kanji)), got = new Set(), left = new Set(words);
    const word = w => { left.delete(w); const readings = split(w.furi); out.push({ id: 'w:' + w.word, type: 'word', region, jp: w.word, readings: readings.length ? readings : [w.word], romaji: w.romaji, en: w.meaning, say: split(w.furi)[0] || w.word }) };
    const free = words.filter(w => ![...w.word].some(c => mine.has(c))); const loner = new Set(free), waiting = words.filter(w => !loner.has(w)); let given = 0;
    ks.forEach((k, i) => {
      got.add(k.kanji); out.push({ id: 'c:' + k.kanji, type: 'kanji', region, jp: k.kanji, readings: (k.allReadings && k.allReadings.length ? k.allReadings : split(k.furi)).filter(r => r.length), romaji: k.romaji, en: k.meaning, examples: k.readingExamples || [], say: k.audioText || split(k.furi)[0], hook: hooks[k.kanji], ...(own[k.kanji] ? { eg: own[k.kanji], named: named.includes(k.kanji) } : {}) });
      for (const w of waiting) if (left.has(w) && w.word.includes(k.kanji) && [...w.word].every(c => !mine.has(c) || got.has(c))) word(w); // a word comes only after its kanji
      while (given < free.length * (i + 1) / ks.length) word(free[given++]);
    });
    const lessons = extra && extra.grammar[region] || []; lessons.forEach(([jp, en, s, kanaText, translation, wrong, hook, tone, scene, move], i) => out.splice(Math.round((i + .6) * (out.length + lessons.length - i) / lessons.length), 0, { id: 'g:' + region + ':' + jp, type: 'grammar', region, jp, readings: [jp], en, sentence: s, kana: kanaText, translation, wrong: wrong.split(','), hook, tone, scene, move, say: s.replace(/[[\]]/g, '') }));
    if (region === 'n3') out.slice(0, Math.round(out.length * 33 / 69)).forEach(c => { c.region = 'n3a' }); if (region === 'n2') out.slice(0, Math.round(out.length * 32 / 67)).forEach(c => { c.region = 'n2a' }); if (region === 'n1') out.slice(0, Math.round(out.length * 44 / 87)).forEach(c => { c.region = 'n1a' });
    out.forEach(add);
  }
  const words = cards.filter(c => c.type === 'word'), lines = cards.filter(c => c.type === 'grammar');
  const pool = [...lines.map(l => ({ s: l.say, k: l.kana, t: l.translation, g: l.id })), ...(extra ? extra.sentences : []).map(([s, k, t, w]) => ({ s, k, t, w: w ? w.split(',') : [] }))];
  const index = new Map(); for (const l of pool) for (const ch of new Set([...l.s, ...(l.w || []).map(x => x.replace(/～/g, '')[0])])) index.set(ch, [...(index.get(ch) || []), l]);
  for (const w of words) { if (/^n[12]/.test(w.region)) { const x = extra?.examples?.[w.jp]; w.seen = x ? [{ s: x[0], k: '', t: x[1] }] : []; continue } const twin = w.jp.slice(0, -1), row = 'えけげせてねべめれ', shared = byId['w:' + twin + ({ く: 'ける', む: 'める', ぶ: 'べる', つ: 'てる', る: 'れる' })[w.jp.slice(-1)]], other = shared && new RegExp(twin + '[' + row + ']'); const hit = usedIn(w), bare = w.jp.replace(/～/g, ''), key = bare.length > 1 && ENDS[bare.slice(-1)] && [...bare].some(isHan) ? bare.slice(0, -1) : bare; w.seen = (index.get(key[0]) || []).filter(l => l.w && l.w.includes(w.jp) || l.s.includes(key) && hit(l)).sort((x, y) => !!(y.w && y.w.includes(w.jp)) - !!(x.w && x.w.includes(w.jp))).filter(l => l.w && l.w.includes(w.jp) || !other || !other.test(l.s) || w.jp.slice(-1) === 'つ' && /立って/.test(l.s)).slice(0, 2) } // 並ぶ must not borrow a sentence with 並べる
  if (extra) for (const w of words) { // a hook of its own, or one built from the kanji, or from the borrowed word
    const ks = [...new Set([...w.jp])].map(k => byId['c:' + k]).filter(Boolean), short = c => (c.en.replace(/\([^)]*\)/g, '').split(/[;,(]/).find(x => x.trim()) || c.en).replace(/  +/g, ' ').trim();
    w.sum = !extra.wordHooks[w.jp] && ks.length > 1; // the kanji tiles on the card already say this one
    w.hook = extra.wordHooks[w.jp] || (ks.length > 1 ? ks.map(k => `${k.jp} ${short(k)}`).join(' + ') + ` = ${short(w).replace(/\.$/, '')}.` : ks.length ? `${ks[0].jp}: ${ks[0].hook}` : /^[ァ-ヶー]+$/.test(w.jp) ? `Borrowed from abroad. Say it aloud and listen for “${short(w).replace(/^an? /, '')}”.` : '');
  }
  const using = {}, shown = {}, put = (m, k, id) => { const l = m[k] ||= []; if (l.at(-1) !== id) l.push(id) }; for (const w of words) { for (const ch of w.jp) put(using, ch, w.id); for (const x of w.seen || []) put(shown, x.s, w.id) }
  for (const c of cards) { if (c.type === 'word') c.links = [...new Set([...c.jp])].filter(isHan).map(k => 'c:' + k).filter(i => byId[i]); else if (c.type === 'grammar') c.links = shown[c.say] || []; else if (c.type === 'kanji') c.links = using[c.jp] || []; else { const o = cards.find(x => x.type === 'kana' && x.jp === c.other); c.links = o ? [o.id] : [] } }
  const stations = NAMES.map((n, i) => ({ i, ...n, region: null, cards: [] }));
  for (const r of REGIONS) { const pool = cards.filter(c => c.region === r.id), n = r.to - r.from + 1; for (let i = 0; i < n; i++) { const s = stations[r.from + i]; s.region = r.id; s.cards = pool.slice(Math.round(i * pool.length / n), Math.round((i + 1) * pool.length / n)).map(c => c.id); for (const id of s.cards) byId[id].station = s.i } }
  return { cards, byId, stations, regions: REGIONS };
}

// ---------- progress: { cards: { id: [step, dueDay, right, wrong] }, days: { day: xp }, gates: [], goal }
const dayOf = (d = new Date()) => { const x = new Date(d.getTime() - 4 * 36e5); return Math.floor(Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / 864e5) }; // a study day ends at 4 a.m.
const fresh = () => ({ v: 1, cards: {}, days: {}, gates: [], scenes: [], goal: 100, best: 0, typing: true, sound: true, lv: '', exam: '', play: {}, exams: [], types: {}, seen: [], notes: {}, kit: null, trail: null, place: null, placing: null, read: null, life: {}, phone: null, streak: null, tour: 0, film: 0, class: {}, pages: {}, reads: {}, fest: {} });
function answer(p, id, right, day) {
  const c = p.cards[id] || [0, day, 0, 0], due = c[1] <= day || c[0] === 0; let step = c[0];
  if (right) { if (due) step = Math.min(STEPS.length - 1, step + 1) } else step = Math.max(1, step - 2); // early practice never pushes a card further out
  const wait = right && !due ? c[1] - day : STEPS[step]; p.cards[id] = [step, day + wait, c[2] + (right ? 1 : 0), c[3] + (right ? 0 : 1)]; return p.cards[id];
}
const earn = (p, xp, day) => { p.days[day] = (p.days[day] || 0) + xp };
const total = p => Object.values(p.days).reduce((a, b) => a + b, 0);
function streak(p, day) { let n = 0, d = p.days[day] ? day : day - 1; while (p.days[d]) { n++; d-- } return n }
const due = (p, deck, day) => Object.entries(p.cards).filter(([id, c]) => deck.byId[id] && c[1] <= day).sort((a, b) => a[1][1] - b[1][1] || a[1][0] - b[1][0]).map(x => x[0]);
const learned = (p, s) => s.cards.filter(id => p.cards[id]).length, gated = r => r.to;
function here(p, deck) { // the station being worked on, or the end of the road
  for (const r of deck.regions) { if (p.gates.includes(r.id)) continue; for (let i = r.from; i <= r.to; i++) if (learned(p, deck.stations[i]) < deck.stations[i].cards.length) return { station: i, region: r, gate: false }; return { station: r.to, region: r, gate: true } }
  return { station: END, region: deck.regions[deck.regions.length - 1], gate: false, done: true };
}
const nextCards = (p, deck, station) => { const s = deck.stations[station]; if (!s) return []; const n = s.region === 'kana' ? 7 : 5; return s.cards.filter(id => !p.cards[id]).slice(0, n) };
const mastered = (p, s) => s.cards.length > 0 && s.cards.every(id => p.cards[id] && p.cards[id][0] >= KNOWN);
function passGate(p, deck, regionId, day) { // cards never studied are marked half-known and come back about 15 a day, to catch gaps
  const load = {}; for (const c of Object.values(p.cards)) load[c[1]] = (load[c[1]] || 0) + 1; let when = day + 1; // fill each day up to 15, even when several parts are skipped at once
  if (!p.gates.includes(regionId)) p.gates.push(regionId); let n = 0; for (const c of deck.cards) if (c.region === regionId && !p.cards[c.id]) { while ((load[when] || 0) >= 15) when++; load[when] = (load[when] || 0) + 1; p.cards[c.id] = [3, when, 0, 0]; n++ } return n;
}

// ---------- questions
const STOP = new Set('a an the to of be in on at my by for and or for own na adj someone s else something time'.split(' ')), bits = t => new Set(String(t).toLowerCase().replace(/[^a-z ]/g, ' ').split(' ').filter(w => w && !STOP.has(w))), alike = (a, b) => { const x = bits(a); for (const w of bits(b)) if (x.has(w)) return true; return a === b };
const shuffle = (a, rnd) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
const shared = (a, b) => (a.readings || []).some(r => (b.readings || []).includes(r));
function choices(card, deck, key, rnd) {
  const show = c => key === 'en' ? c.en : key === 'jp' ? c.jp : key === 'romaji' ? c.romaji : c.readings[0], used = new Set([show(card)]), out = [], len = show(card).length;
  const ok = c => c.id !== card.id && c.type === card.type && c.region === card.region && !used.has(show(c)) && (card.type === 'kana' ? c.script === card.script && c.romaji !== card.romaji : !alike(c.en, card.en) && !shared(c, card));
  const pool = shuffle(deck.cards.filter(ok), rnd); if (key === 'read') pool.sort((a, b) => Math.abs(show(a).length - len) - Math.abs(show(b).length - len)); else if (card.type === 'kana') pool.sort((a, b) => near(b, card) - near(a, card));
  for (const c of pool) { if (used.has(show(c)) || out.some(o => key === 'en' && alike(o, c.en))) continue; used.add(show(c)); out.push(show(c)); if (out.length === 3) break }
  return shuffle([show(card), ...out], rnd);
}
const near = (a, b) => (a.romaji.length === b.romaji.length ? 1 : 0) + (a.romaji.slice(-1) === b.romaji.slice(-1) || a.romaji[0] === b.romaji[0] ? 1 : 0);
// the kana reading of a gap sentence with the same gap in it, or '' when the two can't be lined up: then no reading is shown, so the answer never is
function gapKana(card) {
  const m = card.sentence.match(/^(.*?)\[(.+?)\](.*)$/); if (!m || !card.kana) return '';
  const K = /[㐀-鿿々〆ヶ0-9０-９A-Za-z]/, low = t => t.replace(/[\s　]/g, '').replace(/[ァ-ヴ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96)), kana = card.kana.replace(/[\s　]/g, ''), flat = low(kana);
  const rx = m.slice(1).map(t => new RegExp('^' + low(t).replace(/([㐀-鿿々〆ヶ0-9０-９A-Za-z]+)|([^㐀-鿿々〆ヶ0-9０-９A-Za-z]+)/g, (_, k, h) => k ? `.{${k.length},}` : h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) + '$')), n = m.slice(1).map(t => [...t].filter(c => K.test(c)).length), h = m.slice(1).map(t => [...low(t)].length);
  // 妹[も]学生: the も inside いもうと is not the gap. Of all the ways to cut, take the one where every part has a likely length: about two kana a kanji
  let best = null; for (let a = 0; a <= flat.length; a++) for (let b = a + 1; b <= flat.length; b++) { const l = [flat.slice(0, a), flat.slice(a, b), flat.slice(b)]; if (!l.every((t, i) => rx[i].test(t))) continue; const cost = l.reduce((x, t, i) => x + (t.length - h[i] - n[i]) ** 2, 0); if (!best || cost < best[0] || cost === best[0] && b - a < best[2] - best[1]) best = [cost, a, b] }
  return best ? `${kana.slice(0, best[1])}＿＿${kana.slice(best[2])}` : '';
}
function question(card, step, deck, { rnd = Math.random, voice = false, typing = true, kind } = {}) {
  const written = card.type !== 'kana' && [...card.jp].some(isHan); let kinds;
  if (card.type === 'kana') kinds = step < 2 ? ['sound'] : step < 3 ? ['sound', 'pick'] : typing ? ['type', 'pick'] : ['sound', 'pick']; else if (card.type === 'kanji') kinds = step < 2 ? ['mean'] : ['mean', 'pick', ...(typing && step >= 3 ? ['type'] : [])];
  else kinds = step < 1 ? ['mean'] : step < 2 ? ['mean', ...(written ? ['read'] : ['pick'])] : ['pick', ...(written ? ['read', ...(typing && step >= 3 ? ['type', 'type'] : [])] : ['mean'])];
  if (card.type === 'grammar') kinds = step < 1 ? ['mean'] : ['gap']; else if (card.pic && step >= 1 && !kind) { kinds.push('see') } if (card.type !== 'grammar' && voice && step >= 1) kinds.push('hear'); kind = kind || kinds[Math.floor(rnd() * kinds.length)]; const q = { id: card.id, kind, card };
  if (kind === 'see') { const out = [], seen = new Set([card.pic]); for (const c of shuffle(deck.cards.filter(c => c.pic && c.type === card.type && c.region === card.region), rnd)) { if (seen.has(c.pic) || alike(c.en, card.en) || c.jp === card.jp) continue; seen.add(c.pic); out.push(c.jp); if (out.length === 3) break } if (out.length === 3) return { ...q, ask: 'Which one fits the picture?', pic: card.pic, hint: card.en, options: shuffle([card.jp, ...out], rnd), right: card.jp, jpOptions: true }; kind = 'mean' }
  if (kind === 'gap') { const right = card.sentence.match(/\[(.+?)\]/)[1]; return { ...q, ask: 'Choose what fits', sentence: card.sentence.replace(/\[.+?\]/, '＿＿'), kana: gapKana(card), hint: card.translation, options: shuffle([right, ...card.wrong], rnd), right, jpOptions: true } }
  if (kind === 'sound') return { ...q, ask: 'How does this sound?', jp: card.jp, options: choices(card, deck, 'romaji', rnd), right: card.romaji };
  if (kind === 'mean') return { ...q, ask: 'What does this mean?', jp: card.jp, options: choices(card, deck, 'en', rnd), right: card.en };
  if (kind === 'read') return { ...q, ask: 'How do you read this?', jp: card.jp, options: choices(card, deck, 'read', rnd), right: card.readings[0] };
  if (kind === 'pick') return { ...q, ask: card.type === 'kana' ? `Which ${card.script} is this?` : 'Which one means this?', en: card.type === 'kana' ? card.romaji : card.en, options: choices(card, deck, 'jp', rnd), right: card.jp, jpOptions: true };
  if (kind === 'hear') return card.type === 'kana' ? { ...q, ask: 'What did you hear?', audio: card.say, options: choices(card, deck, 'jp', rnd), right: card.jp, jpOptions: true } : { ...q, ask: 'What did you hear?', audio: card.say, options: choices(card, deck, 'en', rnd), right: card.en };
  return { ...q, ask: card.type === 'kana' ? 'Type how this sounds' : 'Type how you read this', jp: card.jp, typed: true, right: card.type === 'kana' ? card.romaji : card.readings.join('・') };
}
function check(q, given) {
  if (!q.typed) return given === q.right; const t = String(given || '').trim(); if (!t) return false;
  if (q.card.type === 'kana') return loose(toKana(t, true)) === loose(q.card.jp); const g = loose(toKana(t, true)); return q.card.readings.some(r => loose(r) === g);
}
function gateQuiz(deck, regionId, grammar, rnd = Math.random) { // 20 questions from the whole region
  const r = deck.regions.find(x => x.id === regionId), g = shuffle(grammar || [], rnd).slice(0, 4).map(x => ({ kind: 'grammar', ask: 'Choose what fits', sentence: x.q, options: x.opts, right: x.opts[x.ans], why: x.ex })), n = 20 - g.length, per = (r.to - r.from + 1) / n, qs = [], got = new Set();
  for (let i = 0; i < n; i++) { const s = deck.stations[r.from + Math.min(r.to - r.from, Math.floor(i * per))], pool = s.cards.filter(id => !got.has(id)), id = pool[Math.floor(rnd() * pool.length)]; got.add(id); const c = deck.byId[id], written = [...c.jp].some(isHan); qs.push(question(c, 2, deck, { rnd, kind: c.type === 'grammar' ? 'gap' : c.type === 'kana' ? (i % 2 ? 'pick' : 'sound') : c.type === 'word' && written && i % 2 ? 'read' : i % 3 === 2 ? 'pick' : 'mean' })) }
  return shuffle([...qs, ...g], rnd);
}

// ---------- backup
const pack = p => JSON.stringify(p);
function unpack(text, deck) {
  let p; try { p = JSON.parse(text) } catch { return null } if (!p || p.v !== 1 || typeof p.cards !== 'object' || typeof p.days !== 'object' || !Array.isArray(p.gates)) return null;
  for (const m of [p.cards, p.notes]) if (m) for (const [was, now] of [['w:終る', 'w:終わる'], ['w:曲る', 'w:曲がる'], ['w:代る', 'w:代わる']]) if (m[was]) { m[now] ||= m[was]; delete m[was] } // spellings brought up to date
  const o = fresh(), int = x => Number.isInteger(x) && x >= 0; for (const [id, c] of Object.entries(p.cards || {})) if (deck.byId[id] && Array.isArray(c) && c.length === 4 && c.every(int) && c[0] < STEPS.length) o.cards[id] = c.slice();
  for (const [d, x] of Object.entries(p.days || {})) if (/^\d{4,6}$/.test(d) && int(x)) o.days[d] = x; o.gates = REGIONS.map(r => r.id).filter(x => p.gates.includes(x)); if ([50, 100, 200].includes(p.goal)) o.goal = p.goal; if (p.streak && int(p.streak.paid) && int(p.streak.coins)) { const s = o.streak = { paid: p.streak.paid, coins: p.streak.coins }; if (int(p.streak.said)) s.said = p.streak.said; if (Array.isArray(p.streak.marks)) s.marks = p.streak.marks.filter(int).slice(0, 200); if (/^[mp]\d+$/.test(p.streak.last || '')) s.last = p.streak.last } o.typing = p.typing !== false; o.sound = p.sound !== false; if (Array.isArray(p.scenes)) o.scenes = p.scenes.filter(x => /^[dplcw]:[a-z0-9]+$/.test(x));
  if (['n5', 'n4', 'n3', 'n2', 'n1'].includes(p.lv)) o.lv = p.lv; if (/^\d{4}-\d\d-\d\d$/.test(p.exam)) o.exam = p.exam; for (const [k, x] of Object.entries(p.play || {})) if (/^[a-z]+:n[12345]$/.test(k) && int(x)) o.play[k] = x;
  for (const [k, x] of Object.entries(p.types || {})) if (/^n[12345][a-zA-Z0-9]+$/.test(k) && Array.isArray(x) && x.length === 2 && x.every(int) && x[0] <= x[1]) o.types[k] = x.slice(); if (Array.isArray(p.exams)) o.exams = p.exams.filter(e => e && /^n[12345][a-z]$/.test(e.id) && int(e.d) && int(e.t) && e.t <= 180).map(e => ({ id: e.id, d: e.d, t: e.t, ok: !!e.ok, ...(e.s && { s: 1 }) })).slice(-60); if (Array.isArray(p.seen)) o.seen = p.seen.filter(x => /^n[12345][a-z]\.\d+\.\d+$/.test(x)).slice(-900);
  for (const [k, t] of Object.entries(p.notes || {})) if (deck.byId[k] && typeof t === 'string' && t.trim()) o.notes[k] = t.slice(0, 300); if (p.kit && typeof p.kit === 'object') o.kit = JSON.parse(JSON.stringify(p.kit)); if (p.trail && typeof p.trail === 'object') o.trail = JSON.parse(JSON.stringify(p.trail)); if (p.tour) o.tour = 1; if (p.film) o.film = 1; for (const [k, x] of Object.entries(p.class && typeof p.class === 'object' ? p.class : {}).slice(0, 1200)) if (/^(v:\d{1,3}|g:n[123]:.{1,40}|(PRE|N[345])-[\w-]{1,14}:\d{1,2})$/.test(k) && int(x) && x > 0 && x <= 100) o.class[k] = x; for (const [k, x] of Object.entries(p.pages && typeof p.pages === 'object' ? p.pages : {}).slice(0, 300)) if (/^\d{1,3}$/.test(k) && +k > 0 && +k < 280 && int(x) && x > 0 && x < 10) o.pages[k] = x; for (const [k, x] of Object.entries(p.reads && typeof p.reads === 'object' ? p.reads : {}).slice(0, 300)) if (/^\d{2,3}$/.test(k) && +k > 31 && +k < 280 && int(x) && x > 0 && x < 10) o.reads[k] = x; for (const [k, x] of Object.entries(p.fest && typeof p.fest === 'object' ? p.fest : {}).slice(0, 400)) if (/^[a-z]{2,12}:\d{4}$/.test(k) && x && typeof x === 'object') o.fest[k] = Object.fromEntries(['read', 'game', 'back'].filter(n => int(x[n]) && x[n] > 0 && x[n] < 11).map(n => [n, x[n]])); for (const k of ['place', 'placing', 'read', 'life', 'phone']) if (p[k] && typeof p[k] === 'object') o[k] = JSON.parse(JSON.stringify(p[k])); return o;
}
const api = { gapKana, ENDS, NAMES, REGIONS, KYOTO, EDO, OGAKI, END, STEPS, KNOWN, makeDeck, toKana, hira, loose, dayOf, fresh, answer, earn, total, streak, due, learned, here, nextCards, mastered, passGate, question, check, gateQuiz, pack, unpack, alike, isHan };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Tokaido = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
