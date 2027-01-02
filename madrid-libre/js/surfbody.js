// The surfer's body: keeping your balance on the board, the ways of falling off it, the splash, swimming, and waiting astride the board for a wave.
import * as T from 'three';
import { reach } from './people.js';
import { bend } from './greet.js';
const PI = Math.PI, V = (x, y, z) => new T.Vector3(x, y, z), cl = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { v = cl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v) }, UP = V(0, 1, 0);
const at = (h, x, y, z) => h.g.localToWorld(V(x, y, z)), dir = (h, x, y, z) => V(x, y, z).applyQuaternion(h.g.quaternion);

// ---------- balance: you are forever a little off it, and you lean back with two buttons (or Z and C)
export class Balance {
  constructor(G) {
    this.G = G; this.x = this.v = this.w = 0; this.t = 0; this.keys = {}; this.btn = 0;
    const el = this.el = document.createElement('div'); el.style.cssText = 'position:fixed;left:50%;bottom:calc(25% + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:13;display:none;gap:10px;align-items:center;touch-action:none;user-select:none;-webkit-user-select:none';
    const b = '<button style="width:54px;height:54px;border:0;border-radius:50%;background:rgba(6,40,52,.6);color:#fff;font:800 22px system-ui;touch-action:none">';
    el.innerHTML = b + '◀</button><div style="position:relative;width:min(190px,40vw);height:12px;border-radius:6px;background:linear-gradient(90deg,#e0503c,#e8b43a 18%,#37c07a 36%,#37c07a 64%,#e8b43a 82%,#e0503c);box-shadow:0 1px 8px rgba(0,0,0,.45)"><b style="position:absolute;top:-5px;width:6px;height:22px;margin-left:-3px;border-radius:3px;background:#fff;box-shadow:0 0 6px rgba(0,0,0,.6);left:50%"></b></div>' + b + '▶</button>';
    const [L, , R] = el.children; this.mark = el.querySelector('b');
    for (const [q, u] of [[L, 1], [R, -1]]) { q.setAttribute('aria-label', G.tr(u > 0 ? 'Lean left' : 'Lean right')); q.onpointerdown = e => { e.preventDefault(); q.setPointerCapture?.(e.pointerId); this.btn = u; q.style.background = 'rgba(30,150,170,.85)' }; q.onpointerup = q.onpointercancel = q.onlostpointercapture = () => { this.btn = 0; q.style.background = 'rgba(6,40,52,.6)' }; q.oncontextmenu = e => e.preventDefault() }
    this.down = e => { if (e.code == 'KeyZ') this.keys.z = 1; if (e.code == 'KeyC') this.keys.c = 1 }; this.up = e => { if (e.code == 'KeyZ') this.keys.z = 0; if (e.code == 'KeyC') this.keys.c = 0 }; addEventListener('keydown', this.down); addEventListener('keyup', this.up); document.body.append(el);
  }
  reset() { this.x = (Math.random() - .5) * .25; this.v = this.w = this.t = 0; this.btn = 0; this.keys = {} }
  show(on) { this.el.style.display = on ? 'flex' : 'none' }
  // rough: how hard the ride is shaking you, 0 to about 1.6
  step(dt, rough) {
    this.t += dt; let u = cl(this.btn + (this.keys.z ? 1 : 0) - (this.keys.c ? 1 : 0), -1, 1); if (this.G.auto && this.G.auto.bal !== false) u = cl(this.x * 4 + this.v * 2, -1, 1);
    this.w = cl(this.w + (Math.random() - .5) * dt * 5 - this.w * dt * 1.2, -1, 1); const n = Math.sin(this.t * 2.1) * .5 + Math.sin(this.t * 3.7 + 1.3) * .3 + this.w * .8, k = rough * cl(this.t / 3, .25, 1);
    this.v += (this.x * .9 + n * k * 1.15 - u * 3.1 - this.v * 1.5) * dt; this.x += this.v * dt; this.u = u; this.mark.style.left = (50 + cl(this.x, -1, 1) * 50) + '%'; return this.x;
  }
  dispose() { removeEventListener('keydown', this.down); removeEventListener('keyup', this.up); this.el.remove() }
}

