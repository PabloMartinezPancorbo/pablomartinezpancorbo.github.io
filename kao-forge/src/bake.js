// bake.js: turns a studio character into a game asset. Everything the studio does in shaders (ink outline, hair strands,
// two-tone shading, jaw and fringe shadow) is baked into one texture (no vertex colours: engines disagree about them), so any engine shows it with a plain unlit material.
import * as THREE from 'three';
import { SHAPE_NAMES, BONES } from './character.js?v=4f52cd7f';
import { OPENING } from './face.js?v=4f52cd7f';
import { openBrow } from './hair.js?v=4f52cd7f';
import { EXPRESSIONS, visemeAt, mixFace } from './perform.js?v=4f52cd7f';
import { smooth, clamp, lerp } from './surface.js?v=4f52cd7f';

const SCALE = .125, NECK = [0, -1.28, -.18]; // studio units to metres; the asset's origin is the base of the neck
const lin = c => c < .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4, enc = v => Math.round(255 * (v < .0031308 ? v * 12.92 : 1.055 * clamp(v) ** (1 / 2.4) - .055));
const rgb = c => { const k = c instanceof THREE.Color ? c : new THREE.Color(c); return [k.r, k.g, k.b]; };
const SUN = new THREE.Vector3(Math.sin(.42) * 4.3, 2.7, Math.cos(.42) * 4.3).normalize();
// atlas cells in 2048 space: x, y, w, h
const CELL = { skin: [0, 0, 2048, 1536], strand: [0, 1536, 768, 512], irisL: [772, 1540, 248, 248], irisR: [772, 1796, 248, 248], ear: [1028, 1540, 248, 248], white: [1028, 1796, 120, 120], teeth: [1028, 1924, 248, 32], fx: [1284, 1540, 760, 376], ramp: [1284, 1922, 126, 25] };
const ROWS = 10, ROW = 512 / ROWS; // strand rows: hair lit x3, hair shaded x3, streak lit and shaded, beard lit and shaded

const rampCell = i => [CELL.ramp[0] + i % 6 * CELL.ramp[2], CELL.ramp[1] + Math.floor(i / 6) * CELL.ramp[3], CELL.ramp[2], CELL.ramp[3]];
/** Draw the shared texture for one character. */
function atlas(ch, size, ramps, grad, shine) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: false }), k = size / 2048, put = (img, q) => g.drawImage(img, q[0] * k, q[1] * k, q[2] * k, q[3] * k), M = ch.mats, S = ch.face.S;
  g.imageSmoothingQuality = 'high'; const sk = CELL.skin, tint = '#' + M.skin.userData.tint.value.getHexString(); put(M.skin.map.image, sk);
  // drawn shadows: under the jaw and under the fringe
  const X = f => (f / (2 * Math.PI) + .5) * sk[2] * k, Y = t => t / 14 * sk[3] * k, JL = S.jawLine, at = f => { const u = Math.min(39.999, f / 1.6 * 40), n = Math.floor(u); return lerp(JL[n], JL[n + 1], u - n) + .08; };
  const top = f => at(Math.abs(f)), bot = F => { const f = Math.abs(F), b1 = 10.35 - .95 * f, b2 = 8.95 - 3.4 * (f - 1.4), h = clamp(.5 + (b2 - b1)), b = lerp(b2, b1, h) - .5 * h * (1 - h); return Math.max(top(f), lerp(b, top(f) - .1, smooth(1.45, 1.98, f))); };
  g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = tint; g.beginPath(); for (let i = 0; i <= 160; i++) { const f = -2 + i / 40; g.lineTo(X(f), Y(top(f))); } for (let i = 160; i >= 0; i--) { const f = -2 + i / 40; g.lineTo(X(f), Y(bot(f))); } g.fill();
  if (!openBrow(ch.p)) { g.beginPath(); g.moveTo(X(-1.34), 0); for (let i = 0; i <= 90; i++) { const f = -1.34 + i / 90 * 2.68; g.lineTo(X(f), Y(2.75 + .11 * Math.cos(f * 9))); } g.lineTo(X(1.34), 0); g.fill(); } g.restore();
  // hair strands: along the lock = root to tip colour, across = two grooves, ink lines and one highlight stroke
  { const [x, y, w, h] = CELL.strand.map(v => Math.round(v * k)), im = g.createImageData(w, h), ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, tint = rgb(M.hair.userData.tint.value);
    for (let j = 0; j < h; j++) { const f = j / h * ROWS, row = Math.min(ROWS - 1, Math.floor(f)), s = ((f - row) * 2 - 1) * 1.08, dark = row > 5 ? row % 2 : row > 2 ? 1 : 0, sk = row < 6 ? (row % 3 - 1) * .3 : 0, col = row > 7 ? grad.beard : grad.hair, off = row === 6 || row === 7 ? .5 : 0, shn = row > 7 ? .25 : shine;
      for (let i = 0; i < w; i++) { const u = i / (w - 1), c = col(off + .012 + u * .47, .5), gl = Math.min(Math.abs(s + .36), Math.abs(s - .42)), gw = .062 * ss(.12, .35, u) * (1 - ss(.62 + sk * .25, .90 + sk * .1, u)), hx = Math.abs(s - .06 - sk * .25), hw = .10 * (1 - Math.abs(u - .34 - sk * .1) * 7.5); let m = 1 - .46 * (gw > .004 ? 1 - ss(gw * .5, gw, gl) : 0); if (hw > 0 && !dark) m = lerp(m, 1 + 1.1 * shn, 1 - ss(hw * .7, hw, hx)); const o = (j * w + i) * 4; for (let q = 0; q < 3; q++) im.data[o + q] = enc(c[q] * m * (dark ? tint[q] : 1)); im.data[o + 3] = 255; } } g.putImageData(im, x, y); }
  // two-tone colour swatches: left half shaded, right half lit
  ramps.forEach(([a, b], i) => { const [x, y, w, h] = rampCell(i).map(v => v * k), css = c => `rgb(${c.map(enc).join()})`; g.fillStyle = css(a); g.fillRect(x, y, w, h); g.fillStyle = css(b); g.fillRect(x + w / 2, y, w / 2, h); });
  for (const n of ['irisL', 'irisR', 'ear', 'white', 'teeth', 'fx']) put(M[n].map.image, CELL[n]); return c;
}

