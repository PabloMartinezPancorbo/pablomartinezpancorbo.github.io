// Vehicles that move because their wheels turn, and for no other reason. No drawing here.
// motor current -> torque -> gears -> wheel speed -> slip between rubber and road -> force on the car. Stop the wheels and nothing pushes.
// MuJoCo calculates the body, the springs and how hard each tyre is pressed down. The rubber is the averaged LuGre tyre model (Canudas de Wit and others, 2003): bristles that bend, stick and slide.
const { PI, abs, max, min, hypot, sin, cos, atan2, sqrt, sign, exp, tanh } = Math
export const G = 9.81, AIR = 1.225
// hold: the most it grips (times the load). slide: what is left when it slips fast. roll: resistance to rolling. Typical textbook values.
export const ROADS = { dry: { name: 'Dry asphalt', hold: 1.05, slide: .8, roll: .012 }, wet: { name: 'Wet asphalt', hold: .75, slide: .5, roll: .013 }, gravel: { name: 'Gravel', hold: .62, slide: .52, roll: .03 }, snow: { name: 'Snow', hold: .32, slide: .24, roll: .028 }, ice: { name: 'Ice', hold: .12, slide: .08, roll: .012 } }
const CAR = (o) => ({ kind: 'car', kg: 1620, box: [4.5, 1.86, 1.2], com: .5, base: 2.84, track: 1.64, R: .35, wheelKg: 24, wheelJ: 1.45, spring: 38000, damp: 3900, tyre: 230000, patch: .17, CdA: .56, lift: .02, steer: .58, drive: [2, 3], ratio: 9.04, eta: .95, motorJ: .045, torque: 360, power: 210000, lag: .02, brake: [2600, 1500], top: 52, volts: 380, ...o })
export const VEHICLES = {
  vendaval: CAR({ title: 'Sports car', model: 'vendaval', width: 4.72, kg: 1540, com: .44, torque: 430, power: 300000, CdA: .58, spring: 52000, damp: 5200, base: 2.84, R: .37 }),
  gorrion: CAR({ title: 'City car', model: 'gorrion', width: 3.65, kg: 1090, box: [3.6, 1.66, 1.45], com: .54, base: 2.38, track: 1.43, R: .32, wheelJ: .95, drive: [0, 1], torque: 200, power: 70000, CdA: .66, brake: [1900, 900], spring: 27000, damp: 2700, top: 36 }),
  cierzo: CAR({ title: 'Saloon', model: 'cierzo', width: 5, kg: 1830, box: [4.9, 1.9, 1.25], base: 3, R: .36, CdA: .51, track: 1.66 }),
  terral: CAR({ title: 'Family car', model: 'terral', width: 5.04, kg: 2080, box: [4.9, 1.9, 1.5], com: .62, base: 3.02, track: 1.72, R: .4, CdA: .74, drive: [0, 1, 2, 3], torque: 480, power: 240000, spring: 47000, damp: 4900, brake: [3200, 1800], wheelJ: 2 }),
  rover: { title: 'Delivery rover', model: 'rover', kind: 'rover', kg: 18, box: [.72, .5, .36], com: .2, base: .48, track: .57, R: .105, wheelKg: .55, wheelJ: .0032, spring: 9000, damp: 150, tyre: 26000, patch: .035, CdA: .24, lift: 0, drive: [0, 1, 2, 3, 4, 5], six: true,
    // Pololu 37D 150:1 at 12 V: 67 turns a minute free, 56 kgf·cm at stall. Turning on the spot drags all six tyres sideways and takes more than half of that, for a moment; heat is not calculated
    free: 67 * PI / 30, stall: 5.49, cap: 3.3, eta: 1, motorJ: 7e-7 * 150 * 150, ratio: 1, lag: .01, brake: [0, 0], top: .7, volts: 12 } }
const S0 = 170, S1 = .8, S2 = .0005 // bristle stiffness (1/m), its damping (s/m), stickiness (s/m)
// Grip against slip: most at about a tenth, less when the wheel locks or spins. As measured on real tyres; the curve is Dahl's, the fading is Stribeck's.
export const grip = (road, slip) => road.slide + (road.hold * 1.04 - road.slide) * exp(-((slip / .32) ** 1.6))

