// El Camino in 3D: a road through a stylised Madrid. The characters and the monuments are Madrid Libre's own code,
// run here with a small stand-in for the game's city, then cut out and set down beside the road.
import * as T from 'three';
import { People } from '../madrid-libre/js/people.js';
import { landmarks } from '../madrid-libre/js/landmarks.js';
import { kio } from '../madrid-libre/js/castilla.js';
import { grain } from '../madrid-libre/js/matter.js';
import { U } from '../madrid-libre/js/world.js';

export const GAP = 34; // metres between two stops
export const roadX = z => Math.sin(z * .0125) * 7 + Math.sin(z * .0047 + 1.3) * 9;
const heading = z => Math.atan2(roadX(z - 1) - roadX(z + 1), -2); // facing the way the road goes, towards -z
const lean = z => Math.atan2(roadX(z + 1) - roadX(z - 1), 2); // the same, as a small turn from straight ahead
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t };
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

// where each level's monument stands: the stop it is beside, the point of the real city that anchors it (from),
// how far off the road that point goes, and how it is turned and scaled
const SPOTS = {
  sol: { at: 1, side: -1, from: [-905, 295], off: 25, turn: -2.2, scale: .6 },
  mayor: { at: 9, side: -1, from: [-1211, 436], off: 42, turn: .85, scale: .55 },
  cibeles: { at: 17, side: 1, from: [71, 51], off: 40, turn: 1.18, scale: .45 },
  alcala: { at: 25, side: 0, from: [368, -75], off: 0, turn: -(Math.PI / 2 + .27), scale: 1 },
  castilla: { at: 35, side: 0, from: [336, -5279.5], off: 0, turn: 12 * Math.PI / 180, scale: .42 },
};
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
  // Plaza Mayor is opened on its south side so the road can see in; nothing low may stand on the road itself
  const keep = (k, src, w) => k && !(k === 'mayor' && src.z > SOUTH) && !(SPOTS[k].side && (w.x - roadX(w.z)) * SPOTS[k].side < 6);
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

