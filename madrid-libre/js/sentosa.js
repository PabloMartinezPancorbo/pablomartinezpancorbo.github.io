// What you see from the south shore of Sentosa, shared by the beach and the reef break off it: rain forest behind the sand, rock islets with leaning palms, the ships waiting at anchor,
// the city far off, a cable car crossing overhead, a lifeguard's tower and the line of buoys that marks the swimming water. Everything is drawn in few pieces, so that a phone can carry it.
import * as T from 'three';
import { mergeGeometries as merge } from 'three/addons/utils/BufferGeometryUtils.js';
import { lcg } from './t1-art.js';
const PI = Math.PI, TAU = PI * 2, V = (x, y, z) => new T.Vector3(x, y, z);
export const tint = (g, c) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!/^(position|normal)$/.test(k)) g.deleteAttribute(k); const C = new T.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g };
export function palm(seed) { // a leaning trunk with rings, sixteen fronds with their leaflets, and coconuts
  const r = lcg(seed), L = [], lean = .5 + r() * 1.5, a0 = r() * 7, hh = 6.2 + r() * 2.4, at = t => [Math.cos(a0) * lean * t * t, hh * t, Math.sin(a0) * lean * t * t], N = 11; for (let i = 0; i < N; i++) { const a = at(i / N), b = at((i + 1) / N), A = V(...a), B = V(...b), d = B.clone().sub(A), w = .19 - .09 * i / N; L.push(tint(new T.CylinderGeometry(w * .92, w * 1.08, d.length() * 1.04, 9, 1, true).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())).translate(...A.add(B).multiplyScalar(.5).toArray()), i % 2 ? '#9a8260' : '#86704f')) } const top = at(1); for (let i = 0; i < 6; i++) L.push(tint(new T.SphereGeometry(.13, 8, 6).translate(top[0] + Math.cos(i * 1.05) * .2, top[1] - .16, top[2] + Math.sin(i * 1.05) * .2), i % 2 ? '#6a4a24' : '#7d8a34'));
  const F = [], col = [], G1 = new T.Color('#2f6a2a'), G2 = new T.Color('#7fa83c'), push = (a, b, c, k) => { F.push(...a, ...b, ...c); const q = G1.clone().lerp(G2, k); for (let i = 0; i < 3; i++) col.push(q.r, q.g, q.b) }; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + r() * .3, up = .75 - (i % 4) * .33 + r() * .15, len = 2.5 + r() * .7, C = Math.cos(a), S = Math.sin(a), P = t => { const d = t * len; return [top[0] + C * d * Math.cos(up * .6), top[1] + .05 + up * d - .42 * d * d * (.9 + .2 * (i % 3)) * .62, top[2] + S * d * Math.cos(up * .6)] }, M = 13; for (let j = 0; j < M; j++) { const t0 = j / M, t1 = (j + 1) / M, p = P(t0), q = P(t1), w = .62 * Math.sin(PI * Math.min(1, .12 + t0 * .9)) + .05; for (const s of [-1, 1]) { const e = [(p[0] + q[0]) / 2 - S * s * w + C * .22, (p[1] + q[1]) / 2 - .16 - w * .3, (p[2] + q[2]) / 2 + C * s * w + S * .22]; push(p, q, e, .15 + .6 * r()) } } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(F, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return [merge(L), g]
}
// copies of three kinds of palm at [x, y, z, size, turn]
export function palms(add, own, ph, at) {
  const trunk = ph({ vertexColors: true, roughness: .9 }), leaf = ph({ vertexColors: true, roughness: .55, side: 2 }), M = new T.Matrix4(), Q = new T.Quaternion();
  [1, 2, 3].map(k => palm(k * 7 + 1)).forEach(([a, b], k) => { const L = at.filter((_, i) => i % 3 == k); if (!L.length) return; for (const [g, m] of [[a, trunk], [b, leaf]]) { const o = add(new T.InstancedMesh(own(g), m, L.length)); L.forEach(([x, y, z, s, t], i) => o.setMatrixAt(i, M.compose(V(x, y - .1, z), Q.setFromAxisAngle(V(0, 1, 0), t), V(s, s, s)))); o.castShadow = true; o.computeBoundingSphere() } });
}
// ships at anchor, the towers of the city beyond them, the garden's tall "trees" and the great wheel
export function far(add, own, lum, rnd = lcg(23)) {
  const m = own(new T.MeshBasicMaterial({ vertexColors: true, fog: true, side: 2 })), L = [], lit = c => new T.Color(c).multiplyScalar(lum), b = (w, h, d, x, y, z, c) => L.push(tint(new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z), lit(c)));
  for (let i = 0; i < 15; i++) { const x = -420 + i * 62 + rnd() * 30, z = -330 - rnd() * 330, l = 34 + rnd() * 46, c = ['#7a2f28', '#2a3a5a', '#33413a', '#8a5a2a', '#4a4f58'][i % 5]; b(l, 5, 9, x, -.4, z, c); b(5, 9, 8, x + l * .4, 4, z, '#e8e8e4'); b(2, 4, 2, x + l * .42, 13, z, c); if (i % 3) for (let k = 0; k < 6; k++) b(l * .1, 2.4 + (k * 7 + i) % 4 * 1.7, 8, x - l * .4 + k * l * .125, 4.4, z, ['#c8502c', '#3a7ab0', '#d8a83a', '#5a8a5a', '#b8bcc0'][(k + i) % 5]) }
  for (let i = 0; i < 34; i++) { const x = -560 + i * 11 + rnd() * 6, hh = 26 + rnd() * 70 * Math.exp(-(((i - 15) / 11) ** 2)); b(8 + rnd() * 6, hh, 9, x, -1, -760, ['#9fb4c4', '#b8c8d4', '#8aa2b6', '#c8d4dc'][i % 4]) }
  for (let i = 0; i < 8; i++) { const x = -330 + i * 15, hh = 22 + (i * 5 % 9); L.push(tint(new T.CylinderGeometry(1.1, 1.9, hh, 8).translate(x, hh / 2, -700), lit('#8a4a6a')), tint(new T.CylinderGeometry(7, 1.4, 6, 12, 1, true).translate(x, hh + 2, -700), lit('#5a9a5a'))) }
  L.push(tint(new T.TorusGeometry(34, 1.3, 6, 40).translate(-215, 36, -720), lit('#d8e0e6'))); add(new T.Mesh(merge(L), m));
}
const lump = (r, x, y, z, s, c, sy = .8) => { const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .22 * Math.sin(p.getX(i) * 5.1 + x) * Math.sin(p.getY(i) * 4.3 + z) * Math.sin(p.getZ(i) * 4.7); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k) } g.computeVertexNormals(); return tint(g.scale(s, s * sy, s).rotateY(r() * 6).translate(x, y, z), c) };
// rock islets out in the water, each with its scrub and its palms. at: [x, z, radius]
export function isles(add, own, ph, at) {
  const r = lcg(17), L = [], P = [];
  for (const [x, z, R] of at) { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, d = R * (.72 + r() * .3); L.push(lump(r, x + Math.cos(a) * d, -.15 + r() * .3, z + Math.sin(a) * d * .7, .8 + r() * 1.5, ['#8a8274', '#77705f', '#9b9282', '#6b6456'][i % 4], .7)) } L.push(tint(new T.SphereGeometry(R * .85, 18, 8, 0, TAU, 0, PI / 2).scale(1, .28, .72).translate(x, -.05, z), '#d8c190')); for (let i = 0; i < 14; i++) L.push(lump(r, x + (r() - .5) * R * 1.1, R * .18 + r() * .5, z + (r() - .5) * R * .7, .6 + r() * 1.1, ['#3f7a34', '#2f6a30', '#5a8f3a'][i % 3])); for (let i = 0; i < Math.round(R / 1.4); i++) P.push([x + (r() - .5) * R, R * .16, z + (r() - .5) * R * .6, .7 + r() * .5, r() * 7]) }
  add(new T.Mesh(own(merge(L)), ph({ vertexColors: true, roughness: .95 }))).receiveShadow = true; palms(add, own, ph, P);
}
// the rain forest that closes the view inland: one crown, repeated
export function jungle(add, own, ph, ground, z0, z1, x0, x1, n) {
  const r = lcg(41), g = lump(lcg(3), 0, 0, 0, 1, '#ffffff', 1), m = ph({ roughness: .95 }), o = add(new T.InstancedMesh(own(g), m, n)), M = new T.Matrix4(), Q = new T.Quaternion(), C = new T.Color(); m.vertexColors = true;
  for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), d = r(), z = z0 + d * (z1 - z0), s = 1.6 + r() * 2.6 + d * 1.4, y = ground(x, z) + s * .5 + d * d * 9 * (.6 + .4 * Math.sin(x * .05)); o.setMatrixAt(i, M.compose(V(x, y, z), Q.setFromAxisAngle(V(0, 1, 0), r() * 7), V(s, s * (.75 + r() * .5), s))); o.setColorAt(i, C.set(['#2c5c2a', '#37702e', '#4a8434', '#23502a', '#5f9138'][i % 5])) }
  o.computeBoundingSphere(); return o;
}
// a cable car from one tower to the next and away over the water. returns tick(seconds)
export function cable(add, own, ph, ground, towers) {
  const steel = ph({ color: '#e6e8ea', roughness: .4, metalness: .5 }), line = own(new T.LineBasicMaterial({ color: '#3a4046' })), tops = towers.map(([x, z, h]) => { const y = Math.max(0, ground(x, z)); const o = add(new T.Mesh(new T.CylinderGeometry(.35, .8, h, 8), steel)); o.position.set(x, y + h / 2, z); const a = add(new T.Mesh(new T.BoxGeometry(3.4, .35, .6), steel)); a.position.set(x, y + h, z); return V(x, y + h, z) });
  const curve = new T.CatmullRomCurve3(tops.flatMap((p, i) => i < tops.length - 1 ? [p, p.clone().lerp(tops[i + 1], .5).add(V(0, -2.2, 0))] : [p])); add(new T.Line(own(new T.BufferGeometry().setFromPoints(curve.getPoints(60))), line));
  const body = own(new T.BoxGeometry(1.7, 1.5, 1.3)), glass = own(new T.BoxGeometry(1.74, .6, 1.34)), arm = own(new T.BoxGeometry(.09, 1.1, .09)), dark = ph({ color: '#1b2a36', roughness: .15, metalness: .6 }), cabs = [0, 1, 2, 3, 4, 5, 6].map(i => { const c = add(new T.Group()), a = new T.Mesh(arm, steel), b = new T.Mesh(body, ph({ color: ['#d8423a', '#f2f2ee', '#2f6ab0', '#e8a23a'][i % 4], roughness: .45 })), w = new T.Mesh(glass, dark); a.position.y = -.55; b.position.y = -1.85; w.position.y = -1.65; c.add(a, b, w); return c });
  const p = V(); return t => cabs.forEach((c, i) => { const u = (t * .012 + i / cabs.length) % 1; curve.getPoint(u, p); c.position.copy(p); c.rotation.z = .02 * Math.sin(t * 1.3 + i) });
}
// the lifeguard's tower: a hut on splayed legs, a ladder, and the flag that says you may swim
export function lifeguard(add, own, ph, x, y, z) {
  const wood = ph({ color: '#c8402c', roughness: .7 }), white = ph({ color: '#f4f1e8', roughness: .7 }), bx = (w, h, d, X, Y, Z, m, rx = 0, rz = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x + X, y + Y, z + Z); o.rotation.set(rx, 0, rz); o.castShadow = true; return add(o) };
  for (const a of [-1, 1]) for (const b of [-1, 1]) bx(.12, 2.5, .12, a * .95, 1.2, b * .95, white, -b * .09, a * .09);
  bx(2.3, .12, 2.3, 0, 2.45, 0, white); bx(2, .7, .08, 0, 2.86, .98, wood); for (const s of [-1, 1]) bx(.08, .7, 2, s * .98, 2.86, 0, wood); for (const a of [-1, 1]) for (const b of [-1, 1]) bx(.08, 1.5, .08, a * .98, 3.25, b * .98, white); bx(2.6, .1, 2.6, 0, 4.05, 0, wood);
  for (const s of [-1, 1]) bx(.06, 2.7, .06, s * .35, 1.2, 1.55, white, -.34); for (let i = 0; i < 7; i++) bx(.76, .05, .09, 0, .25 + i * .33, 1.93 - i * .117, white);
  bx(.05, 1.7, .05, 1.15, 4.9, -1.15, white); bx(.75, .24, .02, 1.52, 5.62, -1.15, ph({ color: '#d8302c', roughness: .8 })); bx(.75, .24, .02, 1.52, 5.38, -1.15, ph({ color: '#f2c21a', roughness: .8 }));
}
// a line of floats: swim inside it. returns tick(seconds)
export function buoys(add, own, ph, x0, x1, z, level = () => 0) {
  const g = own(new T.SphereGeometry(.22, 10, 8)), n = Math.round((x1 - x0) / 1.4), o = add(new T.InstancedMesh(g, ph({ roughness: .4 }), n)), M = new T.Matrix4(), C = new T.Color();
  for (let i = 0; i < n; i++) o.setColorAt(i, C.set(i % 4 < 2 ? '#e8542c' : '#f2c21a')); o.frustumCulled = false;
  const tick = t => { for (let i = 0; i < n; i++) { const x = x0 + i * 1.4, zz = z + .5 * Math.sin(i * .35); o.setMatrixAt(i, M.makeTranslation(x, level(x, zz) + .05 + .05 * Math.sin(t * 1.7 + i), zz)) } o.instanceMatrix.needsUpdate = true }; tick(0); return tick;
}
