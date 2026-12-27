// Cloth with weight: a cape hung from the shoulders and two scarf tails, each a net of points pulled by gravity and wind.
// Neither can pass through the body, and the scarf always lies outside the cape.
import * as T from './vendor/three.module.min.js';
const V = (...a) => new T.Vector3(...a), clamp = T.MathUtils.clamp, NC = 13, NR = 9, SN = 17, ARC = Math.PI * .62;
// cape: { geometry (in torso space), L, R (radius at the hem) } or null. bones: torso, knees. knot: where the scarf is tied. back: how far a bag reaches behind him
export function wardrobe({ root, torso, knees, cape, knot, back = 0 }) {
  const M = new T.Matrix4(), I = new T.Matrix4(), RI = new T.Matrix4(), a = V(), b = V(), c = V(), n = V(), at = V(), last = V(), air = V(), up = V(0, 1, 0), pt = v => ({ p: v.clone(), q: v.clone() });
  let t = 0, live = false; const net = cape ? Array.from({ length: NR * NC }, () => pt(V())) : [], norm = net.map(() => V()), tails = [0, 1].map(() => Array.from({ length: SN }, () => pt(V())));
  // the cape at rest: a cone open at the front
  const rest = net.map((_, i) => { const r = i / NC | 0, v = r / (NR - 1), g = -ARC + (i % NC) / (NC - 1) * ARC * 2, R = .235 + (cape.R - .235) * v; return V(Math.sin(g) * R * 1.12, .6 - v * cape.L, .02 + Math.cos(g) * R) });
  // the drawn cape: every corner of the mesh hangs between four points of the net
  let bind = null; if (cape) { const p = cape.geometry.attributes.position, N = p.count, ix = new Uint16Array(N * 4), w = new Float32Array(N * 4), off = new Float32Array(N); for (let i = 0; i < N; i++) { const x = p.getX(i) / 1.1, z = p.getZ(i) - .02, u = clamp((Math.atan2(x, z) + ARC) / (ARC * 2), 0, 1) * (NC - 1), v = clamp((.6 - p.getY(i)) / cape.L, 0, 1) * (NR - 1), i0 = Math.min(NC - 2, u | 0), j0 = Math.min(NR - 2, v | 0), f = u - i0, g = v - j0; off[i] = Math.max(0, Math.hypot(x, z) - (.2 + (cape.R - .2) * v)); if (off[i] < .012) off[i] = 0; else off[i] = Math.min(.12, off[i] * .5 + .012); ix.set([j0 * NC + i0, j0 * NC + i0 + 1, (j0 + 1) * NC + i0, (j0 + 1) * NC + i0 + 1], i * 4); w.set([(1 - f) * (1 - g), f * (1 - g), (1 - f) * g, f * g], i * 4) } bind = { p, nn: cape.geometry.attributes.normal, ix, w, off, N } }
  const links = []; if (cape) for (let r = 0; r < NR; r++) for (let i = 0; i < NC; i++) { const k = r * NC + i; if (i < NC - 1) links.push([k, k + 1]); if (r < NR - 1) links.push([k, k + NC]); if (i < NC - 1 && r < NR - 1) links.push([k, k + NC + 1], [k + 1, k + NC]) } const long = links.map(([x, y]) => rest[x].distanceTo(rest[y]));

  // out of the body: an oval trunk, the head, the thighs and shins, and whatever is on his back
  const rx = y => y > .5 ? .2 : y > .2 ? .24 : y > -.2 ? .255 : .25, rz = y => y > .5 ? .17 : y > .2 ? .2 : y > -.2 ? .225 : .23;
  function clear(v, m, k) { a.copy(v).applyMatrix4(I); let hit = false; if (a.y < .62 && a.y > -.7) { const X = rx(a.y) + m, Z = rz(a.y) + m, e = (a.x / X) ** 2 + (a.z / Z) ** 2; if (e < 1) { const s = 1 / Math.sqrt(Math.max(e, .02)); a.x *= s; a.z *= s; hit = true } } if (a.y > .6) { const y = a.y - .84, d = Math.hypot(a.x, y, a.z), R = .215 + m; if (d < R && d > .01) { const s = R / d; a.x *= s; a.z *= s; a.y = .84 + y * s; hit = true } } if (back && a.y < .62 && a.y > -.05) { const z = a.z - back, d = Math.hypot(a.x, a.y - .28, z), R = .3 + m; if (d < R && d > .01) { const s = R / d; a.x *= s; a.y = .28 + (a.y - .28) * s; a.z = back + z * s; hit = true } } if (m > .07 && a.y > .8 && a.x * a.x + a.z * a.z < .34) { a.y = .8; hit = true } if (hit) v.copy(a.applyMatrix4(M)); for (const q of k) { const d = v.distanceTo(q), R = .15 + m; if (d < R && d > .001) v.sub(q).multiplyScalar(R / d).add(q) } }
  // out of the cape: over the nearest patch of it, on its outer side
  function over(v, m) { let best = 1e9, k = 0; for (let i = 0; i < net.length; i++) { const d = v.distanceToSquared(net[i].p); if (d < best) { best = d; k = i } } if (best > .16) return; const h = c.copy(v).sub(net[k].p).dot(norm[k]); if (h < m) v.addScaledVector(norm[k], m - h) }
  const normals = () => { for (let r = 0; r < NR; r++) for (let i = 0; i < NC; i++) { const k = r * NC + i; a.copy(net[r * NC + Math.min(NC - 1, i + 1)].p).sub(net[r * NC + Math.max(0, i - 1)].p); b.copy(net[Math.min(NR - 1, r + 1) * NC + i].p).sub(net[Math.max(0, r - 1) * NC + i].p); norm[k].crossVectors(b, a).normalize() } };
  const K = [V(), V(), V(), V()];
  // o: walk 0..1, wind, rise (his power lifts the cloth), scale
  function step(h, o, still) {
    const S = o.scale, gust = still ? 0 : .8 + .55 * Math.sin(t * .8) + .3 * Math.sin(t * 2.1 + 1) + o.wind, rise = o.rise || 0;
    if (cape) {
      for (let k = NC; k < net.length; k++) { const { p, q } = net[k], r = k / NC | 0, v = r / (NR - 1), i = k % NC; a.copy(p).sub(q).multiplyScalar(still ? .8 : .96); q.copy(p); p.add(a.clampLength(0, .12)); const f = Math.sin(t * 4.6 - r * .85 + i * .5) * (.6 + gust * .55 + o.walk * 1.3 + rise * 3); p.x += h * h * (gust * 1.7 + air.x * 1.2 + f * 1.1); p.y += h * h * (-11 + rise * (15 + 9 * Math.sin(t * 9 + i * 1.3 - r)) + o.walk * 1.2); p.z += h * h * (gust * 1.5 + air.z * 2.3 * v + f * 2.4 * v); if (rise) { b.copy(norm[k]).multiplyScalar(h * h * rise * 9); p.add(b) } b.copy(rest[k]).applyMatrix4(M); p.lerp(b, still ? .3 : (.10 * (1 - v) ** 2 + .006) * (1 - rise * .7)) }
      for (let it = 0; it < 4; it++) { for (let e = 0; e < links.length; e++) { const [x, y] = links[e], A = net[x].p, B = net[y].p; a.copy(B).sub(A); const d = a.length() || 1e-4, L = long[e] * S; if (d > L) { const s = (d - L) / d, fx = x < NC, fy = y < NC; if (fx && fy) continue; A.addScaledVector(a, fx ? 0 : s * (fy ? 1 : .5)); B.addScaledVector(a, fy ? 0 : -s * (fx ? 1 : .5)) } } for (let k = NC; k < net.length; k++) { const { p, q } = net[k]; b.copy(p); clear(p, .03, K); if (p.y < o.ground + .06) p.y = o.ground + .06; q.add(p).sub(b) } }
      normals()
    }
    tails.forEach((P, j) => { const seg = (.108 - j * .012) * S; P[0].p.copy(at).addScaledVector(up, -j * .02); P[0].q.copy(P[0].p); for (let i = 1; i < SN; i++) { const { p, q } = P[i]; a.copy(p).sub(q).multiplyScalar(still ? .8 : .965); q.copy(p); p.add(a); const w = i / SN, f = Math.sin(t * 6.2 - i * .72 + j * 1.9), g = Math.cos(t * 5.1 - i * .6 + j * 1.3), e = (.5 + gust * .55 + o.walk * .9 + rise * 2) * (.35 + w); p.x += h * h * (gust * (4.2 - o.walk * 1.6) + air.x * 2 + g * 5.2 * e + (j ? 1.6 : -.9) * (1 + o.walk)); p.y += h * h * (-5.4 + gust * 1.2 + o.walk * 1.5 + f * (4.6 - o.walk * 1.6) * e + rise * 17); p.z += h * h * (2.2 + gust * .9 + air.z * 2.6 + g * 1.8 * e) }
      for (let it = 0; it < 5; it++) { for (let i = 1; i < SN; i++) { const A = P[i - 1].p, B = P[i].p; a.copy(B).sub(A); const d = a.length() || 1e-4; a.multiplyScalar((d - seg) / d); if (i === 1) B.sub(a); else { A.addScaledVector(a, .5); B.addScaledVector(a, -.5) } } for (let i = 1; i < SN; i++) { const { p, q } = P[i]; b.copy(p); if (i > 1) clear(p, .075 + j * .02, K); if (cape) over(p, .085 + j * .035); if (p.y < o.ground + .12) p.y = o.ground + .12; q.add(p).sub(b) } } })
  }
  const W = {
    tails, net, norm, over, clear: (v, m) => clear(v, m, K),
    update(dt, time, o, calm) {
      t = calm ? 1.2 : time; root.updateWorldMatrix(true, true); M.copy(torso.matrixWorld); I.copy(M).invert(); knot.getWorldPosition(at); knees.forEach((k, i) => { K[i].setFromMatrixPosition(k.matrixWorld); b.set(0, -.3, 0).applyMatrix4(k.matrixWorld); K[i + 2].copy(b) }); const S = o.scale = b.setFromMatrixColumn(M, 0).length(); o.ground = root.position.y; c.setFromMatrixPosition(root.matrixWorld);
      // he carries his cloth with him: only the air he moves through pushes it back
      if (live) { n.copy(c).sub(last); const far = n.length() > 1.5; for (const l of [net, ...tails]) for (const x of l) { x.p.add(n); x.q.add(n) } n.multiplyScalar(-1 / Math.max(dt, .008)).clampLength(0, 6.5); if (far) n.set(0, 0, 0); air.lerp(n, 1 - Math.exp(-dt * 7)) } last.copy(c);
      const fresh = !live || calm; if (fresh) { net.forEach((x, i) => { x.p.copy(rest[i]).applyMatrix4(M); x.q.copy(x.p) }); if (cape) normals(); n.set(.25, -.5, 1).normalize().transformDirection(root.matrixWorld); if (n.y > -.2) n.y = -.4; tails.forEach((P, j) => P.forEach((x, i) => { x.p.copy(at).addScaledVector(n, i * .1 * S); x.q.copy(x.p) })); air.set(0, 0, 0); live = true }
      for (let i = 0; i < NC && cape; i++) { net[i].p.copy(rest[i]).applyMatrix4(M); net[i].q.copy(net[i].p) }
      const runs = fresh ? 50 : 2, h = fresh ? 1 / 60 : Math.min(dt, .034) / 2; for (let i = 0; i < runs; i++) step(h, o, calm);
      if (bind) { RI.copy(root.matrixWorld).invert(); const G = net.map(x => a.copy(x.p).applyMatrix4(RI).toArray()), H = norm.map(x => a.copy(x).transformDirection(RI).toArray()), { p, nn, ix, w, off, N } = bind, A = p.array, B = nn.array; for (let i = 0; i < N; i++) { let x = 0, y = 0, z = 0, X = 0, Y = 0, Z = 0; for (let j = 0; j < 4; j++) { const q = w[i * 4 + j], k = ix[i * 4 + j], g = G[k], u = H[k]; x += g[0] * q; y += g[1] * q; z += g[2] * q; X += u[0] * q; Y += u[1] * q; Z += u[2] * q } const o = off[i]; A[i * 3] = x + X * o; A[i * 3 + 1] = y + Y * o; A[i * 3 + 2] = z + Z * o; B[i * 3] = X; B[i * 3 + 1] = Y; B[i * 3 + 2] = Z } p.needsUpdate = nn.needsUpdate = true }
    }
  };
  return W;
}
export const TAIL = SN;