export function world(cv, stops, { calm = false, walker = 'f1', onStop = () => { } } = {}) {
  const ren = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }), scene = new T.Scene(), cam = new T.PerspectiveCamera(52, 1, .5, 1500);
  ren.outputColorSpace = T.SRGBColorSpace; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.05;
  const HAZE = new T.Color('#f4c7a1'); scene.fog = new T.Fog(HAZE, 90, 420);
  scene.add(new T.HemisphereLight('#cfe0ff', '#8a6a52', 1.7)); const sun = new T.DirectionalLight('#ffe0b0', 2.4); sun.position.set(-60, 80, 40); scene.add(sun);
  const N = stops.length, LEN = (N - 1) * GAP, mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .85, ...o }), dummy = new T.Object3D();

  const sky = new T.Mesh(new T.SphereGeometry(900, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { haze: { value: HAZE } }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 haze;varying vec3 d;void main(){float h=max(d.y,0.);vec3 c=mix(haze,vec3(.55,.68,.93),smoothstep(0.,.22,h));c=mix(c,vec3(.16,.32,.68),smoothstep(.2,.75,h));float r=distance(d,normalize(vec3(.35,.2,-1.)));c+=vec3(1.,.72,.42)*exp(-r*9.)*.7;gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })); scene.add(sky);

  // ground, the road of granite setts, and its two pavements
  const setts = canvas(256, 256, (x, w) => { x.fillStyle = '#8d8078'; x.fillRect(0, 0, w, w); for (let j = 0; j < 8; j++) for (let i = -1; i < 8; i++) { const l = 56 + rnd() * 16; x.fillStyle = `hsl(28,12%,${l}%)`; x.fillRect(i * 32 + (j % 2) * 16 + 1.5, j * 32 + 1.5, 29, 29) } }); setts.wrapS = setts.wrapT = T.RepeatWrapping;
  const ribbon = (from, to, y, m, tile) => { const n = Math.ceil((LEN + 260) / 3), P = [], Uv = [], I = []; for (let i = 0; i <= n; i++) { const z = 80 - i * 3, x = roadX(z); P.push(x + from, y, z, x + to, y, z); Uv.push(0, z / tile, (to - from) / tile, z / tile); if (i) { const a = i * 2 - 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3) } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(Uv, 2)); g.setIndex(I); g.computeVertexNormals(); const mesh = new T.Mesh(g, m); scene.add(mesh); return mesh };
  const paving = mat('#ffffff', { map: setts, side: T.DoubleSide });
  ribbon(-3, 3, .03, paving, 3); ribbon(-3.35, -3, .09, mat('#f1e6d5', { side: T.DoubleSide }), 3); ribbon(3, 3.35, .09, mat('#f1e6d5', { side: T.DoubleSide }), 3);
  const ground = new T.Mesh(new T.PlaneGeometry(900, LEN + 900).rotateX(-Math.PI / 2), mat('#c7ab8c', { roughness: 1 })); ground.position.set(0, -.06, -LEN / 2); scene.add(ground);

  // Madrid fronts: ochre, terracotta, cream and rose, with balconies, shutters and shops
  const front = (wall, trim, awning, shop) => canvas(256, 384, (x, w, h) => {
    x.fillStyle = wall; x.fillRect(0, 0, w, h); x.fillStyle = trim; x.fillRect(0, 0, w, 14); x.fillRect(0, h - 88, w, 6);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const X = 14 + c * 61, Y = 28 + r * 66; x.fillStyle = trim; x.fillRect(X - 4, Y - 6, 44, 54); x.fillStyle = '#34424f'; x.fillRect(X, Y, 36, 46); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(X + 3, Y + 3, 12, 40); if ((r + c) % 3 === 0) { x.fillStyle = '#4f7b5c'; x.fillRect(X, Y, 36, 16) } x.fillStyle = '#2a2a2c'; x.fillRect(X - 9, Y + 46, 54, 4); x.fillRect(X - 9, Y + 27, 54, 2); for (let i = 0; i < 10; i++) x.fillRect(X - 8 + i * 5.7, Y + 27, 1.6, 20) }
    x.fillStyle = '#5a463c'; x.fillRect(0, h - 82, w, 82); for (let c = 0; c < 3; c++) { const X = 10 + c * 82; x.fillStyle = '#243440'; x.fillRect(X, h - 58, 70, 58); x.fillStyle = 'rgba(255,226,160,.55)'; x.fillRect(X + 4, h - 52, 62, 30); x.fillStyle = awning; x.fillRect(X - 3, h - 70, 76, 15) }
    x.fillStyle = '#fff6e4'; x.font = 'bold 14px Georgia,serif'; x.textAlign = 'center'; x.fillText(shop, w / 2, h - 73);
  });
  const fronts = [front('#e2a45c', '#f6ead3', '#2f6b4f', 'PANADERÍA'), front('#c4664a', '#f1dcc4', '#27466e', 'LIBRERÍA'), front('#ecd9b0', '#fff7e8', '#a3352c', 'CAFÉ · CHURROS'), front('#d8897a', '#f8e6da', '#7a5a1e', 'FARMACIA')];
  const roofM = mat('#a4553c'), plain = ['#d49a55', '#b65d43', '#dcc8a0', '#c97d70'].map(c => mat(c));
  const clear = [[], []]; // stretches of each side left open for the monuments
  const open = (side, z0, z1) => clear[side < 0 ? 0 : 1].push([z0, z1]);
  for (const k in SPOTS) { const s = SPOTS[k], z = -s.at * GAP; if (!s.side) { open(-1, z - 40, z + 40); open(1, z - 40, z + 40) } else { open(s.side, z - 48, z + 46); open(-s.side, z - 4, z + 26) } }
  for (const r of [8, 16, 24, 32]) { open(-1, -r * GAP + 8, -r * GAP + 26); open(1, -r * GAP + 8, -r * GAP + 26) }
  const lots = [[], [], [], []];
  for (const side of [-1, 1]) for (let z = 40; z > -LEN - 120;) {
    const w = 7 + rnd() * 5, mid = z - w / 2, blocked = clear[side < 0 ? 0 : 1].some(([a, b]) => z - w < b && z > a);
    if (!blocked) lots[Math.floor(rnd() * 4)].push({ x: roadX(mid) + side * (12 + rnd() * 1.2), z: mid, w: w - .25, h: 9 + Math.floor(rnd() * 4) * 1.6, d: 8, turn: heading(mid) });
    z -= w;
  }
  lots.forEach((list, k) => {
    const faceM = mat('#ffffff', { map: fronts[k] }), body = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), [faceM, faceM, plain[k], plain[k], plain[k], plain[k]], list.length), roof = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), roofM, list.length);
    list.forEach((b, i) => { dummy.position.set(b.x, -.05, b.z); dummy.rotation.set(0, b.turn, 0); dummy.scale.set(b.d, b.h, b.w); dummy.updateMatrix(); body.setMatrixAt(i, dummy.matrix); dummy.position.y = b.h - .05; dummy.scale.set(b.d + .7, .55, b.w + .2); dummy.updateMatrix(); roof.setMatrixAt(i, dummy.matrix) });
    scene.add(body, roof);
  });

  // plane trees and lamps along the pavements
  { const n = Math.floor((LEN + 80) / 9), trunk = new T.InstancedMesh(new T.CylinderGeometry(.12, .2, 3, 6).translate(0, 1.5, 0), mat('#8a7560'), n), leaf = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), mat('#ffffff', { flatShading: true }), n * 4), lamp = new T.InstancedMesh(new T.CylinderGeometry(.05, .1, 3.4, 8).translate(0, 1.7, 0), mat('#232a2c', { metalness: .4 }), n), glow = new T.InstancedMesh(new T.OctahedronGeometry(.24), new T.MeshBasicMaterial({ color: '#ffe3a6' }), n); let t = 0, l = 0, q = 0;
    for (let i = 0; i < n; i++) { const z = 30 - i * 9, side = i % 2 ? 1 : -1, x = roadX(z) + side * 6, near = Object.values(SPOTS).some(s => s.side ? z + s.at * GAP > -24 && z + s.at * GAP < 56 : Math.abs(z + s.at * GAP) < 24);
      if (near) continue;
      if (i % 3 === 0) { dummy.position.set(roadX(z) - side * 4.7, 0, z); dummy.scale.set(1, 1, 1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); lamp.setMatrixAt(l, dummy.matrix); dummy.position.y = 3.55; dummy.updateMatrix(); glow.setMatrixAt(l++, dummy.matrix) }
      dummy.position.set(x, 0, z); dummy.scale.set(1, 1, 1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); trunk.setMatrixAt(t++, dummy.matrix);
      for (let j = 0; j < 4; j++) { const r = .55 + rnd() * .4; dummy.position.set(x + (rnd() - .5), 3.2 + rnd(), z + (rnd() - .5)); dummy.scale.set(r, r * .8, r); dummy.rotation.set(rnd() * 3, rnd() * 3, 0); dummy.updateMatrix(); leaf.setMatrixAt(q, dummy.matrix); leaf.setColorAt(q++, new T.Color('#4f7a3a').lerp(new T.Color('#9bb04e'), rnd())) } }
    trunk.count = t; leaf.count = q; lamp.count = glow.count = l; scene.add(trunk, leaf, lamp, glow);
  }

  // a ceramic street plaque at every stop, as Madrid names its streets; a gate at the end of each level
  const wrap = (x, text, w) => { const out = ['']; for (const word of text.split(' ')) { const t = (out.at(-1) + ' ' + word).trim(); if (x.measureText(t).width > w && out.at(-1)) out.push(word); else out[out.length - 1] = t } return out };
  const plaque = s => canvas(320, 240, (x, w, h) => { x.fillStyle = '#f7f1e1'; x.fillRect(0, 0, w, h); x.strokeStyle = '#1f4e8c'; x.lineWidth = 12; x.strokeRect(8, 8, w - 16, h - 16); x.lineWidth = 3; x.strokeRect(22, 22, w - 44, h - 44); x.textAlign = 'center'; x.fillStyle = '#1f4e8c'; x.font = 'bold 34px Georgia,serif'; const lines = wrap(x, s.place.toUpperCase(), w - 70); lines.forEach((l, i) => x.fillText(l, w / 2, 112 + (i - (lines.length - 1) / 2) * 40, w - 60)); x.fillStyle = '#a3352c'; x.font = 'bold 26px Georgia,serif'; x.fillText(`${s.level.toUpperCase()} · ${s.n + 1}`, w / 2, 200) });
  const post = mat('#232a2c', { metalness: .4 });
  for (const s of stops) {
    const z = -s.i * GAP, g = new T.Group(), pole = new T.Mesh(new T.CylinderGeometry(.07, .09, 2.3, 8), post), board = new T.Mesh(new T.PlaneGeometry(1.7, 1.28), new T.MeshBasicMaterial({ map: plaque(s) })); pole.position.y = 1.15; board.position.set(0, 2.75, .02); const back = new T.Mesh(new T.BoxGeometry(1.78, 1.36, .08), post); back.position.set(0, 2.75, -.04); g.add(pole, back, board); g.position.set(roadX(z) + 4.6, 0, z - 6); g.rotation.y = -.35; scene.add(g);
    if (s.n === 7) { const gz = z - GAP * .5, gate = new T.Group(), stone = mat('#e8dcc4'); for (const k of [-1, 1]) { const p = new T.Mesh(new T.BoxGeometry(.9, 6, .9), stone); p.position.set(k * 4.6, 3, 0); const ball = new T.Mesh(new T.SphereGeometry(.45, 14, 10), stone); ball.position.set(k * 4.6, 6.4, 0); gate.add(p, ball) } const name = canvas(768, 128, (x, w, h) => { x.fillStyle = '#8e2f27'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffd68a'; x.lineWidth = 6; x.strokeRect(10, 10, w - 20, h - 20); x.fillStyle = '#fff4dc'; x.font = 'bold 56px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s.level === 'c1' ? 'META · EXAMEN C1' : `EXAMEN ${s.level.toUpperCase()}`, w / 2, h / 2 + 3) }); const bar = new T.Mesh(new T.PlaneGeometry(8.4, 1.4), new T.MeshBasicMaterial({ map: name, side: T.DoubleSide })); bar.position.set(0, 5.2, 0); gate.add(bar); gate.position.set(roadX(gz), 0, gz); gate.rotation.y = heading(gz) - Math.PI; scene.add(gate) }
  }

  // ---------- the people
  const people = new People(), S = { at: 0, look: null, walking: false, ready: false, dirty: true, drag: 0 };
  let me = null, guides = [], data = null, pos = 0, view = 0, speed = 0, last = -1, low = false, slow = 0, count = 0;
  const dress = k => { const p = people.make(k); p.g.traverse(o => { if (o.isMesh) o.castShadow = false }); scene.add(p.g); return p };
  S.setWalker = k => { if (!people.src?.[k] || walker === k && me) return; if (me) scene.remove(me.g); walker = k; me = dress(k); S.dirty = true };
  S.load = async () => {
    const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json() });
    await people.load(new URL('./cast.json', import.meta.url).href); me = dress(walker); guides = [dress('f2'), dress('biz')]; S.ready = true; S.dirty = true;
    const [d, sol] = await Promise.all([get(new URL('./monuments.json', import.meta.url)), get(new URL('../madrid-libre/sol.json', import.meta.url))]); data = d;
    U.uGr.value = grain(128, 4);
    const stand = { src: people.src, clips: people.clips, make: k => people.make(people.src[k] ? k : 'biz') };
    const M = await monuments(data, sol, stand);
    for (const k in M) scene.add(M[k]);
    S.monuments = M; S.dirty = true;
  };

  S.go = (s, now) => { S.at = s; S.look = null; if (now) { pos = view = s; last = -1; placed = false } S.dirty = true };
  S.peek = s => { S.look = s; S.dirty = true };
  S.size = () => { const r = cv.getBoundingClientRect(); if (!r.width) return; ren.setPixelRatio(Math.min(devicePixelRatio || 1, low ? 1 : 1.75)); ren.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); S.dirty = true };
  const eye = new T.Vector3(), aim = new T.Vector3(), tEye = new T.Vector3(), tAim = new T.Vector3(); let placed = false;
  S.frame = dt => {
    const left = (S.at - pos) * GAP, far = Math.abs(left); // metres still to walk
    if (calm || far > GAP * 6) pos = S.at; else if (far > .02) { speed = T.MathUtils.clamp(far * .4, 1.3, 4.2); pos += Math.sign(left) * Math.min(far, speed * dt) / GAP }
    S.walking = Math.abs(S.at - pos) * GAP > .03;
    // the camera glides to where it looks; a long way off it simply goes there, rather than rushing past the houses
    const target = S.look ?? pos, off = target - view, reach = S.walking && S.look == null ? 1 : 26 * dt / GAP;
    if (calm || Math.abs(off) > 2.5) { view = target; placed = false } else view += Math.abs(off) < .02 ? off : Math.sign(off) * Math.min(reach, Math.abs(off) * (1 - Math.exp(-dt * 3)));
    const vz = -view * GAP, vx = roadX(vz), mz = -pos * GAP, tall = cam.aspect < 1.05;
    let yaw = lean(vz), lift = 0, turn = 0;
    for (const k in SPOTS) { const s = SPOTS[k], z = -s.at * GAP, ahead = vz - z, near = T.MathUtils.clamp(1.25 - Math.abs(ahead - 30) / 40, 0, 1); if (!near) continue; lift = Math.max(lift, near * (s.side ? 1.3 : 2)); if (s.side) turn = near * T.MathUtils.clamp(Math.atan2(vx - roadX(z) - s.side * s.off * .8, ahead) - yaw, -.62, .62) }
    yaw += S.drag + turn;
    const back = tall ? 8.2 : 7.4, up = tall ? 3.4 : 2.9;
    const ez = vz + Math.cos(yaw) * back, room = Math.abs(ez + SPOTS.alcala.at * GAP) < 14 ? 1.2 : 3; // stay over the road, clear of trees, signs and gates
    tEye.set(T.MathUtils.clamp(vx + Math.sin(yaw) * back, roadX(ez) - room, roadX(ez) + room), up, ez);
    tAim.set(vx - Math.sin(yaw) * 16, (tall ? 2.9 : 2.3) + lift, vz - Math.cos(yaw) * 16);
    if (!placed || calm) { eye.copy(tEye); aim.copy(tAim); placed = true } else { const k = 1 - Math.exp(-dt * 6); eye.lerp(tEye, k); aim.lerp(tAim, k) }
    cam.position.copy(eye); cam.lookAt(aim); sky.position.copy(eye);
    if (me) {
      const x = roadX(mz) - .7; me.g.position.set(x, .03, mz); const back = S.walking && left < 0;
      const want = heading(mz) + (back ? Math.PI : 0), d = Math.atan2(Math.sin(want - me.g.rotation.y), Math.cos(want - me.g.rotation.y)); me.g.rotation.y += calm || !S.faced ? d : d * (1 - Math.exp(-dt * 8)); S.faced = true; me.animate(dt, S.walking && !calm ? speed : 0, null);
      const here = T.MathUtils.clamp(Math.round(view), 0, N - 1);
      // two guides share the stops, odd and even, so neither is ever moved while in plain sight
      guides.forEach((g, i) => { const at = i + 2 * Math.round((view - i) / 2); g.g.visible = at >= 0 && at < N; if (!g.g.visible) return; const z = -at * GAP - 2.6; g.g.position.set(roadX(z) + 2.4, .03, z); g.g.rotation.y = -.55; g.animate(dt, 0, Math.abs(pos - at) < .6 ? 'talk' : 'idle') });
      if (here !== last) { last = here; onStop(here) }
    }
    ren.render(scene, cam); S.dirty = false;
    if (dt > 0 && !low) { slow += dt; if (++count === 90) { if (slow / 90 > .045) { low = true; S.size() } slow = count = 0 } }
  };
  S.info = () => ({ calls: ren.info.render.calls, triangles: ren.info.render.triangles, pos, view });
  S.size(); return S;
}
