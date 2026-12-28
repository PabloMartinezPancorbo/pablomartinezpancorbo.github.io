// Madrid's fares: the cards, what is loaded on them, what the machine sells and what the barrier accepts. No drawing here.
// Prices: zone A, December 2026 (CRTM and Metro de Madrid). Dates are real ones, taken from the clock of the device.
import { LINES, linesAt, next } from './lines.js';
export const PRICE = { multi: 2.5, personal: 4, single: 1.5, ten: 7.3, adult: 32.7, young: 10, fine: 100, air: 3, sair: 4.5 }, TOUR = { 1: 10.3, 2: 17.5, 3: 23.1, 4: 27.8, 5: 33.4, 7: 43.2 };
export const euro = n => '€' + n.toFixed(2), date = t => new Date(t).toLocaleDateString('en-GB'), midnight = (d = 1) => { const t = new Date(); t.setHours(0, 0, 0, 0); t.setDate(t.getDate() + d); return +t };
export const NAME = { single: 'Single ticket', ten: '10 trips', tour: 'Tourist ticket', adult: '30-day pass', young: '30-day pass, ages 15 to 25', air: 'Airport supplement', sair: 'Single ticket + airport supplement' };
export const AIR = /^Aeropuerto/; // the two stations with a supplement: single and 10-trip tickets pay it to go in and to go out; passes and the tourist ticket include it
export class Fares {
  constructor(G) { this.G = G; this.w = G.store.get().fares || {}; this.tidy() }
  save() { this.G.store.set({ fares: this.w }) }
  tidy() { const w = this.w, now = Date.now(); if (w.single && w.single.until <= now) delete w.single; for (const k of ['tour', 'pass']) if (w[k]?.until && w[k].until <= now) delete w[k]; if (w.ten <= 0) delete w.ten; if (w.air?.until <= now) delete w.air }
  get card() { return !!(this.w.multi || this.w.personal) }
  needs(id) { const w = this.w; return id == 'adult' || id == 'young' ? w.personal ? null : 'personal' : id == 'tour' || this.card ? null : 'multi' } // the card this ticket has to go on, if it is missing
  price(id, days) { return id == 'tour' ? TOUR[days] : PRICE[id] }
  total(id, days) { const c = this.needs(id); return Math.round((this.price(id, days) + (c ? PRICE[c] : 0)) * 100) / 100 }
  full(id) { this.tidy(); const w = this.w; return id == 'tour' ? !!w.tour : id == 'adult' || id == 'young' ? !!w.pass : id == 'ten' ? w.ten > 20 : false }
  load(id, days) { const w = this.w, c = this.needs(id); if (c) w[c] = 1; if (id == 'tour') { w.multi = 1; w.tour = { days } } else if (id == 'air' || id == 'sair') { w.air = { n: (w.air?.n || 0) + 1, until: midnight() }; if (id == 'sair') w.single = { n: (w.single?.n || 0) + 1, until: midnight() } } else if (id == 'single') w.single = { n: (w.single?.n || 0) + 1, until: midnight() }; else if (id == 'ten') w.ten = (w.ten || 0) + 10; else w.pass = { days: 30, id }; this.save() }
  list() { // what is on the cards: [name, state]
    this.tidy(); const w = this.w, o = [], u = p => p.until ? ['Valid until {0}', date(p.until - 1)] : ['Starts the first time you use it']; if (w.pass) o.push([NAME[w.pass.id], ...u(w.pass)]); if (w.tour) o.push([NAME.tour, ...u(w.tour)]); if (w.single) o.push([NAME.single, ...(w.single.n > 1 ? ['{0} trips left', w.single.n] : ['Valid until {0}', date(w.single.until - 1)])]); if (w.air) o.push([NAME.air, 'Valid until {0}', date(w.air.until - 1)]); if (w.ten) o.push([NAME.ten, '{0} trips left', w.ten]); return o
  }
  can(bus) { this.tidy(); const w = this.w; return !!(w.pass || w.tour || w.ten || (!bus && w.single)) }
  board(k, air) { this.w.trip = { k, air: air ? 1 : 0 }; this.save() } // how this journey began
  free() { this.tidy(); const w = this.w, t = w.trip; return !!(w.pass?.until || w.tour?.until || t?.k == 'pass' || t?.k == 'tour' || t?.air) } // nothing to pay on the way out of the airport
  spend() { const a = this.w.air; if (a && !--a.n) delete this.w.air; this.save() } paid() { delete this.w.trip; this.save() }
  tap(bus, air) { // hold the card on a reader: false, or what it shows
    this.tidy(); const w = this.w; if (air && !w.pass && !w.tour && (w.single || w.ten) && !w.air) return { need: 1 }; const k = w.pass ? 'pass' : w.tour ? 'tour' : w.single ? 'single' : 'ten'; let r = false; for (const k of ['pass', 'tour']) if (!r && w[k]) { w[k].until ||= midnight(w[k].days); r = [k == 'tour' ? NAME.tour : NAME[w.pass.id], 'Valid until ' + date(w[k].until - 1), 'HASTA ' + date(w[k].until - 1)] }
    if (!r && w.single && !bus) { w.single.n--; if (!w.single.n) delete w.single; r = [NAME.single, 'Have a good trip', 'BUEN VIAJE'] } if (!r && w.ten) { w.ten--; r = [NAME.ten, w.ten + ' trips left', w.ten + ' VIAJES']; if (!w.ten) delete w.ten } if (r) { if (!bus) { if (air && k != 'pass' && k != 'tour') this.spend(); w.trip = { k, air: air ? 1 : 0 } } this.save() } return r
  }
}
export function route(a, b) { // shortest way across the map, a change counts as four stops: [{ line, dir, to, stops }]
  if (a == b) return []; const Q = linesAt(a).map(l => ({ s: a, l, c: 0, p: null })), best = {}; while (Q.length) { Q.sort((x, y) => x.c - y.c); const n = Q.shift(), k = n.s + n.l; if (best[k]) continue; best[k] = 1; if (n.s == b) { const P = []; for (let q = n; q; q = q.p) P.unshift(q); const o = []; for (let i = 1; i < P.length; i++) { const x = P[i], y = P[i - 1]; if (x.l != y.l) continue; const dir = next(x.l, y.s, 1) == x.s ? 1 : -1, z = o[o.length - 1]; if (z && z.line == x.l) { z.to = x.s; z.stops++ } else o.push({ line: x.l, dir, end: LINES[x.l][dir > 0 ? 2 : 1], to: x.s, stops: 1 }) } return o }
    for (const d of [-1, 1]) { const t = next(n.l, n.s, d); if (t) Q.push({ s: t, l: n.l, c: n.c + 1, p: n }) } for (const l of linesAt(n.s)) if (l != n.l) Q.push({ s: n.s, l, c: n.c + 4, p: n }) } return null
}
