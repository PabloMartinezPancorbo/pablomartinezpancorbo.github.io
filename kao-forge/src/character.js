// character.js: turns a recipe into a rigged THREE.Group with named blendshapes.
import * as THREE from 'three';
import { buildFace, neutral, OPENING, shapeState, SHAPES } from './face.js?v=4f52cd7f';
import { buildHair, openBrow } from './hair.js?v=4f52cd7f';
import { buildWear } from './wear.js?v=4f52cd7f';
import { paintSkin, paintEar, paintIris, paintWhite, paintHair, paintFx, paintTeeth, skinTint, tex, toon, look, ink, through, shade, mix } from './paint.js?v=4f52cd7f';
import { smooth, lerp, clamp } from './surface.js?v=4f52cd7f';

export const SHAPE_NAMES = Object.keys(SHAPES);
export const BONES = [['Root', null, [0, -1.85, -.18]], ['Neck', 'Root', [0, -1.28, -.18]], ['Head', 'Neck', [0, -.88, -.14]], ['HairA', 'Head', [0, -.42, -.62]], ['HairB', 'HairA', [0, -.98, -.66]], ['HairC', 'HairB', [0, -1.55, -.66]]];
// Which blendshapes can move which part. Skips needless work and keeps files small.
const EYE = /^(blink|smileEye|eye)/, TALK = /^(viewSide|aa|ih|ou|ee|oh|mm|ff|mouth|smirk|tongue)/;
const USES = [[/^Face$/, /^(viewSide|blink|smileEye|eye[WSHA]|aa|ih|ou|ee|oh|mm|ff|mouth|smirk|tongue|cheek)/], [/^Lash/, /^(viewSide|blink|smileEye|eye)/], [/^Brow/, /^(viewSide|brow)/], [/^Iris/, /^(viewSide|look|pupil)/], [/^EyeWhite/, /^viewSide/], [/^Mask/, /^(viewSide|aa|ih|ou|ee|oh|mouth[JSG]|tongue)/], [/^(Mouth|Teeth|Tongue|Lips|Beard)/, TALK], [/^Effects/, /^fx_/], [/./, /^$/]];
let fxTex;