// ---------- arms while riding: the front one points down the line, the back one counts the weight, and both fly about when you are nearly off
export function arms(h, b, turn, drop, t) {
  const B = h.B, wild = Math.max(0, Math.abs(b) - .55) * 2.2, S = h.g.scale.y || 1;
  h.g.updateMatrixWorld(true); bend(B.Spine, dir(h, 1, 0, 0), b * .34); bend(B.Spine1, dir(h, 0, 1, 0), -turn * .22);
  const y = (1.24 - drop) / 1, f = at(h, .56 + turn * .04, y - .12 + b * .3 + Math.sin(t * 13) * .2 * wild, (.2 + turn * .22) / S), k = at(h, -.5, y - .04 - b * .3 + Math.sin(t * 13 + 2.4) * .22 * wild, (-.12 - turn * .26) / S);
  reach(B, 'L', 'arm', f, dir(h, .4, -.6, -.7)); reach(B, 'R', 'arm', k, dir(h, -.5, -.4, -.75));
}

// ---------- the moment of getting up: hands flat beside the chest, push, then the feet come through under you
export function pushup(h, k) {
  const B = h.B; h.g.updateMatrixWorld(true); const d = (x, y, z) => dir(h, x, y, z), q = sm(0, .45, k);
  bend(B.Spine, d(1, 0, 0), -.32 * q); bend(B.Spine2, d(1, 0, 0), -.22 * q); bend(B.Neck, d(1, 0, 0), -.4); bend(B.Head, d(1, 0, 0), -.25);
  for (const [s, m] of [['L', 1], ['R', -1]]) { reach(B, s, 'arm', at(h, m * .27, 1.26 - .08 * q, .14 + .1 * q), d(m * .8, -.5, -.4)); const tuck = sm(.3, .55, k) * (m > 0 ? 1 : .6); reach(B, s, 'leg', at(h, m * (.1 + .12 * tuck), .1 + .5 * tuck, .02 - .04 * tuck), d(m * .3, 0, 1)) }
}

// ---------- thrashing: in the air, and then rolled about under the white water
function thrash(h, t, cover, calm = 1) {
  const B = h.B; h.g.updateMatrixWorld(true);
  for (const [s, m] of [['L', 1], ['R', -1]]) {
    const p = t * 10 * calm + (m > 0 ? 0 : 2.1), free = at(h, m * (.55 + .2 * Math.sin(p * .8)), 1.4 + .42 * Math.sin(p), .24 * Math.sin(p * .9 + 1)), head = at(h, m * .13, 1.74, .08);
    reach(B, s, 'arm', free.lerp(head, cover), dir(h, m, -.2, .2 - .4 * cover));
    const leg = at(h, m * (.18 + .1 * Math.sin(p * .6)), .2 + .28 * Math.max(0, Math.sin(p * .9 + m)), .3 * Math.sin(p * .75)), ball = at(h, m * .14, .5, .34); reach(B, s, 'leg', leg.lerp(ball, cover * .8), dir(h, m * .2, 0, 1));
  }
  if (cover > .3) { bend(B.Spine, dir(h, 1, 0, 0), .35 * cover); bend(B.Neck, dir(h, 1, 0, 0), .3 * cover) }
}

