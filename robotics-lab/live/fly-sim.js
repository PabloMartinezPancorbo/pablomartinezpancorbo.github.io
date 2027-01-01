// A Crazyflie 2 that flies because its four propellers turn, and for no other reason. No drawing here.
// battery -> motor current -> torque -> propeller speed -> air thrown down -> lift. Stop a propeller and its corner falls.
// Each propeller: blade-element theory for the blades, momentum theory for the air they move (Glauert), solved together 500 times a second. So lift changes with air density, wind, climbing and sinking.
// Weight, inertia and rotor places come from MuJoCo Menagerie. The propeller is calibrated to the lift and drag measured on a Crazyflie 2 (Förster 2015). Motor and battery: see MOTOR.
import { chance } from './engine.js'
const { PI, abs, max, min, hypot, sin, cos, sqrt, exp } = Math
export const G = 9.81
export const PROP = { R: .0231, blades: 2, chord: .006, lift: 5.7, kf: 2.88e-8 /* N per (rad/s)², standing still at sea level */, km: .005964 /* m: turning moment for each newton */, side: 9.18e-7 /* N per (rad/s)(m/s), being blown along */, J: 3.4e-8 /* kg m², with the motor's rotor */ }
export const MOTOR = { k: 60 / (2 * PI * 14000) /* V per rad/s, N m per A: 14,000 turns a minute per volt */, ohm: 2, idle: .06 /* A */, lost: .07 /* A from the battery for each running motor, in the switching: what was missing to the measured 2.0 A of a hover */, cell: [3.45, 4.2] /* V empty, full */, inside: .12 /* ohm */, Ah: .25, board: .24 /* A, measured at rest */ } // the currents: Bitcraze's own table of a Crazyflie 2 on a test stand. Near its greatest lift the real one draws less and pulls harder than this one
export const BODY = .0019 // N per (m/s)²: the frame in the wind
export const SPIN = [-1, 1, -1, 1] // seen from above; neighbours turn against each other
export const STRING = .18
const AREA = PI * PROP.R ** 2, SEA = 1.225, K = .5 * PROP.lift * PROP.chord * PROP.blades
// blade angle and blade drag that give exactly the measured lift and moment when standing still
const W0 = 1515, T0 = PROP.kf * W0 ** 2, V0 = sqrt(T0 / (2 * SEA * AREA)), ANGLE = (T0 / (SEA * K) + W0 * V0 * PROP.R ** 2 / 2) / (W0 ** 2 * PROP.R ** 3 / 3), ROUGH = (T0 * PROP.km - T0 * V0 / W0) / (SEA * W0 ** 2)
export const blade = { degrees: ANGLE * 180 / PI }
// lift and moment of one propeller turning at w, in air of density rho that comes at it with `up` along its axis (climbing is positive) and `side` across
export function propeller(w, rho, up, side) {
  if (w < 1) return { T: 0, Q: 0, air: 0 }
  const R = PROP.R, lift = v => rho * K * (ANGLE * (w * w * R ** 3 / 3 + side * side * R / 2) - w * R * R / 2 * (v + up)); let a = -2, b = 40
  for (let i = 0; i < 22; i++) { const v = (a + b) / 2, T = lift(v), M = 2 * rho * AREA * v * hypot(side, v + up, .3); T > M ? a = v : b = v }
  const v = (a + b) / 2, T = lift(v); return { T, Q: max(0, T * (v + up) / w) + rho * ROUGH * w * w, air: v }
}
export const density = km => SEA * (1 - .0225577 * km) ** 4.2559 // the standard atmosphere
const scene = (R, s) => `<mujoco model="crazyflie room"><compiler autolimits="true"/><option timestep=".002" integrator="implicitfast"/><worldbody><geom name="floor" type="plane" size="50 50 .1"/><body name="cf2" pos="0 0 .02"><freejoint/><inertial pos="0 0 0" mass="${R.mass}" diaginertia="${R.inertia.join(' ')}"/><geom name="frame" type="cylinder" size=".055 .012" pos="0 0 .002" friction=".5 .005 .0001" solref=".004 1"/>${s.grams ? `<body name="load" pos="0 0 -.01"><joint type="ball" damping=".000002"/><geom name="load" type="box" size=".011 .011 .011" pos="0 0 ${-STRING}" mass="${s.grams / 1000}" friction=".6 .005 .0001"/></body>` : ''}</body></worldbody></mujoco>`
const mat = (w, x, y, z) => [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const n = hypot(...a) || 1; return a.map(v => v / n) }, out = (R, v) => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]], into = (R, v) => [R[0] * v[0] + R[3] * v[1] + R[6] * v[2], R[1] * v[0] + R[4] * v[1] + R[7] * v[2], R[2] * v[0] + R[5] * v[1] + R[8] * v[2]]

