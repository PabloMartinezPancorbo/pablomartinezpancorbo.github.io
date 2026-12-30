// How a sentence is written for the reader: kanji, furigana, romaji and English, each level with its own default. Every line can be changed with あ.
(function (root) {
  const KAN = /[＿㐀-鿿々〆ヶ0-9０-９A-Za-z]/, hira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96)), esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), PUNCT = /[\s　。、！？!?…「」『』・〜～♪,.：:（）()“”—-]/g;
  // cuts a sentence into [text, reading] pairs; the reading is '' where none is needed. Falls back to null when the two don't fit together
  // where both are spaced and punctuated alike, each stretch is matched on its own, so that a reading never leaks into its neighbour
  function ruby(jp, kana) {
    if (/＿/.test(jp)) { const J = jp.split(/(＿+)/), K = (kana || '').split(/(＿+)/); if (J.length !== K.length) return [[jp, '']]; const l = J.map((a, i) => i % 2 ? [[a, '']] : a ? ruby(a, K[i]) : []); return l.every(Boolean) ? l.flat() : [[jp, '']] } // a gap stays a gap: no reading may fill it in
    if (!kana || !KAN.test(jp)) return [[jp, '']]; const cut = s => s.split(/([\s　。、！？!?…「」『』・〜～♪,.：:（）()“”—-]+)/), A = cut(jp), B = cut(kana); if (A.length > 1 && A.length === B.length) { const l = A.map((a, i) => i % 2 ? [[a, '']] : a ? whole(a, B[i]) : []); if (l.every(Boolean)) return l.flat() } return run(A, B) || whole(jp, kana) }
  // the reading may be spaced more finely than the sentence (part from part): each word then takes one or more of its pieces, and never crosses a full stop
  function run(A, B) { const bare = x => (x || '').replace(/[\s　]/g, ''), end = (i, e) => bare(A[i + 1]) === bare(B[e + 1]) && (A[i + 1] === undefined) === (B[e + 1] === undefined), fit = (a, r) => !a ? r ? null : [] : KAN.test(a) ? r && whole(a, r) : hira(a) === hira(r) ? [[a, '']] : null;
    // the longest run first: 音と takes both おと and と, and leaves nothing of them to the next word
    const go = (i, j) => { if (i >= A.length) return j >= B.length ? [] : null; const at = []; let r = ''; for (let e = j; e < B.length && e < j + 8; e += 2) { r += B[e]; if (end(i, e)) at.push([e, r]); if (bare(B[e + 1])) break } for (const [e, r] of at.reverse()) { const w = fit(A[i], r), z = w && go(i + 2, e + 2); if (z) return [...w, ...(A[i + 1] === undefined ? [] : [[A[i + 1], '']]), ...z] } return null }; return A.length > 1 ? go(0, 0) : null }
  function whole(jp, kana) {
    if (!KAN.test(jp)) return [[jp, '']]; const runs = []; for (const c of jp) { const t = KAN.test(c) ? 'k' : /[\s　。、！？!?…「」『』・〜～♪,.：:（）()“”—-]/.test(c) ? 's' : 'h'; if (runs.length && runs.at(-1)[0] === t) runs.at(-1)[1] += c; else runs.push([t, c]) }
    const src = runs.filter(r => r[0] !== 's').map(r => r[0] === 'k' ? '(.+?)' : esc(hira(r[1]))).join(''), flat = hira(kana.replace(PUNCT, '')), m = flat.match(new RegExp(`^${src}$`)); if (!m) return null; let i = 1; return runs.map(([t, x]) => { if (t !== 'k') return [x, '']; const y = m[i++]; return [x, x[0] === '＿' || y === hira(x) ? '' : y] });
  }
  // the five steps: kana and N5, N4, N3, N2, N1
  const step = tier => tier < 2 ? 0 : tier < 3 ? 1 : tier < 5 ? 2 : tier < 7 ? 3 : 4, BASE = [{ en: 1, ro: 1, fu: 'all', kj: 'known' }, { en: 1, ro: 0, fu: 'all', kj: 'all' }, { en: 0, ro: 0, fu: 'all', kj: 'all' }, { en: 0, ro: 0, fu: 'new', kj: 'all' }, { en: 0, ro: 0, fu: 'new', kj: 'all' }];
  const OK = { en: [0, 1], ro: [0, 1], fu: ['all', 'new', 'off'], kj: ['all', 'known', 'off'] };
  const clean = x => { if (!x || typeof x !== 'object') return null; const o = {}; for (const [k, l] of Object.entries(OK)) if (l.includes(x[k])) o[k] = x[k]; return Object.keys(o).length ? o : null };
  const modeOf = (tier, own) => ({ ...BASE[step(tier)], ...(clean(own) || {}) });
  // words a first-year reader meets early: old all-kana lines are given their kanji back, a word at a time
  const WORDS = `てんき 天気|わたし 私|いきます 行きます|きょうと 京都|すき 好き|おちゃ お茶|おかね お金|なまえ 名前|ともだち 友達|がくせい 学生|せんせい 先生|みず 水|やま 山|かわ 川|ひだり 左|みぎ 右|うえ 上|した 下|おおきい 大きい|ちいさい 小さい|きょう 今日|あした 明日|たべます 食べます|のみます 飲みます|みます 見ます|にほん 日本|でんしゃ 電車|えき 駅|かたな 刀`.split('|').map(x => x.split(' '));
  const lift = x => { if (/[一-龯]/.test(x.jp) || !x.kana) return x.jp; let s = x.jp; for (const [k, j] of WORDS) s = s.replace(new RegExp(`(^|[\\s。、！？「])(お?)${k}(?=$|[\\s。、！？」]|[はがをにへでともの]|です)`, 'g'), (m, a, b) => a + b + j); return s };
  // which kanji are new to the reader. learned(k): he has met this kanji's card. level(k): 5 for N5 … 1 for N1
  function parts(x, mode, { learned = () => true, level = () => 0, tier = 0 } = {}) {
    if (mode.kj === 'off') return [[/＿/.test(x.jp) && !/＿/.test(x.kana || '') ? x.jp : x.kana || x.jp, '']]; const jp = lift(x), l = x.rb && jp === x.jp ? x.rb : ruby(jp, x.kana); if (!l) return [[jp, '']]; const s = step(tier);
    return l.map(([t, y]) => { if (!y) return [t, '']; const ks = [...t].filter(c => /[一-龯]/.test(c)); if (mode.kj === 'known' && ks.length && !ks.every(learned)) return [y, '']; if (mode.fu === 'off') return [t, '']; if (mode.fu === 'new' && !ks.some(k => { const v = level(k); return !v || v <= 5 - s || !learned(k) && v <= 6 - s })) return [t, '']; return [t, y] });
  }
  // ---------- on screen. get(): the tier, the reader's own choices, what he has learned, and the language of the translations
  function reader({ el, btn, get, save, romaji }) {
    const ctx = () => { const g = get(); return { ...g, mode: modeOf(g.tier, g.own) } }, say = (l, tag = 'b', cls = '') => { const e = el(tag, 'rd ' + cls); e.lang = 'ja'; for (const [t, y] of l) if (y) { const r = el('ruby', '', t); r.append(el('rt', '', y)); e.append(r) } else for (const p of t.split(/(＿+)/)) if (p) e.append(p[0] === '＿' ? el('span', 'rd-gap', p) : p); return e };
    const R = { mode: () => ctx().mode, jp: (x, tag, cls) => { const c = ctx(); return say(parts(x, c.mode, c), tag, cls) }, pieces: x => { const c = ctx(); return parts(x, c.mode, c) }, say,
      // a line with whatever help is on. own: one of the reader's own replies, which never hides a button inside another
      line(x, tag = 'p', own) { const c = ctx(), d = el(tag, 'q-line'); d.append(R.jp(x)); if (c.mode.ro) d.append(el('i', '', romaji(x.kana))); if (c.mode.en) d.append(el('small', '', x[c.lang])); else if (!own) { const more = btn('q-mean', '意味', () => more.replaceWith(el('small', '', x[c.lang]))); more.lang = 'ja'; d.append(more) } return d },
      // あ: what to show. then(): draw again
      menu(then) { const b = btn('rd-key', 'あ', () => { const box = el('div', 'rd-menu'), old = b.parentNode.nextElementSibling; if (old?.classList.contains('rd-menu')) return old.remove(); R.fill(box, then); b.parentNode.after(box) }); b.lang = 'ja'; b.setAttribute('aria-label', 'What to show: kanji, furigana, romaji, English'); return b },
      fill(box, then) { const g = get(), m = ctx().mode, row = (name, k, list) => { const w = el('div', 'rd-row'); w.append(el('span', '', name)); const r = el('div'); for (const [v, t] of list) { const o = btn('', t, () => { save({ ...(clean(g.own) || {}), [k]: v }); box.innerHTML = ''; R.fill(box, then); then?.() }); o.setAttribute('aria-pressed', m[k] === v); r.append(o) } w.append(r); box.append(w) }; row('Kanji', 'kj', [['all', 'All'], ['known', 'Only learned'], ['off', 'None']]); row('Furigana', 'fu', [['all', 'All'], ['new', 'New or hard'], ['off', 'Off']]); row('Romaji', 'ro', [[1, 'On'], [0, 'Off']]); row('Translation', 'en', [[1, 'On'], [0, 'On tap']]); if (clean(g.own)) box.append(btn('jj-link', 'Let my level decide', () => { save(null); box.innerHTML = ''; R.fill(box, then); then?.() })) } };
    return R;
  }
  const api = { reader, ruby, parts, modeOf, clean, step, lift, BASE, OK }; root.Reading = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