export class Drive {
  constructor(mj) { this.mj = mj }
  reset(o = {}) {
    const s = this.s = { vehicle: 'vendaval', road: 'dry', slope: 0, wind: 0, load: 0, abs: true, traction: true, split: false, ...o }, C = this.C = VEHICLES[s.vehicle], { mj } = this; this.d?.delete(); this.m?.delete()
    const [L, W, H] = C.box, X = C.six ? [C.base / 2, 0, -C.base / 2] : [C.base / 2, -C.base / 2], at = X.flatMap(x => [[x, C.track / 2], [x, -C.track / 2]]), n = this.n = at.length, body = C.kg - n * C.wheelKg, sag = body * G / n / C.spring, k = C.kg + s.load, soft = 2 / (C.patch); void soft
    this.m = mj.MjModel.from_xml_string(`<mujoco><compiler angle="radian" autolimits="true"/><option timestep=".001" integrator="implicitfast" cone="elliptic" gravity="${-G * sin(s.slope * PI / 180)} 0 ${-G * cos(s.slope * PI / 180)}"/><worldbody><geom name="road" type="plane" size="500 500 1" condim="1"/><body name="car" pos="0 0 ${C.R}"><freejoint/><inertial pos="0 0 ${C.com - C.R}" mass="${body + s.load}" diaginertia="${[[W, H], [L, H], [L, W]].map(([a, b], i) => (body + s.load) * (a * a + b * b) / 12 * [1, .95, 1][i]).join(' ')}"/><geom type="box" size="${L / 2} ${W / 2} ${H / 4}" pos="0 0 ${H * .55 - C.R + .1}" condim="3" friction=".4 .005 .0001" mass="0"/>${at.map(([x, y], i) => `<body name="w${i}" pos="${x} ${y} 0"><inertial pos="0 0 0" mass="${C.wheelKg}" diaginertia="${C.wheelJ * .6} ${C.wheelJ} ${C.wheelJ * .6}"/><joint name="s${i}" type="slide" axis="0 0 1" stiffness="${C.spring}" damping="${C.damp}" springref="${-sag - 0}" range="-.12 .12"/>${C.steer && i < 2 ? `<joint name="t${i}" type="hinge" axis="0 0 1" damping="${C.kg * .05}" armature="1"/>` : ''}<joint name="r${i}" type="hinge" axis="0 1 0" frictionloss="0.0001"/><geom name="g${i}" type="sphere" size="${C.R}" condim="1" mass="0" solref="${-C.tyre} ${-C.tyre * .004}" priority="1"/></body>`).join('')}</body></worldbody>${C.steer ? `<actuator>${[0, 1].map(i => `<position name="t${i}" joint="t${i}" kp="${C.kg * 30}" kv="${C.kg * 1.4}"/>`).join('')}</actuator>` : ''}</mujoco>`)
    const m = this.m, d = this.d = new mj.MjData(m), id = (t, k) => mj.mj_name2id(m, t, k); this.at = at; this.wb = at.map((_, i) => id(1, 'w' + i)); this.wg = at.map((_, i) => id(5, 'g' + i)); this.wj = at.map((_, i) => id(3, 'r' + i)); this.qa = this.wj.map(j => m.jnt_qposadr[j]); this.va = this.wj.map(j => m.jnt_dofadr[j]); this.tj = C.steer ? [0, 1].map(i => m.jnt_qposadr[id(3, 't' + i)]) : []; this.road = id(5, 'road'); for (const a of this.va) m.dof_armature[a] = 0
    if (C.ratio) for (const i of C.drive) m.dof_armature[this.va[i]] = C.motorJ * C.ratio * C.ratio * (C.six ? 1 : 1 / C.drive.length * (C.drive.length > 2 ? 2 : 1)) // the motor turns too, geared down
    mj.mj_forward(m, d); Object.assign(this, { dt: .001, k: 0, mass: k, z: at.map(() => [0, 0]), load: at.map(() => 0), slip: at.map(() => 0), skid: at.map(() => 0), force: at.map(() => [0, 0]), torque: at.map(() => 0), want: { speed: 0, steer: 0 }, pedal: 0, steer: 0, T: at.map(() => 0), energy: 0, power: 0, drag: 0, job: null, state: 'driving', far: 0, turns: 0, log: {}, hand: false, cut: at.map(() => 1) })
    for (let i = 0; i < 600; i++) this.step(true); this.k = 0; this.energy = 0; this.far = 0; this.turns = 0; return this
  }
  get t() { return this.k * this.dt }
  get frame() { const d = this.d, M = d.xmat, v = d.qvel; const f = [M[9], M[12], M[15]], l = [M[10], M[13], M[16]]; return { f, l, vx: v[0] * f[0] + v[1] * f[1] + v[2] * f[2], vy: v[0] * l[0] + v[1] * l[1] + v[2] * l[2], yaw: atan2(f[1], f[0]), w: v[5] } }
  spin(i) { return this.d.qvel[this.va[i]] }
  grip(i) { const r = ROADS[this.s.road]; return this.s.split && i % 2 ? ROADS.ice : r }

