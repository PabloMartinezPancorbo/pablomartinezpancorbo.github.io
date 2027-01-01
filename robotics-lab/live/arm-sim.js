// A UR5e on a table, in the same MuJoCo as the walkers. No drawing here: the page and the tests both use it.
// The robot's masses, joints, motors and their limits come from MuJoCo Menagerie, unchanged. The suction cup, the boxes and the hand are ours.
const { PI, abs, max, min, hypot, sqrt, sign } = Math
export const HOME = [-PI, -1.9, 1.9, -PI / 2, -PI / 2, 0]
export const BOX = .09, TABLE = { x: [-.25, .85], y: [-.62, .62] }, FLOOR = -.78
export const LIMITS = [150, 150, 150, 28, 28, 28]
export const CUP = { pull: 120, rub: .5 } // N and friction. Assumed: a 60 mm pad at about half an atmosphere. It holds sideways by friction, so pulling on it also makes it slip sooner
export const SPOTS = [[.42, .3], [.56, .3], [.49, .44]], GOAL = [.5, -.28]
const TOP_SPEED = PI // rad/s, the published limit of every joint
const KP = [2000, 2000, 2000, 500, 500, 500], KD = [400, 400, 400, 100, 100, 100]
const WRIST = [0, 1, 0, 0] // the cup looks straight down

const cup = `<body name="cup" pos="0 .1 0" quat="-1 1 0 0"><geom type="cylinder" size=".011 .03" pos="0 0 .03" mass=".12"/><geom name="pad" type="cylinder" size=".03 .007" pos="0 0 .065" mass=".05" solref=".008 1"/><site name="tip" pos="0 0 .072"/></body>`
const scene = (R, { kg, hand }, full) => `<mujoco model="ur5e cell"><compiler angle="radian" autolimits="true"/><option timestep=".002" integrator="implicitfast" cone="elliptic" impratio="5"/>${R.defaults}
<worldbody>${full ? `<geom name="floor" type="plane" size="6 6 .1" pos="0 0 ${FLOOR}"/><geom name="table" type="box" size="${(TABLE.x[1] - TABLE.x[0]) / 2} ${(TABLE.y[1] - TABLE.y[0]) / 2} .02" pos="${(TABLE.x[1] + TABLE.x[0]) / 2} 0 -.021"/>` : ''}
${R.body.replace(/<site name="attachment_site"[^>]*>/, x => x + cup)}
${full ? SPOTS.map(([x, y], i) => `<body name="box${i}" pos="${x} ${y} ${BOX / 2}"><freejoint/><geom name="box${i}" type="box" size="${BOX / 2} ${BOX / 2} ${BOX / 2}" mass="${kg}" friction=".6 .01 .001" solref=".008 1"/></body>`).join('') : ''}
${full && hand ? `<body name="hand" pos="${hand.x} ${hand.y} ${hand.z}"><joint name="hx" type="slide" axis="1 0 0" stiffness="220" damping="30"/><joint name="hy" type="slide" axis="0 1 0" stiffness="220" damping="30"/><joint name="hz" type="slide" axis="0 0 1" stiffness="220" damping="30"/><geom name="palm" type="capsule" fromto="-.04 0 0 .05 0 0" size=".035" mass=".45" solref="-75000 -250" priority="2" friction=".6 .01 .001"/><geom name="forearm" type="capsule" fromto=".1 0 .01 .42 0 .07" size=".04" mass="1.5" solref="-40000 -250" priority="2" friction=".6 .01 .001"/></body>` : ''}</worldbody>
${full ? `<equality>${SPOTS.map((_, i) => `<weld name="grip${i}" body1="cup" body2="box${i}" active="false" solref=".006 1"/>`).join('')}</equality>` : ''}${R.actuators}</mujoco>`

