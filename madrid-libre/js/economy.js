// Money over time. A day passes every 24 hours you live (sleeping counts, changing the hour in the map menu does not) and then everything is settled at once: rent, mortgage, loan, tenants, businesses, interest.
// The sums are pure functions of the saved state and the day, so the same life always gives the same result; tools/eco_test.mjs plays years of it.
import { Bank, interest } from './bank.js';
import { Property } from './property.js';
import { blankInv, fix, month, interest as withhold, worth as stocks } from './invest.js';
import { Broker } from './broker.js';
import { family, upkeep } from './kin.js';
import { live, rentIn, premium as cover, fees } from './upkeep.js';
import { Wheels, daily } from './ownership.js';
import { Business, dayOf } from './business.js';
import { workday } from './course.js';
import { hoods, purse } from './market.js';
export const eur = n => (n < 0 ? '−€' : '€') + Math.abs(Math.round(n)).toLocaleString('en');
export const hash = (a, b = 0) => { let t = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x6d2b79f5 | 0, 0xc2b2ae35); t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 }; // two whole numbers in, 0..1 out
export const blank = () => ({ v: 1, day: 1, t: 0, acc: 0, earned: 0, loan: null, homes: [], main: 0, cars: [], next: 1, biz: [], log: [], inv: blankInv() });
export const LATE = { rent: 3, mortgage: 6 }; // days without paying before you lose the home
export function migrate(s) { const o = { ...blank(), ...(s && typeof s == 'object' ? s : {}) }; for (const k of ['homes', 'cars', 'biz', 'log']) if (!Array.isArray(o[k])) o[k] = []; for (const k of ['acc', 'earned', 't', 'day', 'next']) if (!Number.isFinite(o[k])) o[k] = blank()[k]; o.inv = fix(o.inv); return o }
export function settle(S, cash, beforeRent) { // one day. Returns the cash left, the movements and what went wrong; S changes in place
  const L = [], bad = []; S.day++; const put = (n, v) => { v = Math.round(v); if (v) L.push([S.day, n, v]) }, pay = (n, v) => { v = Math.round(v); if (v <= 0) return true; if (S.acc + cash < v) return false; const a = Math.min(S.acc, v); S.acc -= a; cash -= v - a; put(n, -v); return true };
  { const i = withhold(S.inv, interest(S.acc)); S.acc += i; put('Interest', i) }
  for (const [n, v] of month(S.inv, S.day)) if (v >= 0) { S.acc += v; put(n, v) } else if (!pay(n, -v)) { const d = -v - S.acc - cash; S.acc = cash = 0; S.loan ||= { left: 0, due: 0 }; S.loan.left += d; S.loan.due += Math.ceil(d / 12); put(n, v); bad.push(['tax', S]) } // the tax office lets you pay in instalments
  { const [n, e] = workday(S); S.acc += n; put('Salary', n); if (e) bad.push([e, S]) }
  const own = beforeRent?.(S.day) || {}; hoods(S); // the neighbours live their day first: they are paid, pay their rent and go shopping
  for (const b of S.biz) { const d = dayOf(b, S.day, 0, { p: purse(S, b.area), rain: (S.wet || 0) / 24, own: own[b.id] }); b.rep = d.rep; b.why = d.why; b.hist = [...(b.hist || []), b.staff ? d.n : 0].slice(-6); if (b.staff) for (const n in own[b.id]?.who) { b.reg ||= {}; b.reg[n] = Math.round((b.reg[n] || 0) + own[b.id].who[n]) } if (b.reg && Object.keys(b.reg).length > 12) b.reg = Object.fromEntries(Object.entries(b.reg).sort((a, c) => c[1] - a[1]).slice(0, 12)); b.last = Math.round(d.net); b.sum = (b.sum || 0) + b.last; if (d.net >= 0) { S.acc += b.last; put(b.n, b.last) } else if (!pay(b.n, -d.net)) { b.staff = 0; bad.push(['staff', b]) } }
  S.wet = 0;
  for (const h of S.homes) if (h.own && h.let) { const n = rentIn(h); S.inv.y.r += n; S.acc += n; put('Rent from tenants', n) }
  for (const h of S.homes) if (h.m2) { const k = live(h, S.day); if (k) bad.push(['broken', h, k]); const f = fees(h), i = cover(h)[h.ins || 0]; if (f) pay('Community and property tax', f); if (i && !pay('Home insurance', i)) { h.ins = 0; bad.push(['bare', h]) } if (h.bm > 1) h.bm = Math.max(1, h.bm * .985) }
  for (const h of [...S.homes]) { const n = h.own ? Math.min(h.due || 0, h.debt || 0) : h.rent; if (!n) continue; if (pay(h.own ? 'Mortgage' : 'Rent', n)) { h.late = 0; if (h.own) h.debt = Math.max(0, h.debt * (1 + RATE) - n); if (h.own && h.debt < 1) h.debt = h.due = 0 } else { h.late = (h.late || 0) + 1; bad.push([h.late > (h.own ? LATE.mortgage : LATE.rent) ? 'lost' : 'late', h]) } }
  for (const [e, x] of family(S, S.day)) bad.push(['kin', e, x]); pay('Children', upkeep(S)); if (S.leave > 0) { const n = 45 * Math.min(1, S.leave); S.leave = Math.max(0, S.leave - 1); S.acc += Math.round(n); put('Birth leave', n) } // paid by Social Security
  for (const c of [...S.cars]) { for (const [n, v] of daily(c)) { if (pay(n, v)) { if (n != 'Insurance') c.late = 0; continue } if (n == 'Insurance') { if (c.kind == 'own') { c.ins = 0; bad.push(['bare', c]) } } else { c.late = (c.late || 0) + 1; bad.push([c.late > 2 ? 'taken' : 'late', c]) } } if (c.kind == 'lease' && !c.late && c.left > 0 && --c.left == 0) bad.push(['over', c]); if (c.bm > 1) c.bm = Math.max(1, c.bm * .985) }
  if (S.loan) { const n = Math.min(S.loan.due, S.loan.left); if (pay('Loan', n)) { S.loan.left = S.loan.left * (1 + RATE * 2) - n; if (S.loan.left < 1) S.loan = null } else { S.loan.left *= 1.02; bad.push(['late', S.loan]) } }
  S.log.push(...L); S.log = S.log.slice(-40); return { cash, L, bad }
}
export const RATE = .0004; // interest a day on a mortgage; twice that on a loan
export class Economy {
  constructor(G) { this.G = G; this.S = migrate(G.store.get().eco); G.funds = () => G.money + this.S.acc; this.bank = new Bank(this); G.prop = this.prop = new Property(this); G.wheels = this.wheels = new Wheels(this); G.biz = this.biz = new Business(this); G.broker = this.broker = new Broker(this) }
  save() { const S = this.S; this.G.store.set({ eco: { ...S, cars: S.cars.map(({ live, ...c }) => ({ ...c, dmg: +c.dmg.toFixed(2), cov: +(c.cov || 0).toFixed(2), wear: +c.wear.toFixed(3), km: +(c.km || 0).toFixed(3) })), homes: S.homes } }) }
  add(h) { if (h > 0) { this.S.t += h; if (this.G.wet) this.S.wet = (this.S.wet || 0) + h; this.wheels.hours(h); this.broker.hours(h) } while (this.S.t >= 24) { this.S.t -= 24; this.day() } }
  day() {
    const G = this.G, S = this.S, r = settle(S, G.money, () => G.locals?.turn()), inc = r.L.reduce((a, l) => a + Math.max(0, l[2]), 0), out = r.L.reduce((a, l) => a - Math.min(0, l[2]), 0); G.money = Math.round(r.cash * 100) / 100; G.cash(0); let msg = inc || out ? ['Accounts of the day', `Income ${eur(inc)}, bills ${eur(out)}`] : null;
    for (const [k, h, w] of r.bad) if (k == 'broken') msg = this.prop.broke(h, w); for (const [k, h] of r.bad) if (k == 'late') msg = ['A bill is unpaid', 'Put money in the bank before tomorrow']; else if (k == 'tax') msg = ['You could not pay your taxes', 'The debt is added to your loan']; else if (k == 'staff') msg = [h.n, 'Your employees left: there was no money to pay them']; for (const [k, c] of r.bad) if (k == 'taken') { this.wheels.back(c, 1); msg = ['They have taken the vehicle back', 'Too many unpaid bills'] } else if (k == 'bare') msg = ['You are no longer insured', 'There was no money for the insurance']; else if (k == 'over') msg = ['The lease is over', 'Buy the vehicle or give it back']; for (const [k, h] of r.bad) if (k == 'lost') { this.prop.lose(h); msg = ['You have lost the home', 'Too many unpaid bills'] }
    for (const [k] of r.bad) if (k == 'miss') msg = ['They miss you at work', 'Do a shift within three days or you will lose the job']; else if (k == 'sack') { G.path?.sacked(); msg = ['You have lost your job', 'They gave your place to somebody else'] }
    for (const [k, e, x] of r.bad) if (k == 'kin' && this.fam) msg = this.fam.news(e, x);
    this.save(); if (msg) this.note = [2.5, ...msg]
  }
  tick(dt) { this.add(dt / 100); if (this.note && !this.G.street.on && (this.note[0] -= dt) < 0) { const [, a, b] = this.note; this.note = null; this.G.toast(a, b, 'big') } this.wheels.update(dt); this.prop.update(dt); if (!this.G.room) this.biz.update(dt) }
  move(n) { this.G.money = Math.max(0, Math.round((this.G.money + n) * 100) / 100); this.G.cash(0) } // cash in hand, without counting it as earned
  log(n, v) { this.S.log.push([this.S.day, n, Math.round(v)]); this.S.log = this.S.log.slice(-40) }
  spend(n, what) { if (!this.G.pay(Math.round(n))) return false; this.log(what, -n); this.save(); return true }
  gain(n, what) { this.S.acc += Math.round(n); this.log(what, n); this.G.snd.chime([523, 784]); this.save() }
  worth() { const S = this.S; return this.G.funds() + stocks(S.inv) - (S.loan?.left || 0) + S.homes.reduce((a, h) => a + (h.own ? this.prop.value(h) - (h.debt || 0) : 0), 0) + S.biz.reduce((a, b) => a + this.biz.value(b), 0) + S.cars.reduce((a, c) => a + this.wheels.value(c), 0) }
  menu() { const G = this.G, S = this.S; G.street.ask('Money and property', `Cash: ${eur(G.money)}. Account: ${eur(S.acc)}. All you own: ${eur(this.worth())}.`, [{ t: 'Bank', s: S.loan ? '−' + eur(S.loan.left) : '', f: () => this.bank.menu() }, { t: 'Investments', s: stocks(S.inv) ? eur(stocks(S.inv)) : '', f: () => this.broker.menu() }, { t: 'Homes', s: '' + (S.homes.length || ''), f: () => this.prop.menu() }, { t: 'Vehicles', s: '' + (S.cars.length || ''), f: () => this.wheels.menu() }, { t: 'Businesses', s: '' + (S.biz.length || ''), f: () => this.biz.menu() }, { t: 'Close' }], 'tall') }
}
