// How a body with two legs moves. Nothing here knows about demons: give it bones with the right names and it stands, shifts its weight, walks and lunges like a person.
// The feet decide: each one is planted on the ground and stays there until it takes a step, and hip, knee, ankle and toes are worked out from where it stands.
import * as T from './vendor/three.module.min.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), clamp = T.MathUtils.clamp, mix = T.MathUtils.lerp, soft = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x) }, X1 = V(1), PI = Math.PI;
export { soft, clamp, mix };

// ---------- joints as muscles: every bone is pulled towards where it should be, overshoots a little and settles. set(b, name, x, y, z) says where
export const set = (b, n, x = 0, y = 0, z = 0) => { b[n].__to = [x, y, z] };
// lag: how quick each joint is next to the others. k: strength. z: damping, 1 for no overshoot
export function muscles(b, dt, k, z, lag) {
  const N = dt ? Math.max(1, Math.ceil(dt / .008)) : 1, h = dt / N; for (const n in b) { const o = b[n], to = o.__to; if (!to) continue; const c = o.__c ||= [...to], v = o.__v ||= [0, 0, 0], w = k * (lag[n] || 1); if (dt) for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) { v[j] += ((to[j] - c[j]) * w * w - 2 * z * w * v[j]) * h; c[j] += v[j] * h } else o.__c = c.map((_, j) => to[j]); o.rotation.set(...o.__c) }
}
// slow wandering that never repeats: for breath, sway and small tremors
export const drift = (t, s = 0) => (Math.sin(t + s) + Math.sin(t * 1.618 + s * 2.3) * .6 + Math.sin(t * .47 + s * 4.1) * .8) / 2.4;

// ---------- where the eyes go. The look jumps from one thing to the next, rests there, and jumps again
export function gaze(s, dt, t, wide = .6) { const g = s.gaze ||= { x: 0, y: 0, left: 1.2, n: 1 }; if ((g.left -= dt) < 0) { const r = Math.abs(Math.sin(++g.n * 127.1 + (s.seed || 0)) * 43758.5) % 1, r2 = Math.abs(Math.sin(g.n * 311.7) * 9631.3) % 1; g.y = r < .45 ? 0 : (r2 - .5) * 2 * wide; g.x = r < .45 ? 0 : (r - .7) * .35; g.left = r < .45 ? 1.6 + r2 * 3 : .9 + r2 * 1.6 } return g }

