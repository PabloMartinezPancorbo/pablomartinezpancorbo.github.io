// Six robot hands that hold things, copy a person and spin a pen, calculated live. Same rules as roblab/hand.py. No drawing here.
// Hands, joints and motor limits come from their makers' model files; grasps were worked out by the lab's own search.
import { chance } from './engine.js'
import { HAND_RULES, LET_GO } from './engine/rules.js'
const { PI, abs, max, min, hypot, sin, cos, acos, sqrt, round } = Math
export { LET_GO }
export const SLIP = HAND_RULES.hold.max_slip, G = 9.81
export const THINGS = { ball: 'Ball', can: 'Can', box: 'Box' }
const i16 = (b, s) => { const a = new Int16Array(Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer); return Float64Array.from(a, v => v / s) }
export const unpack = i16
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const n = hypot(...a) || 1; return a.map(v => v / n) }, axis = q => [1 - 2 * (q[2] ** 2 + q[3] ** 2), 2 * (q[1] * q[2] + q[0] * q[3]), 2 * (q[1] * q[3] - q[0] * q[2])]

export class HandRig {
  constructor(mj, H) { this.mj = mj; this.H = H }
  model(t) { // the hand's own file plus the thing
    const geo = { ball: `type="sphere" size="${t.size}"`, can: `type="cylinder" size="${t.size} .05"`, box: `type="box" size="${t.size} ${t.size} ${t.size}"`, pen: `type="cylinder" size=".008 ${t.half || .115}" quat=".70710678 0 .70710678 0"` }[t.shape], x = this.H.xml.replace(/<body name="the_thing"[^>]*>[\s\S]*?<\/body>/, `<body name="the_thing"><freejoint name="the_thing"/><geom name="the_thing" ${geo} mass="${t.mass}" friction="${t.grip} ${t.shape == 'pen' ? .0005 : .003} .0001" condim="4" priority="2" contype="32" conaffinity="32" solref=".006 1"/></body>`), m = this.mj.MjModel.from_xml_string(x), M = this.H.motors, g = m.actuator_gainprm, b = m.actuator_biasprm
    for (let i = 0; i < this.H.nu; i++) { g[i * 10] = M.gain[i]; for (let j = 0; j < 3; j++) b[i * 10 + j] = M.bias[i][j]; m.actuator_forcelimited[i] = M.limited[i]; m.actuator_forcerange[i * 2] = M.range[i][0] * (t.strength ?? 1); m.actuator_forcerange[i * 2 + 1] = M.range[i][1] * (t.strength ?? 1); if (t.strength != null && !M.limited[i]) { g[i * 10] *= t.strength; for (let j = 0; j < 3; j++) b[i * 10 + j] *= t.strength } } m.dof_armature.set(M.armature); m.dof_frictionloss.set(M.friction); m.dof_damping.set(M.damping); return m
  }
  reset(o = {}) {
    const s = this.s = { mode: 'hold', shape: 'can', size: .035, mass: .1, grip: .8, squeeze: .5, strength: 1, late: 0, noise: 1, turn: 0, plan: true, clip: 0, seed: 1, ...o }, { mj, H } = this; this.free(); const pen = s.mode == 'pen' ? H.pens[s.clip] : null, t = this.thing = pen ? { shape: 'pen', mass: .035, grip: .5, half: pen.half } : { shape: s.shape, size: s.size, mass: s.mass, grip: s.grip, strength: s.strength }
    const m = this.m = this.model(t), d = this.d = new mj.MjData(m); this.o = m.nq - 7; this.ov = m.nv - 6; this.b = m.nbody - 1; this.dt = .0025; m.opt.timestep = this.dt; this.every = 8; this.u = chance(s.seed); Object.assign(this, { k: 0, state: s.mode == 'hold' ? 'closing' : 'going', fell: null, slip: 0, off: 0, hits: [], queue: [], work: 0, squeezed: 0, thinking: null, turnedBy: 0, far: 0 })
    if (pen) { this.pen = { ...pen, Q: i16(pen.q, 8000), P: i16(pen.path, 30000), A: i16(pen.axis, 30000), nj: pen.adr.length }; this.up = pen.up; const p = this.pen; p.adr.forEach((a, i) => d.qpos[a] = p.Q[i]); d.qpos.set([...p.P.subarray(0, 3), ...pen.quat], this.o); this.mind = s.plan ? { N: 24, h: 12, K: 3, knots: new Float64Array(3 * p.nj), m: this.model(t), n: 0 } : null; if (this.mind) { const q = this.mind; q.m.opt.timestep = this.dt; q.d = new mj.MjData(q.m); q.W = Array.from({ length: q.h }, (_, i) => { const x = i / (q.h - 1) * 2, a = min(1, x | 0); return [a == 0 ? 1 - x : 0, a == 0 ? x : 2 - x, a == 0 ? 0 : x - 1].map(v => max(0, v)) }) } }
    else { const g = this.g = H.grasps[s.size <= .03 ? '0.025' : '0.035']; this.up = g.up; if (s.mode == 'hold') { d.qpos.set(g.start); d.qpos.set([...g.centre, ...g.quat], this.o); this.at0 = Array.from(d.qpos.subarray(this.o)) } else { this.C = i16(H.copy.u, 5000); this.fps = H.copy.fps; d.qpos.set([9, 9, 9, 1, 0, 0, 0], this.o) } }
    const a = abs(this.up[0]) < .9 ? [1, 0, 0] : [0, 1, 0]; this.side = unit(cross(this.up, a)); this.fwd = cross(this.side, this.up); this.gravity(); this.orders(true); while (this.queue.length) d.ctrl.set(this.clip(this.queue.shift()[1])); mj.mj_forward(m, d); return this
  }
  get t() { return this.k * this.dt }
  clip(u) { const m = this.m, l = m.actuator_ctrllimited, r = m.actuator_ctrlrange; return u.map((v, i) => l[i] ? max(r[i * 2], min(r[i * 2 + 1], v)) : v) }
  gravity() { const a = (this.s.mode == 'hold' ? this.turnedBy : 0) * PI / 180, g0 = this.up.map(v => -G * v), c = cross(this.side, g0), g = this.m.opt.gravity; for (let i = 0; i < 3; i++) g[i] = this.s.mode == 'copy' ? 0 : g0[i] * cos(a) + c[i] * sin(a) }
  orders(first) { // fifty times a second
    const { s, H } = this; let u
    if (s.mode == 'hold') { const q = this.g, f = min(1, this.t / (.7 * LET_GO)), to = q.close.map((v, i) => v + (s.squeeze - .5) * q.press[i]); u = q.open.map((v, i) => (1 - f) * v + f * to[i]) }
    else if (s.mode == 'copy') { const n = H.copy.n, i = max(0, Math.floor((this.t - s.late) * this.fps)) % n; u = Array.from(this.C.subarray(i * H.nu, (i + 1) * H.nu)) }
    else { const p = this.pen, k = min(p.n - 1, round(this.t / p.dt) + 1), w = this.mind ? this.mind.W[min(11, this.mind.n % 2)] : null; u = Array(H.nu).fill(0); p.act.forEach((a, j) => { let v = p.Q[k * p.nj + j]; if (w) for (let q = 0; q < 3; q++) v += w[q] * this.mind.knots[q * p.nj + j]; u[a] = max(p.lo[j] - .3, min(p.hi[j] + .3, v)) }); if (this.mind) this.mind.n++ }
    this.queue.push([this.k + (first ? 0 : round((s.mode == 'hold' ? s.late : 0) / this.dt)), u])
  }
  // Looking ahead: try small changes of the recorded movement in a world of its own, one try each call, then mix the best
  think() {
    const q = this.mind, p = this.pen, { mj, o } = this, n = p.nj; if (!this.thinking) { if (q.n) { const old = q.knots.slice(), at = x => { const a = min(1, x | 0), f = x - a; return j => old[a * n + j] * (1 - f) + old[(a + 1) * n + j] * f }; for (let k = 0; k < 3; k++) { const f = at(min(2, k + 2 * 2 / (q.h - 1))); for (let j = 0; j < n; j++) q.knots[k * n + j] = f(j) } } this.thinking = { i: 0, J: [], E: [], q0: this.d.qpos.slice(), v0: this.d.qvel.slice(), k: round(this.t / p.dt) }; q.m.opt.gravity.set(this.m.opt.gravity) }
    const T = this.thinking, d = q.d, scale = T.i == 0 ? 0 : [.1, .3, .45][T.i % 3], K = Float64Array.from(q.knots, v => T.i == 1 ? 0 : v + scale * this.u.n()); d.qpos.set(T.q0); d.qvel.set(T.v0); d.qacc_warmstart.fill(0); let J = 0, e = 0
    for (let h = 0; h < q.h; h++) { const k = min(p.n - 1, T.k + 1 + h), w = q.W[h]; p.act.forEach((a, j) => { d.ctrl[a] = max(p.lo[j] - .3, min(p.hi[j] + .3, p.Q[k * n + j] + w[0] * K[j] + w[1] * K[n + j] + w[2] * K[2 * n + j])) }); for (let i = 0; i < this.every; i++) mj.mj_step(q.m, d); const x = d.qpos, A = axis(x.subarray(o + 3, o + 7)); e = (hypot(x[o] - p.P[k * 3], x[o + 1] - p.P[k * 3 + 1], x[o + 2] - p.P[k * 3 + 2]) / .055) ** 2 + (1 - (A[0] * p.A[k * 3] + A[1] * p.A[k * 3 + 1] + A[2] * p.A[k * 3 + 2])) / .577; if (!Number.isFinite(e)) e = 1e3; J += e / q.h } J += .6 * e; T.J.push(J); T.E.push(K); if (++T.i < q.N) return false
    const b = T.J.map(v => v - min(...T.J)), md = [...b].sort((x, y) => x - y)[q.N >> 1], W = b.map(v => Math.exp(-v / (.1 * md + 1e-9))), sum = W.reduce((x, y) => x + y); q.knots.fill(0); T.E.forEach((E, i) => E.forEach((v, j) => q.knots[j] += W[i] / sum * v)); this.thinking = null; return true
  }
  shove(body, dir, Ns) { const n = 40; this.hits.push({ a: this.k, b: this.k + n, body, f: dir.map(v => v * Ns / (n * this.dt)) }) }
  step() {
    const { mj, m, d, s, o } = this; if (this.mind && this.state == 'going' && this.k % (this.every * 2) == 0 && this.ready != this.k) { if (!this.think()) return true; this.mind.n = 0; this.ready = this.k }
    if (this.k % this.every == 0) this.orders(); while (this.queue.length && this.queue[0][0] <= this.k) d.ctrl.set(this.clip(this.queue.shift()[1]))
    if (s.mode == 'hold') { const e = s.turn - this.turnedBy; if (e) { this.turnedBy += max(-90 * this.dt, min(90 * this.dt, e)); this.gravity() } if (this.t < LET_GO) { d.qpos.set(this.at0, o); d.qvel.fill(0, this.ov) } } else if (s.mode == 'copy') { d.qpos.set([9, 9, 9, 1, 0, 0, 0], o); d.qvel.fill(0, this.ov) }
    const x = d.xfrc_applied; x.fill(0); this.hits = this.hits.filter(h => this.k < h.b); for (const h of this.hits) for (let i = 0; i < 3; i++) x[h.body * 6 + i] += h.f[i]; mj.mj_step(m, d); this.k++; if (this.k % this.every) return true; const q = d.qpos; if (!Number.isFinite(q[0])) { this.state = 'broken'; return false }
    let p = 0; for (let i = 0; i < this.H.nu; i++) p += max(0, d.actuator_force[i] * d.actuator_velocity[i]); this.work += p * .02; let f = 0; const C = d.contact; for (let i = 0; i < d.ncon; i++) { const k = C.get(i); if ((m.geom_bodyid[k.geom1] == this.b) != (m.geom_bodyid[k.geom2] == this.b) && k.efc_address >= 0) f += d.efc_force[k.efc_address]; k.delete?.() } C.delete?.(); if (s.mode != 'hold' || this.t >= LET_GO) this.squeezed += (f - this.squeezed) * .2
    if (s.mode == 'hold' && this.t >= LET_GO + .1) { this.slip = hypot(q[o] - this.at0[0], q[o + 1] - this.at0[1], q[o + 2] - this.at0[2]); if (this.state == 'closing') this.state = 'holding'; if (this.slip > SLIP && this.fell == null) { this.fell = this.t; this.state = 'lost' } }
    if (s.mode == 'pen') { const p = this.pen, k = min(p.n - 1, round(this.t / p.dt)), A = axis(q.subarray(o + 3, o + 7)); this.off = hypot(q[o] - p.P[k * 3], q[o + 1] - p.P[k * 3 + 1], q[o + 2] - p.P[k * 3 + 2]); this.tilt = acos(max(-1, min(1, A[0] * p.A[k * 3] + A[1] * p.A[k * 3 + 1] + A[2] * p.A[k * 3 + 2]))) * 180 / PI; if (this.fell == null && (this.off > HAND_RULES.track.max_distance || this.tilt >= HAND_RULES.track.max_tilt)) { this.fell = this.t; this.state = 'lost' } if (this.fell == null && k >= p.n - 1) this.state = 'done' }
    return !(this.fell != null && this.t > this.fell + 1.5 || this.state == 'done')
  }
  use(i) { const l = this.H.limit[i]; return l ? abs(this.d.actuator_force[i]) / (l * (this.s.strength || 1)) : min(1, abs(this.d.actuator_force[i]) / 2) }
  free() { this.d?.delete(); this.m?.delete(); this.mind?.d?.delete(); this.mind?.m?.delete(); this.d = this.m = this.mind = this.pen = null }
  dispose() { this.free() }
}
