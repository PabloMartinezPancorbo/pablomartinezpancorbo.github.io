// How badly a crash hurts, in % of a full life. Bumps below 20 km/h do nothing. `k` multiplies it: 1 with a seat belt, 2 without, 2.5 on two wheels, 2 on foot
export const harm = (kmh, what, k = 1) => { if (kmh < 20) return 0; const v = kmh + 1, b = v < 40 ? 4 + (v - 20) * 1.3 : v < 50 ? 30 : what == 'car' ? 60 : 80; return Math.round((what == 'person' ? b * .25 : b) * k) };
// A blow on the side with the belt on: nothing much, unless something drives into the door at speed. `kmh` is the speed straight into the door
export const flank = (kmh, k = 1) => { const b = kmh < 25 ? 0 : kmh < 40 ? (kmh - 25) / 15 * 2 : kmh < 60 ? 2 + (kmh - 40) / 20 * 38 : Math.min(60, 40 + (kmh - 60) * .4); return Math.round(b * Math.min(k, 1.6)) };
export const guard = (c, belt) => !c ? 2 : c.s.two ? 2.5 : belt ? 1 : 2;
// Pedalling. Speeds in km/h on the flat; downhill is 30% faster, uphill 40% slower, blended over gentle slopes
export const PEDAL = { cruise: 25, sprint: 35, tired: 17 };
export const slopeK = s => s < 0 ? 1 + .3 * Math.min(1, -s / .025) : 1 - .4 * Math.min(1, s / .025);
export function pedal(c, f, thr, slope) { const v = (c.tired ? PEDAL.tired : c.sprint ? PEDAL.sprint : PEDAL.cruise) / 3.6 * slopeK(slope); return thr > 0 ? Math.max(-1.6, Math.min(c.sprint ? 2.2 : 1.7, (v * thr - f) * 1.5)) : -f * .1 - 9.8 * slope * .6 - Math.sign(f) * .12 }
export function stamina(p, c, thr, slope, dt) { // returns true at the moment the rider runs out of breath
  p.st ??= 100; if (c.sprint && thr > 0 && !c.tired) { p.st -= dt * 5.5 * (slope > .01 ? 1.6 : 1) * (c.type == 'bici' ? .7 : 1); if (p.st <= 0) { p.st = 0; c.tired = 1; return true } } else { p.st = Math.min(100, p.st + dt * (thr > 0 ? 3 : 6)); if (c.tired && p.st > 35) c.tired = 0 } return false
}