  // ---- what the driver wants: pedals and wheel
  orders() {
    const { C, s } = this, F = this.frame, j = this.job; if (j) j.run(this, F); const e = this.want.speed - F.vx, u = max(-1, min(1, e * (C.six ? 2.6 : .55) + (abs(this.want.speed) > .05 ? .02 * sign(this.want.speed) : 0))); this.pedal = j?.pedal ?? u; const lim = C.steer || 1, fast = C.steer ? min(1, 7.5 / max(1, abs(F.vx)) + .12) : 1; this.aim = max(-lim, min(lim, (j?.steer ?? this.want.steer * lim * fast)))
  }
  motors() { // torque at every wheel, from the motor side and from the brakes
    const { C, s } = this, F = this.frame, T = this.T, brake = this.at.map(() => 0); this.elec = 0
    if (C.six) { // six small brushed motors: the faster they turn, the less they can push
      const half = C.track / 2, vl = this.want.speed - this.aim * 2 * half, vr = this.want.speed + this.aim * 2 * half; for (const i of C.drive) { const w = this.spin(i), to = (i % 2 ? vr : vl) / C.R, lim = max(-C.free, min(C.free, to)), volt = max(-1, min(1, lim / C.free + (lim - w) * .55)), t = max(-C.cap, min(C.cap, C.stall * (volt - w / C.free))); T[i] += (t * (t * w > 0 ? C.eta : 1 / C.eta) - T[i]) * this.dt / C.lag; T[i] = max(-C.cap, min(C.cap, T[i])); this.elec += 12 * 5 * abs(T[i]) / C.stall * abs(volt) } return brake }
    const p = this.pedal, D = C.drive, w = D.reduce((a, i) => a + this.spin(i), 0) / D.length * C.ratio, most = min(C.torque, C.power / max(1, abs(w))), stop = abs(F.vx) < .4 && abs(this.want.speed) < .05 && !this.job?.pedal; let t = stop ? 0 : p * most; if (p < 0 && F.vx > .5) t = max(t, -most * .45 * min(1, F.vx / 4)); /* the motor brakes first and gives energy back */ if (F.vx > C.top && t > 0) t = 0
    const each = t * C.ratio * (t > 0 ? C.eta : 1 / C.eta) / D.length, fb = stop ? .5 : p < 0 && F.vx > .15 || p > 0 && F.vx < -.15 ? max(0, abs(p) - .18) / .82 : 0
    for (const i of this.at.keys()) { const on = D.includes(i), k = this.slip[i]; let want = on ? each : 0; if (s.traction && on && want > 0 && abs(F.vx) > -1) this.cut[i] = max(.01, min(1, this.cut[i] + (.085 - k) * (k > .085 ? .12 : .05))); else this.cut[i] = min(1, this.cut[i] + .004); if (on) want *= want > 0 ? this.cut[i] : 1; T[i] += (want - T[i]) * this.dt / C.lag; let b = fb * C.brake[i < 2 ? 0 : 1]; if (s.abs && abs(F.vx) > 1.5) { this.ab ||= this.at.map(() => 1); this.ab[i] = max(.02, min(1, this.ab[i] + (.09 + k) * (k < -.09 ? .14 : .05))); b *= this.ab[i]; if (k < -.1 && T[i] < 0) T[i] *= .96 } brake[i] = b; this.elec += T[i] * this.spin(i) * (T[i] * this.spin(i) > 0 ? 1 / .93 : .85) } return brake
  }
  tyres() { // bristles: bend when the rubber moves over the road, leave the ground when the wheel rolls on
    const { mj, m, d, C, dt } = this, x = d.xfrc_applied; x.fill(0); const q = d.qfrc_applied; q.fill(0); const N = this.load.map(() => 0), c = d.contact; for (let j = 0; j < d.ncon; j++) { const k = c.get(j), i = this.wg.indexOf(k.geom1 == this.road ? k.geom2 : k.geom1); if (i >= 0 && k.efc_address >= 0) N[i] += d.efc_force[k.efc_address]; k.delete?.() } c.delete?.()
    const X = d.xpos, v = d.qvel, f0 = this.frame, ci = 3, co = [d.xipos[ci], d.xipos[ci + 1], d.xipos[ci + 2]]
    for (let i = 0; i < this.n; i++) {
      const b = this.wb[i], P = [X[b * 3], X[b * 3 + 1], X[b * 3 + 2]], st = i < 2 && this.tj.length ? d.qpos[this.tj[i]] : 0, a = f0.yaw + st, fx = cos(a), fy = sin(a), r = [P[0] - X[3], P[1] - X[4]], vx = v[0] - f0.w * r[1], vy = v[1] + f0.w * r[0], w = this.spin(i), R = min(C.R, max(C.R * .9, P[2])), vl = vx * fx + vy * fy, vs = -vx * fy + vy * fx, sx = vl - w * R, sy = vs, sp = hypot(sx, sy), g = this.grip(i), mu = grip(g, sp / max(2, hypot(vx, vy), abs(w * R))), z = this.z[i], n = this.load[i] = N[i]
      let u = 1, near, zx, zy; const a_ = 1.17 / C.patch * abs(w * R) * mu / (S0 * max(sp, 1e-9)); /* where the bristles settle: they bend until as many leave the road as slide */ if (a_ > 1e4) u = 1 / a_; else for (let j = 0; j < 7; j++) u -= (u ** 4 + a_ * u - 1) / (4 * u ** 3 + a_); u = max(1e-7, min(1, u)); const zs = u * mu / S0, go = 1 - exp(-dt * sp / zs); near = sp > 1e-9 ? 1 / sp : 0; zx = z[0] + (zs * sx * near - z[0]) * go; zy = z[1] + (zs * sy * near - z[1]) * go; if (!near) { zx = z[0]; zy = z[1] } const dx = (zx - z[0]) / dt, dy = (zy - z[1]) / dt; z[0] = zx; z[1] = zy; let Fx = -n * (S0 * zx + S1 * dx + S2 * sx), Fy = -n * (S0 * zy + S1 * dy + S2 * sy); const big = hypot(Fx, Fy), cap = n * g.hold; if (big > cap) { Fx *= cap / big; Fy *= cap / big } if (n <= 0) { z[0] = z[1] = 0; Fx = Fy = 0 }
      this.force[i] = [Fx, Fy]; this.slip[i] = (w * R - vl) / max(abs(vl), abs(w * R), .6); this.skid[i] = n > 0 ? min(1, sp / 3) * (big > cap * .9 ? 1 : .25) : 0
      const W = [Fx * fx - Fy * fy, Fx * fy + Fy * fx, 0]; x[b * 6] = W[0]; x[b * 6 + 1] = W[1]; /* the force acts where the rubber touches, one radius below the axle */ const arm = -P[2]; x[b * 6 + 3] = -arm * W[1]; x[b * 6 + 4] = arm * W[0]; q[this.va[i]] += -g.roll * n * R * tanh(w * 3)
    } void co
    const V = f0.vx + this.s.wind, D = .5 * AIR * C.CdA * V * abs(V), side = .5 * AIR * C.CdA * 2.2 * f0.vy * abs(f0.vy); this.drag = D; x[6] -= D * f0.f[0] + side * f0.l[0]; x[7] -= D * f0.f[1] + side * f0.l[1]; x[8] -= .5 * AIR * C.lift * V * V
  }
  step(settle) {
    const { mj, m, d, C, dt } = this; if (this.k % 10 == 0 && !settle) this.orders(); else if (settle) this.aim = 0; const brake = settle ? this.at.map(() => 800) : this.motors(); this.steer += max(-dt * 1.1, min(dt * 1.1, (this.aim || 0) - this.steer)); if (C.steer) { const t = this.steer, L = C.base, W = C.track, c = Math.tan(t); d.ctrl[0] = atan2(L * c, L - W / 2 * c); d.ctrl[1] = atan2(L * c, L + W / 2 * c) }
    this.tyres(); for (let i = 0; i < this.n; i++) { d.qfrc_applied[this.va[i]] += this.T[i] * !settle; m.dof_frictionloss[this.va[i]] = .0001 + brake[i] } mj.mj_step(m, d); this.k++; const F = this.frame; this.far += F.vx * dt; this.turns += this.spin(this.C.drive[0]) * dt / (2 * PI); this.power += (this.elec - this.power) * .01 || 0; this.energy += (this.elec || 0) * dt; if (d.xmat[17] < .3) this.state = 'over'; return Number.isFinite(d.qpos[0])
  }
  // ---- things to try
  start(name, o) { const J = JOBS[name]; this.job = J ? Object.assign(J(this, o || {}), { name, at: this.t }) : null; this.log = {}; return this.job }
  dispose() { this.d?.delete(); this.m?.delete() }
}