const turn = (q, v) => { const [w, x, y, z] = q, [a, b, c] = v, t = [2 * (y * c - z * b), 2 * (z * a - x * c), 2 * (x * b - y * a)]; return [a + w * t[0] + y * t[2] - z * t[1], b + w * t[1] + z * t[0] - x * t[2], c + w * t[2] + x * t[1] - y * t[0]] }
const mul = (p, q) => [p[0] * q[0] - p[1] * q[1] - p[2] * q[2] - p[3] * q[3], p[0] * q[1] + p[1] * q[0] + p[2] * q[3] - p[3] * q[2], p[0] * q[2] - p[1] * q[3] + p[2] * q[0] + p[3] * q[1], p[0] * q[3] + p[1] * q[2] - p[2] * q[1] + p[3] * q[0]]
const conj = q => [q[0], -q[1], -q[2], -q[3]]
function solve(A, b) { // small dense system, with pivoting
  const n = b.length, M = A.map((r, i) => [...r, b[i]])
  for (let i = 0; i < n; i++) { let p = i; for (let j = i + 1; j < n; j++) if (abs(M[j][i]) > abs(M[p][i])) p = j;[M[i], M[p]] = [M[p], M[i]]; for (let j = i + 1; j < n; j++) { const f = M[j][i] / M[i][i]; for (let k = i; k <= n; k++) M[j][k] -= f * M[i][k] } }
  const x = Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let k = i + 1; k < n; k++) s -= M[i][k] * x[k]; x[i] = s / M[i][i] } return x
}

export class ArmCell {
  constructor(mj, robot) { this.mj = mj; this.R = robot; this.a = mj.MjModel.from_xml_string(scene(robot, { kg: 1 }, false)); this.e = new mj.MjData(this.a); this.ek = new mj.MjData(this.a); const B = this.a; this.site = 1; this.tipbody = B.nbody - 1; this.Jp = new mj.DoubleBuffer(3 * B.nv); this.Jr = new mj.DoubleBuffer(3 * B.nv); this.out = new mj.DoubleBuffer(B.nv) }
  // kg: what each box weighs. told: does the robot know it? speed: share of the top joint speed. stop: protective stop above this force in newtons (0 is off). hand: a person's hand in the way
  reset(o = {}) {
    const s = this.s = { kg: 1, told: true, speed: .5, stop: 150, hand: null, ...o }, { mj } = this; this.d?.delete(); this.m?.delete(); this.m = mj.MjModel.from_xml_string(scene(this.R, s, true)); this.d = new mj.MjData(this.m); this.d.qpos.set(HOME)
    this.dt = .002; this.k = 0; this.q = [...HOME]; this.v = Array(6).fill(0); this.acc = Array(6).fill(0); this.plan = []; this.move = null; this.held = -1; this.state = 'ready'; this.energy = 0; this.power = 0; this.tau = Array(6).fill(0); this.peak = Array(6).fill(0); this.force = 0; this.sum = [0, 0, 0]; this.F = [0, 0, 0]; this.touch = { now: 0, peak: 0, first: null, past: [] }; this.hits = []; this.dropped = 0; this.stops = 0; this.why = ''; this.done = 0; this.nb = this.m.nbody
    const n = this.names = {}; ['floor', 'table', 'pad', 'palm', 'forearm'].forEach(k => n[k] = mj.mj_name2id(this.m, 5, k)); this.boxbody = SPOTS.map((_, i) => mj.mj_name2id(this.m, 1, 'box' + i)); this.handbody = s.hand ? mj.mj_name2id(this.m, 1, 'hand') : -1; this.cup = mj.mj_name2id(this.m, 1, 'cup'); this.d.ctrl.set(HOME); mj.mj_forward(this.m, this.d); this.base = this.tip(); return this
  }
  get t() { return this.k * this.dt }
  tip() { const X = this.d.xpos, Q = this.d.xquat, b = this.cup, t = turn(Q.subarray(b * 4, b * 4 + 4), [0, 0, .072]); return [0, 1, 2].map(i => X[b * 3 + i] + t[i]) }
  box(i) { const b = this.boxbody[i] * 3, X = this.d.xpos; return [X[b], X[b + 1], X[b + 2]] }