// Paths: where to be, how fast and how quickly changing at time t after the start.
export const PATHS = {
  eight: (t, k) => { const w = .75 * k, a = w * t; return { p: [.9 * sin(a), .55 * sin(2 * a), 1 + .18 * sin(a)], v: [.9 * w * cos(a), 1.1 * w * cos(2 * a), .18 * w * cos(a)], a: [-.9 * w * w * sin(a), -2.2 * w * w * sin(2 * a), -.18 * w * w * sin(a)] } },
  ring: (t, k) => { const w = .9 * k, a = w * t; return { p: [.8 * cos(a), .8 * sin(a), 1], v: [-.8 * w * sin(a), .8 * w * cos(a), 0], a: [-.8 * w * w * cos(a), -.8 * w * w * sin(a), 0] } }
}

export class Flight {
  constructor(mj, robot) { this.mj = mj; this.R = robot }
  // wind in m/s, gust: how much it changes, grams on the string, battery 0..1, noise ×, km above the sea
  reset(o = {}) {
    const s = this.s = { wind: 0, from: 90, gust: .3, grams: 0, battery: 1, noise: 1, km: 0, seed: 1, ...o }, { mj } = this; this.d?.delete(); this.m?.delete(); this.m = mj.MjModel.from_xml_string(scene(this.R, s)); this.d = new mj.MjData(this.m); mj.mj_forward(this.m, this.d)
    Object.assign(this, { dt: .002, k: 0, goal: [0, 0, .8], path: null, pace: 1, w: [0, 0, 0, 0], angle: [0, 0, 0, 0], f: [0, 0, 0, 0], amps: [0, 0, 0, 0], duty: [0, 0, 0, 0], want: [0, 0, 0, 0], dead: [1, 1, 1, 1], air1: [0, 0, 0, 0], sumI: [0, 0, 0], sumR: [0, 0, 0], charge: s.battery, volts: 4.2, amp: 0, energy: 0, power: 0, hits: [], air: [0, 0, 0], gusts: [0, 0, 0], state: 'flying', worst: 0, error: 0, sq: 0, count: 0, u: chance(s.seed), tilted: 0, up: 1 }); this.mass = this.R.mass; return this
  }
  get t() { return this.k * this.dt }
  get p() { return Array.from(this.d.qpos.subarray(0, 3)) }
  get open() { return MOTOR.cell[0] + (MOTOR.cell[1] - MOTOR.cell[0]) * this.charge ** .8 } // V with nothing connected
  get rho() { return density(this.s.km) }
  get spare() { return 1 - max(...this.duty) }
  get minutes() { return this.amp > .05 ? this.charge * MOTOR.Ah * 60 / this.amp : 0 }
  follow(name, pace = 1) { this.path = name ? { name, t: this.t } : null; this.pace = pace; if (!name) this.goal = this.ref().p; this.sq = this.count = this.worst = 0 }
  ref() { return this.path ? PATHS[this.path.name](this.t - this.path.t, this.pace) : { p: this.goal, v: [0, 0, 0] } }
  shove(dir, Ns, at = [0, 0, .005]) { const n = 15; this.hits.push({ a: this.k, b: this.k + n, f: dir.map(v => v * Ns / (n * this.dt)), at }) }
  fail(i) { this.dead[i] = 0 }

