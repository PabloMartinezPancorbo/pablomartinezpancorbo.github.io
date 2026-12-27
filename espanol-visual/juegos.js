// The rules of four games: brisca and tute with the Spanish deck, parchís, and the scoring of petanca. No page code here.
const R0 = Math.random;
export const PALOS = ['oros', 'copas', 'espadas', 'bastos'], NOMBRE = { 1: 'as', 2: 'dos', 3: 'tres', 4: 'cuatro', 5: 'cinco', 6: 'seis', 7: 'siete', 10: 'sota', 11: 'caballo', 12: 'rey' };
const RANGO = [2, 4, 5, 6, 7, 10, 11, 12, 3, 1], VALE = { 1: 11, 3: 10, 12: 4, 11: 3, 10: 2 };
export const carta = c => `${c.n === 10 ? 'la' : 'el'} ${NOMBRE[c.n]} de ${c.p}`, puntos = c => VALE[c.n] || 0, alto = c => RANGO.indexOf(c.n);
export const baraja = (rnd = R0) => { const d = PALOS.flatMap(p => [1, 2, 3, 4, 5, 6, 7, 10, 11, 12].map(n => ({ p, n }))); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]] } return d };
// does the second card beat the first?
export const mata = (a, b, triunfo) => b.p === a.p ? alto(b) > alto(a) : b.p === triunfo;
// kind: 'brisca' (3 cards) or 'tute' (8 cards, songs, ten for the last trick, and you must follow suit once the stock runs out)
export function partida(kind, rnd = R0) {
  const d = baraja(rnd), n = kind === 'tute' ? 8 : 3, manos = [d.splice(0, n), d.splice(0, n)], muestra = d.pop(); return { kind, manos, mazo: [...d, muestra], muestra, triunfo: muestra.p, pts: [0, 0], turno: 0, mesa: [], cantes: [[], []], bazas: 0, fin: false };
}
export function legales(g, who) { const m = g.manos[who]; if (g.kind !== 'tute' || g.mazo.length || !g.mesa.length) return m; const a = g.mesa[0], pal = m.filter(c => c.p === a.p); if (pal.length) { const up = pal.filter(c => mata(a, c, g.triunfo)); return up.length ? up : pal } const tr = m.filter(c => c.p === g.triunfo); return tr.length ? tr : m }
export function juega(g, who, c) { // returns the result once both cards are down
  g.manos[who] = g.manos[who].filter(x => x !== c); g.mesa.push(c); if (g.mesa.length < 2) { g.turno = 1 - who; return null }
  const [a, b] = g.mesa, first = 1 - who, win = mata(a, b, g.triunfo) ? who : first; let got = puntos(a) + puntos(b); g.bazas++; g.mesa = []; g.turno = win; const vacio = !g.manos[0].length && !g.manos[1].length && !g.mazo.length; if (vacio && g.kind === 'tute') got += 10; g.pts[win] += got;
  if (g.mazo.length) { g.manos[win].push(g.mazo.shift()); g.manos[1 - win].push(g.mazo.shift()) } if (vacio) g.fin = true; return { win, got, last: vacio };
}
export const cantables = (g, who) => g.kind !== 'tute' ? [] : PALOS.filter(p => !g.cantes[who].includes(p) && [11, 12].every(n => g.manos[who].some(c => c.p === p && c.n === n)));
export const canta = (g, who, p) => { g.cantes[who].push(p); const n = p === g.triunfo ? 40 : 20; g.pts[who] += n; return n };
export function piensa(g, who, rnd = R0) { // a sensible opponent, not a perfect one
  const m = legales(g, who), cost = c => puntos(c) * 3 + alto(c) + (c.p === g.triunfo ? 14 : 0), cheap = [...m].sort((a, b) => cost(a) - cost(b)); if (!g.mesa.length) return cheap[rnd() < .15 && cheap[1] ? 1 : 0]; const a = g.mesa[0], wins = cheap.filter(c => mata(a, c, g.triunfo)), free = wins.filter(c => c.p !== g.triunfo); if (free.length) return free.at(-1); if (puntos(a) >= 10 && wins.length) return wins[0]; if (puntos(a) >= 3 && wins.length && puntos(wins[0]) < 4 && rnd() < .6) return wins[0]; return cheap[0];
}

