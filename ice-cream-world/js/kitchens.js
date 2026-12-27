// The three makers at work. EC2: a cook who does everything by hand. ECS: a line of four machines, one job each. Lambda: a robot that hands over what is already waiting in a rack.
import * as T from 'three';
import { Kit, rbox, cyl, scoop, swirl, canvas, tex, sign, PI } from './kit.js';
import { reach } from '../ml/people.js';
import { Arm } from '../ml/machines.js';
const V = (x, y, z) => new T.Vector3(x, y, z), sm = t => (t = Math.max(0, Math.min(1, t)), t * t * (3 - 2 * t)), W2 = -PI / 2, F = ['#ff8fab', '#fff0c9', '#8fdcc4', '#7a4a2f', '#ffd34f', '#c9b3ea'];
const path = (K, t) => { for (let i = 1; i < K.length; i++) if (t < K[i][0]) return K[i - 1][1].clone().lerp(K[i][1], sm((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K.at(-1)[1].clone() }; // a hand's way through its key points
const lump = (M, f, mat = 'cream') => { const k = new Kit(), g = new T.Group(); f(k); k.build(g, M); return g };
const cone = (M, h = .4) => lump(M, k => k.add(new T.ConeGeometry(h * .32, h, 22).rotateX(PI).translate(0, h / 2, 0), '#fff', 0, 0, 0, 'waffle')); // stands on its tip
const label = (s, t, x, y, z, w = 1.3, h = .36, o = {}) => { const m = sign(t, { w, h, bg: '#fff8ec', ...o }); m.position.set(x, y, z); m.rotation.y = W2; s.add(m); return m };

// ---------- EC2: cone, scoop, scoop, serve. All by one person
export class HandKitchen {
  constructor(W, zone, z) {
    Object.assign(this, { W, zone, z, t: Math.random() * 6, n: 0, sp: 1 }); const k = W.k, M = W.M, y = .24, s = W.s; k.at(39.6, y, z, W2, () => {
      for (let i = 0; i < 5; i++) { const x = -.62 + i * .26 - (i > 2 ? 1.56 : 0); k.add(cyl(.12, .12, .16, 20), '#cfd6db', x, 1.13, 1.2, 'metal'); k.add(scoop(.112, i + 3, 16).scale(1, .55, 1), F[i], x, 1.2, 1.2, 'cream') } // the tubs, within arm's reach
      k.b(2.3, .3, .03, '#dff6ff', -.75, 1.16, 1.52, .01, 'glass'); k.b(.62, .05, .22, '#e8c79a', .72, 1.19, 1.3, .02); for (let i = 0; i < 3; i++) k.add(new T.TorusGeometry(.07, .014, 8, 20).rotateX(PI / 2), '#b9c0c6', .52 + i * .17, 1.3, 1.3, 'metal'); // the rack for finished cones
      k.b(.34, 1.02, .4, '#c58b4e', .78, .1, .92, .04); for (let i = 0; i < 5; i++) k.add(new T.ConeGeometry(.12, .34, 18).rotateX(PI), '#fff', .78, 1.33 + i * .06, .92, 'waffle');
      // behind the cook: the server itself, the churn turned by hand, the freezer, the sink
      k.b(.95, 2.15, .7, '#2b3142', -2.35, .1, -1.15, .05, 'gloss'); for (let i = 0; i < 7; i++) { k.b(.8, .2, .04, '#4a5268', -2.35, .3 + i * .27, -.79, .02); k.add(new T.SphereGeometry(.022, 8, 6), i % 3 ? '#36e08a' : '#ffb03a', -2.05, .4 + i * .27, -.765, 'glow'); k.add(new T.SphereGeometry(.022, 8, 6), '#36e08a', -2.13, .4 + i * .27, -.765, 'glow') }
      k.add(cyl(.34, .28, .7, 22), '#a5643b', -1.2, .86, -1, 'matte'); for (const q of [.62, 1.06]) k.add(cyl(.352, .352, .05, 22), '#d9b45a', -1.2, q, -1, 'metal'); k.b(.75, .42, .75, '#e8c79a', -1.2, .1, -1, .04); k.add(cyl(.2, .2, .1, 18), '#cfd6db', -1.2, 1.25, -1, 'metal');
      k.b(1.05, 2.1, .8, '#a9d6f2', 2.3, .08, -1.1, .08, 'gloss'); k.b(.62, .75, .06, '#1f3a5c', 2.3, .65, -.7, .03); k.cone(.24, ['#fff0c9'], 2.3, .8, -.6); k.add(cyl(.09, .09, .05, 16).rotateX(PI / 2), '#f39a2e', 2.6, 1.88, -.69, 'glow'); k.b(.9, .95, .6, '#eceff2', 1.2, .1, -1.2, .04, 'gloss'); k.add(new T.TorusGeometry(.14, .025, 8, 18, PI), '#b9c0c6', 1.2, 1.15, -1.25, 'metal')
    }); label(s, 'The server', 40.34, y + 1.98, z - 2.35, .86, .22);
    this.crank = lump(M, q => { q.add(new T.BoxGeometry(.5, .05, .06).translate(.22, 0, 0), '#cfd6db', 0, 0, 0, 'metal'); q.add(cyl(.035, .035, .2, 10), '#c4281f', .44, .1, 0, 'gloss') }); this.crank.position.set(40.6, y + 1.34, z - 1.2); s.add(this.crank);
    this.cone = cone(M, .34); this.balls = [0, 1].map(() => { const m = new T.Mesh(scoop(.105, 2, 18), new T.MeshStandardMaterial({ roughness: .38 })); m.castShadow = true; return m }); this.load = this.balls[0].clone(); this.load.material = this.load.material.clone(); this.load.scale.setScalar(.85); this.tool = lump(M, q => { q.add(new T.CapsuleGeometry(.018, .17, 4, 10).rotateZ(PI / 2).translate(.11, .03, 0), '#c4281f', 0, 0, 0, 'gloss'); q.add(new T.SphereGeometry(.075, 16, 8, 0, 7, PI / 2, PI / 2), '#b9c0c6', 0, 0, 0, 'metal') });
    this.done = [0, 1, 2].map(i => { const g = new T.Group(); g.add(cone(M, .34)); [0, 1].forEach(j => { const m = new T.Mesh(scoop(.105, i + j, 16), new T.MeshStandardMaterial({ color: F[(i * 2 + j) % 5], roughness: .38 })); m.position.y = .38 + j * .14; g.add(m) }); g.position.copy(this.slot(i)); g.visible = false; s.add(g); return g }); s.add(this.cone, ...this.balls, this.load, this.tool)
  }
  slot(i) { return V(38.3, 1.4, this.z + .52 + i * .17) }
  order() { this.t = 1.8; this.sp = 1.7; return 2.7 }
  tick(dt, on, near) {
    const z = this.z, g = this.W.staff['ec2' + this.zone]; if (on) { this.t += dt * this.sp; this.crank.rotation.y += dt * 1.6 } if (this.t >= 10) { this.t -= 10; this.sp = 1; this.n = (this.n + 1) % 60; if (this.n % 3 == 0) this.wipe = 1 } const t = this.t, f = [this.n % 3, (this.n + 1) % 3], tub = i => V(38.42, 1.56, z - .62 + i * .26), dig = i => V(38.36, 1.46, z - .62 + i * .26), hold = V(38.48, 1.4, z + .24), top = hold.clone().add(V(0, .48, 0)), rest = V(38.56, 1.5, z - .3), stack = V(38.68, 1.72, z + .74), home = V(38.6, 1.45, z + .3), sl = this.slot(this.n % 3).add(V(0, .0, 0));
    const L = path([[0, home], [.9, stack], [1.7, hold], [7.2, hold], [7.7, hold.clone().lerp(sl, .5).add(V(0, .16, 0))], [8.3, sl], [9.3, home]], t), Q = path([[0, rest], [1.7, rest], [2.3, tub(f[0])], [2.7, dig(f[0])], [3.1, tub(f[0])], [3.8, top], [4.1, top], [4.7, tub(f[1])], [5.1, dig(f[1])], [5.5, tub(f[1])], [6.2, top.clone().add(V(0, .12, 0))], [6.4, top.clone().add(V(0, .14, 0))], [7.1, rest]], t);
    const has = on && t > .9 && t < 8.3; this.cone.visible = has; this.cone.position.copy(L); this.balls.forEach((b, i) => { const at = i ? 6.2 : 3.8; b.visible = has && t > at; b.material.color.set(F[f[i]]); b.position.copy(L).add(V(0, .38 + i * .14, 0)); b.scale.setScalar(1 + Math.sin(Math.min(1, (t - at) * 3) * PI) * .18) }); this.load.visible = on && (t > 2.6 && t < 3.8 || t > 5 && t < 6.2); this.load.material.color.set(F[f[t < 4 ? 0 : 1]]); this.tool.visible = on; this.tool.position.copy(Q); this.load.position.copy(Q).add(V(0, -.02, 0)); this.tool.rotation.z = t > 3.5 && t < 4.1 || t > 5.9 && t < 6.4 ? .25 : -.15;
    if (this.wipe) { for (const d of this.done) d.visible = false; this.wipe = 0 } if (t > 8.3 && on) this.done[this.n % 3].visible = true;
    if (g && on && near && g.g.visible) { const B = g.B; g.g.updateMatrixWorld(true); reach(B, 'L', 'arm', L.add(V(.09, .16, .07)), V(.4, -1, .7)); reach(B, 'R', 'arm', Q.add(V(.2, .06, -.03)), V(.4, -1, -.7)) }
  }
}

// ---------- ECS: freeze, pick a cone, swirl, serve. Four containers that work together as one task
const ST = [-2.35, -.8, .75, 2.3], BX = 38.95, BY = 1.42;
const tip = (a, out) => { const p = a.hand.localToWorld(V(0, .2, 0)), d = p.clone().sub(a.g.position).setY(0).normalize(); return p.addScaledVector(d, out) }, go = (a, p, out) => { const d = p.clone().sub(a.g.position), n = d.clone().setY(0).normalize(); d.addScaledVector(n, -out).divideScalar(a.g.scale.x); a.aim(d.x, d.y, d.z) };
export class SwirlLine {
  constructor(W, zone, z) {
    Object.assign(this, { W, zone, z, u: Math.random(), sp: 1 }); const k = W.k, M = W.M, s = W.s, y = .24; k.at(0, 0, 0, 0, () => {
      k.b(.62, 1, 5.4, '#5c6470', BX, .34, z + .55, .05); k.b(.5, .06, 5.44, '#23282f', BX, BY - .09, z + .55, .02); for (const q of [-.29, .29]) k.b(.05, .13, 5.5, '#f5b52e', BX + q, BY - .13, z + .55, .02);
      // 1 the freezer: a glass drum of mix, frost on its lid, a pipe to the nozzle
      const f = z + ST[0]; k.b(1.05, .72, 1.05, '#eceff2', 39.45, .34, f, .08, 'gloss'); k.add(cyl(.46, .46, .95, 30), '#dff6ff', 39.45, 1.53, f, 'glass'); k.add(cyl(.42, .42, .62, 26), '#ffb3c6', 39.45, 1.4, f, 'cream'); for (const q of [1.08, 2.02]) k.add(cyl(.5, .5, .1, 30), '#b9c0c6', 39.45, q, f, 'metal'); for (let i = 0; i < 12; i++) k.add(scoop(.09, i, 10).scale(1, .6, 1), '#ffffff', 39.45 + Math.cos(i * .524) * .44, 2.1, f + Math.sin(i * .524) * .44, 'cream'); k.add(cyl(.16, .16, .22, 18), '#5a6470', 39.45, 2.2, f, 'gloss'); k.b(.06, .3, .5, '#17324a', 38.9, .62, f, .02, 'gloss');
      const P = new T.CatmullRomCurve3([[39.45, 2.1, f + .3], [39.5, 2.62, f + .5], [39.6, 2.68, f + 1.4], [39.6, 2.68, z + .2], [39.45, 2.62, z + ST[2]], [39.2, 2.56, z + ST[2]]].map(v => V(...v))); k.add(new T.TubeGeometry(P, 40, .055, 10), '#ff9db3', 0, 0, 0, 'gloss');
      // 2 the cone picker's stack   3 the nozzle   4 the serving tray
      k.b(.5, 1, .5, '#c58b4e', 39.95, .34, z + ST[1] - .72, .04); for (let i = 0; i < 6; i++) k.add(new T.ConeGeometry(.128, .4, 20).rotateX(PI), '#fff', 39.95, 1.5 + i * .055, z + ST[1] - .72, 'waffle'); for (const [q, x] of [[ST[1] + .3, 39.8], [2.98, 39.4]]) k.b(.5, .66, .5, '#4a525c', x, .34, z + q, .05);
      const n = z + ST[2]; k.b(.34, 1.95, .5, '#eceff2', 39.55, .34, n, .06, 'gloss'); k.b(.95, .42, .62, '#f5b52e', 39.18, 2.28, n, .09, 'gloss'); k.add(cyl(.085, .085, .1, 16), '#b9c0c6', BX, 2.25, n, 'metal'); k.add(cyl(.06, .03, .1, 14), '#8d959c', BX, 2.17, n, 'metal'); k.add(new T.SphereGeometry(.05, 12, 8), '#36e08a', 38.72, 2.5, n, 'glow');
      k.b(.4, .05, 1.25, '#e8c79a', 38.24, 1.35, z + 2.62, .02); for (let i = 0; i < 3; i++) k.add(new T.TorusGeometry(.085, .015, 8, 20).rotateX(PI / 2), '#b9c0c6', 38.24, 1.48, z + 2.16 + i * .4, 'metal')
    }); ['1 Freeze', '2 Pick a cone', '3 Swirl', '4 Serve'].forEach((t, i) => label(s, t, 37.83, y + .62, z + ST[i], 1.36, .38, { bg: ['#d6f0ff', '#ffe2b0', '#ffd9e3', '#d9f5ef'][i] }));
    this.pad = lump(M, q => { for (const a of [0, PI / 2]) q.add(new T.BoxGeometry(.72, .5, .05).rotateY(a), '#f4f6f8', 0, 0, 0, 'metal') }); this.pad.position.set(39.45, 1.62, z + ST[0]); s.add(this.pad);
    this.arms = [[39.8, ST[1] + .3], [39.4, 2.98]].map(([x, q]) => { const a = new Arm(); a.g.position.set(x, 1, z + q); a.g.scale.setScalar(.8); const r = new T.Mesh(new T.TorusGeometry(.1, .016, 8, 20).rotateX(PI / 2), M.gloss.clone()); r.material.vertexColors = false; r.material.color.set('#23262a'); s.add(a.g, r); a.ring = r; return a });
    const full = () => { const g = cone(M), w = new T.Mesh(swirl(.15), new T.MeshStandardMaterial({ color: '#fff2d2', roughness: .4 })); w.castShadow = true; w.position.y = .37; g.add(w); g.w = w; s.add(g); return g }; this.A = cone(M); s.add(this.A); this.B = full(); this.C = full(); this.D = [0, 1, 2].map(i => { const g = full(); g.position.copy(this.tray(i)); g.w.material.color.set(F[i * 2 % 5]); return g }); this.flow = new T.Mesh(cyl(.028, .035, 1, 10), new T.MeshStandardMaterial({ color: '#fff2d2', roughness: .4 })); s.add(this.flow)
  }
  tray(i) { return V(38.24, 1.38, this.z + 2.16 + i * .4) }
  order() { const left = ((.86 - this.u + 1) % 1) * 4.4; this.sp = Math.max(.9, Math.min(3.4, left / 2.5)); this.hot = 2.6; return Math.max(1.2, left / this.sp + .1) }
  tick(dt, on) {
    const z = this.z, lamp = on ? '#36e08a' : '#ff4d4d'; for (const a of this.arms) a.lamp.material.color.set(lamp); this.flow.visible = false; if (!on) return; if (this.hot > 0 && (this.hot -= dt) <= 0) this.sp = 1; const was = this.u; this.u = (this.u + dt * this.sp / 4.4) % 1; if (this.u < was) this.k = (this.k || 0) + 1; this.pad.rotation.y += dt * 2.4 * this.sp;
    const u = this.u, m = sm(u / .28), w = Math.max(0, (u - .28) / .72), [a, b] = this.arms, at = i => V(BX, BY - .06, z + ST[i]), st = V(39.95, 1.62, z + ST[1] - .72), grip = V(0, .3, 0), out = .17, i = (this.k || 0) % 3, T0 = this.tray(i);
    // arm 1: from the stack to the belt
    go(a, (w > 0 && w < .24 ? st : w < .24 || w > .78 ? at(1).add(V(.35, .42, -.3)) : at(1)).add(grip), out); this.A.visible = w > .2; if (w <= .24) this.A.position.copy(st); else if (w < .76) this.A.position.copy(tip(a, out * .8)).sub(grip); else this.A.position.copy(at(1));
    // the belt moves everything one machine along; the nozzle turns out a swirl
    this.B.position.copy(at(1)).lerp(at(2), m); const grown = sm((w - .08) / .7); this.B.w.visible = w > .08; this.B.w.scale.set(.4 + .6 * Math.min(1, grown * 2), Math.max(.05, grown), .4 + .6 * Math.min(1, grown * 2)); this.B.w.rotation.y = w * 14; if (w > .08 && w < .8) { const y0 = BY + .33 + grown * .3, y1 = 2.12; this.flow.visible = true; this.flow.position.set(BX, (y0 + y1) / 2, z + ST[2]); this.flow.scale.y = Math.max(.02, y1 - y0) }
    // arm 2: from the belt to the tray; the customer’s cone leaves the tray to make room
    const held = w > .22 && w < .8; go(b, (w > .2 && w < .82 ? T0.clone().add(V(0, w < .62 ? .14 : 0, 0)) : at(3).add(V(0, w > .82 ? .25 : 0, 0))).add(grip), out); if (w <= .22) this.C.position.copy(at(2)).lerp(at(3), m); else if (held) this.C.position.copy(tip(b, out * .8)).sub(grip); else this.C.position.copy(T0); this.D.forEach((d, j) => { const mine = j == i, q = mine ? Math.min(1, w / .5) : 0; d.visible = !(mine && w >= .5); d.position.copy(this.tray(j)).add(V(-sm(q) * .5, 0, 0)); d.scale.setScalar(Math.max(.01, 1 - sm(q * 1.2 - .2))) });
    this.C.w.material.color.set('#fff2d2'); for (const r of [a, b]) { r.v = 2; r.update(dt * 2.6 * Math.max(1, this.sp * .8)); r.g.updateMatrixWorld(true); r.ring.position.copy(tip(r, out * .8)) } if (w >= .8) { this.D[i].visible = false }
  }
}

// ---------- Lambda: nothing is cooked here. Lollipops and ice creams on sticks wait in the rack, and the robot grabs one the moment it's called
const TREATS = [ // each hangs from its top, where the robot holds it
  k => { k.add(new T.CapsuleGeometry(.1, .17, 6, 16).scale(1, 1, .5), '#6b3320', 0, -.18, 0, 'cream'); k.add(new T.SphereGeometry(.104, 16, 10, 0, 7, 0, 1.3).scale(1, 1, .53), '#fff6e6', 0, -.095, 0, 'cream') },
  k => { k.add(new T.CylinderGeometry(.15, .15, .05, 26).rotateX(PI / 2), '#ff5f86', 0, -.15, 0, 'gloss'); for (let i = 1; i < 4; i++) k.add(new T.TorusGeometry(i * .038, .013, 6, 24), '#fff', 0, -.15, .025, 'gloss') },
  k => { for (const s of [-.055, .055]) k.add(new T.CapsuleGeometry(.05, .2, 5, 12), s < 0 ? '#ffb347' : '#ff7a59', s, -.17, 0, 'gloss') },
  k => { [['#ff5f6d', -.08], ['#ffd34f', -.17], ['#58c48a', -.26]].forEach(([c, y]) => k.add(rbox(.19, .1, .09, .035, 2), c, 0, y, 0, 'gloss')) },
  k => { k.add(new T.SphereGeometry(.125, 20, 14), '#b48cf0', 0, -.14, 0, 'gloss'); k.add(new T.TorusGeometry(.12, .02, 6, 24).rotateX(1.1), '#fff', 0, -.14, 0, 'gloss') },
];
export class Rack {
  constructor(W) {
    this.W = W; this.t = 99; this.n = -1; const k = W.k, M = W.M, s = W.s, Z = 20, y = .24; k.at(39.2, y, Z, 0, () => { k.add(cyl(3.4, 3.5, .2, 48), '#ffb0c4', 0, .1, 0); k.add(cyl(3.15, 3.2, .06, 48), '#fffaf0', 0, .22, 0); for (let i = 0; i < 24; i++) { const a = i * 2.39996, r = Math.sqrt(i / 24) * 2.5; k.add(new T.CapsuleGeometry(.04, .16, 2, 8).rotateZ(PI / 2).rotateY(a * 3), ['#d93a63', '#1f9e93', '#ffd34f', '#c9b3ea'][i % 4], Math.cos(a) * r, .27, Math.sin(a) * r, 'cream') } });
    // a three-step freezer rack, lit from below, with six treats on every step
    const z0 = 19.75, L = 2.5, zc = z0 + L / 2 - .12; [[39.72, .72], [40.04, 1.12], [40.36, 1.52]].forEach(([x, h], i) => { k.b(.34, h, L, i % 2 ? '#bfe6fa' : '#d6f0ff', x, .48, zc, .04, 'gloss'); k.b(.02, .05, L - .1, '#ffffff', x - .18, .48 + h - .07, zc, .005, 'glow') }); k.b(.1, 2.5, L + .1, '#8fd3ef', 40.6, .48, zc, .04, 'gloss'); for (const q of [-1, 1]) k.b(1.2, .62, .06, '#8fd3ef', 40, .48, zc + q * (L / 2 + .03), .03, 'gloss'); this.sign = label(s, 'Ready to pick', 40.52, 2.78, zc, 1.9, .42, { bg: '#d6f0ff', fg: '#17406f', edge: '#17406f' });
    this.items = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const g = lump(M, q => { TREATS[(c + r * 2) % 5](q); q.add(rbox(.035, .24, .016, .007, 1), '#e8c48c', 0, -.39, 0) }); g.rotation.y = W2; g.at = V(39.72 + r * .32, .48 + [.72, 1.12, 1.52][r] + .44, z0 + c * .39); g.position.copy(g.at); s.add(g); if (r < 2 && c < 3) this.items.push(g) }
    k.b(.8, .5, .8, '#f5b52e', 39.35, .46, 18.95, .06, 'gloss'); k.b(.42, 1.05, .42, '#eceff2', 37.95, .46, 19.2, .05, 'gloss'); k.add(new T.TorusGeometry(.11, .02, 8, 22).rotateX(PI / 2), '#e9bd4c', 37.95, 1.53, 19.2, 'metal'); k.b(.4, .95, .4, '#ff9db3', 38.75, .46, 22.85, .06, 'gloss'); k.add(new T.SphereGeometry(.09, 14, 10), '#e9bd4c', 38.75, 1.46, 22.85, 'metal'); this.out = V(37.95, 2, 19.2);
    k.box.push([39.5, 40.8, 19.5, 22.2, 3.1], [38.9, 39.8, 18.5, 19.4, 2.6], [37.7, 38.2, 19, 19.4, 1.6], [38.5, 39, 22.6, 23.1, 1.7]);
    const a = this.a = new Arm(); a.g.position.set(39.35, .96, 18.95); a.g.scale.setScalar(1.2); a.v = 3; s.add(a.g); for (const q of [18.4, 22.2]) k.b(.1, 3.7, .1, '#7c1f3b', 41.1, .24, q, .03); W.board('Lambda (fast-to-serve ice cream)', 41, 3.75, 20.3, W2, { sub: 'made ahead, handed over the moment you call', w: 4.4, h: .9, bg: '#ffe2b0' })
  }
  order() { if (this.t < 1.2) return 1; if (this.pick) this.pick.position.copy(this.pick.at); this.n = (this.n + 1) % this.items.length; this.pick = this.items[[0, 4, 2, 3, 1, 5][this.n]]; this.pick.visible = true; this.pick.scale.setScalar(1); this.t = 0; return 1.15 }
  tick(dt, bad) {
    const a = this.a, p = this.pick, t = this.t += dt, S = 1.2, aimAt = v => { const d = v.clone().sub(a.g.position).divideScalar(S); a.aim(d.x, d.y, d.z) }; let k = 1; if (p && t < .5) { aimAt(p.at); k = 3 } else if (p && t < 1.5) { aimAt(this.out); k = 3 } else a.aim(-.1, .42, .5); a.grip = t > .45 && t < 1.15 ? .2 : 1; a.update(dt * k); a.g.updateMatrixWorld(true); a.lamp.material.color.set(bad ? '#ff4d4d' : t < 2 ? '#36e08a' : '#5a6a72');
    if (!p) return; if (t < .45) p.position.copy(p.at); else if (t < 1.15) { a.hand.localToWorld(p.position.set(0, .2, 0)); if (bad && t > .8) p.visible = false } else if (t < 2.6) p.position.copy(this.out); else if (t < 3.4) p.visible = false; else if (t < 4) { p.visible = true; p.position.copy(p.at); p.scale.setScalar(sm((t - 3.4) / .5) + .001) } else p.scale.setScalar(1)
  }
}

// ---------- the security group's cord: gold posts and two velvet ropes all the way round, with one gap, where the bouncer stands
export function cord(W, x0, x1, z0, z1, gate, half = 1.6) {
  const k = W.k, y = .24, P = [], side = (a, b, c, d) => { const n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 1.9)); for (let i = 0; i < n; i++) P.push([a + (c - a) * i / n, b + (d - b) * i / n]) }; side(x0, gate + half, x0, z1); side(x0, z1, x1, z1); side(x1, z1, x1, z0); side(x1, z0, x0, z0); side(x0, z0, x0, gate - half); P.push([x0, gate - half]);
  P.forEach(([x, z], i) => { const end = !i || i == P.length - 1; k.add(cyl(.045, .045, 1.08, 14), '#e9bd4c', x, y + .56, z, 'metal'); k.add(new T.SphereGeometry(end ? .12 : .09, 16, 12), '#e9bd4c', x, y + 1.16, z, 'metal'); k.add(cyl(.2, .23, .07, 24), '#e9bd4c', x, y + .035, z, 'metal'); for (const h of [.52, .98]) k.add(cyl(.062, .062, .07, 14), '#b88a24', x, y + h, z, 'metal'); if (i) { const [a, b] = P[i - 1]; for (const h of [.52, .98]) k.add(new T.TubeGeometry(new T.QuadraticBezierCurve3(V(a, y + h, b), V((a + x) / 2, y + h - .3, (b + z) / 2), V(x, y + h, z)), 12, .042, 8), '#c4142a', 0, 0, 0, 'cream') } });
  for (const b of [[x0, x0, z0, gate - half], [x0, x0, gate + half, z1], [x0, x1, z0, z0], [x0, x1, z1, z1], [x1, x1, z0, z1]]) k.box.push([b[0] - .12, b[1] + .12, b[2] - .05, b[3] + .05, 1.2]);
  k.add(new T.BoxGeometry(4.2, .02, half * 1.7), '#c4142a', x0, y + .012, gate, 'floor'); for (const s of [-1, 1]) { k.add(cyl(.07, .08, 3.1, 16), '#e9bd4c', x0, y + 1.55, gate + s * (half + .02), 'metal'); k.cone(.34, [F[s < 0 ? 0 : 2]], x0, y + 3.05, gate + s * (half + .02)) } W.board('Security Group', x0, y + 2.95, gate, W2, { sub: 'one cord around the makers, one way in', w: half * 2 - .15, h: .8, bg: '#ffd1da', edge: '#a8121f', fg: '#8c1b16' }); k.box.push([x0 - .2, x0 + .2, gate - half, gate + half, 3.7, 2.7])
}
