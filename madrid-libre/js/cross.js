// Pedestrian crossings: finds every zebra from its painted stripes, gives it lights or a sign, and walks people over it properly
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const K = 40, key = (x, z) => Math.floor(x / K) * 4096 + Math.floor(z / K);
export function zebras(M, X, Z) { // the stripes (3.4 x 0.5 m, a metre apart) grouped into crossings: [x1, z1, x2, z2, tx, tz], t along the street
  const o = []; let g = null; const end = () => { if (g && g.n > 1) o.push([g.a[0], g.a[1], g.b[0], g.b[1], g.t[0], g.t[1]]); g = null };
  for (let i = 0; i + 7 < M.length; i += 8) {
    const p = k => [X(M[i + k * 2]), Z(M[i + k * 2 + 1])], a = p(0), b = p(1), c = p(2), l = Math.hypot(b[0] - a[0], b[1] - a[1]), w = Math.hypot(c[0] - b[0], c[1] - b[1]); if (Math.abs(l - 3.4) > .16 || Math.abs(w - .5) > .14) { end(); continue }
    const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], q = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; if (g) { const dx = q[0] - g.b[0], dz = q[1] - g.b[1]; if (Math.hypot(dx, dz) > 4.3 || Math.abs(dx * g.t[0] + dz * g.t[1]) > .5 || Math.abs(t[0] * g.t[0] + t[1] * g.t[1]) < .97) end() } if (g) { g.b = q; g.n++ } else g = { a: q, b: q, t, n: 1 }
  } end(); return o
}
export function kerb(l, road) { // a traffic light belongs on the pavement: straight across from its stop line, never on the asphalt
  const free = (x, z) => !road(x, z) && !road(x + .4, z) && !road(x - .4, z) && !road(x, z + .4) && !road(x, z - .4); if (free(l.x, l.z)) return l; const dx = l.x - l.px, dz = l.z - l.pz, d = Math.hypot(dx, dz) || 1;
  for (const [s, from] of [[1, d], [-1, 2]]) for (const b of [0, -2, 2, -4, 4]) for (let k = from; k < 17; k += .3) { const x = l.px + dx / d * k * s + l.tx * b, z = l.pz + dz / d * k * s + l.tz * b; if (free(x, z)) { l.x = x; l.z = z; return l } } l.off = 1; return l // nowhere to stand it: the junction still works, without this pole
}
export class Crossings {
  constructor(G) {
    this.G = G; const W = this.W = G.world; this.bin = new Map(); this.all = new Set(); this.wait = []; this.look(); this.open(W.zb); for (const t of W.C.on.values()) this.open(t.zb, t.id);
    W.C.hooks.push((t, on) => { if (on) { this.open(t.zb, t.id); const w = this.wait; this.wait = []; for (const [z, id] of w) if (id === undefined || W.C.on.has(id)) this.open([z], id) } else this.shut(t.id); this.lx = null })
  }
  known(x, z) { return this.W.core(x, z, 0) || !!this.W.C.tile(x, z) }
  open(L, id) { // work out both ends on the pavement, the lights and the streets that have to stop
    const W = this.W, N = this.G.net; for (const v of L || []) {
      const [x1, z1, x2, z2, tx, tz] = v, l = Math.hypot(x2 - x1, z2 - z1); if (l < 1.5) continue; const nx = (x2 - x1) / l, nz = (z2 - z1) / l, E = []; let later = 0;
      for (const [x, z, s] of [[x1, z1, -1], [x2, z2, 1]]) { let k = 0; for (; k < 16; k += .25) { const a = x + nx * s * k, b = z + nz * s * k; if (!this.known(a, b)) { later = 1; break } if (!W.road(a, b)) break } if (later || k >= 16) break; E.push([x + nx * s * (k + .75), z + nz * s * (k + .75)]) }
      if (later) { this.wait.push([v, id]); continue } if (E.length < 2) continue; const [A, B] = E, len = Math.hypot(B[0] - A[0], B[1] - A[1]), cx = (x1 + x2) / 2, cz = (z1 + z2) / 2; if (len > 36 || [A, B].some(p => W.road(p[0], p[1])) || this.shutOff(A[0], A[1], B[0], B[1])) continue;
      let c = null; for (const o of this.near(cx, cz, 40)) if (Math.min(Math.hypot(o.A[0] - A[0], o.A[1] - A[1]) + Math.hypot(o.B[0] - B[0], o.B[1] - B[1]), Math.hypot(o.A[0] - B[0], o.A[1] - B[1]) + Math.hypot(o.B[0] - A[0], o.B[1] - A[1])) < 4) c = o; // two carriageways without an island are one crossing
      const own = !c; c ||= { A, B, x: (A[0] + B[0]) / 2, z: (A[1] + B[1]) / 2, tx, tz, nx, nz, len, id, g: null, t: -1e9, E: [] }; for (const q of W.lights) { const dx = q.px - cx, dz = q.pz - cz; if (Math.abs(dx) > 12 || Math.abs(dz) > 12 || Math.abs(q.tx * tx + q.tz * tz) < .8) continue; if (Math.abs(dx * tx + dz * tz) < 8 && Math.abs(dx * nx + dz * nz) < l / 2 + 2) c.g = q.g }
      for (const [e, s] of N.near(cx, cz, 30)) { const q = N.at(e, s, 0); if (Math.abs(q.tx * tx + q.tz * tz) < .7) continue; let b = 1e9, bs = 0; for (let t = Math.max(0, s - 13); t <= Math.min(e.L, s + 13); t += .5) { const r = N.at(e, t, 0), d = Math.hypot(r.x - cx, r.z - cz); if (d < b) { b = d; bs = t } } if (b < Math.max(1.6, l / 2 - .5) && !(e.zb ||= []).some(o => o.c === c)) { e.zb.push({ s: bs, c }); c.E.push(e) } }
      if (own) { this.all.add(c); const k = key(c.x, c.z); let a = this.bin.get(k); if (!a) this.bin.set(k, a = []); a.push(c) }
    }
  }
  shut(id) { for (const c of [...this.all]) if (c.id === id) { this.all.delete(c); c.gone = 1; const a = this.bin.get(key(c.x, c.z)); a.splice(a.indexOf(c), 1); for (const e of c.E) e.zb = e.zb.filter(v => v.c !== c) } this.wait = this.wait.filter(v => v[1] !== id) }
  near(x, z, r) { const o = [], n = Math.ceil(r / K), i = Math.floor(x / K), j = Math.floor(z / K); for (let a = i - n; a <= i + n; a++) for (let b = j - n; b <= j + n; b++) for (const c of this.bin.get(a * 4096 + b) || []) if (Math.hypot(c.x - x, c.z - z) < r) o.push(c); return o }
  clean(x, z, X, Z) { const W = this.W, d = Math.hypot(X - x, Z - z), n = Math.ceil(d / .6); for (let i = 1; i <= n; i++) if (W.road(x + (X - x) * i / n, z + (Z - z) * i / n)) return false; return true } // can one walk there without stepping on a road?
  shutOff(x, z, X, Z) { const d = Math.hypot(X - x, Z - z), n = Math.ceil(d / .8); for (let i = 0; i <= n; i++) { const a = [[x + (X - x) * i / n, z + (Z - z) * i / n, .32]]; if (i && this.G.space.walls(a) || i > 1 && this.G.space.posts(a, 0)) return true } return false } // is something solid in the way?
  off(o) { const W = this.W; for (let d = .5; d < 24; d += .7) for (let i = 0, n = Math.ceil(d * 4) + 4; i < n; i++) { const a = i / n * 6.283, x = o.x + Math.sin(a) * d, z = o.z + Math.cos(a) * d; if (!W.road(x, z) && !W.road(x + Math.sin(a) * .5, z + Math.cos(a) * .5) && !(W.roof(x, z) > W.gh(x, z) + 2) && !this.shutOff(o.x, o.z, x, z)) return [x, z] } return null }
  take(o) { // go and cross at one of the zebras close by
    const L = []; for (const c of this.near(o.x, o.z, 46)) { if (c === o.zl && Math.random() < .85) continue; for (const [P, Q] of [[c.A, c.B], [c.B, c.A]]) { const d = Math.hypot(P[0] - o.x, P[1] - o.z); if (d < 32) L.push([d + Math.random() * 12, c, P, Q]) } } L.sort((a, b) => a[0] - b[0]);
    for (const [, c, P, Q] of L.slice(0, 5)) { const k = (Math.random() - .5) * 2.4, p = [P[0] + c.tx * k, P[1] + c.tz * k], q = [Q[0] + c.tx * k, Q[1] + c.tz * k], ok = v => !this.W.road(v[0], v[1]); if (!ok(p)) p.splice(0, 2, ...P); if (!ok(q)) q.splice(0, 2, ...Q); if (!this.clean(o.x, o.z, p[0], p[1])) continue; o.zc = { c, p, q, s: 0, t: 0 }; o.gx = p[0]; o.gz = p[1]; o.life = 40; return true } return false
  }
  left(c, now) { const s = (now / 1000 + c.g * 15) % 30; return s >= 15 ? 30 - s : 0 } // seconds of green man left
  step(o, dt, now) { // walk up, wait for the green man (or for the cars to stop), then go straight over: [x, z, speed]
    const z = o.zc, c = z.c; z.t += dt; if (c.gone) { o.zc = null; return null }
    if (z.s == 0) { if (Math.hypot(z.p[0] - o.x, z.p[1] - o.z) < .55) { z.s = 1; z.t = 0 } else if (z.t > 45) { o.zc = null; return null } else return [z.p[0], z.p[1], o.sp] }
    const d = Math.hypot(z.q[0] - o.x, z.q[1] - o.z); if (z.s == 1) {
      let go = false; o.hail = 0; if (c.g != null) { const l = this.left(c, now); go = l > 0 && l < 14 && d / (l - 1.2) < 2.2 && l > 2.5 && !this.busy(c, 1.2); if (go) z.v = Math.max(o.sp, d / (l - 1.2)) } else { c.t = now; const b = this.busy(c, 1); o.hail = b ? 1 : 0; go = z.t > .9 && !b } // no lights: a hand up, and wait until they have stopped
      if (go) { z.s = 2; z.t = 0; o.idle = 0; for (const m of this.G.life.peds) if (m.lead === o && !m.zc && Math.hypot(m.x - o.x, m.z - o.z) < 5) { const k = Math.max(-1.3, Math.min(1.3, (m.x - z.p[0]) * c.tx + (m.z - z.p[1]) * c.tz)); m.zc = { c, p: [m.x, m.z], q: [z.q[0] + c.tx * k * .6, z.q[1] + c.tz * k * .6], s: 2, t: 0, v: Math.max(z.v || 0, o.sp) + .1 }; m.pose = null } } else return [z.q[0], z.q[1], 0]
    }
    c.t = now; if (z.t > 2) o.hail = 0; if (d < .5 || z.t > 40) { o.zc = null; o.hail = 0; o.zl = c; o.zt = now + 15e3 + Math.random() * 25e3; o.life = 0; return null } return [z.q[0], z.q[1], Math.max(z.v || 0, o.sp, 1.25)]
  }
  busy(c, v0) { // is a car still coming at the zebra?
    for (const v of this.G.life.cars) { const dx = c.x - v.x, dz = c.z - v.z; if (Math.abs(dx) > 40 || Math.abs(dz) > 40) continue; const s = Math.hypot(v.vx, v.vz), al = dx * c.tx + dz * c.tz, ac = Math.abs(dx * c.nx + dz * c.nz); if (ac > c.len / 2 + 1) continue; if (Math.abs(al) < 1.7 + v.s.L / 2) return true; if (s > v0 && (al > 0) == (v.vx * c.tx + v.vz * c.tz > 0) && Math.abs(v.vx * c.tx + v.vz * c.tz) > s * .5 && Math.abs(al) < 6 + s * 2.6) return true } return false
  }
  stop(car, front, now) { // how far a driver has to the zebra where someone is waiting or walking
    let gap = 1e9; for (const [e, o] of [[car.e, 0], [car.nx, car.e.L]]) for (const v of e?.zb || []) { const c = v.c, d = v.s + o - car.sE - front - 2.3; if (d < -1.2 || d > 32) continue; const inn = !o && (v.s > 18 || v.s > e.L / 2); if (c.g != null && inn) { if (this.W.lightState(c.g, now) < (d < 6 && car.spd > 6 ? 1 : 2)) gap = Math.min(gap, d + .9) } if (now - c.t < 350 && d > car.spd * car.spd / 15 - 1) gap = Math.min(gap, d + .9) } return gap
  }
  // ---------- the lights and signs that go with them
  look() {
    const W = this.W, box = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z), tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t }, dark = new T.MeshStandardMaterial({ color: '#23272b', roughness: .5, metalness: .4 }), n = this.max = 90;
    const man = (x, walk) => { x.lineCap = 'round'; x.beginPath(); x.arc(64, 22, 11, 0, 7); x.fill(); x.lineWidth = 17; x.beginPath(); x.moveTo(64, 44); x.lineTo(64, 72); x.stroke(); x.lineWidth = 9; x.beginPath(); if (walk) { x.moveTo(64, 44); x.lineTo(42, 66); x.moveTo(64, 44); x.lineTo(86, 62) } else { x.moveTo(56, 42); x.lineTo(50, 72); x.moveTo(72, 42); x.lineTo(78, 72) } x.stroke(); x.lineWidth = 11; x.beginPath(); if (walk) { x.moveTo(62, 74); x.lineTo(44, 112); x.moveTo(66, 74); x.lineTo(74, 92); x.lineTo(88, 110) } else { x.moveTo(58, 74); x.lineTo(58, 113); x.moveTo(70, 74); x.lineTo(70, 113) } x.stroke() };
    const lamp = walk => tex(128, 128, x => { x.fillStyle = '#050505'; x.fillRect(0, 0, 128, 128); x.fillStyle = x.strokeStyle = '#fff'; man(x, walk) }), face = (t, y) => W.pool(new T.PlaneGeometry(.25, .25).translate(0, y, .115), new T.MeshBasicMaterial({ map: t }), n * 2);
    this.post = W.pool(mergeGeometries([new T.CylinderGeometry(.045, .055, 2.7, 8).translate(0, 1.35, 0), box(.3, .62, .2, 0, 2.35, .01), box(.32, .03, .16, 0, 2.66, .13), box(.32, .03, .12, 0, 2.36, .12)]), dark, n * 2, 1); this.red = face(lamp(0), 2.5); this.green = face(lamp(1), 2.2);
    const sg = tex(256, 256, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#1450a3'; x.fillRect(9, 9, 238, 238); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(128, 32); x.lineTo(232, 220); x.lineTo(24, 220); x.closePath(); x.fill(); x.fillStyle = x.strokeStyle = '#111'; x.save(); x.translate(70, 84); x.scale(.92, .92); man(x, 1); x.restore(); for (let i = 0; i < 5; i++) x.fillRect(66 + i * 27, 197, 15, 14) }), m = new T.MeshStandardMaterial({ map: sg, roughness: .5, emissive: '#fff', emissiveMap: sg, emissiveIntensity: .12 });
    this.pole = W.pool(mergeGeometries([new T.CylinderGeometry(.032, .032, 2.75, 8).translate(0, 1.375, 0), box(.58, .58, .03, 0, 2.42, .05)]), new T.MeshStandardMaterial({ color: '#8d9296', roughness: .5, metalness: .5 }), n * 2, 1); this.sign = W.pool(mergeGeometries([new T.PlaneGeometry(.56, .56).translate(0, 2.42, .068), new T.PlaneGeometry(.56, .56).rotateY(Math.PI).translate(0, 2.42, .032)]), m, n * 2); this.col = new T.Color()
  }
  update(cam, now) {
    if (this.lx == null || Math.hypot(cam.x - this.lx, cam.z - this.lz) > 14) {
      this.lx = cam.x; this.lz = cam.z; const W = this.W, R = this.G.q.hi ? 170 : 115, L = this.near(cam.x, cam.z, R).sort((a, b) => Math.hypot(a.x - cam.x, a.z - cam.z) - Math.hypot(b.x - cam.x, b.z - cam.z)).slice(0, this.max * 1.6), m = new T.Matrix4(); this.lit = []; let s = 0;
      for (const c of L) for (const [P, d] of [[c.A, 1], [c.B, -1]]) { const p = [2.15, -2.15, 1.85, -1.85].map(k => k * d).map(k => [P[0] + c.tx * k + c.nx * -d * .15, P[1] + c.tz * k + c.nz * -d * .15]).find(p => !W.road(p[0], p[1]) && !W.road(p[0] + c.nx * d * .35, p[1] + c.nz * d * .35) && !this.G.space.posts([[p[0], p[1], .12]], .15) && !this.G.space.fix.some(f => Math.hypot(f[0] - p[0], f[1] - p[1]) < f[2] + .2)); if (!p) continue; const y = W.hz(p[0], p[1]) + .12;
        if (c.g != null) { if (this.lit.length >= this.max * 2) continue; m.makeRotationY(Math.atan2(c.nx * d, c.nz * d)).setPosition(p[0], y, p[1]); for (const q of [this.post, this.red, this.green]) q.setMatrixAt(this.lit.length, m); this.lit.push(c) } else if (s < this.max * 2) { m.makeRotationY(Math.atan2(c.tx, c.tz)).setPosition(p[0], y, p[1]); this.pole.setMatrixAt(s, m); this.sign.setMatrixAt(s++, m) } }
      this.pole.count = this.sign.count = s; for (const q of [this.post, this.red, this.green]) q.count = this.lit.length; for (const q of [this.post, this.red, this.green, this.pole, this.sign]) { q.instanceMatrix.needsUpdate = true; q.visible = q.count > 0 } this.ph = null
    }
    const st = [0, 1].map(g => { const l = this.left({ g }, now); return l <= 0 ? 0 : l < 4 && (now / 350 | 0) % 2 ? 2 : 1 }), ph = st.join(); if (ph === this.ph) return; this.ph = ph; const C = this.col; this.lit.forEach((c, i) => { const s = st[c.g]; this.red.setColorAt(i, s ? C.setRGB(.05, .03, .03) : C.setRGB(2, .16, .1)); this.green.setColorAt(i, s == 1 ? C.setRGB(.15, 2, .6) : C.setRGB(.03, .05, .04)) }); for (const q of [this.red, this.green]) if (q.instanceColor) q.instanceColor.needsUpdate = true
  }
}
