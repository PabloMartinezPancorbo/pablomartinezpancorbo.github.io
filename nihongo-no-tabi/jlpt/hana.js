// Hanafuda: the 48 flower cards, koi-koi and hana-awase. kind: 'h' bright, 't' animal, 'a' ribbon, 'k' plain.
const M = `松|まつ|Pine|鶴 h,赤短 a p,カス k,カス k
梅|うめ|Plum blossom|鶯 t,赤短 a p,カス k,カス k
桜|さくら|Cherry blossom|幕 h,赤短 a p,カス k,カス k
藤|ふじ|Wisteria|時鳥 t,短冊 a r,カス k,カス k
菖蒲|あやめ|Iris|八橋 t,短冊 a r,カス k,カス k
牡丹|ぼたん|Peony|蝶 t,青短 a b,カス k,カス k
萩|はぎ|Bush clover|猪 t,短冊 a r,カス k,カス k
芒|すすき|Pampas grass|月 h,雁 t,カス k,カス k
菊|きく|Chrysanthemum|盃 t,青短 a b,カス k,カス k
紅葉|もみじ|Maple|鹿 t,青短 a b,カス k,カス k
柳|やなぎ|Willow|雨 h,燕 t,短冊 a r,カス k
桐|きり|Paulownia|鳳凰 h,カス k,カス k,カス k`.split('\n').map(l => l.split('|'));
export const MONTHS = M.map(([jp, kana, en], i) => ({ n: i + 1, jp, kana, en, es: en }));
export const CARDS = M.flatMap(([, , , c], m) => c.split(',').map((x, i) => { const [name, kind, tag = ''] = x.split(' '); return { id: m * 4 + i, m: m + 1, name, kind, tag, pts: { h: 20, t: 10, a: 5, k: 1 }[kind] } }));
export const deal = (rnd = Math.random) => { let d; do { d = CARDS.map(c => c.id); for (let i = 47; i > 0; i--) { const j = rnd() * (i + 1) | 0;[d[i], d[j]] = [d[j], d[i]] } } while ([d.slice(0, 8), d.slice(8, 16), d.slice(16, 24)].some(h => { const n = {}; for (const c of h) n[c >> 2] = (n[c >> 2] || 0) + 1; return Object.values(n).some(x => x > 3) })); return { hand: [d.slice(0, 8), d.slice(8, 16)], field: d.slice(16, 24), deck: d.slice(24), won: [[], []] } };
export const fits = (field, c) => field.filter(x => x >> 2 === c >> 2);
// what taking card c with match f (or all of them, when three lie there) brings home
export const take = (s, who, c, f) => { const l = fits(s.field, c), got = !l.length ? [] : l.length === 3 ? l : [f ?? l[0]]; if (!got.length) s.field.push(c); else { s.field = s.field.filter(x => !got.includes(x)); s.won[who].push(c, ...got) } return got };
const has = (w, ...n) => n.every(x => w.includes(x)), CRANE = 0, CURTAIN = 8, MOON = 28, RAIN = 40, PHOENIX = 44, SAKE = 32, BOAR = 24, DEER = 36, BUTTERFLY = 20;
export function yaku(w) { const k = t => w.filter(c => CARDS[c].kind === t).length, r = t => w.filter(c => CARDS[c].tag === t).length, b = k('h'), rain = w.includes(RAIN), l = [], add = (jp, kana, en, p) => l.push({ jp, kana, en, es: en, p }); if (b === 5) add('五光', 'ごこう', 'All five brights', 10); else if (b === 4 && !rain) add('四光', 'しこう', 'Four brights without the rain man', 8); else if (b === 4) add('雨四光', 'あめしこう', 'Four brights with the rain man', 7); else if (b === 3 && !rain) add('三光', 'さんこう', 'Three brights without the rain man', 5); if (has(w, SAKE, CURTAIN)) add('花見で一杯', 'はなみで いっぱい', 'Cherry blossom and sake', 5); if (has(w, SAKE, MOON)) add('月見で一杯', 'つきみで いっぱい', 'The moon and sake', 5); if (has(w, BOAR, DEER, BUTTERFLY)) add('猪鹿蝶', 'いのしかちょう', 'Boar, deer and butterflies', 5); if (r('p') === 3) add('赤短', 'あかたん', 'Three red poetry ribbons', 5); if (r('b') === 3) add('青短', 'あおたん', 'Three blue ribbons', 5); if (k('t') > 4) add('タネ', 'タネ', `${k('t')} animals or things`, k('t') - 4); if (k('a') > 4) add('タン', 'タン', `${k('a')} ribbons`, k('a') - 4); const p = k('k') + (w.includes(SAKE) ? 1 : 0); if (p > 9) add('カス', 'カス', `${p} plain cards`, p - 9); return l }
export const worth = w => yaku(w).reduce((n, y) => n + y.p, 0);
export const points = w => w.reduce((n, c) => n + CARDS[c].pts, 0);
const KEY = new Set([CRANE, CURTAIN, MOON, PHOENIX, SAKE, BOAR, DEER, BUTTERFLY, 1, 5, 9, 21, 33, 37]), love = c => CARDS[c].pts + (KEY.has(c) ? 9 : 0) + (c === SAKE ? 9 : 0);
// the opponent’s choice: what brings the most home now, and gives the least away
export function pick(s, who) { let best = null; for (const c of s.hand[who]) { const l = fits(s.field, c); if (!l.length) { const v = -love(c) - 4; if (!best || v > best.v) best = { v, c, f: undefined } } for (const f of l) { const w = [...s.won[who], c, ...(l.length === 3 ? l : [f])], v = love(c) + (l.length === 3 ? l.reduce((n, x) => n + love(x), 0) : love(f)) + (worth(w) - worth(s.won[who])) * 12; if (!best || v > best.v) best = { v, c, f } } } return best }
export const choose = (s, who, c) => fits(s.field, c).sort((a, b) => love(b) - love(a))[0];