  control() { // the usual cascade: place, speed, tilt, turning rate, then how fast each propeller has to turn. It never pushes the drone itself
    const { d, s, u } = this, n = s.noise, q = Array.from(d.qpos.subarray(0, 7)), v = Array.from(d.qvel.subarray(0, 6)), R = mat(...q.slice(3)), z = [R[2], R[5], R[8]]
    if (this.k % 5 == 0) { // 100 times a second: place and speed, as an onboard estimate sees them
      const r = this.ref(), e = r.p.map((g, i) => max(-.8, min(.8, g - q[i] - .004 * n * u.n()))), a = e.map((x, i) => { const dv = r.v[i] + (i == 2 ? 3 : 2.2) * x - v[i] - .01 * n * u.n(), most = i == 2 ? 12 : 5.5; this.sumI[i] = max(-most, min(most, this.sumI[i] + (i == 2 ? 5 : 4) * x * .01)); return (i == 2 ? 7 : 4.6) * dv + this.sumI[i] + (r.a?.[i] || 0) }); const side = hypot(a[0], a[1]), most = 6.9 /* 35 degrees */; if (side > most) { a[0] *= most / side; a[1] *= most / side } a[2] = max(-6, min(13, a[2])) + G; const A = [a[0], a[1], max(1, a[2])]
      const b3 = unit(A), b2 = unit(cross(b3, [1, 0, 0])), b1 = cross(b2, b3); this.aim = [b1[0], b2[0], b3[0], b1[1], b2[1], b3[1], b1[2], b2[2], b3[2]]; this.pull = this.mass * max(0, A[0] * z[0] + A[1] * z[1] + A[2] * z[2])
    }
    // 500 times a second: tilt and turning
    const D = this.aim, dot = (A, i, B, j) => A[i] * B[j] + A[3 + i] * B[3 + j] + A[6 + i] * B[6 + j], eR = [.5 * (dot(D, 2, R, 1) - dot(R, 2, D, 1)), .5 * (dot(D, 0, R, 2) - dot(R, 0, D, 2)), .5 * (dot(D, 1, R, 0) - dot(R, 1, D, 0))], w = [3, 4, 5].map(i => v[i] + .03 * n * u.n()), I = this.R.inertia, P = [210, 210, 40], W = [25, 25, 10]
    for (let i = 0; i < 3; i++) this.sumR[i] = max(-8, min(8, this.sumR[i] - 60 * eR[i] * this.dt)); const T = [0, 1, 2].map(i => I[i] * (-P[i] * eR[i] - W[i] * w[i] + this.sumR[i]))
    // share it out: turning comes first, height second. That is why a weak battery costs height before it costs balance
    const H = this.R.hubs, L = .0327, part = H.map(([x, y], i) => ({ tilt: T[0] * Math.sign(y) / (4 * L) - T[1] * Math.sign(x) / (4 * L), yaw: -T[2] * SPIN[i] / (4 * PROP.km) })), V = this.volts, k = MOTOR.k, top = this.most = PROP.kf * topspeed(V) ** 2; let y = 1, base = this.pull / 4; const lo = () => min(...part.map(p => p.tilt + y * p.yaw)), hi = () => max(...part.map(p => p.tilt + y * p.yaw)); if (hi() - lo() > top * .6) y = .3; base = max(-lo(), min(top - hi(), base)); this.want = part.map(p => max(0, min(top, base + p.tilt + y * p.yaw)))
    // the board knows its battery and a table of lift against voltage, nothing else: it does not measure the propellers
    this.duty = this.want.map((f, i) => { const a = sqrt(f / PROP.kf); return this.dead[i] * max(0, min(1, (a * k + MOTOR.ohm * (f * PROP.km / k + MOTOR.idle)) / V)) })
  }
  step() {
    const { mj, m, d, s, w, u, dt } = this, rho = this.rho, q = d.qpos, v = d.qvel, R = mat(q[3], q[4], q[5], q[6]), X = d.xfrc_applied; X.fill(0); if (this.state == 'down') this.duty.fill(0); else this.control()
    const a = s.from * PI / 180, g = dt / .7; for (let i = 0; i < 3; i++) this.gusts[i] += -this.gusts[i] * g + sqrt(2 * g) * u.n(); this.air = [-cos(a) * s.wind, -sin(a) * s.wind, 0].map((x, i) => x + s.gust * s.wind * this.gusts[i] * (i == 2 ? .3 : 1))
    const H = this.R.hubs, om = [v[3], v[4], v[5]], F = [0, 0, 0], M = [0, 0, 0], rel = into(R, [0, 1, 2].map(i => v[i] - this.air[i])); let draw = MOTOR.board, P = 0
    for (let i = 0; i < 4; i++) {
      const h = H[i], r = cross(om, h), c = [rel[0] + r[0], rel[1] + r[1], rel[2] + r[2]], { T, Q, air } = propeller(w[i], rho, c[2], hypot(c[0], c[1])), high = max(.02, q[2] + R[6] * h[0] + R[7] * h[1] + R[8] * h[2]), near = R[8] > .5 ? min(1.35, 1 / (1 - (PROP.R / (4 * high)) ** 2)) : 1, f = T * near, H1 = PROP.side * w[i] * rho / SEA
      // motor: what the battery gives, less what its own turning gives back
      const on = this.duty[i] > 0, A = on ? max(0, (this.duty[i] * this.volts - MOTOR.k * w[i]) / MOTOR.ohm) : 0, tm = MOTOR.k * max(0, A - (w[i] > 1 ? MOTOR.idle : 0)), dw = (tm - Q) / PROP.J; w[i] = max(0, w[i] + dw * dt); this.angle[i] += SPIN[i] * w[i] * dt; this.amps[i] = A; this.f[i] = f; this.air1[i] = air; draw += A * this.duty[i] + (on ? MOTOR.lost : 0); P += tm * w[i]
      const B = [-H1 * c[0], -H1 * c[1], f], t = cross(h, B); for (let j = 0; j < 3; j++) { F[j] += B[j]; M[j] += t[j] }
      M[2] -= SPIN[i] * (tm) /* the motor pushes the frame the other way */; const L = PROP.J * w[i] * SPIN[i]; M[0] -= om[1] * L; M[1] += om[0] * L // a spinning thing resists being tilted
    }
    const sp = hypot(...rel); for (let j = 0; j < 3; j++) F[j] -= BODY * rho / SEA * sp * rel[j]; const fw = out(R, F), mw = out(R, M); for (let i = 0; i < 3; i++) { X[6 + i] = fw[i]; X[9 + i] = mw[i] } for (const h of this.hits) if (h.a <= this.k && this.k < h.b) { const t = cross(h.at, h.f); for (let i = 0; i < 3; i++) { X[6 + i] += h.f[i]; X[9 + i] += t[i] } } this.hits = this.hits.filter(h => this.k < h.b)
    this.amp += (draw - this.amp) * dt / .1; this.volts = max(2.4, this.open - MOTOR.inside * this.amp); this.charge = max(0, this.charge - draw * dt / 3600 / MOTOR.Ah); this.power += (draw * this.volts - this.power) * dt / .1; this.energy += draw * this.volts * dt; this.shaft = P
    mj.mj_step(m, d); this.k++; const r = this.ref(), e = hypot(...r.p.map((g, i) => g - d.qpos[i])); this.error = e; this.up = 1 - 2 * (d.qpos[4] ** 2 + d.qpos[5] ** 2); if (this.t > (this.path?.t || 0) + 2) { this.sq += e * e; this.count++; this.worst = max(this.worst, e) }
    if (d.qpos[2] < .05 && this.t > 1 && (this.up < .6 || e > .25)) { this.tilted++; if (this.tilted > 60) this.state = 'down' } else this.tilted = 0; return Number.isFinite(d.qpos[2])
  }
  get rms() { return this.count ? sqrt(this.sq / this.count) : 0 }
  dispose() { this.d?.delete(); this.m?.delete() }
}
// the speed at which a full battery can no longer push harder than the air pushes back
export function topspeed(V) { const k = MOTOR.k, c = PROP.kf * PROP.km; const A = MOTOR.ohm * c / k, B = k, C = MOTOR.ohm * MOTOR.idle - V; return (-B + sqrt(B * B - 4 * A * C)) / (2 * A) }
