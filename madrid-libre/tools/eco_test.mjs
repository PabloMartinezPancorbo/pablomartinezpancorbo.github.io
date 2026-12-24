// Plays years of the economy without the game: node tools/eco_test.mjs
import assert from 'node:assert';
import { blank, migrate, settle, hash, eur } from '../js/economy.js';
import { homeAt, mortgage, AREAS } from '../js/property.js';
import { shopAt, dayOf } from '../js/business.js';
import { lend, limit } from '../js/bank.js';
import { valueOf, fixOf, CARS } from '../js/ownership.js';
import { SHOPS } from '../js/shops.js';
const door = (i, a = AREAS[i % AREAS.length]) => ({ x: a.x + (hash(i, 1) - .5) * 900, z: a.z + (hash(i, 2) - .5) * 900, y: 0, nx: 1, nz: 0 });
// the market: same door and day, same home; a share of the doors is offered; prices follow the neighbourhood
let rent = 0, sale = 0, N = 20000; const pl = {}; for (let i = 0; i < N; i++) { const s = door(i), h = homeAt(s, 7); assert.deepEqual(h, homeAt(s, 7)); rent += h.rents; sale += h.sells; pl[h.plan] = (pl[h.plan] || 0) + 1; assert(h.price > 500 && h.rent > 4 && mortgage(h.price).due > 0) }
const avg = n => { const a = AREAS.find(a => a.n == n), L = Array.from({ length: 400 }, (_, i) => homeAt(door(i, a), 7)).filter(h => h.plan == 'flat'); return [L.reduce((s, h) => s + h.price, 0) / L.length, L.reduce((s, h) => s + h.rent, 0) / L.length] };
console.log('doors to rent', (rent / N * 100).toFixed(1) + '%', 'for sale', (sale / N * 100).toFixed(1) + '%', pl); for (const n of ['Recoletos', 'Lavapiés', 'Villaverde']) console.log(' flat in', n, avg(n).map(eur).join(', a day ')); assert(avg('Recoletos')[0] > 2 * avg('Villaverde')[0]);
// a mortgage ends, and money is never made from nothing
{ const S = blank(), p = 60000, m = mortgage(p); S.homes.push({ id: 1, own: 1, paid: p, debt: m.debt, due: m.due }); let cash = 1e6, d = 0; while (S.homes[0].debt && d++ < 2000) cash = settle(S, cash).cash; console.log('mortgage of', eur(p), 'paid off in', d, 'days, cost', eur(1e6 - cash)); assert(d < 400 && 1e6 - cash > m.debt) }
// a loan ends too; unpaid rent loses the home on the fourth day; a lost home is reported once a day, not before
{ const S = blank(); S.earned = 5000; const L = limit(S); lend(S, L); assert(limit(S) == 0); let c = 5000, d = 0; while (S.loan && d++ < 100) c = settle(S, c).cash; console.log('loan of', eur(L), 'paid in', d, 'days'); assert(d < 40) }
{ const S = blank(); S.homes.push({ id: 1, rent: 50 }); const k = []; for (let i = 0; i < 4; i++) k.push(settle(S, 10).bad[0][0]); assert.deepEqual(k, ['late', 'late', 'late', 'lost']) }
// every trade: a year with two employees at normal prices, then the best a careful owner can do
let worst = 1e9, best = 0; for (let t = 0; t < SHOPS.length; t++) { const o = shopAt({ ...door(t * 7), t }); if (SHOPS[t][5] == 'pharmacy') { assert(!o); continue } assert(o, SHOPS[t][5]); const go = q => { const S = blank(); S.biz.push({ ...o, paid: o.price, staff: 2, tone: 1, lv: 0, rep: .5, ...q }); let c = 0; for (let i = 0; i < 360; i++) c = settle(S, c).cash; return S.biz[0].sum / 360 / o.price }; const a = go({}), b = Math.max(...[1, 2, 3, 4].flatMap(staff => [0, 1, 2].map(tone => go({ staff, tone, lv: 3 })))); worst = Math.min(worst, a); best = Math.max(best, b); if (t % 9 == 0) console.log(' ', o.n, eur(o.price), 'a day', eur(a * o.price), 'at best', eur(b * o.price)) }
console.log('profit a day as a share of the price: worst', (worst * 100).toFixed(2) + '%', 'best', (best * 100).toFixed(2) + '%'); assert(worst > -.004 && best < .07);
// staff leave when nobody pays them, saves of any age load, vehicles never sell for more than they cost
{ const S = blank(); S.biz.push({ id: 5, n: 'x', paid: 1000, foot: .1, staff: 4, tone: 1, lv: 0, rep: 0 }); settle(S, 0); assert(S.biz[0].staff == 0) } for (const s of [undefined, null, 3, {}, { acc: 'a', homes: 4 }, { v: 1, acc: 12, homes: [{ id: 1 }] }]) { const m = migrate(s); assert(Array.isArray(m.homes) && Number.isFinite(m.acc)) } for (const [type, , p] of CARS) { assert(valueOf({ type, hp: 100 }) < p); assert(valueOf({ type, hp: 100 }) - valueOf({ type, hp: 0 }) >= fixOf({ type, hp: 0 }) - 5) }
console.log('all right');