// ---------- the legs. a, b: thigh and shin. sole: height of the ankle when the foot is flat. heel, ball: from the ankle to where the foot rolls. L: hip joints seen from the pelvis
export function legs({ a, b: b2, sole, heel, ball, hip, names, toes }) {
  const MAX = (a + b2) * .992, F = [-1, 1].map(s => ({ s, x: s * .27, z: 0, h: 0, yaw: s * .2, on: true, q: 0, p: 0, toe: 0, y: sole, ax: 0, ay: sole, az: 0, from: {}, to: {}, dur: .5, sp: .4 })), M = new T.Matrix4(), D = new T.Matrix4(), I = new T.Matrix4(), W = { ph: 0, v: 0, vx: 0, vz: 0, moved: false, amp: 0 }; let was = null;
  const P = V(), A = V(), d = V(), fwd = V(), hx = V(), hy = V(), hz = V(), e3 = V(), Bm = new T.Matrix4(), qT = Q(), qH = Q(), qS = Q(), qF = Q(), qx = Q(), eu = new T.Euler(0, 0, 0, 'YXZ');
  // the ankle, when the foot is tipped by p about its heel (toes up, p > 0) or about the ball (heel up, p < 0)
  const ankle = (f, p) => { const c = p > 0 ? heel : ball, co = Math.cos(p), si = -Math.sin(p), y = -c[1], z = -c[2], y2 = y * co - z * si, z2 = y * si + z * co, oz = c[2] + z2; f.ax = f.x + Math.sin(f.yaw) * oz; f.az = f.z + Math.cos(f.yaw) * oz; f.ay = sole + c[1] + y2 + f.h };
  const lift = (f, to, dur, high, land = 0) => { f.on = false; f.q = 0; f.from = { x: f.ax, y: f.ay, z: f.az, p: f.p, yaw: f.yaw, toe: f.toe, h: f.h }; f.to = to; f.dur = dur; f.high = high; f.land = land };
  const fly = (f, q) => { const e = mix(q, soft(q), .72), g = f.from, t = f.to; f.x = t.x; f.z = t.z; f.yaw = mix(g.yaw, t.yaw, soft(q)); f.h = mix(g.h || 0, t.h || 0, soft(q)); f.p = mix(g.p, .04, soft(q / .5)) + f.land * soft((q - .5) / .42); f.toe = g.toe * (1 - soft(q / .35)); const k = f.land; ankle(f, k); f.ax = mix(g.x, f.ax, e); f.az = mix(g.z, f.az, e); f.ay = mix(g.y, f.ay, e) + f.high * Math.sin(PI * Math.min(1, q * 1.06) ** .85) };
  return {
    F, W, MAX,
    // G.home: [x, z, turned] for each foot. G.act: standing work, so no walking rhythm. G.sd: how long a step takes
    walk(dt, root, s, G) {
      if (root) { root.updateWorldMatrix(true, false); M.copy(root.matrixWorld); if (was && dt) { D.copy(I.copy(M).invert()).multiply(was); const e = D.elements, dx = e[12], dz = e[14], far = Math.hypot(dx, dz); if (far > 1.6) { for (const f of F) { f.on = true; f.x = G.home[f.s > 0 ? 1 : 0][0]; f.z = G.home[f.s > 0 ? 1 : 0][1]; f.p = 0 } } else { const turn = Math.atan2(e[8], e[10]); for (const f of F) { const mv = o => { const x = o.x, z = o.z; o.x = e[0] * x + e[8] * z + dx; o.z = e[2] * x + e[10] * z + dz; o.yaw = (o.yaw || 0) + turn }; f.on ? mv(f) : mv(f.from) } if (far > 1e-5) W.moved = true; const k = 1 - Math.exp(-dt * 11); W.vx += (-dx / dt - W.vx) * k; W.vz += (-dz / dt - W.vz) * k } } was = (was || new T.Matrix4()).copy(M) }
      if (!W.moved && dt) { const v = (s.v || 0) * .8; W.vx += (0 - W.vx) * Math.min(1, dt * 6); W.vz += (v - W.vz) * Math.min(1, dt * 6); for (const f of F) if (f.on) f.z -= W.vz * dt; else f.from.z -= W.vz * dt }
      const v = W.v = Math.hypot(W.vx, W.vz), go = v > .14 && !G.act; W.amp += ((go ? .45 + .55 * soft(v / 1.3) : 0) - W.amp) * (dt ? 1 - Math.exp(-dt * 5) : 1);
      if (go) { // a walk: each foot is in the air for a little over a third of the time, lands on the heel, rolls, and leaves from the toes
        const TT = Math.min(1.15 * (1 + .6 * Math.exp(-v * 1.1)), 2.7 / v), sw = .37; if (!W.on) { W.on = true; W.ph = F[0].az < F[1].az ? 0 : .5 } W.ph = (W.ph + dt / TT) % 1; W.T = TT; W.sw = sw;
        for (const [i, f] of F.entries()) { const p = (W.ph + i * .5) % 1, ahead = TT * (1 - sw) * .5, wide = .155; if (p < sw) { const to = { x: f.s * wide + W.vx * ahead, z: W.vz * ahead, yaw: f.s * .14 }; if (f.on) lift(f, to, TT * sw, .045 + .035 * soft(v), .3 * soft(v / .8)); f.to = to; f.q = Math.max(f.q, p / sw); fly(f, f.q) } else { if (!f.on) { f.on = true; f.q = 0; f.x = f.to.x; f.z = f.to.z; f.yaw = f.to.yaw } const u = f.sp = (p - sw) / (1 - sw), s1 = soft(v / .8); f.p = .3 * s1 * (1 - soft(u / .14)) - .78 * soft((u - .56) / .46) * (.45 + .55 * s1); f.toe = Math.max(0, -f.p) * .92; ankle(f, f.p) } }
      } else { W.on = false; const h = i => G.home[i], off = i => Math.hypot(F[i].x - h(i)[0], F[i].z - h(i)[1]) + Math.abs(F[i].yaw - h(i)[2]) * .3 + Math.abs(F[i].h - (h(i)[3] || 0)); for (const [i, f] of F.entries()) if (!f.on) { f.to = { x: h(i)[0], z: h(i)[1], yaw: h(i)[2], h: h(i)[3] || 0 }; f.q += dt / Math.max(.12, f.dur); if (f.q >= 1) { f.on = true; f.x = f.to.x; f.z = f.to.z; f.yaw = f.to.yaw; f.h = f.to.h || 0; f.p = f.land } else fly(f, f.q) } // one foot at a time, unless he's being thrown
        const o = [off(0), off(1)], i = o[0] > o[1] ? 0 : 1; for (const j of [i, 1 - i]) if (F[j].on && o[j] > (G.act ? .1 : .13) && (F[1 - j].on || o[j] > .95 && F[1 - j].q > .45)) lift(F[j], { x: h(j)[0], z: h(j)[1], yaw: h(j)[2], h: h(j)[3] || 0 }, (G.sd || .52) / (1 + Math.max(0, o[j] - .8) * 1.5), .07 + Math.min(.12, o[j] * .12), G.act ? .12 : .06);
        for (const f of F) if (f.on) { f.p += ((G.home[f.s > 0 ? 1 : 0][4] || 0) - f.p) * (dt ? 1 - Math.exp(-dt * 16) : 1); f.toe = Math.max(0, -f.p) * .9; ankle(f, f.p) } }
    },
    // how high the pelvis may be so that both feet can stay where they are; a heel comes up before a leg is torn off the ground
    room(px, pz, want) { let y = want; for (const f of F) { const h = f.on ? 0 : .02, dx = f.ax - px - f.s * hip[0], dz = f.az - pz, r = MAX * MAX - dx * dx - dz * dz; const top = f.ay + Math.sqrt(Math.max(.16, r)) - hip[1] + h; y = Math.min(y, top + (f.on ? .055 : .09)) } return y },
    // turns the bones so that the feet are where walk() put them. w: 1 for this, 0 to leave the legs as they are
    solve(b, w) {
      b.hips.updateMatrix(); const H = b.hips; for (const [i, f] of F.entries()) {
        const [n1, n2, n3] = names[i]; P.set(f.s * hip[0], hip[1], hip[2]).applyQuaternion(H.quaternion).add(H.position); A.set(f.ax, f.ay, f.az); d.copy(A).sub(P); let L = d.length();
        if (f.on && L > MAX) for (let k = 0; k < 14 && L > MAX && f.p > -1.05; k++) { f.p = Math.min(f.p, 0) - .075; ankle(f, f.p); A.set(f.ax, f.ay, f.az); d.copy(A).sub(P); L = d.length(); f.toe = -f.p * .92 }
        L = clamp(L, .32, MAX); d.normalize(); fwd.set(0, 0, 1).applyQuaternion(H.quaternion).multiplyScalar(.5); fwd.x += Math.sin(f.yaw) * .62 + f.s * .06; fwd.z += Math.cos(f.yaw) * .62; const bend = Math.acos(clamp((a * a + L * L - b2 * b2) / (2 * a * L), -1, 1)), knee = PI - Math.acos(clamp((a * a + b2 * b2 - L * L) / (2 * a * b2), -1, 1));
        hx.crossVectors(fwd, d); if (hx.lengthSq() < 1e-5) hx.set(1, 0, 0); hx.normalize(); hy.copy(d).negate(); hz.crossVectors(hx, hy).normalize(); Bm.makeBasis(hx, hy, hz); qT.setFromRotationMatrix(Bm).multiply(qx.setFromAxisAngle(X1, -bend)); qH.copy(H.quaternion).invert().multiply(qT); qS.copy(qT).multiply(qx.setFromAxisAngle(X1, knee)); eu.set(-f.p, f.yaw, 0); qF.setFromEuler(eu); qF.premultiply(qS.invert()); f.knee = knee;
        const put = (o, q) => w >= 1 ? o.quaternion.copy(q) : w > 0 && o.quaternion.slerp(q, w); put(b[n1], qH); put(b[n2], qx); put(b[n3], qF); const tz = b[toes[i]]; if (tz) tz.rotation.set(-f.toe * w, 0, 0) }
    }
  }
}

