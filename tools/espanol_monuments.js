// Builds Español Visual's five monuments from Madrid Libre's own code and packs each one for the web.
// Runs in a browser, driven by tools/espanol_bake.py. A small stand-in plays the part of the game's city;
// the result is cut into regions, set down beside the road, merged by material and packed (see pack below).
import * as T from 'three';
import { landmarks } from '../madrid-libre/js/landmarks.js';
import { kio } from '../madrid-libre/js/castilla.js';
import { People } from '../madrid-libre/js/people.js';
import { grain } from '../madrid-libre/js/matter.js';
import { U } from '../madrid-libre/js/world.js';
import { SPOTS, GAP, roadX, lean } from '../espanol-visual/road.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { stops, houses, street } from './espanol_stops.js';
import { rooms } from './espanol_rooms.js';

// from the real city's coordinates to their place beside the road
const placing = (k, data) => {
  const s = SPOTS[k], z = -s.at * GAP, turn = s.turn + (s.side ? 0 : lean(z));
  return new T.Matrix4().makeTranslation(roadX(z) + s.side * s.off, 0, z).multiply(new T.Matrix4().makeRotationY(turn)).multiply(new T.Matrix4().makeScale(s.scale, s.scale, s.scale)).multiply(new T.Matrix4().makeTranslation(-s.from[0], -(data.ground[k] || 0), -s.from[1]));
};

// ---------- the monuments, built by the game and cut apart
const SOUTH = 446;
const HUBS = { sol: [-890, 302, 100], mayor: [-1211, 436, 80], cibeles: [62, 28, 112], alcala: [368, -75, 36] };
const hubAt = (x, z) => { for (const k in HUBS) { const [hx, hz, r] = HUBS[k]; if ((x - hx) ** 2 + (z - hz) ** 2 < r * r) return k } return null };

// Plaza Mayor's long roof and wall triangles run past the side that is left open: cut them there, or they stick out as blades
const ends = [new T.Box3(), new T.Box3()]; // the cross-section of each cut wing
function clipSouth(geo, m) {
  const p = geo.attributes.position, v = new T.Vector3(), names = Object.keys(geo.attributes), out = {}; for (const n of names) out[n] = []; let cut = false;
  const corner = i => names.map(n => { const a = geo.attributes[n]; return Array.from(a.array.subarray(i * a.itemSize, (i + 1) * a.itemSize)) }), push = c => names.forEach((n, k) => { for (const x of c[k]) out[n].push(x) });
  for (let i = 0; i + 2 < p.count; i += 3) {
    const q = [0, 1, 2].map(j => { v.fromBufferAttribute(p, i + j).applyMatrix4(m); return { p: v.clone(), d: v.z - SOUTH, k: hubAt(v.x, Math.min(v.z, 480)) === 'mayor', c: null } });
    if (!q.some(a => a.k) || !(q.some(a => a.d > 0) && q.some(a => a.d < 0))) { for (let j = 0; j < 3; j++) push(corner(i + j)); continue }
    cut = true; q.forEach((a, j) => a.c = corner(i + j)); const poly = [];
    q.forEach((a, j) => { const b = q[(j + 1) % 3]; if (a.d <= 0) poly.push(a.c); if (a.d < 0 !== b.d < 0) { const t = a.d / (a.d - b.d), at = a.p.clone().lerp(b.p, t); if (at.y > 9) ends[at.x < HUBS.mayor[0] ? 0 : 1].expandByPoint(at); poly.push(a.c.map((l, n) => l.map((x, y) => x + (b.c[n][y] - x) * t))) } });
    for (let j = 1; j + 1 < poly.length; j++) { push(poly[0]); push(poly[j]); push(poly[j + 1]) }
  }
  if (!cut) return geo; const g = new T.BufferGeometry(); for (const n of names) { const a = geo.attributes[n]; g.setAttribute(n, new T.BufferAttribute(new a.array.constructor(out[n]), a.itemSize, a.normalized)) } return g;
}

