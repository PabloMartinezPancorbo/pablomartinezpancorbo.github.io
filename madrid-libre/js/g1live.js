// The Unitree G1 with nothing recorded: MuJoCo, the physics engine of the research lab, runs in the browser, and the trained networks decide every fiftieth of a second how hard to pull each of the 29 joints.
// No drawing here, so that it can also be tried in Node (tools/g1_test.mjs).
const N = 33, HALF = 4, DEEP = 6, UP = 3, STEP = 2 * HALF / (N - 1), sm = x => (x = Math.max(0, Math.min(1, x)), x * x * x * (10 - 15 * x + 6 * x * x));
export const ENGINE = 'https://cdn.jsdelivr.net/npm/@mujoco/mujoco@4.2.0/mujoco.js';
class Mind { // a plain network of four layers: one byte a weight, one scale a row
  constructor(o, buf) { Object.assign(this, o); this.L = o.layers.map(([r, c, at]) => ({ r, c, s: new Float32Array(buf, at, r), b: new Float32Array(buf, at + r * 4, r), w: new Int8Array(buf, at + r * 8, r * c), y: new Float32Array(r) })) }
  run(x) { const m = this.mu, d = this.sd, n = x.length; let v = this.in ||= new Float32Array(n); for (let i = 0; i < n; i++) v[i] = Math.max(-100, Math.min(100, (x[i] - m[i]) / d[i])); this.L.forEach((l, k) => { const { r, c, s, b, w, y } = l, last = k == this.L.length - 1; for (let i = 0, p = 0; i < r; i++) { let a = 0; for (let j = 0; j < c; j++) a += w[p++] * v[j]; a = a * s[i] + b[i]; y[i] = last || a > 0 ? a : Math.exp(a) - 1 } v = y }); return v }
}
export class Live {
  constructor(mj, xml, meta, buf) { this.mj = mj; this.minds = {}; for (const k of ['walk', 'rise', 'liedown']) this.minds[k] = new Mind(meta[k], buf); this.m = mj.MjModel.from_xml_string ? mj.MjModel.from_xml_string(xml) : mj.MjModel.loadFromXML(xml); this.d = new mj.MjData(this.m); const m = this.m; m.actuator_ctrllimited.fill(0); this.cmd = [0, 0, 0]; this.want = [0, 0, 0]; this.push = [0, 0, 0, 0]; this.hf = m.hfield_data; this.ox = this.oz = 0; this.last = new Float32Array(29); this.act = new Float32Array(29); this.t = 0; this.acc = 0; this.cost = 0; this.torso = this.body('torso_link') }
  body(n) { const m = this.m; return this.mj.mj_name2id(m, 1, n) }
  // the ground under it: heights of the city, read again when it nears the edge. gh(x, z) in the city; the robot's x runs along yaw 0 (z of the city) and its y along x
  ground(gh, x, z) { this.gh = gh; this.gx = x; this.gz = z; this.base = gh(x, z); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const h = gh(x + -HALF + j * STEP, z - HALF + i * STEP) - this.base; this.hf[j * N + i] = (Math.max(-UP, Math.min(DEEP - UP, h)) + UP) / DEEP } }
  shift() { const q = this.d.qpos, x = q[1], z = q[0]; if (Math.abs(x) < HALF - 1.6 && Math.abs(z) < HALF - 1.6) return; const b = this.base; this.ground(this.gh, this.gx + x, this.gz + z); q[0] = q[1] = 0; q[2] += b - this.base }
  at() { const q = this.d.qpos; return [this.gx + q[1], this.base + q[2] - UP, this.gz + q[0]] }
  start(gh, x, z, yaw, pose) { const { m, d } = this; this.mj.mj_resetData(m, d); this.ground(gh, x, z); const q = d.qpos, W = this.minds.walk; q[0] = q[1] = 0; q[2] = UP + .79; q[3] = Math.cos(yaw / 2); q[4] = q[5] = 0; q[6] = Math.sin(yaw / 2); W.order.forEach((j, i) => q[7 + j] = pose ? pose[j] : W.q0[i]); this.mode = null; this.acc = this.t = this.cost = this.fell = this.ok = this.tries = this.fall = 0; this.push = [0, 0, 0, 0]; this.go('walk'); this.k = 0; this.cmd.fill(0); this.want.fill(0); this.mj.mj_forward(m, d) }
  go(k) { // hand the body over to another network. 'soft': nobody has it for a moment
    if (this.mode == k) return; this.mode = k; this.since = 0; this.hist = null; this.last.fill(0); const m = this.m, M = this.M = this.minds[k == 'soft' ? 'rise' : k], set = (j, p, d) => { m.actuator_gainprm[j * 10] = k == 'soft' ? 0 : p; m.actuator_biasprm[j * 10 + 1] = k == 'soft' ? 0 : -p; m.actuator_biasprm[j * 10 + 2] = k == 'soft' ? -4 : -d }
    for (let j = 0; j < 29; j++) { const i = M.order.indexOf(j); if (i >= 0) set(j, M.kp[i], M.kd[i]); else { set(j, M.rest.kp, M.rest.kd); this.d.ctrl[j] = 0 } } this.limits ||= m.actuator_ctrllimited.slice(); if (M.rest) m.actuator_ctrllimited.fill(0); else m.actuator_ctrllimited.set(this.limits); /* it was trained to aim past the end of a joint to pull harder; the force stays limited */ this.low = 9; this.ok = 0
  }
  tick() { // one decision: what it feels goes in, 29 targets come out
    const { d, M, m } = this, q = d.qpos, v = d.qvel, [w, x, y, z] = [q[3], q[4], q[5], q[6]], R = [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)], C = d.ctrl; this.upright = R[8]; this.prone = -R[6]; this.since += .02; const h = q[2] - UP - (this.gh(this.gx + q[1], this.gz + q[0]) - this.base); this.h = h;
    for (let i = 0; i < 3; i++) this.cmd[i] += Math.max(-.03, Math.min(.03, this.want[i] - this.cmd[i]));
    if (this.mode == 'soft') { if (this.since > .6) this.go('rise'); return this.kick() }
    {
      const o = [], rel = M.order.map((j, i) => q[7 + j] - M.q0[i]), vel = M.order.map(j => v[6 + j]); let a;
      if (this.mode == 'walk') { for (let i = 0; i < 3; i++) o.push(R[i] * v[0] + R[3 + i] * v[1] + R[6 + i] * v[2]); o.push(v[3], v[4], v[5], -R[6], -R[7], -R[8], ...this.cmd, ...rel, ...vel, ...this.last); a = M.run(o); for (let i = 0; i < 29; i++) { this.last[i] = a[i]; C[M.order[i]] = M.q0[i] + M.scale * a[i] } }
      else { const T = [[v[3], v[4], v[5]], [-R[6], -R[7], -R[8]], rel, vel, Array.from(this.last).slice(0, M.rest ? M.order.length : 29)]; this.hist = this.hist ? this.hist.map((h, i) => [...h.slice(1), T[i]]) : T.map(t => Array(M.history || 6).fill(t)); a = M.run(this.hist.flat(2)); if (M.rest) M.order.forEach((j, i) => { this.last[i] = a[i]; C[j] = M.q0[i] + M.scale[i] * a[i] }); else for (let i = 0; i < 29; i++) C[M.order[i]] = this.last[i] = M.q0[i] + M.scale * (i < 23 ? a[i] : 0) }
      // it has the body from the moment the fall cannot be stopped: it meets the ground with its arms and pushes itself up. Only an attempt that gets nowhere goes soft first
      if (this.mode == 'walk' && (this.upright < this.minds.rise.catches || h < .45)) { this.fell = 1; this.go('rise') } else if (this.mode == 'rise') { this.low = Math.min(this.low, h); const off = rel.reduce((a, v) => a + Math.abs(v), 0) / rel.length, up = this.upright > .96 && (h > .62 || off < .3) && Math.hypot(v[3], v[4], v[5]) < 1.5; this.ok = up ? this.ok + .02 : 0; if (this.ok > .4) { this.fell = 0; this.go('walk') } else if (this.since > 7 || this.since > 3 && h - this.low < .23) this.go('soft') } }
    this.kick()
  }
  kick() { const f = this.d.xfrc_applied, i = this.torso * 6, P = this.push; P[3] -= .02; for (let k = 0; k < 3; k++) f[i + k] = P[3] > 0 ? P[k] : 0
  }
  shove(fx, fy, s = .2) { this.push = [fx, fy, 0, s] } // newtons, in the axes of the city turned to the robot's: along z, along x
  step(dt) { // four steps of physics for every decision
    this.acc = Math.min(.08, this.acc + dt); const t0 = performance.now(); while (this.acc >= .005) { this.acc -= .005; if (!(this.t++ & 3)) { this.shift(); this.tick() } this.mj.mj_step(this.m, this.d) } this.cost += (performance.now() - t0 - this.cost) * .05
  }
  dispose() { this.d.delete(); this.m.delete() }
}
export async function wake(base = '') { const checked = async path => { const r = await fetch(base + path); if (!r.ok) throw new Error(path + ': ' + r.status); return r }; const [mj, xml, meta, buf] = await Promise.all([import(ENGINE).then(m => m.default()), checked('g1/live.xml').then(r => r.text()), checked('g1/minds.json').then(r => r.json()), checked('g1/minds.bin').then(r => r.arrayBuffer())]); return new Live(mj, xml, meta, buf) }