// ---------- a hand that holds on to something: shoulder and elbow turn so that the palm reaches a point. pole: where the elbow points, seen from the root
const S0 = V(), E0 = V(), dx = V(), ax = V(), ay = V(), az = V(), mA = new T.Matrix4(), qa = Q(), qb = Q(), qp = Q(), tmp = V();
export function hold(root, up, low, hand, at, a, b, pole, w) {
  if (w <= 0) return; root.updateWorldMatrix(false, true); up.getWorldPosition(S0); root.worldToLocal(S0); E0.copy(at); dx.copy(E0).sub(S0); const L = clamp(dx.length(), .2, (a + b) * .995); dx.normalize(); const bend = Math.acos(clamp((a * a + L * L - b * b) / (2 * a * L), -1, 1)), el = PI - Math.acos(clamp((a * a + b * b - L * L) / (2 * a * b), -1, 1));
  ax.crossVectors(dx, tmp.copy(pole)).normalize(); ay.copy(dx).negate(); az.crossVectors(ax, ay); mA.makeBasis(ax, ay, az); qa.setFromRotationMatrix(mA).multiply(qb.setFromAxisAngle(X1, bend)); up.parent.getWorldQuaternion(qp); root.getWorldQuaternion(qb).invert(); qp.premultiply(qb).invert(); qa.premultiply(qp); up.quaternion.slerp(qa, w); low.quaternion.slerp(qb.setFromAxisAngle(X1, -el), w); hand.quaternion.slerp(qb.identity(), w)
}