async function monuments(data, sol, people) {
  const grp = new T.Group(), noop = () => { };
  const ground = (x, z) => data.ground[hubAt(x, z) || 'sol'];
  const flat = new T.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); flat.needsUpdate = true;
  const rough = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); rough.needsUpdate = true;
  const base = { grp, C: { geo(p, u, I) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); if (u) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(u), 2)); I = new Uint32Array(I); g.setIndex(new T.BufferAttribute(I, 1)); g.computeVertexNormals(); const n = g.attributes.normal.array; let s = 0; for (let i = 1; i < n.length; i += 3) s += n[i]; if (s < 0) { for (let i = 0; i < I.length; i += 3) { const q = I[i]; I[i] = I[i + 1]; I[i + 1] = q } g.computeVertexNormals() } return g } }, gt: { wall: { normalMap: flat, roughnessMap: rough }, pave: { normalMap: flat, roughnessMap: rough }, road: { normalMap: flat, roughnessMap: rough } }, gh: ground, hz: ground, pal: data.pal, tops: [], lamps: new Map(), trees: new Map(), seats: [], uTime: { value: 0 }, mWater: new T.MeshStandardMaterial({ color: '#2c5b5a', roughness: .1, normalMap: flat }), mPave: new T.MeshStandardMaterial({ color: '#b9ab98', roughness: .9 }), mLamp: new T.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffd89a', emissiveIntensity: .4 }),
    thin: { add: (m, g = grp) => { g.add(m); return m }, fixed: noop }, pool(geo, mat, n, shadow) { const m = new T.InstancedMesh(geo, mat, n); m.count = 0; m.castShadow = !!shadow; grp.add(m); return m } };
  // anything else the game would ask of its city (walls, collisions, seats) does nothing here
  const world = new Proxy(base, { get: (o, k) => k in o ? o[k] : noop, set: (o, k, v) => (o[k] = v, true) });
  landmarks(world, people, data.horse, { hi: false, post: false }, sol);
  grp.updateMatrixWorld(true);

  const out = {}, to = {}; for (const k in HUBS) { out[k] = new T.Group(); to[k] = placing(k, data) }
  const v = new T.Vector3(), m4 = new T.Matrix4();
  // Plaza Mayor is opened on its south side so the road can see in; nothing low may stand on the road itself, and at Cibeles the game's own fountain and flagpoles make way for the big one
  const keep = (k, src, w) => k && !(k === 'mayor' && src.z > SOUTH) && !(SPOTS[k].side && (w.x - roadX(w.z)) * SPOTS[k].side < (k === 'cibeles' ? 24 : 6));
  const src = new T.Vector3(), w = new T.Vector3();
  for (const o of [...grp.children]) {
    if (o.isInstancedMesh) {
      const by = {}; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); src.setFromMatrixPosition(m4).applyMatrix4(o.matrixWorld); const k = hubAt(src.x, src.z); if (k && keep(k, src, w.copy(src).applyMatrix4(to[k]))) (by[k] ||= []).push(i) }
      for (const k in by) { const n = new T.InstancedMesh(o.geometry, o.material, by[k].length); by[k].forEach((i, j) => { o.getMatrixAt(i, m4); n.setMatrixAt(j, m4.premultiply(o.matrixWorld).premultiply(to[k])); if (o.instanceColor) { const c = new T.Color(); o.getColorAt(i, c); n.setColorAt(j, c) } }); out[k].add(n) }
    } else if (o.isMesh) {
      const geo = clipSouth(o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, o.matrixWorld), p = geo.attributes.position, by = {};
      for (let i = 0; i + 2 < p.count; i += 3) { src.set(0, 0, 0); for (let j = 0; j < 3; j++) src.add(v.fromBufferAttribute(p, i + j).applyMatrix4(o.matrixWorld)); src.divideScalar(3); const k = hubAt(src.x, src.z); if (k && keep(k, src, w.copy(src).applyMatrix4(to[k]))) (by[k] ||= []).push(i) }
      for (const k in by) { const g = new T.BufferGeometry(); for (const name in geo.attributes) { const a = geo.attributes[name], s = a.itemSize, arr = new a.array.constructor(by[k].length * 3 * s); by[k].forEach((i, j) => arr.set(a.array.subarray(i * s, (i + 3) * s), j * 3 * s)); g.setAttribute(name, new T.BufferAttribute(arr, s, a.normalized)) } g.applyMatrix4(o.matrixWorld).applyMatrix4(to[k]); out[k].add(new T.Mesh(g, o.material)) }
    }
  }

  // each cut wing ends in a brick corner tower with a slate roof, like the plaza's own
  for (const e of ends) { if (e.isEmpty()) continue; const w0 = Math.min(18, e.max.x - e.min.x + 1.6), g0 = data.ground.mayor, top = e.max.y + 2.5, x = (e.min.x + e.max.x) / 2, brick = new T.MeshStandardMaterial({ color: '#9a3d2c', roughness: .9 }), stone = new T.MeshStandardMaterial({ color: '#cfc4b2', roughness: .9 }), slate = new T.MeshStandardMaterial({ color: '#3a4150', roughness: .7 }), glass = new T.MeshStandardMaterial({ color: '#2a333d', roughness: .4 });
    const put = (g, m, px, py, pz) => { const q = new T.Mesh(g.translate(px, py, pz).applyMatrix4(to.mayor), m); out.mayor.add(q) }, h = top - g0; put(new T.BoxGeometry(w0, h, w0), brick, x, g0 + h / 2, SOUTH); put(new T.BoxGeometry(w0 + .8, 5, w0 + .8), stone, x, g0 + 2.5, SOUTH); put(new T.BoxGeometry(w0 + 1, .8, w0 + 1), stone, x, top, SOUTH); put(new T.ConeGeometry(w0 * .74, w0 * 1.1, 4).rotateY(Math.PI / 4), slate, x, top + w0 * .55 + .3, SOUTH);
    for (let f = 0; f * 4.2 + 8 < h; f++) for (const c of [-1, 0, 1]) { put(new T.BoxGeometry(1.5, 2.4, w0 + .3), glass, x + c * w0 * .28, g0 + 7.5 + f * 4.2, SOUTH); put(new T.BoxGeometry(w0 + .3, 2.4, 1.5), glass, x, g0 + 7.5 + f * 4.2, SOUTH + c * w0 * .28) } }

  // the two leaning towers of the Puerta de Europa, at Plaza de Castilla
  const towers = new T.Group(), W = new Proxy({ hz: () => 0, gh: () => 0 }, { get: (o, k) => k in o ? o[k] : noop });
  const B = { W, floor: noop, add(g, mat, x, y, z, a = 0) { const q = new T.Mesh(g, mat); q.position.set(x, y, z); q.rotation.y = a; towers.add(q); return q } };
  kio(B, { x: 292, z: -5298.3, s: 1 }); kio(B, { x: 380, z: -5260.6, s: -1 });
  towers.applyMatrix4(placing('castilla', data)); out.castilla = towers;
  return out;
}


