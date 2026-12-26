// The conifers of Madrid: the stone pine with its umbrella, the Aleppo pine with its open, leaning crown, and the old cedar whose boughs hang in curtains. Every one is grown limb by limb; needles and bark come from photographs (ez-tree, MIT). Each kind has a full tree for close by and a light one for far away.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const V = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI, UP = V(0, 1, 0), rnd = s => () => { s = s * 1664525 + 1013904223 >>> 0; return s / 4294967296 };
const CELL = { stone: [0, .5], aleppo: [.5, .5], cedar: [0, 0], twig: [.5, 0] };
class Grow {
  constructor(seed) { this.r = rnd(seed); this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; this.b = [] }
  between(a, b) { return a + (b - a) * this.r() }
  // a flat piece of foliage: from its foot `p`, `u` is the way it grows and `s` half its width; it is lit as part of the round crown about `c`, and darker inside
  card(cell, p, u, s, c, dark = 1, lift = .35) {
    const [U0, V0] = CELL[cell], b = this.P.length / 3; for (const [i, j] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
      const q = p.clone().addScaledVector(s, i).addScaledVector(u, j), n = q.clone().sub(c).normalize(); n.y = n.y * .8 + lift; n.normalize(); this.P.push(q.x, q.y, q.z); this.N.push(n.x, n.y, n.z); this.U.push(U0 + .004 + (i + 1) / 2 * .492, V0 + .004 + j * .492); const k = dark * (j ? 1 : .72); this.C.push(k, k, k) } this.I.push(b, b + 1, b + 2, b, b + 2, b + 3)
  }
  // a limb: a tapering tube through points, with the bark wrapped around it
  limb(pts, r0, r1, sides, seg = 4) {
    const c = new T.CatmullRomCurve3(pts), n = Math.max(2, seg * (pts.length - 1)), L = c.getLength(), P = [], N = [], U = [], I = [], rep = Math.max(1, Math.round(r0 * 2 * PI / .8)); let X = V(1, 0, 0); for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPoint(t), d = c.getTangent(t); X = X.sub(d.clone().multiplyScalar(X.dot(d))).normalize(); const Y = V().crossVectors(d, X), foot = r0 > .16 ? 1 + .55 * Math.exp(-t * L / .35) : 1, R = (r0 + (r1 - r0) * t) * foot; for (let j = 0; j <= sides; j++) { const a = j / sides * 2 * PI, v = X.clone().multiplyScalar(Math.cos(a)).addScaledVector(Y, Math.sin(a)); P.push(p.x + v.x * R, p.y + v.y * R, p.z + v.z * R); N.push(v.x, v.y, v.z); U.push(j / sides * rep, t * L / 1.1) } } for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { const a = i * (sides + 1) + j, b = a + sides + 1; I.push(a, a + 1, b, a + 1, b + 1, b) }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); this.b.push(g); return c
  }
  leaves() { const g = new T.BufferGeometry(); for (const [k, a, n] of [['position', this.P, 3], ['normal', this.N, 3], ['uv', this.U, 2], ['color', this.C, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, n)); g.setIndex(this.I); return g }
  wood() { return mergeGeometries(this.b) }
  // both in one shape, with the wood painted from the patch of bark in the corner of the picture of the needles
  whole() { const w = this.wood(), uv = w.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, .9844, .0156); w.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(uv.count * 3).fill(1), 3)); return mergeGeometries([this.leaves(), w]) }
}
const dirOf = (a, e) => V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e));

