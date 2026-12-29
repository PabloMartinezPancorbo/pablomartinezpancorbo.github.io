// How old people are and what it does to them: hair that goes, beards that are looked after, and how fast they walk.
import { HAIR } from './me.js';
import { FIXED } from './face.js';
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], chance = p => Math.random() < p, COVERED = /^(m6|courier|f10|cop)$/;
export const years = old => old ? rnd(63, 86) : chance(.42) ? rnd(17, 35) : rnd(35, 63);
// metres a second: the young hurry, from the mid thirties on people take their time, and children have short legs
export const pace = a => { const y = a.age ?? (a.age = years(a.old)); return y < 6 ? rnd(.75, .95) : y < 11 ? rnd(.95, 1.15) : y < 15 ? rnd(1.15, 1.4) : y <= 35 ? rnd(1.45, 1.85) : y < 50 ? rnd(1.22, 1.5) : y < 63 ? rnd(1.05, 1.3) : y < 75 ? rnd(.8, 1.05) : rnd(.55, .82) };
export function grow(w, f, keep) { // w: a person before it is made. keep: the hair is already decided (a costume, a cosplayer)
  const o = w.o, me = w.look.me, fx = me.fx ||= {}, y = o.age ??= o.teen ? rnd(16, 19) : years(o.old); if (f || keep) return w;
  if (!COVERED.test(me.hd) && !FIXED[me.hd]) { const p = y >= 40 ? .5 : y >= 30 ? 1 / 3 : 0; if (chance(p)) { fx.ht = 'bald'; delete fx.gr; if (w.look.hat == 'beanie' && chance(.5)) w.look.hat = '' } else if (fx.ht == 'bald') fx.ht = y < 30 ? 'buzz' : '' }
  if (y > 48 && y < 63 && !fx.gr && chance(.5) && HAIR.indexOf(me.hair) < 10) fx.gr = rnd(.2, .5);
  if (fx.bd && fx.bd < 12) fx.bd = y < 20 ? 0 : chance(.9) ? pick([1, 1, 10, 10, 10, 7]) : 11; return w // barbers do good business: a short, even beard
}
