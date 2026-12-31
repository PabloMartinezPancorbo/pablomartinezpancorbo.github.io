// The Unitree G1: its real parts and 29 joints, and the movements recorded while trained policies drove it in the MuJoCo physics engine. Everything is fetched the first time a robot is wanted.
// Two frames meet here: the robot's own (x ahead, y to its left, z up) and the city's (z ahead at yaw 0, x to the left, y up).
import * as T from 'three';
import { matter } from './matter.js';
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), ease = x => (x = cl(x, 0, 1), x * x * (3 - 2 * x)), F = 36, Q = new T.Quaternion(), Q2 = new T.Quaternion(), V = new T.Vector3(), Z = new T.Vector3(0, 0, 1), UPR = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().set(0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1));
let kit = null, wait = null; const get = (f, k) => fetch('g1/' + f).then(r => { if (!r.ok) throw Error(f); return r[k]() });
export const ready = () => kit;
export const load = () => wait ||= Promise.all([get('body.json', 'json'), get('body.bin', 'arrayBuffer'), get('clips.json', 'json'), get('clips.bin', 'arrayBuffer')]).then(([body, bb, C, cb]) => {
  const M = { metal: matter(new T.MeshStandardMaterial({ color: '#b9bdc0', roughness: .42, metalness: .55 }), { k: 'cast', s: .3, n: .08, a: .08, r: .12 }), dark: new T.MeshStandardMaterial({ color: '#1b1d20', roughness: .5, metalness: .25 }), hand: new T.MeshStandardMaterial({ color: '#17181a', roughness: .82 }), logo: new T.MeshStandardMaterial({ color: '#e8eaec', roughness: .35 }), head: new T.MeshStandardMaterial({ color: '#0b0d10', roughness: .12, metalness: .3 }) }, G = [];
  for (const lod of [0, 1]) for (const m of Object.keys(M)) { // all the parts of one stuff in one mesh; each point hangs from one bone
    const L = body.flatMap((b, i) => b.parts.filter(p => p.m == m && p.l == lod).map(p => [i, p])); if (!L.length) continue; const n = L.reduce((a, [, p]) => a + p.n, 0), ni = L.reduce((a, [, p]) => a + p.i, 0), P = new Float32Array(n * 3), N = new Int8Array(n * 4), S = new Uint8Array(n * 4), W = new Uint8Array(n * 4), I = new Uint32Array(ni); let o = 0, q = 0; for (const [i, p] of L) { const a = new Uint16Array(bb, p.p, p.n * 4), x = new Uint16Array(bb, p.x, p.i); N.set(new Int8Array(bb, p.q, p.n * 4), o * 4); for (let k = 0; k < p.n; k++) { for (let c = 0; c < 3; c++) P[(o + k) * 3 + c] = p.lo[c] + a[k * 4 + c] * p.s[c]; S[(o + k) * 4] = i; W[(o + k) * 4] = 255 } for (let k = 0; k < p.i; k++) I[q + k] = x[k] + o; o += p.n; q += p.i }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 4, true)); g.setAttribute('skinIndex', new T.BufferAttribute(S, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(W, 4, true)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(new T.BufferAttribute(I, 1)); g.boundingSphere = new T.Sphere(new T.Vector3(), 3); G.push({ g, m: M[m], lod }) }
  const D = new Int16Array(cb), clips = {}; for (const c of C.clips) { c.d = D.subarray(c.at / 2, c.at / 2 + c.n * F); c.T = (c.n - 1) / c.f; c.ord = clips[c.id] = c } return kit = { body, G, clips, joints: C.joints, list: C.clips }
}).catch(e => { wait = null; throw e });
const SC = [2500, 2500, 2500, 32000, 32000, 32000, 32000];
function read(c, t, o) { // the pose of a recording at a moment
  const x = cl(t * c.f, 0, c.n - 1), i = Math.min(c.n - 2, x | 0), k = x - i, a = i * F, b = a + F, d = c.d; for (let j = 0; j < F; j++) o[j] = (d[a + j] + (d[b + j] - d[a + j]) * k) / (j < 7 ? SC[j] : 9000); return o
}
const blend = (a, b, k, o) => { let s = 0; for (let j = 3; j < 7; j++) s += a[j] * b[j]; s = s < 0 ? -1 : 1; for (let j = 0; j < F; j++) o[j] = a[j] + (b[j] * (j > 2 && j < 7 ? s : 1) - a[j]) * k; const l = Math.hypot(o[3], o[4], o[5], o[6]) || 1; for (let j = 3; j < 7; j++) o[j] /= l; return o };
const FWD = ['stand', 'walk3', 'walk', 'walk10', 'jog', 'sprint'], CRL = ['crawlidle', 'crawlslow', 'crawl', 'crawlfast'];
export class G1 {
  constructor() {
    this.g = new T.Group(); this.in = new T.Group(); this.in.quaternion.copy(UPR); this.g.add(this.in); this.B = kit.body.map(b => { const o = new T.Bone(); o.position.fromArray(b.pos); o.q0 = new T.Quaternion(b.quat[1], b.quat[2], b.quat[3], b.quat[0]); o.quaternion.copy(o.q0); if (b.joint) { o.ax = new T.Vector3(...b.axis); o.j = kit.joints.indexOf(b.joint); o.r = b.range } o.name = b.name; return o }); kit.body.forEach((b, i) => (b.parent < 0 ? this.in : this.B[b.parent]).add(this.B[i])); const sk = new T.Skeleton(this.B, this.B.map(() => new T.Matrix4()));
    this.M = kit.G.map(({ g, m, lod }) => { const o = new T.SkinnedMesh(g, m); o.bind(sk, new T.Matrix4()); o.castShadow = o.receiveShadow = true; o.lod = lod; o.visible = !lod; o.boundingSphere = new T.Sphere(new T.Vector3(0, .8, 0), 2.6); o.frustumCulled = false; this.g.add(o); return o });
    this.halo = new T.Mesh(new T.TorusGeometry(.046, .004, 6, 30).rotateY(Math.PI / 2), new T.MeshBasicMaterial({ color: '#6fd3ff', toneMapped: false })); this.halo.position.set(.06, 0, .437); this.halo.rotation.y = -.1; this.B.find(b => b.name == 'torso_link').add(this.halo);
    this.P = read(kit.clips.stand, 0, new Float32Array(F)); this.S = new Float32Array(F); this.A = new Float32Array(F); this.C = new Float32Array(F); this.k = 1; this.kT = .3; this.ph = 0; this.t = 0; this.low = 0; this.one = null; this.feet = [0, 0]; this.lift = 0; this.k_ = 'g1'; this.leg = ['left', 'right'].map(s => ['hip_pitch', 'knee', 'ankle_pitch'].map(n => kit.joints.indexOf(s + '_' + n)).concat(this.B.findIndex(b => b.name == s + '_ankle_roll_link'))); this.v = 0
  }
  get busy() { return !!this.one }
  get heading() { // which way the body faces, seen from the pose: along its chest line when it stands, along its back when it is on all fours
    const [w, x, y, z] = [this.P[3], this.P[4], this.P[5], this.P[6]], up = 1 - 2 * (x * x + y * y); return up > .5 ? Math.atan2(2 * (x * y + w * z), 1 - 2 * (y * y + z * z)) : Math.atan2(2 * (y * z - w * x), 2 * (x * z + w * y)) * 1 }
  rebase(o) { // carry what the pose has walked and turned over to the owner, so that the next movement starts from there
    const P = this.P, h = this.heading, S = Math.sin(o.yaw), C = Math.cos(o.yaw); o.x += P[0] * S + P[1] * C; o.z += P[0] * C - P[1] * S; o.yaw += h; P[0] = P[1] = 0; Q.set(P[4], P[5], P[6], P[3]).premultiply(Q2.setFromAxisAngle(Z, -h)); P[3] = Q.w; P[4] = Q.x; P[5] = Q.y; P[6] = Q.z; this.fade(.3)
  }
  fade(s) { this.S.set(this.P); this.k = 0; this.kT = s }
  play(id, o, end) { const c = kit.clips[id]; if (!c) return 0; this.rebase(o); if (c.on) this.k = 1; /* filmed in one go with the one before */ this.one = c; this.t = 0; this.end = end; this.own = o; if (c.loop) this.till = 6; return c.T }
  stop() { if (this.one) { this.rebase(this.own); this.one = null } }
  world() { const o = this.own, P = this.P, S = Math.sin(o.yaw), C = Math.cos(o.yaw); return [o.x + P[0] * S + P[1] * C, o.z + P[0] * C - P[1] * S] } // where the body really is during a movement that travels
  loco(L, v, dt) { let i = 0; const sp = L.map(n => kit.clips[n].v?.[0] || 0); while (i < L.length - 2 && v > sp[i + 1]) i++; const a = kit.clips[L[i]], b = kit.clips[L[i + 1]], k = cl((v - sp[i]) / (sp[i + 1] - sp[i]), 0, 1), idle = i == 0, per = (idle ? b.T : a.T + (b.T - a.T) * k) / Math.max(1, v / sp[L.length - 1]); this.ph = (this.ph + dt / per) % 1; this.t = (this.t + dt) % kit.clips[L[0]].T; read(a, idle ? this.t : this.ph * a.T, this.A); read(b, this.ph * b.T, this.C); return blend(this.A, this.C, ease(k), this.A) }
  // one picture: v metres a second ahead, w how fast it turns. In a movement of its own it keeps to the recording
  update(dt, v = 0, w = 0, gh) {
    let X; this.v = v; if (this.one) { const c = this.one; this.t += dt; X = read(c, c.loop ? this.t % c.T : this.t, this.A); if (c.loop && c.v) { X[0] += c.v[0] * this.t; X[1] += c.v[1] * this.t; if (Math.abs(c.w) > .3) { const h = c.w * this.t; Q.set(X[4], X[5], X[6], X[3]).premultiply(Q2.setFromAxisAngle(Z, h)); X[3] = Q.w; X[4] = Q.x; X[5] = Q.y; X[6] = Q.z } } }
    else if (this.low) X = Math.abs(w) > .35 && v < .15 ? read(kit.clips[w > 0 ? 'crawlturn' : 'crawlturnr'], (this.ph = (this.ph + dt / .6) % 1) * .6, this.A) : this.loco(CRL, v, dt); else X = Math.abs(w) > .35 && v < .15 ? read(kit.clips[w > 0 ? 'turnl' : 'turnr'], (this.ph = (this.ph + dt / .62) % 1) * kit.clips.turnl.T, this.A) : this.loco(FWD, v, dt);
    if (this.raise > 0) { if (this.one && /^climb/.test(this.one.id)) this.raise = 0; else { if ((this.rt -= dt) < 0) { this.rv += 9.8 * dt; this.raise = Math.max(0, this.raise - this.rv * dt) } X[2] += this.raise } }
    if (this.k < 1) { this.k = Math.min(1, this.k + dt / this.kT); blend(this.S, X, ease(this.k), this.P) } else this.P.set(X); this.pose(); if (gh && !this.low && !this.one) this.ground(gh, dt); else this.lift = 0
    if (this.one && this.t >= (this.one.loop ? this.till : this.one.T)) { const o = this.own, e = this.end; if (/^(getdown)$/.test(this.one.id)) this.low = 1; else if (!/^(liedown|knock[flr]?)$/.test(this.one.id)) this.low = /^crawl/.test(this.one.id) && this.one.id != 'crawlup' ? 1 : 0; this.flat = /^(liedown|knock[flr]?)$/.test(this.one.id); this.rebase(o); this.pose(); /* its owner moves to where it ended in this same picture */ this.one = null; this.end = null; e?.() }
  }
  pose() { const P = this.P; this.B[0].position.set(P[0], P[1], P[2]); this.B[0].quaternion.set(P[4], P[5], P[6], P[3]); for (const b of this.B) if (b.j >= 0) b.quaternion.copy(b.q0).multiply(Q.setFromAxisAngle(b.ax, P[7 + b.j])) }
  ground(gh, dt) { // on a slope or a stair each foot finds its own height, and the knees make up the difference
    this.g.updateMatrixWorld(true); const y = this.g.position.y, H = this.leg.map(l => { V.setFromMatrixPosition(this.B[l[3]].matrixWorld); return cl(gh(V.x, V.z) - y, -.4, .4) }), e = 1 - Math.exp(-dt * 16); H.forEach((h, i) => this.feet[i] += (h - this.feet[i]) * e); const lo = Math.min(...this.feet); this.lift += (lo - this.lift) * e; if (Math.max(...this.feet.map(Math.abs)) < .004) return; this.B[0].position.z += this.lift; this.leg.forEach((l, i) => { const d = this.feet[i] - this.lift; if (d < .004) return; const kn = this.P[7 + l[1]], a = .3, D = Math.sqrt(2 * a * a * (1 + Math.cos(kn))), n = Math.acos(cl((D - d) ** 2 / (2 * a * a) - 1, -1, 1)), k = n - kn; for (const [j, x] of [[l[0], -k / 2], [l[1], k], [l[2], -k / 2]]) { const b = this.B.find(b => b.j == j); b.quaternion.copy(b.q0).multiply(Q.setFromAxisAngle(b.ax, cl(this.P[7 + j] + x, ...b.r))) } })
  }
  far(d) { const l = d > 14 ? 1 : 0; for (const m of this.M) m.visible = m.lod == l; this.halo.visible = d < 60 }
  // the live robot hands over its state as it is
  mirror(L) { const q = L.d.qpos; for (let i = 0; i < F; i++) this.P[i] = q[i]; this.P[2] -= 3; this.g.position.set(L.gx, L.base, L.gz); this.g.rotation.set(0, 0, 0); this.pose() }
  // so that it can walk the pavements like everybody else
  animate(dt, v, pose) { if (pose && pose != this.was && !this.one) { const m = { wave: 'wave', hail: 'wave', talk: 'wave', dance: 'dance2', clap: 'clap' }[pose]; if (m) this.play(m, this.own_ || this.g_()) } this.was = pose; this.update(dt, v, 0) }
  dispose() { this.g.removeFromParent(); this.halo.geometry.dispose(); this.halo.material.dispose(); this.M[0].skeleton.dispose() }
}
