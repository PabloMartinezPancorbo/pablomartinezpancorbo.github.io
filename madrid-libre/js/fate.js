// What life does to the neighbours while you do your things: wages, rent, bills, a job lost or found, a home bought or left, love. It goes on day by day with the same rules for all, and what you do enters the same accounts.
// No graphics here, so that tools/eco_test.mjs can play years of it. Everything is kept in r.v: d last day, c savings, o owns the home, r rent, l days behind, x owes you, b partner, z your shop, h your flat, e last news.
import { hash } from './soul.js';
import { need, treat } from './market.js';
export const PAY = { shop: 48, office: 62, nurse: 66, teacher: 64, study: 38, driver: 60, remote: 64, night: 48, none: 19, retired: 46 }, LIVE = need, DOWN = 2200; // euros a day, like everything in the game; LIVE: what nobody can do without. On top of it they treat themselves to something when they can (market.js). DOWN: what the bank asks for before a mortgage
export const NEWS = { // what they say about it, what reaches you, and whether you could help
  fired: ['I have lost my job. They told me on a Friday, so that I could rest.', '{0} has lost their job', 1], hired: ['I have found work! I had forgotten what it is like to be tired for a reason.', '{0} has found a job'],
  bill: ['The boiler has broken down, and my budget with it.', '', 1], late: ['I am behind with the rent. I open the letterbox with one eye closed.', '{0} cannot pay the rent', 1], leave: ['I have to leave the flat. I am already asking for boxes at the supermarket.', '{0} is about to lose their home', 1],
  bought: ['I have bought my flat! Well, the bank has, and it lets me sleep there.', '{0} has bought a home'], love: ['I have met somebody from this very street. Do not laugh.', '{0} is in love'], split: ['We are no longer together. I have kept the plant.', '{0} is single again'],
  back: ['We are even, you and I. It feels good to sleep without owing anything.', '{0} has paid you back'], shut: ['There is no work for me in your shop any more. I understood it when I saw the door.', '{0} has lost their job', 1], out: ['You wanted your flat back. I carried my boxes down on my own.', '{0} has moved out of your flat'] };
export const MOOD = { bad: ['There is more month left than money. I have given up coffee.', 'badly off'], thin: ['I get to the end of the month, but I run the last stretch.', 'getting by'], fine: ['I cannot complain. I put a little aside every month.', 'comfortable'], good: ['Very well, to be honest. I am thinking of buying something.', 'well off'] };
export const pay = (n, v) => PAY[n.job] || 0;
export function begin(r, n, day) { // where they stand when you first have to do with them
  if (r.v) return r.v; const a = hash(r.sd, 61), own = hash(r.sd, 62) < (n.old ? .8 : n.job == 'study' ? 0 : .42); return r.v = { d: day, c: Math.round((n.job == 'none' ? 120 : 300) + a * a * (n.job == 'none' ? 500 : 1700)), o: own ? 1 : 0, r: own ? 0 : Math.round(11 + hash(r.sd, 63) * 9), l: 0 } }
export const mood = v => v.l > 0 || v.c < 60 ? 'bad' : v.c < 420 ? 'thin' : v.c < 1900 ? 'fine' : 'good';
// one more day. H tells about the rest of the world: H.mate(r) somebody free, H.shop(id) and H.flat(id) whether you still have them. Returns the news of the day, if any
export function live(r, n, day, H = {}) {
  const v = r.v, k = i => hash(r.sd * 7 + day, 900 + i); let e = null; const say = q => { e = q; v.e = [q, day] }, job = j => { r.j = j; n.job = j };
  if (v.z && !H.shop?.(v.z, r)) { v.z = 0; job('none'); say('shut') } if (v.h && !H.flat?.(v.h, r)) { v.h = 0; v.r = Math.round(12 + hash(r.sd, 64) * 9); say('out') }
  const works = !/none|retired|study/.test(n.job), sick = r.out > day, two = v.b ? 1 : 0, income = v.z && H.wage ? H.wage(v.z, r) : pay(n) * (sick ? .7 : 1), charge = v.h && H.rent ? H.rent(v.h, r) : null, due = Number.isFinite(charge) ? Math.max(0, Math.round(charge)) : null;
  const housing = due === null ? (v.o ? 7 : v.r) * (two ? .6 : 1) : Math.min(due, Math.max(0, Math.floor(v.c + income)));
  v.rentPaid = due === null ? undefined : housing; const fun = treat(mood(v), k(6)); if (fun) H.spend?.(r, n, fun, day); const town = H.town?.(r) ?? 1; v.c += income - housing - fun - LIVE * (two ? .83 : 1) - (v.c > 500 ? (v.c - 500) * .009 : 0) + (k(0) - .5) * 10;
  if (e) { /* one thing a day */ } else if (works && !v.z && k(1) < .004 * (2.1 - 1.1 * town) ** 2) { job('none'); say('fired') } else if (n.job == 'none' && !v.z && k(1) < .05 * town * town) { job(['shop', 'office', 'driver', 'night', 'remote'][k(2) * 5 | 0]); say('hired') } else if (k(3) < .016) { v.c -= 90 + k(4) * 220 | 0; if (v.c < 200) say('bill') }
  else if (!v.b && !n.old && k(5) < .012) { const m = H.mate?.(r); if (m?.v && !m.v.b) { v.b = m.id; v.bn = m.n; m.v.b = r.id; m.v.bn = r.n; m.v.e = ['love', day]; say('love') } } else if (v.b && k(5) < .0022) { H.split?.(v.b, r, day); v.b = 0; say('split') }
  if (due !== null) { v.c = Math.max(0, v.c); if (housing < due) { v.l++; if (v.l == 3 && !e) say('late'); if (v.l == 14) say('leave') } else if (v.l) v.l = Math.max(0, v.l - 1) }
  else if (v.c < 0) { v.c = 0; if (!v.o) { v.l++; if (v.l == 3 && !e) say('late'); if (v.l == 14) { say('leave'); if (!v.h) r.gone = day + 4 } } } else if (v.l && v.c > 40) { v.l = Math.max(0, v.l - 2); v.c -= 20; if (!v.l && r.gone > day) r.gone = 0 }
  if (v.x && v.c > 380) { const q = Math.min(v.x, Math.round(v.c - 300)); v.c -= q; v.x -= q; v.paid = (v.paid || 0) + q; if (!v.x) say('back') } else if (!v.o && !v.h && !v.x && works && v.c > DOWN) { v.c -= DOWN - 300; v.o = 1; v.r = 0; say('bought') }
  v.c = Math.round(v.c * 100) / 100; v.d = day; return e }
export function lend(r, eur) { const v = r.v; v.c += eur; v.x = (v.x || 0) + eur; v.l = 0; if (r.gone) r.gone = 0 }
export function lose(r, eur) { if (r.v) r.v.c = Math.max(0, r.v.c - eur) } // robbed
export function employ(r, id) { r.v.z = id; r.j = 'shop'; r.v.e = null } // in one of your shops
export function house(r, h, n) { const v = r.v; v.h = h; v.o = 0; v.l = 0; v.r = Math.max(8, Math.round(pay(n) * .3)); r.gone = 0; v.e = null; return v.r } // in one of your flats, for what they can pay