const steerTo = (D, F, x, y) => { const d = D.d.qpos, a = atan2(y - d[1], x - d[0]) - F.yaw, L = hypot(x - d[0], y - d[1]); return Math.atan(2 * D.C.base * sin(atan2(sin(a), cos(a))) / L) }
export const cone = (i, gap) => [20 + i * gap, 0]
export const JOBS = {
  sprint: D => { let st = 0, x0, t0; const to = D.C.six ? .6 : 100 / 3.6; return { says: D.C.six ? 'Up to speed and stop' : '0 to 100 and stop', run(D, F) { const L = D.log; this.steer = steerTo(D, F, D.d.qpos[0] + 20, 0); D.want.speed = st ? 0 : D.C.six ? .66 : 60; if (!st) { this.pedal = D.C.six ? undefined : 1; if (F.vx >= to * (D.C.six ? .98 : 1)) { st = 1; L.up = D.t - this.at; x0 = D.far; t0 = D.t } } else if (st == 1) { this.pedal = D.C.six ? undefined : -1; if (F.vx < (D.C.six ? .02 : .15)) { st = 2; L.stop = D.far - x0; L.down = D.t - t0; this.pedal = undefined; D.want.speed = 0; this.done = true } } else this.pedal = undefined } } },
  slalom: (D, { speed = D.C.six ? .55 : 14, gap = D.C.six ? 1.4 : 18 } = {}) => ({ says: 'Slalom', gap, speed, run(D, F) { const x = D.d.qpos[0], n = 7, s = D.C.six ? .12 : 1, A = D.C.six ? .45 : 2.1, ahead = D.C.six ? .5 : 3 + .42 * abs(F.vx), X = x + ahead, u = (X - 20 * s * (D.C.six ? .8 : 1)) / gap, on = u > -.5 && u < n - .5, y = on ? A * sin(PI * (u + .5)) * min(1, (u + .5) * 1.5, (n - .5 - u) * 1.5) : 0; this.steer = D.C.six ? max(-1, min(1, 1.8 * (atan2(y - D.d.qpos[1], ahead) - F.yaw))) : steerTo(D, F, X, y); D.want.speed = u > n + 1 ? 0 : speed; if (u > n + 1 && abs(F.vx) < .1) this.done = true } }),
  circle: (D, { r = D.C.six ? 1.2 : 20 } = {}) => ({ says: 'Round and round, faster and faster', r, run(D, F) { const q = D.d.qpos, a = atan2(q[1] - r, q[0]), e = hypot(q[0], q[1] - r) - r, v = max(.2, F.vx), la = D.C.six ? .3 : 2 + .3 * v, b = a + la / r, X = r * cos(b), Y = r + r * sin(b); this.steer = D.C.six ? max(-1, min(1, v / r / 1.1 + .9 * e + .9 * sin(F.yaw - a - PI / 2) * -1)) : steerTo(D, F, X, Y); D.want.speed = min(D.C.top, (D.C.six ? .2 : 4) + (D.t - this.at) * (D.C.six ? .03 : .55)); const g = v * v / r / G; if (abs(e) < (D.C.six ? .2 : 1.2)) D.log.g = max(D.log.g || 0, g), D.log.v = max(D.log.v || 0, v); else if (D.t - this.at > 6 && abs(e) > (D.C.six ? .5 : 3)) { this.done = true; D.want.speed = 0; this.run = (D, F) => { this.steer = 0; D.want.speed = 0 } } } }),
  swerve: (D, { speed = 20 } = {}) => ({ says: 'Round an obstacle', speed, run(D, F) { const x = D.d.qpos[0], X = x + 2.5 + .36 * F.vx, y = X < 62 ? 0 : X < 74 ? 3.2 : X < 92 ? 3.2 : 0; this.steer = steerTo(D, F, X, y); D.want.speed = x < 60 ? speed : x > 120 ? 0 : speed; this.pedal = x > 60 && x < 120 ? 0 : undefined; if (x > 120 && abs(F.vx) < .2) this.done = true } }),
  crossing
}