  // ---- thinking: where must the joints be so that the cup is there, looking down?
  jac(d) { const { mj, a } = this; mj.mj_jacSite(a, d, this.Jp, this.Jr, this.site); return [this.Jp.GetView().slice(), this.Jr.GetView().slice()] }
  reach(p, from = this.q) {
    const { mj, a, ek: d } = this, q = [...from]; let err = 9
    for (let n = 0; n < 120; n++) {
      d.qpos.set(q); mj.mj_kinematics(a, d); mj.mj_comPos(a, d); const S = d.site_xpos, M = d.site_xmat, o = this.site * 3, h = o * 3, z = [M[h + 2], M[h + 5], M[h + 8]], x = [M[h], M[h + 3], M[h + 6]], E = [p[0] - S[o], p[1] - S[o + 1], p[2] - S[o + 2]]
      // turn error: the cup's axis down, and its side along the table
      const X = (u, w) => [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], r1 = X(z, [0, 0, -1]), r2 = X(x, [sign(x[0]) || 1, 0, 0]); for (let i = 0; i < 3; i++) E.push(r1[i] + (i == 2 ? r2[2] : 0)); err = hypot(...E); if (err < 1e-5) break
      const [P, R] = this.jac(d), J = [0, 1, 2].map(r => Array.from(P.subarray(r * 6, r * 6 + 6))).concat([0, 1, 2].map(r => Array.from(R.subarray(r * 6, r * 6 + 6)))), A = J.map((r, i) => J.map((c, j) => r.reduce((t, v, k) => t + v * c[k], 0) + (i == j ? 1e-4 : 0))), y = solve(A, E.map(v => max(-.15, min(.15, v)))); for (let i = 0; i < 6; i++) q[i] += J.reduce((t, r, k) => t + r[i] * y[k], 0)
    }
    return err < 2e-3 && q.every((v, i) => abs(v) < (i == 2 ? PI : 2 * PI)) ? q : null
  }
  // ---- work
  within(x, y) { return x > TABLE.x[0] + .05 && x < TABLE.x[1] - .04 && abs(y) < TABLE.y[1] - .05 && hypot(x, y) > .24 && hypot(x, y) < .74 }
  go(...way) { this.plan.push(...way); if (this.state == 'ready') this.state = 'moving' }
  clear() { this.plan = []; }
  pick(i) { const [x, y, z] = this.box(i), t = z + BOX / 2; this.go({ p: [x, y, t + .13] }, { p: [x, y, t - .001], slow: .35, grip: i }, { p: [x, y, t + .15], slow: .6 }) }
  put(x, y, z = this.ground(x, y)) { const t = z + BOX + .002; this.go({ p: [x, y, t + .15] }, { p: [x, y, t], slow: .35, free: true }, { p: [x, y, t + .14], slow: .8 }) }
  ground(x, y) { let z = 0; for (let i = 0; i < 3; i++) if (i != this.held) { const b = this.box(i); if (abs(b[0] - x) < BOX * .9 && abs(b[1] - y) < BOX * .9) z = max(z, b[2] + BOX / 2) } return z }
  stack() { [0, 1, 2].forEach(i => { this.go({ call: () => { const [x, y, z] = this.box(i), t = z + BOX / 2; return [{ p: [x, y, t + .13] }, { p: [x, y, t - .001], slow: .35, grip: i }, { p: [x, y, t + .17 + i * .03], slow: .6 }] } }, { call: () => { const t = i * BOX + BOX + .002; return [{ p: [...GOAL, t + .1] }, { p: [...GOAL, t], slow: .35, free: true }, { p: [...GOAL, t + .1], slow: .8, count: true }] } }) }) }
  resume() { if (this.state != 'stopped') return; this.q = Array.from(this.d.qpos.subarray(0, 6)); this.v = Array(6).fill(0); this.sum = [0, 0, 0]; this.grace = this.t + .3; this.state = this.plan.length ? 'moving' : 'ready'; this.move = null }
  halt(why) { // stops as hard as the real one is allowed to and then holds on
    this.stops++; this.why = why; this.state = 'stopped'; this.plan = this.move ? [this.move.w, ...this.plan] : this.plan; this.move = null; this.brake = { t: this.t, q: [...this.q], v: [...this.v], T: max(.05, ...this.v.map(v => abs(v) / 25)) }
  }
  next() {
    while (this.plan.length) {
      const w = this.plan.shift(); if (w.call) { this.plan.unshift(...w.call()); continue } const to = this.reach(w.p); if (!to) { this.why = 'out of reach'; this.plan = []; break }
      const k = max(.05, this.s.speed) * (w.slow || 1), D = to.map((v, i) => v - this.q[i]), top = TOP_SPEED * k, push = 14 * k * this.s.speed ** .5; const T = max(.12, ...D.map(d => max(1.875 * abs(d) / top, sqrt(5.774 * abs(d) / push)))); this.move = { w, from: [...this.q], D, T, t: this.t }; return
    }
    this.move = null; this.state = 'ready'
  }
  arrive(w) {
    if (w.grip != null) { const p = this.tip(), b = this.box(w.grip), gap = p[2] - b[2] - BOX / 2; if (abs(gap) < .008 && hypot(p[0] - b[0], p[1] - b[1]) < .03) this.hold(w.grip); else { this.why = 'missed the box'; this.plan = [] } }
    if (w.free) this.release(); if (w.count) this.done++
  }
  hold(i) { const { d, m } = this, a = this.cup, b = this.boxbody[i], P = d.xpos, Q = d.xquat, qa = Q.slice(a * 4, a * 4 + 4), qb = Q.slice(b * 4, b * 4 + 4), r = turn(conj(qa), [0, 1, 2].map(k => P[b * 3 + k] - P[a * 3 + k])), q = mul(conj(qa), qb), E = m.eq_data, n = E.length / m.neq, o = i * n; E[o] = E[o + 1] = E[o + 2] = 0; for (let k = 0; k < 3; k++) E[o + 3 + k] = r[k]; for (let k = 0; k < 4; k++) E[o + 6 + k] = q[k]; d.eq_active[i] = 1; m.geom_contype[this.names.pad] = m.geom_conaffinity[this.names.pad] = 0 /* joined now: the pad must not also push */; this.held = i; this.over = 0; this.since = this.t }
  release(lost) { if (this.held < 0) return; this.d.eq_active[this.held] = 0; this.m.geom_contype[this.names.pad] = this.m.geom_conaffinity[this.names.pad] = 1; this.held = -1; if (lost) { this.dropped++; this.why = 'the cup lost its grip'; this.plan = [] } }
  shove(body, dir, Ns) { const a = this.k, n = 50; this.hits.push({ a, b: a + n, body, f: dir.map(v => v * Ns / (n * this.dt)) }) }

