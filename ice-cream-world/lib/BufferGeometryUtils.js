// Joins several shapes with the same attributes into one, so that they are drawn in a single call.
import { BufferGeometry, BufferAttribute } from 'three';
export function mergeGeometries(L) {
  const g = new BufferGeometry(), idx = L.every(q => q.index); if (!idx) L = L.map(q => q.index ? q.toNonIndexed() : q);
  const names = Object.keys(L[0].attributes).filter(k => L.every(q => q.attributes[k])), total = L.reduce((s, q) => s + q.attributes.position.count, 0);
  for (const k of names) { const a = L[0].attributes[k], r = new a.array.constructor(total * a.itemSize); let o = 0; for (const q of L) { r.set(q.attributes[k].array, o); o += q.attributes[k].array.length } g.setAttribute(k, new BufferAttribute(r, a.itemSize, a.normalized)) }
  if (idx) { const I = []; let b = 0; for (const q of L) { const x = q.index.array; for (let i = 0; i < x.length; i++) I.push(x[i] + b); b += q.attributes.position.count } g.setIndex(I) } return g
}