/** Somebody crosses in front of it. speed in m/s; steps: m between the front of the vehicle and the crossing when the person steps out; notices: s until the vehicle reacts.
 *  The person is a foam figure on a rail, as in the tests for emergency brakes. */
function crossing(D, { speed = D.C.six ? .6 : 50 / 3.6, steps = D.C.six ? 1 : 25, notices = .3 } = {}) {
  const small = D.C.six, [length, width] = D.C.box, hold = ROADS[D.s.road].hold
  const half = small ? .5 : 1.5, side = width / 2 + (small ? .5 : 1.3), margin = small ? .15 : 1          // m: half the crossing, where the person waits (close to the lane, as behind a parked car), and where the vehicle wants to stop
  const at = small ? 3.5 : 35 + speed ** 2 / (.7 * hold * G) + steps                       // room to get up to speed first
  const walks = 1.4, gentle = small ? .5 : min(3, .6 * hold * G)
  const job = {
    says: 'Somebody crosses', at: 0, x: at, half, side, speed, steps, notices, person: { y: -side, walking: false, down: 0 }, state: 'coming',
    get gap() { return at - half - D.d.qpos[0] - length / 2 },
    run(D, F) {
      const { person, gap } = this, log = D.log, still = abs(F.vx) < (small ? .02 : .1)
      this.steer = small ? max(-1, min(1, -1.5 * (D.d.qpos[1] + F.yaw))) : steerTo(D, F, D.d.qpos[0] + 20, 0)
      if (!person.walking && !person.down && this.state == 'coming' && gap <= steps) { person.walking = true; this.out = D.t; log.from = F.vx }
      if (person.walking) person.y += walks * .01
      const inside = person.walking && person.y < width / 2 + (small ? .3 : .8)             // in its way, or about to be
      const sees = person.walking && D.t - this.out >= notices
      this.pedal = undefined
      D.want.speed = speed
      if (sees && inside && this.state != 'hit') {
        this.state = 'braking'
        const room = gap - margin, needs = F.vx ** 2 / 2 / max(.01, room)
        D.want.speed = room <= 0 ? 0 : min(speed, sqrt(2 * gentle * room))
        if (needs > gentle * 1.15) this.hard = true                                           // gentle braking is no longer enough: everything it has, until it stands
        if (this.hard) D.want.speed = 0
        if (this.hard && !small && F.vx > .15) this.pedal = -1
        if (room < (small ? .05 : .6)) D.want.speed = 0
        log.slowest = min(log.slowest ?? F.vx, F.vx)
        if (still) { log.left ??= gap; this.state = 'waiting' }
      } else if (this.state == 'braking' || this.state == 'waiting') { this.state = 'going on'; this.hard = false }
      const reach = gap + half < .2 && gap + half > -length - .2                              // the person walks along the middle of the crossing
      if (reach && !person.down && abs(person.y - D.d.qpos[1]) < width / 2 + .2 && F.vx > .05) { log.hit = F.vx; person.down = .01; person.walking = false; this.state = 'hit' }
      if (this.state == 'hit') { D.want.speed = 0; if (!small) this.pedal = F.vx > .15 ? -1 : undefined; person.down = min(1, person.down + .03); if (still) this.done = true }
      if (person.y > side) person.walking = false
      if (gap < -length - 2 * half - (small ? .3 : 4)) { D.want.speed = 0; if (still) this.done = true }
    }
  }
  return job
}
