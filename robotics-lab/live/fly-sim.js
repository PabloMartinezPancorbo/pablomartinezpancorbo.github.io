// A Crazyflie 2 with four separate rotors, in the same MuJoCo as the walkers. No drawing here.
// Weight, inertia and rotor places come from MuJoCo Menagerie. Rotor lag, air drag and the largest thrust are typical published or assumed values, listed in AIR.
import { chance } from './engine.js'
const { PI, abs, max, min, hypot, sin, cos, sqrt } = Math
export const G = 9.81, AIR = {
  top: .15,        // N, most that one rotor pulls on a full battery (about 15 g of thrust each)
  lag: .045,       // s, how late a rotor reaches a new speed
  twist: .006,     // m, turning moment for each newton of thrust
  rotor: .0056,    // N for each m/s of wind: the rotors resist being blown along
  body: .0019,     // N for each (m/s)², the body itself
  radius: .0231    // m, propeller
}
const SPIN = [-1, 1, -1, 1] // neighbours turn against each other
export const STRING = .18
const scene = (R, s) => `<mujoco model="crazyflie room"><compiler autolimits="true"/><option timestep=".002" integrator="implicitfast"/><worldbody><geom name="floor" type="plane" size="20 20 .1"/><body name="cf2" pos="0 0 .02"><freejoint/><inertial pos="0 0 0" mass="${R.mass}" diaginertia="${R.inertia.join(' ')}"/><geom name="frame" type="cylinder" size=".055 .012" pos="0 0 .002" friction=".5 .005 .0001" solref=".004 1"/>${R.hubs.map(([x, y, z], i) => `<site name="r${i}" pos="${x} ${y} ${z}"/>`).join('')}${s.grams ? `<body name="load" pos="0 0 -.01"><joint type="ball" damping=".000002"/><geom name="load" type="box" size=".011 .011 .011" pos="0 0 ${-STRING}" mass="${s.grams / 1000}" friction=".6 .005 .0001"/></body>` : ''}</body></worldbody><actuator>${R.hubs.map((_, i) => `<motor name="r${i}" site="r${i}" gear="0 0 1 0 0 ${SPIN[i] * AIR.twist}" ctrlrange="0 ${AIR.top}"/>`).join('')}</actuator></mujoco>`
const mat = (w, x, y, z) => [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const n = hypot(...a) || 1; return a.map(v => v / n) }

// Paths: where to be and how fast at time t after the start.
export const PATHS = {
  eight: (t, k) => { const w = .75 * k, a = w * t; return { p: [.9 * sin(a), .55 * sin(2 * a), 1 + .18 * sin(a)], v: [.9 * w * cos(a), 1.1 * w * cos(2 * a), .18 * w * cos(a)], a: [-.9 * w * w * sin(a), -2.2 * w * w * sin(2 * a), -.18 * w * w * sin(a)] } },
  ring: (t, k) => { const w = .9 * k, a = w * t; return { p: [.8 * cos(a), .8 * sin(a), 1], v: [-.8 * w * sin(a), .8 * w * cos(a), 0], a: [-.8 * w * w * cos(a), -.8 * w * w * sin(a), 0] } }
}

export class Flight {
  constructor(mj, robot) { this.mj = mj; this.R = robot }
  // wind in m/s from the side, gust: how much it changes, grams on the string, battery 0..1, noise ×
  reset(o = {}) {
    const s = this.s = { wind: 0, from: 90, gust: .3, grams: 0, battery: 1, noise: 1, seed: 1, ...o }, { mj } = this; this.d?.delete(); this.m?.delete(); this.m = mj.MjModel.from_xml_string(scene(this.R, s)); this.d = new mj.MjData(this.m); mj.mj_forward(this.m, this.d)
    Object.assign(this, { dt: .002, k: 0, goal: [0, 0, .8], path: null, pace: 1, f: [0, 0, 0, 0], want: [0, 0, 0, 0], dead: [1, 1, 1, 1], sumI: [0, 0, 0], sumR: [0, 0, 0], energy: 0, power: 0, hits: [], air: [0, 0, 0], gusts: [0, 0, 0], state: 'flying', worst: 0, error: 0, sq: 0, count: 0, u: chance(s.seed), look: null, tilted: 0 }); this.mass = this.R.mass; return this
  }
  get t() { return this.k * this.dt }
  get p() { return Array.from(this.d.qpos.subarray(0, 3)) }
  get spare() { return 1 - max(...this.f) / (AIR.top * this.charge) }
  get charge() { return .62 + .38 * this.s.battery } // a tired battery gives less thrust: assumed, straight line
  follow(name, pace = 1) { this.path = name ? { name, t: this.t } : null; this.pace = pace; if (!name) this.goal = this.ref().p; this.sq = this.count = this.worst = 0 }
  ref() { if (this.path) { const r = PATHS[this.path.name](this.t - this.path.t, this.pace); return r } return { p: this.goal, v: [0, 0, 0] } }
  shove(dir, Ns, at = [0, 0, .005]) { const n = 15; this.hits.push({ a: this.k, b: this.k + n, f: dir.map(v => v * Ns / (n * this.dt)), at }) }
  fail(i) { this.dead[i] = 0 }