export class Character {
  constructor() { this.group = new THREE.Group(); this.group.name = 'Character'; this.meshes = []; this.weights = {}; this.mats = {}; this.bones = {}; this.makeBones(); }
  makeBones() {
    const P = {}; BONES.forEach(([n, par, at]) => { const b = new THREE.Bone(); b.name = n; P[n] = at; const q = par ? P[par] : [0, 0, 0]; b.position.set(at[0] - q[0], at[1] - q[1], at[2] - q[2]); this.bones[n] = b; (par ? this.bones[par] : this.group).add(b); });
    this.group.updateMatrixWorld(true); this.skeleton = new THREE.Skeleton(BONES.map(b => this.bones[b[0]]));
  }
  /** Rebuild from a recipe. level: 'all', 'hair' or 'paint'. shapes: true for all, false for none, or a list of names (fast preview). */
  build(p, { detail = 1, shapes = true, level = 'all', pose = null } = {}) {
    this.p = p; this.only = Array.isArray(shapes) ? ['viewSide', 'viewSideOpen', 'viewSideShut', ...shapes] : shapes ? null : ['viewSide']; this.detail = detail; const keep = level === 'all' ? [] : this.meshes.filter(m => level === 'paint' || !m.userData.hairy);
    this.meshes.filter(m => !keep.includes(m)).forEach(m => { m.userData.shell && this.group.remove(m.userData.shell); this.group.remove(m); m.geometry.dispose(); }); this.meshes = keep;
    if (level === 'all') { this.face = buildFace(p, detail); this.fronts = null; }
    this.paint(p); const F = this.face;
    if (level === 'all') { const n = pose || neutral(p); for (const part of F.parts) { const base = part.eval(n); this.add({ ...part, pos: base }, this.deltas(part, base, p)); } }
    if (level !== 'paint') { for (const h of buildHair(p, F.S, detail)) this.add(h, null, true); for (const w of buildWear(p, F.S, detail)) this.add(w, /^EyePatch/.test(w.name) ? { viewSide: this.follow(w.pos, F.S) } : null, true); }
    this.dress(); this.apply(this.weights); return this;
  }
  deltas(part, base, p) {
    const out = {}, uses = USES.find(u => u[0].test(part.name))[1]; for (const k of this.only || SHAPE_NAMES) { if (!uses.test(k)) continue; const q = part.eval(shapeState(p, k)); if (q === base) continue; let m = 0; for (let i = 0; i < q.length; i++) { q[i] -= base[i]; const a = Math.abs(q[i]); if (a > m) m = a; } if (m > 1e-4) out[k] = q; } return out;
  }
  /** Glasses and patches ride along with the side-view corrective. */
  follow(P, S) { const o = new Float32Array(P.length), v = [0, 0, 0]; for (let i = 0; i < P.length; i += 3) { v[0] = P[i]; v[1] = P[i + 1]; v[2] = P[i + 2]; S.sideWarp(v); o[i + 1] = v[1] - P[i + 1]; o[i + 2] = v[2] - P[i + 2]; } return o; }
  add(part, morphs, hairy = false) {
    const g = new THREE.BufferGeometry(), P = part.pos, n = P.length / 3; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(part.idx), 1));
    g.setAttribute('uv', new THREE.BufferAttribute(part.uv ? new Float32Array(part.uv) : new Float32Array(n * 2), 2)); g.computeVertexNormals();
    if (part.strand) { const N = g.attributes.normal, K = this.p.cel ? .68 : 0; g.setAttribute('aInk', N.clone()); g.setAttribute('aStrand', new THREE.BufferAttribute(new Float32Array(part.strand), 3)); if (K) for (let i = 0; i < n; i++) { let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2] + .15; y = y > .1 ? y - .1 : (y - .1) * .15; const l = Math.hypot(x, y, z) || 1; N.setXYZ(i, N.getX(i) * (1 - K) + x / l * K, N.getY(i) * (1 - K) + y / l * K, N.getZ(i) * (1 - K) + z / l * K); } } // shade hair as one mass, ink each clump
    if (part.seam) this.cleanNormals(g, part);
    if (part.inkW) { const a = g.attributes.normal.array.slice(); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) a[i * 3 + j] *= part.inkW[i]; g.setAttribute('aInk', new THREE.BufferAttribute(a, 3)); g.setAttribute('aUnder', new THREE.BufferAttribute(part.under, 1)); }
    { const N = g.attributes.normal.array; for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]); if (l < 1e-6) { N[i] = N[i + 1] = 0; N[i + 2] = 1; } else { N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } } }
    const sk = new Uint16Array(n * 4), sw = new Float32Array(n * 4), put = (i, a, b, k) => { sk[i * 4] = a; sk[i * 4 + 1] = b; sw[i * 4] = 1 - k; sw[i * 4 + 1] = k; };
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      if (part.ring) { const t = part.ring[i]; t < 11 ? put(i, 2, 1, smooth(9.2, 11, t)) : put(i, 1, 0, smooth(11, 12.6, t)); }
      else if (/^Top/.test(part.name)) put(i, 0, 1, smooth(-1.32, -1.08, y) * .9);
      else if (part.name.startsWith('Hair') && y < -.35 && (z < .1 || Math.abs(x) > .45)) y > -.98 ? put(i, 2, 3, clamp((-.35 - y) / .5)) : y > -1.5 ? put(i, 3, 4, clamp((-.98 - y) / .5)) : put(i, 4, 5, clamp((-1.5 - y) / .4));
      else put(i, 2, 2, 0);
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(sk, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    const names = morphs ? Object.keys(morphs) : []; if (names.length) { g.morphTargetsRelative = true; g.morphAttributes.position = names.map(k => { const a = new THREE.BufferAttribute(morphs[k], 3); a.name = k; return a; }); }
    const m = new THREE.SkinnedMesh(g, this.mats.skin); m.name = part.name; m.frustumCulled = false; m.userData = { mat: part.mat, two: part.two, hairy, ring: part.ring, locks: part.locks }; m.bind(this.skeleton, new THREE.Matrix4());
    m.morphTargetDictionary = Object.fromEntries(names.map((k, i) => [k, i])); m.morphTargetInfluences = names.map(() => 0); this.group.add(m); this.meshes.push(m); return m;
  }
  /** Weld the back seam and round off face normals, so cel shadows fall in clean shapes. */
  cleanNormals(g, { seam: [R, C], ring }) {
    const N = g.attributes.normal, P = g.attributes.position, v = new THREE.Vector3(), w = new THREE.Vector3();
    for (let i = 0; i < R; i++) { const a = i * C, b = a + C - 1; v.fromBufferAttribute(N, a).add(w.fromBufferAttribute(N, b)).normalize(); if (i === 0) v.set(0, 1, 0); if (i === 0) for (let j = 0; j < C; j++) N.setXYZ(j, 0, 1, 0); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
    if (this.p.sculpt && !this.p.cel) return;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), t = ring[i]; if (z < (this.p.cel ? -.15 : 0) || t > 8.6) continue; const nose = Math.exp(-(x * x) / .006) * Math.exp(-((t - 4.85) ** 2) / .30), k = (this.p.cel ? .80 : lerp(.72, .30, this.p.edge || 0)) * (this.p.cel ? smooth(-.15, .15, z) : smooth(0, .35, z)) * (1 - (this.p.cel ? .55 : .9) * nose) * (1 - smooth(7.4, 8.4, t)); w.set(x / .60, (y + .12) / 1.35, (z + .1) / .72).normalize(); v.fromBufferAttribute(N, i).lerp(w, k).normalize(); N.setXYZ(i, v.x, v.y, v.z); }
  }
  paint(p) {
    const M = this.mats, S = this.face.S, set = (k, o) => { M[k]?.map?.dispose(); M[k]?.dispose(); M[k] = o; }, cool = p.shadeTone || '#b98aa6';
    fxTex ||= tex(paintFx()); const skTint = skinTint(p.skin, cool), hrTint = mix('#ffffff', cool, .82), lineC = shade(p.hair, -.5, -.2), skinInk = p.cel ? mix(shade(p.skin, -.52, -.30, -.01), '#2a161c', .62) : mix(shade(p.skin, -.45, .05, -.02), '#3a1a24', .5);
    set('skin', toon({ map: tex(paintSkin(p, S, this.face.eye, this.detail < .5 ? 1024 : 2048)), tint: skTint, rim: p.cel ? .04 : .10, rimAt: p.cel ? .86 : .66, rimMax: p.cel ? .55 : 1, jawLine: S.jawLine, jaw: p.cel ? openBrow(p) ? 1 : 2 : 0 })); set('ear', p.cel ? toon({ map: tex(paintEar(p, skTint, skinInk)), tint: skTint, rim: .04, flat: .85 }) : toon({ color: p.skin, tint: skTint, rim: .1 }));
    set('white', toon({ map: tex(paintWhite(p)), tint: '#ffffff', rim: 0, flat: 1 })); for (const [k, r] of [['irisL', false], ['irisR', true]]) set(k, toon({ map: tex(paintIris(p, r)), tint: '#fff', rim: 0, flat: 1 }));
    const lashC = p.lashColor || mix('#1c1420', shade(p.hair, -.4), .35), hl = new THREE.Color(p.hair).getHSL({}, THREE.SRGBColorSpace).l, browC = p.facePaint === 'Noble brows' ? '#fbf5f0' : p.browColor || shade(p.hair, hl > .6 ? -.34 : -.10, .02);
    set('lash', toon({ color: lashC, rim: 0, flat: 1, two: true })); set('brow', toon({ color: browC, rim: 0, flat: 1, two: true }));
    set('cavity', toon({ color: '#6d1f2c', rim: 0, flat: 1, two: true })); set('teeth', toon({ map: tex(paintTeeth(p)), rim: 0, flat: 1, two: true })); set('tongue', toon({ color: '#e8707c', rim: 0, flat: 1 })); set('line', toon({ color: mix(skinInk, '#5a1f2a', .5), rim: 0, flat: 1, two: true })); set('lip', toon({ color: p.lipColor || '#d9606c', tint: skTint, rim: 0, two: true }));
    set('hair', toon({ map: tex(paintHair(p)), tint: hrTint, rim: p.cel ? .06 : .30, rimAt: p.cel ? .62 : .50, rimMax: p.cel ? .55 : 1, strands: p.cel ? 1 : 0, shine: Math.min(1, (p.shine ?? .5) * 1.6) })); set('beard', toon({ map: tex(paintHair({ ...p, hair: mix(p.hair, '#1a1410', .14), tip: p.hair, tipAmount: .5, streaks: 0 })), tint: hrTint, rim: .06, rimAt: .62, rimMax: p.cel ? .35 : 1, strands: p.cel ? 1 : 0, shine: .25 })); set('fur', toon({ color: p.hair, tint: hrTint, rim: .25 })); set('earInner', toon({ color: '#f3a9b2', tint: hrTint, rim: 0 }));
    set('cloth', toon({ color: p.cloth, tint: hrTint, rim: .15, two: true, rimAt: p.cel ? .80 : .5, rimMax: p.cel ? .45 : 1 })); set('accent', toon({ color: p.accent, tint: hrTint, rim: .2, two: true, rimAt: p.cel ? .80 : .5, rimMax: p.cel ? .45 : 1 })); set('metal', toon({ color: p.metal || '#2b2d38', tint: hrTint, rim: .5 })); set('gold', toon({ color: '#f1c04a', tint: '#c98a4a', rim: .5 })); set('horn', toon({ color: p.hornColor || '#4a3a48', tint: hrTint, rim: .5 })); set('glow', toon({ color: '#fff0a8', rim: 0, flat: 1 })); set('leather', toon({ color: '#3a2620', tint: hrTint, rim: .25, two: true })); set('leatherDark', toon({ color: '#21140f', tint: hrTint, rim: .3 })); set('thread', toon({ color: '#c8a070', rim: 0, flat: 1 })); set('petal', toon({ color: '#fff6ea', tint: '#d8c0d0', rim: 0, two: true })); set('glint', toon({ color: '#ffffff', rim: 0, flat: 1, two: true }));
    M.fx?.dispose(); M.fx = new THREE.MeshBasicMaterial({ map: fxTex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    set('ink', ink(lineC, 0, p.inkWeight)); set('hairInk', ink(lineC, 2, p.inkWeight)); set('skinInk', ink(skinInk, 0, p.inkWeight)); set('faceInk', ink(skinInk, 3, p.inkWeight)); set('browGhost', through(browC, .55)); set('lashGhost', through(lashC, .32));
  }
  dress() {
    for (const m of this.meshes) {
      const k = m.userData.mat; m.material = this.mats[k]; m.castShadow = /^(Hair|Face|Head|Top|CatEars|Horns|Headp|Ears$|Mask|Scarf|EyePatch)/.test(m.name); m.receiveShadow = !/iris|white|fx|lash|brow|teeth|line|cavity|tongue|glow/.test(k) && !(this.p.cel && /^(skin|ear)$/.test(k)); if (k === 'fx') m.renderOrder = 6; // cel skin uses drawn shadow shapes only
      const lined = /^(skin|ear|hair|beard|fur|cloth|accent|metal|horn|gold|leather)$/.test(k) && m.name !== 'Glasses', ghost = k === 'brow' || k === 'lash'; if (!lined && !ghost) continue;
      let s = m.userData.shell; if (!s) { s = new THREE.SkinnedMesh(m.geometry, null); s.frustumCulled = false; s.bind(this.skeleton, m.bindMatrix); s.morphTargetDictionary = m.morphTargetDictionary; s.morphTargetInfluences = m.morphTargetInfluences; s.userData.helper = true; if (ghost) s.renderOrder = 4; m.userData.shell = s; this.group.add(s); }
      s.material = ghost ? this.mats[k + 'Ghost'] : this.mats[m.name === 'Face' ? 'faceInk' : k === 'skin' || k === 'ear' ? 'skinInk' : /^(Hair|Beard)$/.test(m.name) ? 'hairInk' : 'ink']; s.visible = ghost ? this.p.ghostBrows !== false && (!this.p.sculpt || !!this.p.cel) && !(m.name.endsWith('_L') && this.p.extras?.includes('Eye patch')) : this.outline !== false && (!this.p.sculpt || !!this.p.cel);
    }
  }
  /** Adapt to the view. facing: 1 = front, 0 = side. Blends in the drawn profile and fades the see-through brows. */
  ghost(facing) { this.view = this.profile === false ? 0 : 1 - smooth(.10, .78, facing); this.setView();  const k = smooth(.45, .8, facing); this.mats.browGhost.opacity = .55 * k; this.mats.lashGhost.opacity = .32 * k; }
  setView() { let o = 0; look.view.value = smooth(.25, .8, this.weights.viewSide ?? this.view ?? 0); for (const k in OPENING) o += (this.weights[k] || 0) * OPENING[k]; for (const m of this.meshes) { const d = m.morphTargetDictionary, a = m.morphTargetInfluences; if (d.viewSide !== undefined) a[d.viewSide] = this.weights.viewSide ?? this.view ?? 0; if (d.viewSideOpen !== undefined) a[d.viewSideOpen] = (this.weights.viewSide ?? this.view ?? 0) * Math.min(1.1, o); if (d.viewSideShut !== undefined) a[d.viewSideShut] = (this.weights.viewSide ?? this.view ?? 0) * Math.min(1, ((this.weights.blinkLeft || 0) + (this.weights.blinkRight || 0) + (this.weights.smileEyeLeft || 0) + (this.weights.smileEyeRight || 0)) / 2); } }
  setOutline(on) { this.outline = on; this.dress(); }
  apply(w) { this.weights = w; for (const m of this.meshes) { const d = m.morphTargetDictionary, a = m.morphTargetInfluences; for (const k in d) a[d[k]] = w[k] || 0; } this.setView(); }
  stats() { let v = 0, t = 0; for (const m of this.meshes) { v += m.geometry.attributes.position.count; t += m.geometry.index.count / 3; } return { verts: v, tris: t, parts: this.meshes.length, shapes: SHAPE_NAMES.length }; }
  dispose() { this.meshes.forEach(m => m.geometry.dispose()); Object.values(this.mats).forEach(m => { m.map && m.map !== fxTex && m.map.dispose(); m.dispose(); }); this.skeleton.dispose(); }
}