// ---------- packing: [header length][header JSON][vertex, index and picture data]
const smaller = (g, cell) => { // the game's lamps have 100,000 points each: weld whatever is closer than `cell` metres
  const p = g.attributes.position, ids = new Map(), P = [], at = i => { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v / cell)).join(); let n = ids.get(k); if (n == null) { ids.set(k, n = P.length / 3); P.push(p.getX(i), p.getY(i), p.getZ(i)) } return n }, I = [], seen = new Set(), n = g.index ? g.index.count : p.count;
  for (let i = 0; i + 2 < n; i += 3) { const t = [0, 1, 2].map(j => at(g.index ? g.index.getX(i + j) : i + j)); if (new Set(t).size < 3) continue; const k = [...t].sort().join(); if (seen.has(k)) continue; seen.add(k); I.push(...t) }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setIndex(I); o.computeVertexNormals(); return o };
const picture = async (c, size) => { const k = Math.min(1, size / Math.max(c.width, c.height)), q = document.createElement('canvas'); q.width = Math.round(c.width * k); q.height = Math.round(c.height * k); q.getContext('2d').drawImage(c, 0, 0, q.width, q.height); return new Uint8Array(await (await new Promise(r => q.toBlob(r, 'image/webp', .82))).arrayBuffer()) };
export async function pack(group) {
  group.updateMatrixWorld(true); const head = { mats: [], pics: [], parts: [] }, chunks = [], mats = new Map(), pics = new Map(), merged = new Map(); let size = 0;
  const put = a => { const pad = (4 - size % 4) % 4; if (pad) { chunks.push(new Uint8Array(pad)); size += pad } const at = size; const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); chunks.push(b); size += b.length; return [at, a.length] };
  const pic = async t => { const c = t?.image; if (!c?.getContext || c.width < 2) return undefined; if (!pics.has(c)) { pics.set(c, head.pics.length); head.pics.push(put(await picture(c, c.height > 2000 ? 2048 : 1024))) } return { i: pics.get(c), wrap: [t.wrapS, t.wrapT], repeat: t.repeat.toArray(), flip: t.flipY } };
  const mat = async m => { const d = { name: ['iron', 'glass', 'hedge', 'lit'].includes(m.name) ? m.name : undefined, color: m.color.getHex(), rough: m.roughness, metal: m.metalness, basic: m.isMeshBasicMaterial || undefined, vc: m.vertexColors || undefined, side: m.side, flat: m.flatShading || undefined, tr: m.transparent || undefined, op: m.opacity, dw: m.depthWrite, po: m.polygonOffset ? [m.polygonOffsetFactor, m.polygonOffsetUnits] : undefined, at: m.alphaTest || undefined, glow: m.userData.glow, map: await pic(m.map), em: m.emissiveIntensity > 0 && m.emissive?.getHex() ? [m.emissive.getHex(), m.emissiveIntensity] : undefined }; if (d.em && m.emissiveMap) d.emap = await pic(m.emissiveMap); const k = JSON.stringify(d); if (!mats.has(k)) { mats.set(k, head.mats.length); head.mats.push(d) } return mats.get(k) };
  const list = []; group.traverse(o => { if (o.isMesh) list.push(o) });
  for (const o of list) {
    const m = await mat(o.material), uv = !!(head.mats[m].map || head.mats[m].emap), inst = o.isInstancedMesh; let g = o.geometry; if (g.attributes.position.count > 60000 && inst) g = smaller(g, .035); if (inst) { const n = x => (x.index ? x.index.count : x.attributes.position.count) / 3 * o.count, first = g; first.computeBoundingBox(); const z = first.boundingBox.getSize(new T.Vector3()).length(); for (let c = z / 60; n(g) > 130000 && c < z / 5; c *= 1.2) g = smaller(first, c) }
    const key = inst ? Symbol() : m; if (!merged.has(key)) merged.set(key, { m, uv, V: [], I: [], ids: new Map(), M: null }); const e = merged.get(key), p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, col = g.attributes.color, x = new T.Vector3(), y = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(o.matrixWorld);
    if (inst) { e.M = new Float32Array(o.count * 16); const q = new T.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, q); q.premultiply(o.matrixWorld).toArray(e.M, i * 16) } if (o.instanceColor) e.C = Float32Array.from(o.instanceColor.array.subarray(0, o.count * 3)) }
    const N = g.index ? g.index.count : p.count; for (let j = 0; j < N; j++) { const i = g.index ? g.index.getX(j) : j; x.fromBufferAttribute(p, i); y.fromBufferAttribute(n, i); if (!inst) { x.applyMatrix4(o.matrixWorld); y.applyMatrix3(nm) } y.normalize(); const v = [x.x, x.y, x.z, Math.round(y.x * 127), Math.round(y.y * 127), Math.round(y.z * 127), uv && t ? t.getX(i) : 0, uv && t ? t.getY(i) : 0, ...(col && e.V !== null && head.mats[m].vc ? [col.getX(i), col.getY(i), col.getZ(i)] : [])], k = v.map((q, i) => i < 3 ? Math.round(q * 500) : i < 6 ? q : Math.round(q * 2000)).join(); let id = e.ids.get(k); if (id == null) { e.ids.set(k, id = e.V.length); e.V.push(v) } e.I.push(id) }
  }
  for (const e of merged.values()) {
    const n = e.V.length, lo = [0, 1, 2, 6, 7].map(c => e.V.reduce((a, v) => Math.min(a, v[c]), Infinity)), hi = [0, 1, 2, 6, 7].map(c => e.V.reduce((a, v) => Math.max(a, v[c]), -Infinity)), q = (v, i) => Math.round((v - lo[i]) / (hi[i] - lo[i] || 1) * 65535), P = new Uint16Array(n * 3), R = new Int8Array(n * 3), Q = e.uv && new Uint16Array(n * 2), C = head.mats[e.m].vc && new Uint8Array(n * 3);
    // each channel is stored on its own, as differences, which gzip packs far better
    e.V.forEach((v, i) => { for (let c = 0; c < 3; c++) { P[c * n + i] = q(v[c], c); R[c * n + i] = v[3 + c]; if (C) C[i * 3 + c] = Math.round(v[8 + c] * 255) } if (Q) { Q[i] = q(v[6], 3); Q[n + i] = q(v[7], 4) } });
    const delta = a => { if (a) for (let i = a.length - 1; i > 0; i--) a[i] -= a[i - 1]; return a }, I = n > 65535 ? Uint32Array.from(e.I) : Uint16Array.from(e.I);
    head.parts.push({ m: e.m, n, lo, hi, p: put(delta(P)), r: put(R), t: Q ? put(delta(Q)) : undefined, c: C ? put(C) : undefined, i: put(delta(I)), wide: n > 65535 || undefined, M: e.M ? put(e.M) : undefined, C: e.C ? put(e.C) : undefined });
  }
  const h = new TextEncoder().encode(JSON.stringify(head)), len = Math.ceil(h.length / 4) * 4, out = new Uint8Array(4 + len + size); new DataView(out.buffer).setUint32(0, len, true); out.fill(32, 4, 4 + len); out.set(h, 4); let at = 4 + len; for (const c of chunks) { out.set(c, at); at += c.length }
  return { out, verts: [...merged.values()].reduce((a, e) => a + e.V.length, 0), parts: merged.size };
}
const dec = (t, C) => new C(Uint8Array.from(atob(t), c => c.charCodeAt(0)).buffer);
export async function bake(only) {
  const get = u => fetch(u).then(r => r.json()), data = await get('../tools/.bake/monuments.json'), sol = await get('../madrid-libre/sol.json'), people = new People(); await people.load('../tools/.bake/cast.json'); U.uGr.value = grain(128, 4);
  const src = people.src, stand = { src, clips: people.clips, make: k => people.make(src[k] ? k : 'biz') }, out = {}, bare = g => { const n = new T.BufferGeometry(); n.setAttribute('position', g.attributes.position); if (g.index) n.setIndex(g.index); n.computeVertexNormals(); return n };
  const lump = k => { const d = sol[k], g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.from(dec(d.p, Int16Array), v => v * d.k), 3)); g.setIndex(new T.BufferAttribute(dec(d.i, Uint16Array), 1)); g.computeVertexNormals(); return g };
  const hp = dec(data.horse.p, Int16Array), hi = dec(data.horse.i, Uint16Array), horse = s => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.from(hp, v => v / 8000 * s), 3)); g.setIndex(new T.BufferAttribute(hi, 1)); g.rotateX(-Math.PI / 2); g.computeVertexNormals(); return smaller(g, .012 * s) };
  // a statue is one of the game's people, stopped in mid-movement
  const statue = (k, clip, t, s) => { const p = stand.make(k), a = p.mx.clipAction(people.clips[clip]); p.mx.stopAllAction(); a.reset().play(); a.setEffectiveWeight(1); a.time = t; p.mx.update(0); p.g.updateMatrixWorld(true); const gs = []; p.g.traverse(o => { if (!o.isSkinnedMesh) return; const v = new T.Vector3(), P = o.geometry.attributes.position, A = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld).multiplyScalar(s).toArray(A, i * 3) } const n = new T.BufferGeometry(); n.setAttribute('position', new T.BufferAttribute(A, 3)); n.setIndex(o.geometry.index); gs.push(bare(n)) }); return smaller(mergeGeometries(gs), .017 * s) };
  const inside = async () => { const im = new Image(); im.src = '../espanol-visual/3d/sol.webp'; await im.decode(); const c = document.createElement('canvas'); c.width = 768; c.height = 700; c.getContext('2d').drawImage(im, 0, 120, 768, 700, 0, 0, 768, 700); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const r = rooms(t); console.log('notes ' + JSON.stringify(r.notes)); return r.out };
  const M = only === 'rooms' ? await inside() : { ...Object.fromEntries([...stops({ statue, horse, lump, src }), ...houses(), ...street()]), ...(only ? {} : await monuments(data, sol, stand)) };
  for (const k in M) { const r = await pack(M[k]); let s = ''; for (let i = 0; i < r.out.length; i += 32768) s += String.fromCharCode(...r.out.subarray(i, i + 32768)); out[k] = { b64: btoa(s), verts: r.verts, parts: r.parts } } return out;
}