  control() { // the usual cascade: place, speed, tilt, turning rate, and then who of the four has to pull how hard
    const { d, s, u } = this, n = s.noise, q = Array.from(d.qpos.subarray(0, 7)), v = Array.from(d.qvel.subarray(0, 6)), R = mat(...q.slice(3)), z = [R[2], R[5], R[8]]
    if (this.k % 5 == 0) { // 100 times a second: place and speed, as an onboard estimate sees them
      const r = this.ref(), e = r.p.map((g, i) => max(-.8, min(.8, g - q[i] - .004 * n * u.n()))), a = e.map((x, i) => { const dv = r.v[i] + (i == 2 ? 3 : 2.2) * x - v[i] - .01 * n * u.n(); const most = i == 2 ? 12 : 5.5; this.sumI[i] = max(-most, min(most, this.sumI[i] + (i == 2 ? 5 : 4) * x * .01)); return (i == 2 ? 7 : 4.6) * dv + this.sumI[i] + (r.a?.[i] || 0) }); const side = hypot(a[0], a[1]), most = 6.9 /* 35 degrees */; if (side > most) { a[0] *= most / side; a[1] *= most / side } a[2] = max(-6, min(13, a[2])) + G; const A = [a[0], a[1], max(1, a[2])]
      const b3 = unit(A), b2 = unit(cross(b3, [1, 0, 0])), b1 = cross(b2, b3); this.aim = [b1[0], b2[0], b3[0], b1[1], b2[1], b3[1], b1[2], b2[2], b3[2]]; this.pull = this.mass * max(0, A[0] * z[0] + A[1] * z[1] + A[2] * z[2])
    }
    // 500 times a second: tilt and turning
    const D = this.aim, dot = (A, i, B, j) => A[i] * B[j] + A[3 + i] * B[3 + j] + A[6 + i] * B[6 + j], eR = [.5 * (dot(D, 2, R, 1) - dot(R, 2, D, 1)), .5 * (dot(D, 0, R, 2) - dot(R, 0, D, 2)), .5 * (dot(D, 1, R, 0) - dot(R, 1, D, 0))], w = [3, 4, 5].map(i => v[i] + .03 * n * u.n()), I = this.R.inertia, K = [210, 210, 40], W = [25, 25, 10]
    for (let i = 0; i < 3; i++) this.sumR[i] = max(-8, min(8, this.sumR[i] - 60 * eR[i] * this.dt)); const T = [0, 1, 2].map(i => I[i] * (-K[i] * eR[i] - W[i] * w[i] + this.sumR[i]))
    // share it out: turning comes first, height second. That is why a weak battery costs height before it costs balance
    const H = this.R.hubs, L = .0327, part = H.map(([x, y], i) => ({ tilt: T[0] * Math.sign(y) / (4 * L) - T[1] * Math.sign(x) / (4 * L), yaw: T[2] * SPIN[i] / (4 * AIR.twist) })), top = AIR.top * this.charge; let y = 1, base = this.pull / 4; const lo = () => min(...part.map(p => p.tilt + y * p.yaw)), hi = () => max(...part.map(p => p.tilt + y * p.yaw)); if (hi() - lo() > top * .6) y = .3; base = max(-lo(), min(top - hi(), base)); this.want = part.map(p => max(0, min(top, base + p.tilt + y * p.yaw)))
  }
  step() {
    const { mj, m, d, s, f, u } = this; if (this.state == 'down') { f.fill(0); d.ctrl.fill(0) } else { this.control(); const c = this.dt / AIR.lag, h = max(.02, d.qpos[2]), near = min(1.35, 1 / (1 - (AIR.radius / (4 * h)) ** 2)); for (let i = 0; i < 4; i++) { f[i] += (this.want[i] * this.dead[i] - f[i]) * c; d.ctrl[i] = f[i] * near /* the floor pushes back */ } }
    const a = s.from * PI / 180, k = this.dt / .7; for (let i = 0; i < 3; i++) this.gusts[i] += -this.gusts[i] * k + sqrt(2 * k) * u.n(); this.air = [-cos(a) * s.wind, -sin(a) * s.wind, 0].map((v, i) => v + s.gust * s.wind * this.gusts[i] * (i == 2 ? .3 : 1))
    const v = d.qvel, rel = [0, 1, 2].map(i => this.air[i] - v[i]), sp = hypot(...rel), on = f.reduce((a, b) => a + b) / (this.mass * G), X = d.xfrc_applied; X.fill(0); for (let i = 0; i < 3; i++) X[6 + i] = rel[i] * (AIR.rotor * sqrt(max(0, on)) + AIR.body * sp); for (const h of this.hits) if (h.a <= this.k && this.k < h.b) { const t = cross(h.at, h.f); for (let i = 0; i < 3; i++) { X[6 + i] += h.f[i]; X[9 + i] += t[i] } } this.hits = this.hits.filter(h => this.k < h.b)
    mj.mj_step(m, d); this.k++; const area = PI * AIR.radius ** 2, P = f.reduce((q, x) => q + x ** 1.5 / sqrt(2 * 1.225 * area), 0); this.power = P; this.energy += P * this.dt; const r = this.ref(), e = hypot(...r.p.map((g, i) => g - d.qpos[i])); this.error = e; this.up = 1 - 2 * (d.qpos[4] ** 2 + d.qpos[5] ** 2); if (this.t > (this.path?.t || 0) + 2) { this.sq += e * e; this.count++; this.worst = max(this.worst, e) }
    if (d.qpos[2] < .05 && this.t > 1 && (this.up < .6 || e > .25)) { this.tilted++; if (this.tilted > 60) this.state = 'down' } else this.tilted = 0; return Number.isFinite(d.qpos[2])
  }
  get rms() { return this.count ? sqrt(this.sq / this.count) : 0 }
  dispose() { this.d?.delete(); this.m?.delete() }
}