/** Geometry for the asset: { prims, atlas, bones }. outline: ink thickness, 0 = none. bust: keep shoulders and clothes. relit: leave light and shade to the engine (no baked shading, one side only, normals kept). */
export function bake(ch, { outline = 1, bust = false, size = 2048, relit = false, cut = 11.75 } = {}) {
  const hairMap = c => { const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data; return (u, v) => { const x = Math.min(c.width - 1, Math.round(u * c.width)), y = Math.min(c.height - 1, Math.round((1 - v) * c.height)), o = (y * c.width + x) * 4; return [lin(d[o] / 255), lin(d[o + 1] / 255), lin(d[o + 2] / 255)]; }; };
  const M = ch.mats, mapH = hairMap(M.hair.map.image), mapB = hairMap(M.beard.map.image), ramps = [], rampId = {}, ramp = (a, b) => { const k = a.concat(b).map(v => v.toFixed(4)).join(); return rampId[k] ??= ramps.push([a, b]) - 1; }, groups = { Face: [], Hair: [], Effects: [] }, line = .0075 * (ch.p.inkWeight ?? 1) * outline;
  for (const m of ch.meshes) { if (!bust && /^(Top|Scarf)/.test(m.name)) continue; groups[m.name === 'Effects' ? 'Effects' : m.geometry.morphAttributes.position ? 'Face' : 'Hair'].push(m); }
  const prims = []; for (const [name, list] of Object.entries(groups)) {
    if (!list.length) continue; const pos = [], uv = [], nor = [], self = [], jo = [], we = [], solid = [], back = [], T = {}, N = new THREE.Vector3();
    const target = n => T[n] ||= { i: [], d: [] };
    for (const m of list) {
      const g = m.geometry, P = g.attributes.position, NR = g.attributes.normal, UV = g.attributes.uv, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, ST = g.attributes.aStrand, IK = g.attributes.aInk, UN = g.attributes.aUnder, k = m.userData.mat, mat = M[k], n = P.count, ring = m.userData.ring;
      const cell = k === 'skin' ? CELL.skin : k === 'fx' ? CELL.fx : CELL[k] && mat.map ? CELL[k] : null, tint = mat.userData.tint ? rgb(mat.userData.tint.value) : [1, 1, 1], base = mat.color ? rgb(mat.color) : [1, 1, 1], shaded = /^(hair|beard|fur|earInner|cloth|accent|metal|gold|horn|petal|leather|leatherDark)$/.test(k), st = pos.length / 3, hairy = !!ST, tone = c => ramp(shaded ? c.map((x, j) => x * tint[j]) : c, c);
      const cutT = cut, keep = i => bust || !ring || ring[i] <= cutT, idx = g.index.array, tris = []; for (let i = 0; i < idx.length; i += 3) if (keep(idx[i]) && keep(idx[i + 1]) && keep(idx[i + 2])) tris.push(idx[i], idx[i + 1], idx[i + 2]);
      const dot = i => N.fromBufferAttribute(NR, i).dot(SUN), swatch = (id, d) => { const [x, y, w, h] = rampCell(id); return [(x + w * (shaded && !relit ? clamp(.5 + d * 1.4, .08, .92) : .75)) / 2048, (y + h / 2) / 2048]; };
      // hair is lit lock by lock, segment by segment, which gives the hard shadow edges of a drawing
      const L = m.userData.locks || []; const lockOf = hairy ? new Int32Array(n).fill(-1) : null, litRing = []; for (let q = 0; q < L.length; q += 4) { const [s0, rows, rc] = [L[q], L[q + 1], L[q + 2]], v = []; for (let a = 0; a < rows; a++) { let t = 0; for (let c = 0; c < rc; c++) { lockOf[s0 + a * rc + c] = q / 4; t += dot(s0 + a * rc + c) / rc; } v.push(t); } const mean = v.reduce((x, y) => x + y, 0) / rows; litRing.push(v.map(x => mean * .75 + x * .25)); }
      const used = new Map(), order = [], key = (i, lit) => { const id = i * 2 + lit; let q = used.get(id); if (q === undefined) { q = order.length; used.set(id, q); order.push([i, lit]); } return q; }, ix = new Array(tris.length);
      for (let t = 0; t < tris.length; t += 3) { let lit = 1; if (hairy && !relit && lockOf[tris[t]] >= 0) { const q = lockOf[tris[t]], s0 = L[q * 4], rc = L[q * 4 + 2], v = litRing[q], a = [0, 1, 2].map(c => Math.floor((tris[t + c] - s0) / rc)); lit = v[Math.min(...a)] + v[Math.max(...a)] > 0 ? 1 : 0; } for (let c = 0; c < 3; c++) ix[t + c] = key(tris[t + c], lit); }
      const vert = (i, off, u, v) => { pos.push((P.getX(i) + off[0] - NECK[0]) * SCALE, (P.getY(i) + off[1] - NECK[1]) * SCALE, (P.getZ(i) + off[2] - NECK[2]) * SCALE); uv.push(u, v); if (relit) { nor.push(NR.getX(i), NR.getY(i), NR.getZ(i)); self.push(!/^Glasses/.test(m.name) && /^(skin|ear|hair|beard|fur|earInner|cloth|accent|metal|gold|horn|petal|leather|leatherDark)$/.test(k) ? 0 : 1); } const w = Math.round(SW.getX(i) * 255); jo.push(w ? SI.getX(i) : 0, w < 255 ? SI.getY(i) : 0, 0, 0); we.push(w, 255 - w, 0, 0); };
      const flat = cell || hairy ? -1 : tone(base), accOf = q => L[q * 4 + 3];
      for (const [i, lit] of order) {
        let u, v; if (hairy) { const z = ST.getZ(i); if (lockOf[i] >= 0) { const acc = accOf(lockOf[i]), row = k === 'beard' ? 9 - lit : acc ? 7 - lit : (lit ? 0 : 3) + clamp(Math.round(z / .3) + 1, 0, 2); u = (CELL.strand[0] + 3 + clamp((UV.getX(i) % .5 - .012) / .47) * (CELL.strand[2] - 6)) / 2048; v = (CELL.strand[1] + (row + (clamp(ST.getX(i), -.97, .97) / 1.08 + 1) / 2) * ROW) / 2048; } else if (relit) { u = (CELL.strand[0] + 3 + clamp((UV.getX(i) - .012) / .47) * (CELL.strand[2] - 6)) / 2048; v = (CELL.strand[1] + ROW * 1.55) / 2048; } else [u, v] = swatch(tone((k === 'beard' ? mapB : mapH)(.2, .5)), dot(i)); }
        else if (cell) { u = (cell[0] + UV.getX(i) * cell[2]) / 2048; v = (cell[1] + (1 - UV.getY(i)) * cell[3]) / 2048; } else [u, v] = swatch(flat, dot(i));
        vert(i, [0, 0, 0], u, v);
      }
      for (let i = 0; i < ix.length; i += 3) { const a = st + ix[i], b = st + ix[i + 1], c = st + ix[i + 2]; solid.push(a, b, c); if (!relit && (m.userData.two || mat.side === THREE.DoubleSide)) solid.push(a, c, b); }
      const mor = g.morphAttributes.position || [], write = (base0, list, extra) => mor.forEach(a => { const t = target(a.name), A = a.array; list.forEach((i, q) => { let x = A[i * 3], y = A[i * 3 + 1], z = A[i * 3 + 2]; if (extra && a.name === 'viewSide') { const e = extra(i); x += e[0]; y += e[1]; z += e[2]; } if (Math.abs(x) + Math.abs(y) + Math.abs(z) > 4e-4) { t.i.push(base0 + q); t.d.push(x * SCALE, y * SCALE, z * SCALE); } }); }); write(st, order.map(o => o[0]));
      if (line && /^(skin|ear|hair|beard|fur|cloth|accent|metal|horn|gold|leather)$/.test(k) && !/^Glasses/.test(m.name)) { // ink: the same shape, slightly fatter, turned inside out
        const o0 = pos.length / 3, at = new Map(), ring1 = []; for (const [i] of order) if (!at.has(i)) { at.set(i, ring1.length); ring1.push(i); } const [fu, fv] = (() => { const [x, y, w, h] = rampCell(ramp(...Array(2).fill(rgb(M[m.name === 'Face' ? 'faceInk' : k === 'ear' ? 'skinInk' : hairy ? 'hairInk' : 'ink'].color)))); return [(x + w * .75) / 2048, (y + h / 2) / 2048]; })(), face = m.name === 'Face', D = i => { const s = line * (face ? 1 - 1.04 * UN.getX(i) : hairy ? 1 - .92 * smooth(.30, .47, UV.getX(i) % .5) : 1), A = hairy ? IK : NR; return [A.getX(i) * s, A.getY(i) * s, A.getZ(i) * s]; };
        for (const i of ring1) vert(i, D(i), fu, fv); for (let i = 0; i < tris.length; i += 3) back.push(o0 + at.get(tris[i]), o0 + at.get(tris[i + 2]), o0 + at.get(tris[i + 1]));
        write(o0, ring1, face ? i => { const s = line * (1 - 1.04 * UN.getX(i)); return [(IK.getX(i) - NR.getX(i)) * s, (IK.getY(i) - NR.getY(i)) * s, (IK.getZ(i) - NR.getZ(i)) * s]; } : null);
      }
    }
    const names = SHAPE_NAMES.filter(n => T[n]); prims.push({ name, pos: new Float32Array(pos), uv: new Float32Array(uv), nor, self, jo: new Uint8Array(jo), we: new Uint8Array(we), idx: solid.concat(back), solid: solid.length, blend: name === 'Effects', targets: names.map(n => ({ name: n, i: T[n].i, d: T[n].d })) });
  }
  return { prims, ramps: ramps.length, atlas: atlas(ch, size, ramps, { hair: mapH, beard: mapB }, Math.min(1, (ch.p.shine ?? .5) * 1.6)), tris: prims.reduce((a, p) => a + p.idx.length / 3, 0) };
}

