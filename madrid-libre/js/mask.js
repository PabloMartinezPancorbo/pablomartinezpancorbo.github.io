// A face mask that is laid over the real face: for each head its own skin is read, and a cloth is stretched from cheek to cheek and from the nose to under the chin. Light copies share one of each kind.
import * as T from 'three';
import { mergeGeometries as merge } from 'three/addons/utils/BufferGeometryUtils.js';
export const MASK = { on: 0, L: {}, head: {} }; // on: everybody wears one
export const TINT = ['#8fc3dc', '#8fc3dc', '#a9d3e4', '#f2f4f5', '#f2f4f5', '#f2f4f5', '#1d1f24', '#26344d', '#c98a9a', '#4f7d62'];
const NU = 14, NV = 8, cl = (v, a, b) => Math.max(a, Math.min(b, v));
export function cloth(geo, ey, ear, gap = .004) { // geo: a head as it comes from the model, x, -z, y. ear: [height, forward]
  const P = geo.attributes.position, V = []; for (let i = 0; i < P.count; i++) { const y = P.getZ(i), z = -P.getY(i); if (y < ey + .02 && y > ey - .15 && z > ear[1]) V.push([P.getX(i), y, z]) }
  const G = []; for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const u = i / NU * 2 - 1, v = j / NV, w = .062 - .016 * v * v, x = u * w, y = ey - .015 - .017 * u * u * (1 - v) - v * (.096 - .022 * u * u); let z = -9; for (const q of V) if (Math.abs(q[0] - x) < .011 && Math.abs(q[1] - y) < .011) z = Math.max(z, q[2]); G.push([x, y, z]) }
  const at = (i, j) => G[j * (NU + 1) + i]; for (let k = 0; k < 6; k++) for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const g = at(i, j); if (g[2] < -1) { const m = [at(Math.max(0, i - 1), j), at(Math.min(NU, i + 1), j), at(i, Math.max(0, j - 1))].reduce((a, q) => Math.max(a, q[2]), -9); g[2] = m < -1 ? m : m - .006 } }
  for (let k = 0; k < 14; k++) for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const g = at(i, j); if (i && i < NU) g[2] = Math.max(g[2], (at(i - 1, j)[2] + at(i + 1, j)[2]) / 2); if (j && j < NV) g[2] = Math.max(g[2], (at(i, j - 1)[2] + at(i, j + 1)[2]) / 2) } // taut, like cloth
  const p = [], c = [], ix = []; for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const g = at(i, j), v = j / NV, fold = Math.max(0, Math.sin((v - .2) / .6 * Math.PI * 3)) * (v > .2 && v < .8 ? 1 : 0), e = i == 0 || i == NU || j == 0 || j == NV ? .9 : 1 - fold * .13; p.push(g[0], g[1], g[2] + gap + fold * .0012); c.push(e, e, e) } for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + NU + 1; ix.push(a, b, a + 1, b, b + 1, a + 1) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); const L = [g.toNonIndexed()], A = new T.Vector3(), B = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  for (const s of [0, NU]) for (const [j, dy] of [[1, .018], [NV - 1, -.026]]) { const q = at(s, j); A.set(q[0], q[1], q[2] + gap); B.set((s ? 1 : -1) * (gap > .006 ? .088 : .086), ear[0] + dy, ear[1] + .004); const d = B.clone().sub(A), o = new T.CylinderGeometry(.0011, .0011, d.length(), 4, 1, true).applyQuaternion(new T.Quaternion().setFromUnitVectors(up, d.clone().normalize())).translate(...A.clone().add(B).multiplyScalar(.5).toArray()), n = o.toNonIndexed(); n.deleteAttribute('uv'); n.setAttribute('color', new T.BufferAttribute(new Float32Array(n.attributes.position.count * 3).fill(1), 3)); L.push(n) }
  return merge(L)
}
export const maskOf = (hd, geo, ey, ear) => MASK.L[hd] ||= cloth(geo, ey, ear);
export const tint = () => TINT[Math.random() * TINT.length | 0]; void cl;