  // ---- one step of physics, 500 times a second, which is also how often the real controller runs
  step() {
    const { mj, m, d, a, e, s } = this, t = this.t
    if (this.state == 'moving' && !this.move) this.next()
    if (this.move) { const { from, D, T, t: t0, w } = this.move, u = min(1, (t - t0) / T), f = u ** 3 * (10 - 15 * u + 6 * u * u), g = 30 * u * u * (1 - u) ** 2 / T, h = 60 * u * (1 - u) * (1 - 2 * u) / (T * T); for (let i = 0; i < 6; i++) { this.q[i] = from[i] + D[i] * f; this.v[i] = D[i] * g; this.acc[i] = D[i] * h } if (u >= 1 && (t - t0 > T + .06)) { this.move = null; this.arrive(w); if (this.state == 'moving' && !this.plan.length) this.state = 'ready' } }
    else if (this.state == 'stopped' && this.brake) { const { q, v, T, t: t0 } = this.brake, u = min(1, (t - t0) / T); for (let i = 0; i < 6; i++) { this.q[i] = q[i] + v[i] * T * (u - u * u / 2); this.v[i] = v[i] * (1 - u); this.acc[i] = u < 1 ? -v[i] / T : 0 } }
    else for (let i = 0; i < 6; i++) this.v[i] = this.acc[i] = 0
    // what its own model says the motors will need: weight, inertia, and the load it was told about
    e.qpos.set(this.q); e.qvel.set(this.v); e.qacc.set(this.acc); mj.mj_kinematics(a, e); mj.mj_comPos(a, e); mj.mj_crb?.(a, e); mj.mj_comVel(a, e); mj.mj_rne(a, e, 1, this.out); const need = Array.from(this.out.GetView()), [J] = this.jac(e); for (let i = 0; i < 6; i++) need[i] += .1 * this.acc[i]
    if (this.held >= 0 && s.told) { const f = [0, 1, 2].map(r => s.kg * (this.acc.reduce((q, v, i) => q + J[r * 6 + i] * v, 0) + (r == 2 ? 9.81 : 0))); for (let i = 0; i < 6; i++) need[i] += J[i] * f[0] + J[6 + i] * f[1] + J[12 + i] * f[2] }
    const u = d.ctrl; for (let i = 0; i < 6; i++) u[i] = this.q[i] + (KD[i] * this.v[i] + need[i]) / KP[i]
    const x = d.xfrc_applied; x.fill(0); this.hits = this.hits.filter(h => h.b > this.k); for (const h of this.hits) for (let i = 0; i < 3; i++) x[h.body * 6 + i] += h.f[i]
    mj.mj_step(m, d); this.k++; const A = d.actuator_force, V = d.qvel; let p = 0; for (let i = 0; i < 6; i++) { const f = A[i]; this.tau[i] = f; this.peak[i] = max(this.peak[i], abs(f)); if (f * V[i] > 0) p += f * V[i] } this.energy += p * this.dt; this.power += (p - this.power) * .01
    // the difference between what the motors do and what the model expected is somebody pushing, or a wrong weight
    const r = this.tau.map((f, i) => f - need[i]), G = [0, 1, 2].map(i => [0, 1, 2].map(j => { let v = i == j ? .004 : 0; for (let k = 0; k < 6; k++) v += J[i * 6 + k] * J[j * 6 + k]; return v })), F = solve(G, [0, 1, 2].map(i => r.reduce((q, v, k) => q + J[i * 6 + k] * v, 0))), c = this.dt / .012; for (let i = 0; i < 3; i++) this.sum[i] += (F[i] - this.sum[i]) * c; this.F = this.sum; this.force = hypot(...this.sum)
    if (s.stop && this.force > s.stop && this.state != 'stopped' && t > (this.grace || 0)) this.halt('felt ' + Math.round(this.force) + ' N it did not expect')
    if (this.held >= 0) this.grip(); if (this.handbody >= 0) this.feel()
    if (!Number.isFinite(d.qpos[0])) { this.state = 'broken'; return false } return true
  }
  grip() { const { d, held } = this, T = d.efc_type, I = d.efc_id, E = d.efc_force; for (let i = 0; i < d.nefc; i++) if (T[i] == 0 && I[i] == held) { const pull = -E[i + 2], side = hypot(E[i], E[i + 1]); this.pull = pull; this.strain = max(0, pull / CUP.pull, side / max(1, CUP.rub * (CUP.pull - pull))); this.over = this.strain > 1 ? (this.over || 0) + 1 : 0; if (this.over > 5 && this.t - this.since > .05) this.release(true); return } }
  feel() { const { d, m, touch: w, handbody: h } = this; let f = 0; const C = d.contact; for (let i = 0; i < d.ncon; i++) { const k = C.get(i), a = m.geom_bodyid[k.geom1], b = m.geom_bodyid[k.geom2]; if ((a == h) != (b == h) && k.efc_address >= 0) f += d.efc_force[k.efc_address]; k.delete?.() } C.delete?.(); w.past.push(f); if (w.past.length > 5) w.past.shift(); w.now = w.past.reduce((a, b) => a + b) / 5; w.peak = max(w.peak, w.now); if (f > 1) w.first ??= this.t }
  get error() { const p = this.tip(); const { mj, a, ek } = this; ek.qpos.set(this.q); mj.mj_kinematics(a, ek); const S = ek.site_xpos, o = this.site * 3; return hypot(p[0] - S[o], p[1] - S[o + 1], p[2] - S[o + 2]) } // how far the cup is from where the robot thinks it should be
  get height() { let z = 0; for (let i = 0; i < 3; i++) { const b = this.box(i); if (hypot(b[0] - GOAL[0], b[1] - GOAL[1]) < .05) z = max(z, Math.round((b[2] + BOX / 2) / BOX)) } return z }
  dispose() { for (const o of [this.d, this.m, this.e, this.ek, this.a, this.Jp, this.Jr, this.out]) o?.delete() }
}