// five ways to come off: over the nose, the board shooting out from under you, sideways, over with the lip, and swallowed by the tube
const KINDS = {
  pearl: { up: 2, fwd: 2.6, side: 0, spin: 5.2, axis: 'pitch', cover: 0 },
  slip: { up: 2.4, fwd: -1.6, side: 0, spin: -3.8, axis: 'pitch', cover: 0, board: 4 },
  side: { up: 1.7, fwd: .4, side: 2.8, spin: 3.6, axis: 'roll', cover: 0 },
  lip: { up: 4.2, fwd: 1, side: 0, spin: 8.5, axis: 'pitch', cover: 1, shore: 3.5 },
  engulf: { up: 1, fwd: .5, side: 1.2, spin: 7, axis: 'both', cover: 1 },
};
export class Fall {
  constructor(G, scene, spray) { this.G = G; this.S = scene; this.sp = spray; this.rings = []; this.on = null; const m = new T.MeshStandardMaterial({ color: '#15171b', roughness: .5 }), g = new T.CylinderGeometry(.006, .006, 1, 5).translate(0, .5, 0); this.leash = new T.Group(); for (let i = 0; i < 9; i++) this.leash.add(new T.Mesh(g, m)); this.leash.visible = false; scene.add(this.leash) }
  // h: the surfer; board: the board, now loose; vel: how you were moving; way: the heading of the board; s: -1 or 1, the side you go off
  start(kind, h, board, vel, way, s, level) {
    const K = KINDS[kind] || KINDS.side, F = V(Math.sin(way), 0, Math.cos(way)), R = V(F.z, 0, -F.x), q = h.g.quaternion.clone(), c = h.g.position.clone().add(V(0, .9, 0).applyQuaternion(q));
    const v = vel.clone().multiplyScalar(.55).addScaledVector(F, K.fwd).addScaledVector(R, K.side * s); v.y = K.up; if (K.shore) v.z += K.shore;
    const axis = K.axis == 'roll' ? F.clone().multiplyScalar(-s) : K.axis == 'both' ? R.clone().addScaledVector(F, s).normalize() : R.clone(), bq = board.getWorldQuaternion(new T.Quaternion()), bp = board.getWorldPosition(V());
    this.S.add(board); board.position.copy(bp); board.quaternion.copy(bq);
    const bv = vel.clone().multiplyScalar(.35).addScaledVector(F, K.board || -1.2).addScaledVector(R, -s * 1.6); bv.y = 3.2;
    this.on = { kind, K, t: 0, u: -1, c, v, q, w: axis.multiplyScalar(K.spin), board, bv, bw: V(Math.random() * 6 - 3, Math.random() * 8 - 4, Math.random() * 10 - 5), level, h };
    h.act = () => { const o = this.on; if (o) thrash(h, o.t, K.cover * sm(.15, .55, o.t), o.u < 0 ? 1 : .35) };
    return this.on;
  }
  splash(x, y, z, hard) {
    const sp = this.sp, n = Math.round(40 + 90 * hard), G = this.G;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = .6 + Math.random() * 3.4 * hard; sp.add(x + Math.cos(a) * .35, y + .05, z + Math.sin(a) * .35, Math.cos(a) * r, 1.4 + Math.random() * 4.6 * hard, Math.sin(a) * r, .04 + Math.random() * .12, .5 + Math.random() * .8) }
    for (let i = 0; i < n / 3; i++) sp.add(x + (Math.random() - .5) * .5, y, z + (Math.random() - .5) * .5, (Math.random() - .5), 3.5 + Math.random() * 5 * hard, (Math.random() - .5), .09 + Math.random() * .14, .6 + Math.random() * .6);
    const m = new T.Mesh(new T.RingGeometry(.55, 1, 44, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#f4fbfb', transparent: true, opacity: .55, depthWrite: false })), at = this.on?.level; m.position.set(x, y + .07, z); if (at) m.quaternion.setFromUnitVectors(UP, V(at(x - .6, z) - at(x + .6, z), 1.2, at(x, z - .6) - at(x, z + .6)).normalize()); m.renderOrder = 4; this.S.add(m); this.rings.push({ m, t: 0, hard });
    G.snd.burst(0, .5, 900, .35 * hard); G.snd.burst(.04, 1.1, 260, .8 * hard); G.snd.burst(.25, 1.4, 500, .4 * hard);
  }
  // returns 'hit' on the water, 'up' when you come to the surface again
  step(dt) {
    for (const r of this.rings) { r.t += dt; const k = r.t / 1.5; r.m.scale.setScalar(.4 + 2.2 * r.hard * Math.sqrt(k)); r.m.material.opacity = .55 * Math.max(0, 1 - k); if (k >= 1) { this.S.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose() } } this.rings = this.rings.filter(r => r.t < 1.5);
    const o = this.on; if (!o) return null; o.t += dt; let ev = null; const lv = o.level(o.c.x, o.c.z), h = o.h;
    if (o.u < 0) { o.v.y -= 9.8 * dt; o.c.addScaledVector(o.v, dt); const a = o.w.length(); if (a) o.q.premultiply(new T.Quaternion().setFromAxisAngle(o.w.clone().divideScalar(a), a * dt));
      if (o.t > .25 && o.v.y < 0 && o.c.y - .35 < lv) { o.u = 0; const hard = cl(Math.hypot(o.v.x, o.v.y, o.v.z) / 8, .55, 1.25); this.splash(o.c.x, lv, o.c.z, hard); o.v.multiplyScalar(.35); o.w.multiplyScalar(.4); this.hard = hard; ev = 'hit' } }
    else { o.u += dt; const deep = o.u < .9 ? lv - .85 : lv - .4; o.v.multiplyScalar(Math.exp(-dt * 2.6)); o.v.y += (deep - o.c.y) * dt * 9; o.c.addScaledVector(o.v, dt); o.w.multiplyScalar(Math.exp(-dt * 1.4)); const a = o.w.length(); if (a > .01) o.q.premultiply(new T.Quaternion().setFromAxisAngle(o.w.clone().divideScalar(a), a * dt));
      if (o.u > .9) { const upright = new T.Quaternion().setFromUnitVectors(V(0, 1, 0).applyQuaternion(o.q), UP).multiply(o.q); o.q.slerp(upright, Math.min(1, dt * 4)) }
      if (Math.random() < dt * 40) this.sp.add(o.c.x + (Math.random() - .5) * .9, lv - .05, o.c.z + (Math.random() - .5) * .9, (Math.random() - .5) * .4, .3 + Math.random() * .7, (Math.random() - .5) * .4, .05 + Math.random() * .08, .45, .6);
      if (o.u > 1.9) ev = 'up' }
    h.g.quaternion.copy(o.q); h.g.position.copy(o.c).sub(V(0, .9, 0).applyQuaternion(o.q));
    // the board goes its own way, on the end of the leash
    const b = o.board, bl = o.level(b.position.x, b.position.z) + .05; o.bv.y -= 9.8 * dt; b.position.addScaledVector(o.bv, dt); if (b.position.y < bl) { if (o.bv.y < -3) this.splash(b.position.x, bl, b.position.z, .3); b.position.y = bl; o.bv.y = 0; o.bv.multiplyScalar(Math.exp(-dt * 2.5)); o.bw.multiplyScalar(Math.exp(-dt * 5)); const e = new T.Euler().setFromQuaternion(b.quaternion, 'YXZ'); e.x *= Math.exp(-dt * 6); e.z *= Math.exp(-dt * 6); b.quaternion.setFromEuler(e) }
    const a = o.bw.length(); if (a > .01) b.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(o.bw.clone().divideScalar(a), a * dt));
    const dx = b.position.x - o.c.x, dz = b.position.z - o.c.z, far = Math.hypot(dx, dz); if (far > 2.4) { b.position.x = o.c.x + dx / far * 2.4; b.position.z = o.c.z + dz / far * 2.4; o.bv.x *= .4; o.bv.z *= .4 }
    h.g.updateMatrixWorld(true); b.updateMatrixWorld(true); const A = h.B.R_Foot.getWorldPosition(V()), B = b.localToWorld(V(-.9, .02, 0)); let p = A.clone();
    this.leash.visible = true; this.leash.children.forEach((m, i) => { const u = (i + 1) / 9, n = A.clone().lerp(B, u); n.y -= Math.sin(u * PI) * .22; const d = n.clone().sub(p), len = d.length(); m.position.copy(p); m.scale.y = len; if (len > 1e-4) m.quaternion.setFromUnitVectors(UP, d.divideScalar(len)); p = n });
    return ev;
  }
  stop() { if (this.on) this.on.h.act = null; this.on = null; this.leash.visible = false }
}