// ---------- a long thing held in a fist, or in two. The palm goes to `at`, the handle points along `dir`, and shoulder, elbow, forearm and wrist each do their share, as far as they go
// g: where the handle runs through the palm, seen from the wrist. a, b: upper arm and forearm. All in the space of the root
const wx = V(), wy = V(), wz = V(), el0 = V(), wr = V(), mH = new T.Matrix4(), qH0 = Q(), qR = Q(), qL = Q(), pl = V();
export function fist(root, up, low, hand, at, dir, { g, a, b, pole, w = 1, only = false }) {
  root.updateWorldMatrix(false, true); up.getWorldPosition(S0); root.worldToLocal(S0); wz.copy(dir).normalize(); pl.copy(pole).normalize(); el0.copy(S0).lerp(at, .45).addScaledVector(pl, .28); let far = 0;
  for (let i = 0; i < 4; i++) { wy.copy(el0).sub(at); wy.addScaledVector(wz, -wy.dot(wz)); if (wy.lengthSq() < 1e-6) wy.set(0, 1, 0); wy.normalize(); wx.crossVectors(wy, wz); wr.copy(at).addScaledVector(wx, -g[0]).addScaledVector(wy, -g[1]); dx.copy(wr).sub(S0); const L0 = dx.length(), L = clamp(L0, .2, (a + b) * .992); far = L0 - (a + b) * .97; dx.multiplyScalar(1 / L0); const c = (a * a + L * L - b * b) / (2 * L), h = Math.sqrt(Math.max(0, a * a - c * c)); az.copy(pl).addScaledVector(dx, -pl.dot(dx)).normalize(); el0.copy(S0).addScaledVector(dx, c).addScaledVector(az, h) }
  if (only) return { far, S: S0, wr };
  hold(root, up, low, hand, wr, a, b, pl, w); root.updateWorldMatrix(false, true); mH.makeBasis(wx, wy, wz); qH0.setFromRotationMatrix(mH); root.getWorldQuaternion(qR); qH0.premultiply(qR); low.getWorldQuaternion(qL).invert(); qH0.premultiply(qL); // the forearm takes half of the turning, as its two bones do
  const tw = 2 * Math.atan2(qH0.y, qH0.w), t2 = Math.atan2(Math.sin(tw), Math.cos(tw)) * .5; qx9.setFromAxisAngle(Y1, t2); low.quaternion.multiply(qI.identity().slerp(qx9, w)); qH0.premultiply(qx9.invert()); hand.quaternion.slerp(qH0, w); return { far }
}
const Y1 = V(0, 1, 0), qx9 = Q(), qI = Q();