// ---------- parchís for two, with two pieces each. Progress: -1 at home, 0 on your way out, 63 at the mouth of the corridor, 71 arrived
export const SALIDA = [5, 39], SEGUROS = [5, 12, 17, 22, 29, 34, 39, 46, 51, 56, 63, 68], META = 71, casilla = (who, k) => k < 0 || k > 63 ? 0 : (SALIDA[who] - 1 + k) % 68 + 1;
export const nuevoParchis = () => ({ f: [[0, -1], [0, -1]], turno: 0, seises: 0, extra: 0, fin: null });
const barrera = (g, sq) => sq && [0, 1].some(w => g.f[w].filter(k => casilla(w, k) === sq).length > 1);
export function puede(g, who, i, n) { const k = g.f[who][i]; if (k === META) return false; if (k < 0) return n === 5 && g.f[who].filter(x => x === 0).length < 2; if (k + n > META) return false; for (let s = 1; s <= n; s++) if (barrera(g, casilla(who, k + s))) return false; return true }
export const opciones = (g, who, n) => { const o = [0, 1].filter(i => puede(g, who, i, n)); if (n === 5) { const out = o.filter(i => g.f[who][i] < 0); if (out.length) return out } return o };
export function mueve(g, who, i, n) { // what happened: 'sale', 'come' (+20), 'llega' (+10)
  const k = g.f[who][i], ev = []; g.f[who][i] = k < 0 ? 0 : k + n; if (k < 0) ev.push('sale'); const at = g.f[who][i], sq = casilla(who, at); if (at === META) ev.push('llega'); const foe = 1 - who, hit = sq ? g.f[foe].findIndex(x => casilla(foe, x) === sq) : -1; if (hit >= 0 && (!SEGUROS.includes(sq) || k < 0 && g.f[foe].filter(x => casilla(foe, x) === sq).length < 2)) { g.f[foe][hit] = -1; ev.push('come') } if (g.f[who].every(x => x === META)) g.fin = who; return ev;
}
export function elige(g, who, n) { let best = null, top = -1e9; for (const i of opciones(g, who, n)) { const h = { ...g, f: g.f.map(x => [...x]) }, ev = mueve(h, who, i, n), sq = casilla(who, h.f[who][i]); let v = h.f[who][i] * .1 + (ev.includes('come') ? 40 : 0) + (ev.includes('llega') ? 30 : 0) + (SEGUROS.includes(sq) || !sq ? 8 : 0); if (v > top) { top = v; best = i } } return best }
// the board: 19 by 19 cells, a cross of three lanes. Square 1 to 68, then each player's corridor
const seq = (n, x, y, dx, dy) => Array.from({ length: n }, (_, i) => [x + dx * i, y + dy * i]);
export const RUTA = [null, ...seq(8, 10, 18, 0, -1), ...seq(8, 11, 10, 1, 0), [18, 9], ...seq(8, 18, 8, -1, 0), ...seq(8, 10, 7, 0, -1), [9, 0], ...seq(8, 8, 0, 0, 1), ...seq(8, 7, 8, -1, 0), [0, 9], ...seq(8, 0, 10, 1, 0), ...seq(8, 8, 11, 0, 1), [9, 18]];
export const donde = (who, k, i) => k < 0 ? (who ? [4 - i * 1.6, 3.4] : [14 + i * 1.6, 14.6]) : k > 63 ? (who ? [9, k - 63 + (k === META ? .1 : 0)] : [9, 18 - (k - 63)]) : RUTA[casilla(who, k)];

// ---------- petanca: who scores, and how many. boules: [who, x, z]
export function cuenta(bolas, boliche) { const d = bolas.map(([w, x, z]) => [w, Math.hypot(x - boliche[0], z - boliche[1])]).sort((a, b) => a[1] - b[1]); if (!d.length) return { win: null, n: 0 }; const win = d[0][0], rival = d.find(q => q[0] !== win); return { win, n: d.filter(q => q[0] === win && (!rival || q[1] < rival[1])).length, d } }