// Pinus pinea: a bare trunk that forks high up; the limbs open like the ribs of an umbrella and carry a flat, dense dome
function stone(far) {
  const G = new Grow(21), r = G.r, H = 10.6, F = 6.1, c = V(.25, 6.6, 0), top = G.limb([V(0, -.3, 0), V(.12, 2, .05), V(-.05, 4.2, .1), V(.1, F, 0)], .3, .2, far ? 5 : 10, far ? 1 : 4), n = far ? 4 : 8, tips = [];
  for (let i = 0; i < n; i++) { const a = (i + r() * .5) / n * 2 * PI, R = G.between(2.3, 4.3), y = H - .9 - R * R * .075 + r() * .3, s = top.getPoint(far ? 1 : G.between(.86, 1)); const m = V(Math.cos(a) * R * .38, F + (y - F) * .52, Math.sin(a) * R * .38), e = V(Math.cos(a) * R, y - .6, Math.sin(a) * R); G.limb([s, m, e], .13, .045, far ? 3 : 6, far ? 1 : 3); tips.push([m, e]); if (!far) for (const k of [-1, 1]) { const b = a + k * G.between(.35, .7), q = R * G.between(.75, 1.05); G.limb([m.clone().lerp(e, .3), V(Math.cos(b) * q, y - .5, Math.sin(b) * q)], .06, .02, 4, 2) } }
  const dome = (R, a) => V(Math.cos(a) * R, H - .75 - R * R * .078, Math.sin(a) * R);
  if (far) { for (let i = 0; i < 11; i++) { const R = i ? 1.4 + (i % 3) * 1.1 : 0, a = i * 2.4, p = dome(R, a), b = a + PI / 2 + (r() - .5); G.card('stone', p.add(V(0, -1.5, 0)), V(Math.cos(a) * .3, 2.9, Math.sin(a) * .3), V(Math.cos(b), 0, Math.sin(b)).multiplyScalar(2.1), c, .92) } for (let i = 0; i < 3; i++) { const b = i * PI / 3; G.card('stone', V(0, H - 2.7, 0), V(0, 3.3, 0), V(Math.cos(b), 0, Math.sin(b)).multiplyScalar(4.4), c, .85) } return G }
  for (let i = 0; i < 74; i++) { const R = Math.sqrt((i + .5) / 74) * 4.75, a = i * 2.39996 + r() * .3, p = dome(R, a), w = G.between(1.05, 1.5), out = V(Math.cos(a), 0, Math.sin(a)), u = V(0, 1, 0).addScaledVector(out, R * .13 + (r() - .5) * .3).normalize().multiplyScalar(G.between(1.7, 2.25)); p.y -= 1.1 + r() * .35; for (let k = 0; k < 2; k++) { const b = r() * PI + k * PI / 2; G.card('stone', p, u, V(Math.cos(b), (r() - .5) * .3, Math.sin(b)).multiplyScalar(w), c, G.between(.86, 1.1)) } }
  // the dark underside, and the fringe that hangs a little at the edge
  for (let i = 0; i < 26; i++) { const R = G.between(1, 4.1), a = i * 2.4, p = dome(R, a); p.y -= 1.5; const out = V(Math.cos(a), 0, Math.sin(a)); G.card('stone', p.clone().addScaledVector(out, -.6), out.clone().multiplyScalar(2).add(V(0, .5, 0)), V(-out.z, (r() - .5) * .5, out.x).multiplyScalar(1.35), c, .52, .1) }
  return G
}
// Pinus halepensis: a trunk that leans and bends, few limbs, and light tufts at their ends with sky in between
function aleppo(far) {
  const G = new Grow(77), r = G.r, tr = G.limb([V(0, -.3, 0), V(.3, 2.6, .1), V(.75, 5.4, -.15), V(.55, 8.2, .1), V(.95, 11, 0)], .27, .05, far ? 5 : 9, far ? 1 : 4), n = far ? 6 : 15, c = V(.6, 7.4, 0), tuft = (p, d, s, k) => { for (let j = 0; j < (far ? 1 : 2); j++) { const b = r() * PI + j * PI / 2, u = d.clone().multiplyScalar(.55).add(V(0, .75, 0)).normalize(), w = V(Math.cos(b), 0, Math.sin(b)); w.addScaledVector(u, -w.dot(u)).normalize(); G.card('aleppo', p.clone().addScaledVector(u, -s * .35), u.multiplyScalar(s * 1.7), w.multiplyScalar(s), c, k) } };
  for (let i = 0; i < n; i++) { const t = .4 + .58 * (i + r() * .6) / n, p = tr.getPoint(Math.min(.99, t)), a = i * 2.4 + r() * .7, L = (1.15 - t) * G.between(4.2, 7) + .5, e = G.between(.1, .55), d = dirOf(a, e), q = p.clone().addScaledVector(d, L), m = p.clone().addScaledVector(d, L * .5).add(V(0, -.25, 0)); q.y += .35; G.limb([p, m, q], .085 * (1.35 - t), .022, far ? 3 : 5, far ? 1 : 3); if (far) { tuft(q, d, 1.9, .95); tuft(m, d, 1.5, .75); continue } for (let k = 0; k < 6; k++) { const f = .42 + k * .13, s = p.clone().lerp(q, f), b = a + (k % 2 ? 1 : -1) * G.between(.5, 1.3), dd = dirOf(b, G.between(.15, .7)), z = s.clone().addScaledVector(dd, G.between(.35, 1.1) * (1.25 - f * .5)); if (k < 4) G.limb([s, z], .025, .01, 3, 1); tuft(z, dd, G.between(.75, 1.15), G.between(.72, 1.1)) } tuft(q, d, 1.05, 1.08) }
  tuft(tr.getPoint(1), UP, far ? 1.7 : 1.1, 1.1); return G
}
// Cedrus: a tall trunk seen between the boughs, each of another length, that go out almost flat and let their twigs hang; the tip nods
function cedar(far) {
  const G = new Grow(5), r = G.r, H = 15.4, tr = G.limb([V(0, -.3, 0), V(.06, 5, .04), V(-.05, 10, 0), V(.12, H - .8, .05), V(.5, H, .15)], .36, .025, far ? 5 : 10, far ? 1 : 4), n = far ? 26 : 50;
  for (let i = 0; i < n; i++) {
    const t = Math.min(.985, (i + r() * 1.6) / n), y = 2.1 + t * (H - 2.9), a = i * 2.39996 + (r() - .5) * 1.3, L = Math.max(.7, (5.1 * (1 - t) ** .8 + .55) * G.between(.5, 1.18) * (t < .1 ? .75 : 1)), rise = G.between(-.12, .3) - .16 * (1 - t), p = tr.getPoint(Math.min(.97, (y + .3) / (H + .3))), out = V(Math.cos(a), rise, Math.sin(a)), side = V(-Math.sin(a), 0, Math.cos(a)), c = V(p.x, y - 2.4, p.z), h = Math.min(2.7, (.6 + L * .46) * G.between(.8, 1.2)), k = G.between(.78, 1.12);
    if (!far && L > 1.6) G.limb([p, p.clone().addScaledVector(out, L * .5), p.clone().addScaledVector(out, L * .85).add(V(0, -L * .12, 0))], .035 + L * .012, .012, 4, 2);
    // the bough's picture lies on its side: the rib runs along the width, twigs hang below. Some open like a roof, some hang straight, and side boughs leave from the middle
    const spray = (q, d, l, w, z, kk) => { const sd = V(-d.z, 0, d.x).normalize(), dn = V(0, -1, 0).addScaledVector(sd, w).normalize().multiplyScalar(z); G.card('cedar', q.clone().addScaledVector(d, l * .5).addScaledVector(dn, .82).add(V(0, .12, 0)), dn.clone().multiplyScalar(-1), d.clone().multiplyScalar(l * .5), c, kk, .34) };
    if (far) { spray(p, out, L * 1.08, (i % 3 - 1) * .5, h * 1.05, k); continue }
    spray(p, out, L, -G.between(.35, 1.1), h, k); spray(p, out, L * .94, G.between(.35, 1.1), h, k); spray(p, out, L * G.between(.8, 1.05), G.between(-.15, .15), h * .85, k * .85);
    if (L > 1.7) for (const f of L > 3 ? [.3, .5, .68] : [.45]) for (const s of [-1, 1]) { if (r() < .2) continue; const d = out.clone().multiplyScalar(G.between(.5, 1)).addScaledVector(side, s).add(V(0, G.between(-.25, .1), 0)).normalize(); spray(p.clone().addScaledVector(out, L * f), d, L * (1.02 - f) * G.between(.5, .75), G.between(-.5, .5), h * G.between(.55, .8), k * G.between(.95, 1.1)) }
  }
  const e = tr.getPoint(.93); for (let k = 0; k < (far ? 1 : 3); k++) { const b = k * PI / 3; G.card('twig', e.clone().add(V(0, -.5, 0)), V(.35, 1.9, .1), V(Math.cos(b), 0, Math.sin(b)).multiplyScalar(.6), V(0, H - 3, 0)) } return G
}
const KIND = [stone, aleppo, cedar]; let M = null;
export function matters(uTime) {
  if (M) return M; const L = new T.TextureLoader(), load = (n, srgb, rep) => { const t = L.load(`trees/${n}.webp`); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; return t };
  const needle = new T.MeshStandardMaterial({ map: load('needles', 1), alphaTest: .4, side: T.DoubleSide, roughness: .9, vertexColors: true }); needle.onBeforeCompile = s => foliage(s, uTime, .6);
  M = { needle, leaf: load('leaves', 1), bark: new T.MeshStandardMaterial({ map: load('bark', 1, 1), normalMap: load('barkn', 0, 1), roughness: .95, color: '#a9b3b3' }), grey: new T.MeshStandardMaterial({ map: load('bark2', 1, 1), normalMap: load('bark2n', 0, 1), roughness: .95, color: '#c9c8c2' }) }; return M
}
// How leaves take light: as one round crown whatever way each one faces, a little of the sun through them, no wet shine; one seen on its edge fades, so that no crown shows streaks; and far away, where a picture gets small, they keep their fullness. They sway.
export function foliage(s, uTime, sway = 1) {
  s.uniforms.uTime = uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{ float ww = instanceMatrix[3].x + instanceMatrix[3].z; transformed.xz += sin(uTime * 1.3 + ww + position.y * .7 + position.x) * ${(.045 * sway).toFixed(3)} * vec2(1., .6); }`);
  s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', '{ vec2 q = vMapUv * vec2(textureSize(map, 0)), a = dFdx(q), b = dFdy(q); diffuseColor.a *= 1. + max(0., .5 * log2(max(dot(a, a), dot(b, b)))) * .2; vec3 fn = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); diffuseColor.a *= smoothstep(.1, .45, abs(dot(fn, normalize(vViewPosition)))); }\n#include <alphatest_fragment>').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);').replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * reflectedLight.directDiffuse * .25 - reflectedLight.directSpecular * .85 - reflectedLight.indirectSpecular * .6;\n#include <opaque_fragment>')
}
// Where which one grows: [lat, lon, metres, share of conifers, stone, Aleppo, cedar]
const WOODS = [[40.4590, -3.7220, 560, .92, .62, .36, .02], [40.4310, -3.7270, 700, .5, .3, .15, .55], [40.4470, -3.7290, 1300, .62, .42, .24, .34], [40.4190, -3.7560, 2900, .74, .82, .15, .03], [40.4147, -3.6833, 760, .3, .46, .16, .38], [40.4185, -3.7180, 420, .4, .3, .1, .6], [40.4020, -3.7170, 1500, .5, .62, .33, .05]];
export class Pines {
  constructor(W, q, uTime) {
    const m = matters(uTime), n = [q.near, q.near / 2, q.near / 2], f = [q.far * .8, q.far * .6, q.far * .5].map(Math.ceil); this.W = W; this.q = q; this.own = [];
    this.K = KIND.map((k, i) => { const a = k(0), b = k(1); return { a: W.pool(a.leaves(), m.needle, n[i] | 0, 1), b: W.pool(a.wood(), m.bark, n[i] | 0, 1), f: W.pool(b.whole(), m.needle, f[i]) } });
    this.all = this.K.flatMap(k => [k.a, k.b, k.f]); this.m = new T.Matrix4(); this.Q = new T.Quaternion(); this.p = V(); this.s = V(); this.e = new T.Euler()
  }
  // Chosen once for each tree, from the ground it stands on and the park it is in. Pines keep together in groves. 0 = a broad-leaved tree
  kind(v) {
    if (v.k !== undefined) return v.k; const [x, , z, r] = v, g = this.W.surface(x, z); if (g == 'pave' || g == 'road') return v.k = 0; this.woods ||= WOODS.map(w => [...this.W.ll(w[0], w[1]), ...w.slice(2)]); const w = this.woods.find(w => Math.hypot(w[0] - x, w[1] - z) < w[2]) || [0, 0, 0, .34, .5, .22, .28], gr = Math.sin(x * .031 + 1.3) * Math.sin(z * .027 + .4) + .6 * Math.sin((x + z) * .061) * Math.cos((x - z) * .053), h = (r * 7919.37 + Math.abs(x * 13.17 + z * 7.31)) % 1, h2 = (r * 3571.7 + Math.abs(x * 5.77 - z * 3.13)) % 1; if (h > w[3] + gr * .34 * (1 - Math.abs(w[3] - .5))) return v.k = 0; const t = h2 * .75 + (Math.sin(x * .019) * Math.sin(z * .023) + 1) * .125; return v.k = t < w[4] ? 1 : t < w[4] + w[5] ? 2 : 3
  }
  begin() { for (const o of this.all) o.count = 0 }
  put(v, d) { const k = this.K[v.k - 1], near = d < this.q.treeR && k.a.count < k.a.instanceMatrix.count, r = v[3], r2 = r * 91.7 % 1, s = (v.s || .74 + r * .56), w = s * (.9 + r2 * .22); this.m.compose(this.p.set(v[0], v[1], v[2]), this.Q.setFromEuler(this.e.set((r2 - .5) * .07, r * 77, (r * 37 % 1 - .5) * .07)), this.s.set(w, s, w)); for (const I of near ? [k.a, k.b] : [k.f]) if (I.count < I.instanceMatrix.count) I.setMatrixAt(I.count++, this.m) }
  end() { for (const o of this.all) { o.instanceMatrix.needsUpdate = true; o.visible = o.count > 0 } }
}