// ---------- eyes that find someone. to: where he is, in the space of the root; eye: the middle of the eyes. Gives how far to turn, and whether he's in reach: past `max` to each side nobody can look
export function stare(s, to, eye, max, dt) { const x = to.x - eye.x, y = to.y - eye.y, z = to.z - eye.z, yaw = Math.atan2(x, z), pitch = -Math.atan2(y, Math.hypot(x, z)); s.sees = Math.abs(yaw) < max + (s.sees ? .12 : 0); return { yaw, pitch, on: s.on9 = (s.on9 ?? (s.sees ? 1 : 0)) + ((s.sees ? 1 : 0) - (s.on9 ?? 0)) * (dt ? 1 - Math.exp(-dt * 6) : 1) } }
// a blink takes a fifth of a second and comes every few seconds, now and then twice in a row
export function blink(s, dt) { const k = s.blk ||= { n: 1, left: 1.4, u: 9 }; k.u += dt; if ((k.left -= dt) < 0) { const r = Math.abs(Math.sin(++k.n * 91.7 + (s.seed || 0)) * 4517.3) % 1; k.u = 0; k.left = r < .18 ? .26 : 1.7 + r * 4.2 } return k.u < .07 ? soft(k.u / .07) : 1 - soft((k.u - .10) / .13) }