// ---------- front crawl when you are moving, treading water when you are not
export function swim(h, t, v, splash) {
  const B = h.B; h.g.updateMatrixWorld(true); const go = sm(.15, .7, v);
  const axis = dir(h, 0, 1, 0); // along the spine
  const roll = Math.sin(t * 3.2) * .42 * go; bend(B.Spine, axis, roll * .5); bend(B.Spine2, axis, roll * .6); if (go > .5) { const breathe = sm(.75, .98, Math.cos(t * 3.2 + PI)); bend(B.Neck, axis, -breathe * .95); bend(B.Neck, dir(h, 1, 0, 0), -.35); bend(B.Head, dir(h, 1, 0, 0), -.2) }
  for (const [s, m] of [['L', 1], ['R', -1]]) {
    const p = t * 3.2 + (m > 0 ? 0 : PI), over = Math.max(0, -Math.sin(p)); // positive while the arm is coming back over the water
    // crawl: reach forward, pull down and back under the body, recover over the top with a high elbow. Treading: the hands scull wide just under the surface
    const c = at(h, m * (.2 + .16 * over), 1.38 + .6 * Math.cos(p), .06 + (Math.sin(p) > 0 ? .42 : .3) * Math.sin(p)), w = at(h, m * (.5 + .16 * Math.sin(t * 2.4)), 1.2 + .05 * Math.sin(t * 4.8), .3 + .14 * Math.cos(t * 2.4));
    reach(B, s, 'arm', w.lerp(c, go), dir(h, m, 0, .35 - go * over * 1.4));
    const q = t * 9 + (m > 0 ? 0 : PI), kick = at(h, m * .1, .08, .2 * Math.sin(q)), egg = at(h, m * (.24 + .1 * Math.cos(t * 4 + (m > 0 ? 0 : PI))), .42 + .1 * Math.sin(t * 4 + (m > 0 ? 0 : PI)), .14 + .12 * Math.sin(t * 4 + (m > 0 ? 0 : PI)));
    reach(B, s, 'leg', egg.lerp(kick, go), dir(h, m * .5 * (1 - go), 0, 1));
    if (splash && go > .5 && Math.cos(p) > .93 && Math.sin(p) > -.1) { const hp = B[s + '_Hand'].getWorldPosition(V()); if (Math.random() < .5) splash(hp) }
  }
}

