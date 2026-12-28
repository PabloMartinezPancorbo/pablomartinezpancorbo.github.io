// Riichi mahjong: tiles, waits, the winning patterns (yaku) and the score. Kinds 0-8 characters, 9-17 circles, 18-26 bamboo, 27-30 winds, 31 white, 32 green, 33 red.
export const TILE = i => i < 27 ? '一二三四五六七八九'[i % 9] + '萬筒索'[i / 9 | 0] : '東南西北白發中'[i - 27];
export const KANA = i => i < 27 ? ['いー', 'りゃん', 'さん', 'すー', 'うー', 'ろー', 'ちー', 'ぱー', 'きゅう'][i % 9] + ['まん', 'ぴん', 'そう'][i / 9 | 0] : ['とん', 'なん', 'しゃー', 'ぺー', 'はく', 'はつ', 'ちゅん'][i - 27];
const honor = i => i > 26, edge = i => honor(i) || i % 9 === 0 || i % 9 === 8, G = (n = 34) => new Int8Array(n), YAO = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
export const count = l => { const c = G(); for (const t of l) c[t]++; return c };
export const wall = (rnd = Math.random) => { const w = Array.from({ length: 136 }, (_, i) => i >> 2); for (let i = 135; i > 0; i--) { const j = rnd() * (i + 1) | 0;[w[i], w[j]] = [w[j], w[i]] } return w };
// how many tiles away from being ready to win: 0 means one tile short, -1 means won. m: sets already called
export function shanten(c, m = 0) {
  let best = 8 - m * 2; if (!m) { let pr = 0, kinds = 0, y = 0, yp = 0; for (let i = 0; i < 34; i++) { if (c[i]) kinds++; if (c[i] > 1) pr++ } best = Math.min(best, 6 - pr + Math.max(0, 7 - kinds)); for (const i of YAO) { if (c[i]) y++; if (c[i] > 1) yp = 1 } best = Math.min(best, 13 - y - yp) }
  const a = c.slice(), go = (i, sets, part, pair) => { while (i < 34 && !a[i]) i++; if (i >= 34) { const p = Math.min(part, 4 - sets - (0)); const v = 8 - sets * 2 - Math.min(p, 4 - sets) - (pair ? 1 : 0); if (v < best) best = v; return } if (8 - (sets + 4) * 2 >= best && false) return;
    if (a[i] > 2 && sets < 4) { a[i] -= 3; go(i, sets + 1, part, pair); a[i] += 3 } const s = i < 27 && i % 9; if (i < 27 && s < 7 && a[i + 1] && a[i + 2] && sets < 4) { a[i]--; a[i + 1]--; a[i + 2]--; go(i, sets + 1, part, pair); a[i]++; a[i + 1]++; a[i + 2]++ }
    if (a[i] > 1) { a[i] -= 2; if (!pair) go(i, sets, part, 1); if (sets + part < 4) go(i, sets, part + 1, pair); a[i] += 2 } if (sets + part < 4 && i < 27) { if (s < 8 && a[i + 1]) { a[i]--; a[i + 1]--; go(i, sets, part + 1, pair); a[i]++; a[i + 1]++ } if (s < 7 && a[i + 2]) { a[i]--; a[i + 2]--; go(i, sets, part + 1, pair); a[i]++; a[i + 2]++ } } const n = a[i]; a[i] = 0; go(i + 1, sets, part, pair); a[i] = n }; go(0, m, 0, 0); return best;
}
export const waits = (c, m = 0) => { const out = []; for (let i = 0; i < 34; i++) if (c[i] < 4) { c[i]++; if (shanten(c, m) === -1) out.push(i); c[i]-- } return out };
// every way to split a hand into sets and a pair: [{ pair, sets: [[kind, 's' | 'k']] }]
function splits(c) { const out = [], a = c.slice(), sets = []; const go = i => { while (i < 34 && !a[i]) i++; if (i >= 34) return true; let any = false; if (a[i] > 2) { a[i] -= 3; sets.push([i, 'k']); if (go(i)) out.push({ pair: P, sets: sets.slice() }); sets.pop(); a[i] += 3 } if (i < 27 && i % 9 < 7 && a[i + 1] && a[i + 2]) { a[i]--; a[i + 1]--; a[i + 2]--; sets.push([i, 's']); if (go(i)) out.push({ pair: P, sets: sets.slice() }); sets.pop(); a[i]++; a[i + 1]++; a[i + 2]++ } return any }; let P = 0; for (P = 0; P < 34; P++) if (a[P] > 1) { a[P] -= 2; if (go(0)) out.push({ pair: P, sets: [] }); a[P] += 2 } return out }
// name~reading~meaning~value when closed~value when open (0: only closed)
const Y = Object.fromEntries(`riichi|立直~リーチ~Riichi: you declared you were ready~1~0
ippatsu|一発~いっぱつ~Won within a turn of riichi~1~0
tsumo|門前清自摸和~メンゼンツモ~Drew the winning tile with a closed hand~1~0
tanyao|断么九~タンヤオ~No ones, nines or honours~1~1
pinfu|平和~ピンフ~Four runs, a plain pair, a two-sided wait~1~0
iipeiko|一盃口~イーペーコー~Two identical runs~1~0
haku|役牌 白~やくはい はく~Three white dragons~1~1
hatsu|役牌 發~やくはい はつ~Three green dragons~1~1
chun|役牌 中~やくはい ちゅん~Three red dragons~1~1
seat|自風~じかぜ~Three of your own wind~1~1
round|場風~ばかぜ~Three of the round’s wind~1~1
sanshoku|三色同順~さんしょくどうじゅん~The same run in all three suits~2~1
ittsu|一気通貫~いっきつうかん~One to nine in one suit~2~1
chanta|混全帯么九~チャンタ~Every set has an end tile or honour~2~1
chiitoi|七対子~チートイツ~Seven pairs~2~0
toitoi|対々和~トイトイ~Four triplets~2~2
sananko|三暗刻~さんアンコウ~Three hidden triplets~2~2
sandoko|三色同刻~さんしょくどうこう~The same triplet in all three suits~2~2
honro|混老頭~ホンロウトウ~Only end tiles and honours~2~2
shosangen|小三元~しょうさんげん~Two dragon triplets and a dragon pair~2~2
honitsu|混一色~ホンイツ~One suit and honours~3~2
junchan|純全帯么九~ジュンチャン~Every set has a one or a nine~3~2
ryanpeiko|二盃口~リャンペーコー~Two pairs of identical runs~3~0
chinitsu|清一色~チンイツ~One suit only~6~5
kokushi|国士無双~こくしむそう~One of every end tile and honour~13~0
suanko|四暗刻~スーアンコウ~Four hidden triplets~13~0
daisangen|大三元~だいさんげん~Triplets of all three dragons~13~13
tsuiso|字一色~ツーイーソー~Honours only~13~13
shosushi|小四喜~しょうスーシー~Three winds and a pair of the fourth~13~13
daisushi|大四喜~だいスーシー~Triplets of all four winds~13~13
ryuiso|緑一色~リューイーソー~Only green tiles~13~13
chinroto|清老頭~チンロウトウ~Only ones and nines~13~13`.split('\n').map(l => { const [id, r] = l.split('|'), [jp, kana, en, c, o] = r.split('~'); return [id, { id, jp, kana, en, es: en, c: +c, o: +o }] })); export const YAKU = Y;
// c: the 14 - 3m closed tiles, the winning one included. open: called sets [[kind, 's' | 'k']]. win: the winning tile. ctx: { tsumo, riichi, ippatsu, round, seat, dora: [kinds], dealer }
export function agari(c, open, win, ctx = {}) {
  const shut = !open.length, all = c.slice(); for (const [k, t] of open) if (t === 'k') all[k] += 3; else { all[k]++; all[k + 1]++; all[k + 2]++ } const kinds = [...all.keys()].filter(i => all[i]), suits = new Set(kinds.filter(i => i < 27).map(i => i / 9 | 0)), hon = kinds.some(honor), res = [], base = [];
  if (shut && ctx.riichi) { base.push('riichi'); if (ctx.ippatsu) base.push('ippatsu') } if (shut && ctx.tsumo) base.push('tsumo'); const whole = []; if (!kinds.some(edge)) whole.push('tanyao'); if (suits.size === 1) whole.push(hon ? 'honitsu' : 'chinitsu'); const full = []; if (!suits.size) full.push('tsuiso'); if (kinds.every(i => i < 27 && edge(i))) full.push('chinroto'); if (kinds.every(i => [19, 20, 21, 23, 25, 32].includes(i))) full.push('ryuiso');
  const dora = (ctx.dora || []).reduce((n, d) => n + all[d], 0), close = (ids, fu) => { const top = ids.filter(i => Y[i].c === 13), l = top.length ? top : ids, han = top.length ? 13 : l.reduce((n, i) => n + (shut ? Y[i].c : Y[i].o), 0); if (!han) return; res.push({ yaku: l.map(i => Y[i]), han: han + (top.length ? 0 : dora), dora: top.length ? 0 : dora, fu, limit: top.length }) };
  if (shut && YAO.every(i => c[i]) && kinds.every(edge)) close(['kokushi'], 30); if (shut && kinds.length === 7 && kinds.every(i => all[i] === 2)) { const l = [...base, 'chiitoi', ...whole, ...full]; if (kinds.every(edge) && suits.size) l.push('honro'); close(l, 25) }
  for (const { pair, sets } of splits(c)) { const places = []; sets.forEach(([k, t], i) => { if (t === 'k' ? k === win : win >= k && win <= k + 2 && win < 27) places.push(i) }); if (pair === win) places.push(-1);
    for (const at of places) { const S = [...sets.map(([k, t], i) => ({ k, t, o: false, w: i === at })), ...open.map(([k, t]) => ({ k, t, o: true }))], run = S.filter(s => s.t === 's'), tri = S.filter(s => s.t === 'k'), hid = tri.filter(s => !s.o && !(s.w && !ctx.tsumo)), l = [...base, ...whole, ...full], w = S.find(s => s.w), val = k => (k > 30 ? 1 : 0) + (k === ctx.seat ? 1 : 0) + (k === ctx.round ? 1 : 0), two = w?.t === 's' && (win === w.k && w.k % 9 !== 6 || win === w.k + 2 && w.k % 9 !== 0), pin = shut && run.length === 4 && !val(pair) && two; if (pin) l.push('pinfu');
      const names = run.map(s => s.k).sort((a, b) => a - b); let same = 0; for (let i = 0; i < names.length - 1; i++) if (names[i] === names[i + 1]) { same++; i++ } if (shut && same) l.push(same > 1 ? 'ryanpeiko' : 'iipeiko'); for (const s of tri) { if (s.k === 31) l.push('haku'); if (s.k === 32) l.push('hatsu'); if (s.k === 33) l.push('chun'); if (s.k === ctx.seat) l.push('seat'); if (s.k === ctx.round) l.push('round') } for (let i = 0; i < 9; i++) { if ([0, 9, 18].every(q => names.includes(i + q)) && i < 7) l.push('sanshoku'); if ([0, 9, 18].every(q => tri.some(s => s.k === i + q))) l.push('sandoko') } for (const q of [0, 9, 18]) if ([0, 3, 6].every(i => names.includes(q + i))) l.push('ittsu');
      if (tri.length === 4) l.push('toitoi'); if (hid.length === 3) l.push('sananko'); if (hid.length === 4) l.push('suanko'); const ends = S.every(s => s.t === 'k' ? edge(s.k) : s.k % 9 === 0 || s.k % 9 === 6) && edge(pair); if (ends && !run.length && suits.size && hon) l.push('honro'); else if (ends && run.length) l.push(hon ? 'chanta' : 'junchan'); const dr = tri.filter(s => s.k > 30).length, wi = tri.filter(s => s.k > 26 && s.k < 31).length; if (dr === 3) l.push('daisangen'); if (dr === 2 && pair > 30) l.push('shosangen'); if (wi === 4) l.push('daisushi'); if (wi === 3 && pair > 26 && pair < 31) l.push('shosushi');
      let fu = 20; if (!pin) { for (const s of tri) fu += (s.o || s.w && !ctx.tsumo ? 2 : 4) * (edge(s.k) ? 2 : 1); fu += 2 * val(pair); if (at < 0 || w?.t === 's' && !two) fu += 2; if (ctx.tsumo) fu += 2 } if (shut && !ctx.tsumo) fu += 10; if (!shut && fu === 20) fu = 30; close(l, Math.ceil(fu / 10) * 10) } }
  if (!res.length) return null; for (const r of res) { r.base = r.limit ? 8000 * r.limit : r.han > 12 ? 8000 : r.han > 10 ? 6000 : r.han > 7 ? 4000 : r.han > 5 ? 3000 : r.han > 4 ? 2000 : Math.min(2000, r.fu * 2 ** (2 + r.han)); const up = x => Math.ceil(x / 100) * 100; r.pay = ctx.tsumo ? ctx.dealer ? [up(r.base * 2)] : [up(r.base), up(r.base * 2)] : [up(r.base * (ctx.dealer ? 6 : 4))]; r.points = ctx.tsumo ? ctx.dealer ? r.pay[0] * 3 : r.pay[0] * 2 + r.pay[1] : r.pay[0]; r.name = r.base >= 8000 ? ['役満', 'やくまん'] : r.base >= 6000 ? ['三倍満', 'さんばいまん'] : r.base >= 4000 ? ['倍満', 'ばいまん'] : r.base >= 3000 ? ['跳満', 'はねまん'] : r.base >= 2000 ? ['満貫', 'まんがん'] : null } return res.sort((a, b) => b.points - a.points || b.han - a.han)[0];
}
export const doraOf = i => i < 27 ? (i / 9 | 0) * 9 + (i + 1) % 9 : i < 31 ? 27 + (i - 26) % 4 : 31 + (i - 30) % 3;
// which tile to throw away: the one that leaves the hand closest to ready, with the most tiles that help. seen: how many of each kind are visible
export function advise(c, m = 0, seen = G()) { const l = []; for (let i = 0; i < 34; i++) { if (!c[i]) continue; c[i]--; const s = shanten(c, m); l.push({ t: i, s }); c[i]++ } const best = Math.min(...l.map(x => x.s)), top = l.filter(x => x.s === best); for (const x of top) { c[x.t]--; x.n = 0; x.help = []; for (let j = 0; j < 34; j++) if (c[j] < 4) { const left = 4 - c[j] - seen[j]; if (left <= 0) continue; c[j]++; if (shanten(c, m) < best) { x.n += left; x.help.push(j) } c[j]-- } c[x.t]++; x.v = x.n * 10 + (honor(x.t) ? 5 : edge(x.t) ? 3 : 0) } return top.sort((a, b) => b.v - a.v) }
