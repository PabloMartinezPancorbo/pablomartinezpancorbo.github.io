// Riding a skateboard, a longboard or roller blades: speed, turning, hills, and getting on and off. Also who skates in the street.
import { equip, unequip, RIDE } from './roll.js';
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => { a = (a + Math.PI) % (Math.PI * 2); return a < 0 ? a + Math.PI : a - Math.PI }, pick = a => a[Math.random() * a.length | 0];
export const PAINTS = ['#e4572e', '#2a86c8', '#d8326a', '#1d9a55', '#f2b705', '#7a4fb8', '#17a2a2', '#e9e4d8'];
const RINKS = [[40.4252, -3.6890, 70], [40.4132, -3.6800, 230], [40.4240, -3.7177, 90], [40.4234, -3.7122, 90], [40.4138, -3.6935, 120], [40.4076, -3.6920, 60]].map(([a, b, r]) => [(b + 3.69308) * 84749, -(a - 40.41932) * 111050, r]); // Colón, the Retiro, Debod, Plaza de España, Paseo del Prado, Atocha: where the skaters go
export class Skate {
  constructor(G) { this.G = G; this.d = 0 }
  get item() { return this.G.bag.find(g => g.use) }
  on(g) { const G = this.G, p = G.pl; if (p.car || G.room || p.down > 0 || G.carry.busy) return; g.use = 1; g.in = 0; p.sk = g.prop; equip(G.hero, g.prop, g.c); G.hero.pose = null; G.carry.refresh(); G.snd.burst(0, .08, 700, .4); G.toast(g.n, matchMedia('(pointer:coarse)').matches ? 'Joystick to push and turn, Run to go faster' : 'WASD to push and turn, Shift to go faster, Space to jump') }
  off(quiet) { const G = this.G, p = G.pl, g = this.item; if (!p.sk && !g) return; if (g) g.use = 0; p.sk = null; unequip(G.hero); G.hero.g.rotation.y = p.yaw; p.v = Math.min(p.v, 2); if (!quiet) G.carry.refresh() }
  again() { const g = this.item; if (g && this.G.pl.sk) equip(this.G.hero, g.prop, g.c) } // new clothes, same board
  options() { const G = this.G, p = G.pl; if (p.car || G.room || p.down > 0) return []; if (p.sk) return p.v < 4 ? [{ k: 'R', t: p.sk == 'blades' ? 'Take the skates off' : 'Pick up the board', f: () => this.off() }] : []; const g = !G.carry.busy && G.carry.hands.findLast(g => RIDE[g.prop]); return g ? [{ k: 'R', t: g.prop == 'blades' ? 'Put the skates on' : 'Ride the board', f: () => this.on(g) }] : [] }
  move(dt, x, y, l, run, view) { // rolling: you push to gain speed, lean to turn, and the hill does the rest
    const G = this.G, p = G.pl, W = G.world, R = RIDE[p.sk], g = G.hero.glide, S = Math.sin(p.yaw), C = Math.cos(p.yaw), air = p.y - W.gh(p.x, p.z) > .12; let want = 0, turn = 0, brake = 0; if (l > .12) { const a = wrap(view.yaw + Math.atan2(-x, -y) - p.yaw); if (Math.abs(a) > 2.1 && p.v > 1.2) brake = 1; else { want = (run ? 1 : .62) * R.v * Math.min(1, l * 1.1) * (1 - Math.min(.7, Math.abs(a) * .35)); const m = (p.v < 1 ? 5 : R.push ? 2.5 : 3.1) * dt; turn = cl(a, -m, m); p.yaw += turn } }
    if (!air) { const hill = (W.gh(p.x + S * .8, p.z + C * .8) - W.gh(p.x - S * .8, p.z - C * .8)) / 1.6; if (Math.abs(hill) < .5) p.v -= 9.8 * hill * (p.v > .4 || want ? .5 : 0) * dt; if (brake) p.v -= 7 * dt; else if (want > p.v) p.v += (want - p.v) * Math.min(1, dt * (R.push ? .75 : .9)) + dt * .9; else p.v -= (.22 + p.v * (want ? .12 : .16)) * dt; p.v = cl(p.v, 0, R.v * 1.45) }
    if (g) { g.push = !brake && want > p.v + .25 && !air ? 1 : 0; g.turn += (cl(turn / dt / 1.8, -1, 1) - g.turn) * Math.min(1, dt * 6); g.vy = air ? p.vy : 0 } this.ox = p.x; this.oz = p.z; this.go = p.v * dt; p.x += S * p.v * dt; p.z += C * p.v * dt; if (this.was && !air) { G.snd.burst(0, .06, 420, .5); this.was = 0 } if (air) this.was = 1; else if (p.v > 1 && (this.d += p.v * dt) > (R.push ? 1.6 : 3)) { this.d = 0; G.snd.burst(0, .025, R.push ? 900 : 2200, Math.min(.12, p.v * .015)) }
  }
  after() { const p = this.G.pl; if (this.go > .01) { const k = Math.hypot(p.x - this.ox, p.z - this.oz) / this.go; if (k < .6) { if (p.v > 4.5) { this.G.shake(.2); this.G.snd.burst(0, .09, 240, .6) } p.v *= Math.max(.2, k) } } }
  street(o) { // some people come out on wheels
    const r = RINKS.some(([x, z, r]) => Math.hypot(o.x - x, o.z - z) < r) ? .45 : .075; if (o.drunk || Math.random() > r) return; o.setCarry(null); o.habit = null; const k = pick(['skateboard', 'skateboard', 'longboard', 'blades', 'blades', 'blades']); equip(o, k, pick(PAINTS)); o.sp = (k == 'blades' ? 3 : 2.7) + Math.random() * 1.5
  }
}
export function drift(o, dt, sp) { const g = o.glide; if (!g) return; g.push = sp > .5 && (o.v < sp - .12 || Math.sin(o.clock * .45 + o.sp * 9) > .2) ? 1 : 0; const t = wrap(o.yaw - (o.y0 ?? o.yaw)) / Math.max(dt, .001); o.y0 = o.yaw; g.turn += (cl(t / 2, -1, 1) - g.turn) * Math.min(1, dt * 4) }