// ---------- astride the board, waiting: legs stirring in the water, hands on the rails, an eye on the horizon, now and then a look about or a splash of water on the face
export function wait(h, t) {
  const B = h.B; h.g.updateMatrixWorld(true); const d = (x, y, z) => dir(h, x, y, z), cyc = t % 17, look = sm(4, 5, cyc) * sm(7, 6, cyc) - sm(9, 10, cyc) * sm(12, 11, cyc), face = sm(13.4, 14.2, cyc) * sm(16, 15.2, cyc);
  bend(B.Spine, d(1, 0, 0), .1 + .03 * Math.sin(t * 1.3) + .22 * face); bend(B.Spine2, d(0, 1, 0), look * .35); bend(B.Neck, d(0, 1, 0), look * .6); bend(B.Head, d(0, 1, 0), look * .35); bend(B.Neck, d(1, 0, 0), face * .3);
  for (const [s, m] of [['L', 1], ['R', -1]]) {
    const p = t * 1.9 + (m > 0 ? 0 : PI); reach(B, s, 'leg', at(h, m * (.31 + .06 * Math.cos(p)), .4 + .07 * Math.sin(p), .16 + .1 * Math.sin(p)), d(m * .55, .25, 1));
    const rail = at(h, m * .2, .9, .3), wet = at(h, m * .09, 1.5 + .06 * Math.sin(t * 6), .22); if (m < 0) rail.lerp(wet, face);
    reach(B, s, 'arm', rail, d(m, -.5, -.35));
  }
}