/** Write a .glb (glTF 2.0). Blendshapes are stored sparsely, so a head with 52 shapes stays small. */
export async function headGLB(ch, { outline = 1, bust = false, size = 2048, clips = true, line = null, mood = {}, custom = {}, recipe = null } = {}) {
  const B = bake(ch, { outline, bust, size }), png = new Uint8Array(await (await new Promise(r => B.atlas.toBlob(r, 'image/png'))).arrayBuffer()), chunks = [], views = [], acc = []; let off = 0;
  const view = (data, target) => { const u = data instanceof Uint8Array ? data : new Uint8Array(data.buffer, data.byteOffset, data.byteLength), pad = (4 - u.length % 4) % 4; views.push({ buffer: 0, byteOffset: off, byteLength: u.length, ...(target ? { target } : {}) }); chunks.push(u); if (pad) chunks.push(new Uint8Array(pad)); off += u.length + pad; return views.length - 1; };
  const CT = a => a instanceof Float32Array ? 5126 : a instanceof Uint32Array ? 5125 : a instanceof Uint16Array ? 5123 : 5121, W = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const range = (a, w) => { const lo = Array(w).fill(Infinity), hi = Array(w).fill(-Infinity); for (let i = 0; i < a.length; i++) { const k = i % w; if (a[i] < lo[k]) lo[k] = a[i]; if (a[i] > hi[k]) hi[k] = a[i]; } return { min: lo, max: hi }; };
  const add = (a, type, o = {}) => { const { target, mm, ...rest } = o; acc.push({ bufferView: view(a, target), componentType: CT(a), count: a.length / W[type], type, ...rest, ...(mm ? range(a, W[type]) : {}) }); return acc.length - 1; };
  const sparse = (t, count) => { if (!t.i.length) { t.i = [0]; t.d = [0, 0, 0]; } const d = new Float32Array(t.d), ix = count > 65535 ? new Uint32Array(t.i) : new Uint16Array(t.i), r = range(d, 3); r.min = r.min.map(v => Math.min(v, 0)); r.max = r.max.map(v => Math.max(v, 0)); acc.push({ componentType: 5126, count, type: 'VEC3', ...r, sparse: { count: t.i.length, indices: { bufferView: view(ix), componentType: CT(ix) }, values: { bufferView: view(d) } } }); return acc.length - 1; };
  const nodes = [], id = {}, W0 = {}; BONES.forEach(([n, par, at]) => { const p = at.map((v, i) => (v - NECK[i]) * SCALE); W0[n] = p; id[n] = nodes.length; nodes.push({ name: n, translation: par ? p.map((v, i) => v - W0[par][i]) : p }); if (par) (nodes[id[par]].children ||= []).push(id[n]); });
  const ibm = new Float32Array(BONES.length * 16); BONES.forEach(([n], i) => { const p = W0[n]; ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -p[0], -p[1], -p[2], 1], i * 16); });
  const skins = [{ skeleton: id.Root, joints: BONES.map(b => id[b[0]]), inverseBindMatrices: add(ibm, 'MAT4') }], meshes = [], tops = [id.Root], mesh = {};
  for (const p of B.prims) {
    const n = p.pos.length / 3, attributes = { POSITION: add(p.pos, 'VEC3', { target: 34962, mm: true }), TEXCOORD_0: add(p.uv, 'VEC2', { target: 34962 }), JOINTS_0: add(p.jo, 'VEC4', { target: 34962 }), WEIGHTS_0: add(p.we, 'VEC4', { target: 34962, normalized: true }) };
    const prim = { attributes, indices: add(n > 65535 ? new Uint32Array(p.idx) : new Uint16Array(p.idx), 'SCALAR', { target: 34963 }), material: p.blend ? 1 : 0 }; if (p.targets.length) prim.targets = p.targets.map(t => ({ POSITION: sparse(t, n) }));
    meshes.push({ name: p.name, primitives: [prim], ...(p.targets.length ? { weights: p.targets.map(() => 0), extras: { targetNames: p.targets.map(t => t.name), solid: p.solid } } : { extras: { solid: p.solid } }) }); mesh[p.name] = nodes.length; tops.push(nodes.length); nodes.push({ name: p.name, mesh: meshes.length - 1, skin: 0 });
  }
  const animations = []; if (clips) {
    const clip = (name, times, frames, bones) => { const samplers = [], channels = [], t = add(new Float32Array(times), 'SCALAR', { mm: true }), ch1 = (node, path, output) => { samplers.push({ input: t, output, interpolation: 'LINEAR' }); channels.push({ sampler: samplers.length - 1, target: { node, path } }); };
      if (frames) for (const p of B.prims) if (p.targets.length && (p.name === 'Face' || frames.some(f => p.targets.some(q => f[q.name])))) ch1(mesh[p.name], 'weights', add(new Float32Array(frames.flatMap(f => p.targets.map(q => +(f[q.name] || 0).toFixed(4)))), 'SCALAR'));
      const q = new THREE.Quaternion(), e = new THREE.Euler(); for (const b in bones || {}) ch1(id[b], 'rotation', add(new Float32Array(times.flatMap(s => { q.setFromEuler(e.set(...bones[b](s))); return [q.x, q.y, q.z, q.w]; })), 'VEC4')); animations.push({ name, samplers, channels }); };
    const T = [0, .18, 1, 1.2], bl = { blinkLeft: 1, blinkRight: 1 }; for (const [n, e] of Object.entries({ ...EXPRESSIONS, ...custom })) clip('Expr_' + n.replace(/\W+/g, '_'), T, [{}, e, e, {}]);
    clip('Blink', [0, .07, .10, .18], [{}, bl, bl, {}]); const it = [...Array(17).keys()].map(i => i / 4), w = t => t / 4 * 2 * Math.PI; clip('Idle', it, null, { Head: t => [Math.sin(w(t)) * .015, Math.sin(w(t)) * .025, 0], HairA: t => [Math.sin(w(t) - .4) * .015, 0, Math.sin(w(t)) * .02], HairB: t => [Math.sin(w(t) - 1) * .025, 0, Math.sin(w(t) - .6) * .03], HairC: t => [Math.sin(w(t) - 1.6) * .035, 0, Math.sin(w(t) - 1.2) * .04] });
    if (line) { const n = Math.ceil((line.length + .15) * 24), t = [...Array(n + 1).keys()].map(i => i / 24); clip('Talk', t, t.map(s => mixFace(mood, visemeAt(line, s))), { Head: s => [Math.sin(s * 5.1) * .010, Math.sin(s * 2.3) * .02, Math.sin(s * 1.7) * .012] }); }
  }
  const image = view(png), name = ch.p.name || 'Head', all = { ...EXPRESSIONS, ...custom }; nodes.push({ name, children: tops, extras: { kao: { version: 1, name, body: ch.p.body, expressions: all, opening: OPENING, ...(recipe ? { recipe } : {}) } } });
  const mat = (n, o) => ({ name: n, pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 1 }, extensions: { KHR_materials_unlit: {} }, ...o });
  const json = { asset: { version: '2.0', generator: 'Kao Forge', copyright: 'Made with Kao Forge by Pablo Martinez Pancorbo, https://pablomartinezpancorbo.github.io/kao-forge/ (CC BY 4.0)' }, extensionsUsed: ['KHR_materials_unlit'], scene: 0, scenes: [{ nodes: [nodes.length - 1] }], nodes, meshes, skins, materials: [mat('KaoHead', {}), mat('KaoEffects', { alphaMode: 'BLEND', doubleSided: true })], textures: [{ source: 0, sampler: 0 }], samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }], images: [{ mimeType: 'image/png', bufferView: image, name: 'KaoAtlas' }], accessors: acc, bufferViews: views, buffers: [{ byteLength: off }], ...(animations.length ? { animations } : {}) };
  const js = new TextEncoder().encode(JSON.stringify(json)), jp = (4 - js.length % 4) % 4, out = new Uint8Array(28 + js.length + jp + off), dv = new DataView(out.buffer); [0x46546C67, 2, out.length, js.length + jp, 0x4E4F534A].forEach((v, i) => dv.setUint32(i * 4, v, true)); out.set(js, 20); out.fill(32, 20 + js.length, 20 + js.length + jp); let o = 20 + js.length + jp; dv.setUint32(o, off, true); dv.setUint32(o + 4, 0x004E4942, true); o += 8; for (const c of chunks) { out.set(c, o); o += c.length; }
  return { bytes: out, tris: B.tris, texture: png.length };
}