// ---------- a cloth round the hips that the thighs push aside. mesh: the skirt, in the space of the pelvis
export function drape(mesh, b, dt, { cols = 40, rows = 16, top = .1, low = -.6, thigh = .6, r0 = .262, r1 = .19, hip, names }) {
  const P = mesh.geometry.attributes.position, C = mesh.__c ||= (() => { const n = P.count, base = P.array.slice(), id = new Uint16Array(n), hang = new Float32Array(n); for (let i = 0; i < n; i++) { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2], c = Math.round((Math.atan2(x, z) / (2 * PI) + 1) * cols) % cols, r = clamp(Math.round((top - y) / (top - low) * (rows - 1)), 0, rows - 1); id[i] = r * cols + c; hang[i] = y } P.setUsage(T.DynamicDrawUsage); const R = new Float32Array(cols * rows), Y = new Float32Array(rows), cnt = new Float32Array(cols * rows); for (let i = 0; i < n; i++) { R[id[i]] += Math.hypot(base[i * 3], base[i * 3 + 2]); cnt[id[i]]++ } for (let i = 0; i < R.length; i++) R[i] = cnt[i] ? R[i] / cnt[i] : 0; for (let c = 0; c < cols; c++) for (let r = 1; r < rows; r++) if (!R[r * cols + c]) R[r * cols + c] = R[(r - 1) * cols + c]; for (let r = 0; r < rows; r++) Y[r] = top + (low - top) * r / (rows - 1); return { base, id, R, Y, now: new Float32Array(cols * rows), v: new Float32Array(cols * rows), want: new Float32Array(cols * rows) } })();
  const leg = names.map((n, i) => { const s = i ? 1 : -1, d = V(0, -1, 0).applyQuaternion(b[n].quaternion); return [V(s * hip[0], hip[1], hip[2]), d] }), W = C.want;
  for (let c = 0; c < cols; c++) { const an = c / cols * 2 * PI, ux = Math.sin(an), uz = Math.cos(an); let up = 0; for (let r = 0; r < rows; r++) { const i = r * cols + c, R = C.R[i]; let k = up * .985; for (let n = 0; n < 3; n++) { const x = ux * (R + k), y = C.Y[r], z = uz * (R + k); let more = 0; for (const [h, d] of leg) { const t = clamp((x - h.x) * d.x + (y - h.y) * d.y + (z - h.z) * d.z, 0, thigh), qx = x - h.x - d.x * t, qy = y - h.y - d.y * t, qz = z - h.z - d.z * t, l = Math.hypot(qx, qy, qz) || 1e-4, rad = mix(r0, r1, t / thigh); if (l < rad) more = Math.max(more, (rad - l) / Math.max(.35, Math.abs(qx * ux + qz * uz) / l)) } if (!more) break; k += Math.min(more, .2) } W[i] = up = Math.min(k, .6, r < 5 ? [.03, .07, .13, .22, .36][r] : 9) } }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * cols + c, a = r * cols + (c + 1) % cols, z = r * cols + (c + cols - 1) % cols, w = Math.max(W[i], (W[a] + W[z]) * .485); if (!dt) { C.now[i] = w; continue } if (w > C.now[i]) { C.v[i] = Math.min(3, (w - C.now[i]) / dt * .25); C.now[i] = w } else { C.v[i] += ((w - C.now[i]) * 90 - C.v[i] * 11) * Math.min(dt, .03); C.now[i] = Math.max(w, C.now[i] + C.v[i] * Math.min(dt, .03)) } }
  for (let i = 0; i < P.count; i++) { const k = C.now[C.id[i]], x = C.base[i * 3], z = C.base[i * 3 + 2], l = Math.hypot(x, z) || 1; P.array[i * 3] = x + x / l * k; P.array[i * 3 + 2] = z + z / l * k; P.array[i * 3 + 1] = C.base[i * 3 + 1] + k * .22 } P.needsUpdate = true
}

// ---------- more joints for a skin that was made with fewer. share(bone, x, y, z, local) gives [[bone, part], …] for a point of the skin at rest
export function rejoint(geo, names, share, invOf) {
  if (geo.userData.joints) return geo; const I = geo.attributes.skinIndex.array, W = geo.attributes.skinWeight.array, P = geo.attributes.position.array, n = P.length / 3, ix = Object.fromEntries(names.map((x, i) => [x, i])), p = V(), acc = new Map(), inv = {};
  for (let v = 0; v < n; v++) { acc.clear(); for (let j = 0; j < 4; j++) { const w = W[v * 4 + j]; if (!w) continue; const bn = names[I[v * 4 + j]], x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], l = share(bn, x, y, z, m => p.set(x, y, z).applyMatrix4(inv[m] ||= invOf(m))); for (const [to, k] of l || [[bn, 1]]) if (k > .003) acc.set(to, (acc.get(to) || 0) + w * k) } const top = [...acc].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((s, x) => s + x[1], 0); let left = 255; for (let j = 0; j < 4; j++) { const t = top[j], w = !t ? 0 : j === top.length - 1 ? left : Math.min(left, Math.round(t[1] / sum * 255)); I[v * 4 + j] = t ? ix[t[0]] : 0; W[v * 4 + j] = w; left -= w } }
  geo.userData.joints = true; return geo
}
