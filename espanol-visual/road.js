// El Camino in 3D: a road through a stylised Madrid. The characters and the monuments are Madrid Libre's own,
// prepared ahead of time by tools/espanol_bake.py so that a phone only has to download and draw them.
import * as T from 'three';
import { cast, monument } from './load.js?v=14';
import { flag, noFumar } from './bandera.js?v=14';
import { dress as wearing, aura } from './ropa.js?v=14';

export const GAP = 34; // metres between two stops
export const roadX = z => Math.sin(z * .0125) * 7 + Math.sin(z * .0047 + 1.3) * 9;
const heading = z => Math.atan2(roadX(z - 1) - roadX(z + 1), -2); // facing the way the road goes, towards -z
export const lean = z => Math.atan2(roadX(z + 1) - roadX(z - 1), 2); // the same, as a small turn from straight ahead
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t };
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

// where each level's monument stands: the stop it is beside, the point of the real city that anchors it (from),
// how far off the road that point goes, and how it is turned and scaled
export const SPOTS = {
  sol: { at: 1, side: -1, from: [-905, 295], off: 31, turn: -2.2, scale: .6 },
  mayor: { at: 9, side: -1, from: [-1211, 436], off: 42, turn: .85, scale: .55 },
  cibeles: { at: 17, side: 1, from: [71, 51], off: 40, turn: 1.18, scale: .45 },
  alcala: { at: 24.56, side: 0, from: [368, -75], off: 0, turn: -(Math.PI / 2 + .27), scale: .84 },
  castilla: { at: 38.7, side: 0, from: [336, -5279.5], off: 0, turn: 12 * Math.PI / 180, scale: .42 },
};
// every stop has a landmark of its own (3d/s0.bin and on): the side of the road it stands on; 0 where a monument spans the road
const SIDE = [-1, 1, 1, -1, 1, -1, 1, -1, -1, 1, 1, -1, 1, -1, 1, -1, 1, -1, -1, 1, -1, 1, -1, 1, 0, 1, -1, 1, -1, 1, -1, 1, -1, 1, -1, 1, -1, 1, 0, 0];
const NEAR = { 0: [8, 17.5], 8: [9.5, 14], 16: [18, 26] }; // small ones that stand before a great monument: metres aside, metres ahead
const RISE = { 0: 1.3, 8: 1.2, 16: 1.6, 19: 3.6, 20: 2.6, 24: 2.6, 26: 2.4, 28: 3.2, 32: 3.8, 35: 3.4, 38: 4, 39: 5 }; // how far the camera looks up

// the light of the journey: morning at Sol, noon, golden hour at Cibeles, sunset at the Puerta de Alcala, night under the towers
const DAY = [
  { at: 0, top: '#3a6dc4', mid: '#a6c8ee', haze: '#ffd7a8', sun: '#ffd9a4', power: 3.4, from: [-.5, .52, .62], up: '#dbe7ff', down: '#a98463', fill: .55, night: 0 },
  { at: 8, top: '#2a6fd0', mid: '#96c6f2', haze: '#e6e6dc', sun: '#fff1da', power: 3.7, from: [.55, .95, .45], up: '#e2eeff', down: '#a08a70', fill: .45, night: 0 },
  { at: 15.5, top: '#4f63b4', mid: '#dcb0b4', haze: '#ffc68e', sun: '#ffb468', power: 4.2, from: [-.5, .27, -.86], up: '#f0dcee', down: '#b07a56', fill: 1.1, night: .05 },
  { at: 24, top: '#3c3a84', mid: '#dd7774', haze: '#ff9c62', sun: '#ff8a46', power: 3.8, from: [.2, .15, -.96], up: '#d9b8dc', down: '#9a5f50', fill: 1.15, night: .4 },
  { at: 31, top: '#17215c', mid: '#5b4a92', haze: '#c4737f', sun: '#ff9a86', power: 1.5, from: [-.6, .3, -.4], up: '#9a96dc', down: '#5a4866', fill: 1, night: .85 },
  { at: 39, top: '#060c28', mid: '#15245a', haze: '#3b4580', sun: '#a9c2ff', power: 1.6, from: [.5, .8, .4], up: '#6f86d6', down: '#3c3a5c', fill: .9, night: 1 },
].map(k => ({ ...k, ...Object.fromEntries(['top', 'mid', 'haze', 'sun', 'up', 'down'].map(c => [c, new T.Color(k[c])])), from: new T.Vector3(...k.from).normalize() }));

export function world(cv, stops, { calm = false, walker = 'f1', wear = {}, power = null, onStop = () => { } } = {}) {
  const ren = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }), scene = new T.Scene(), cam = new T.PerspectiveCamera(52, 1, .3, 1500);
  ren.outputColorSpace = T.SRGBColorSpace; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.05; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap;
  const N = stops.length, LEN = (N - 1) * GAP, mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .85, ...o }), dummy = new T.Object3D(), glows = []; // glows: what lights up as night falls
  scene.fog = new T.Fog('#ffffff', 45, 330); const hemi = new T.HemisphereLight('#ffffff', '#888888', 1.15), sun = new T.DirectionalLight('#ffffff', 3), fill = new T.DirectionalLight('#fff1e2', .6);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 190 }); sun.shadow.normalBias = .06; sun.shadow.bias = -.0006; sun.shadow.radius = 2.5; const flood = new T.SpotLight('#ffdcae', 0, 70, .75, .9, 1.1), near = new T.PointLight('#ffc987', 0, 26, 1.3); scene.add(hemi, sun, sun.target, fill, fill.target, flood, flood.target, near);

  // ---------- the sky, and the light that comes from it
  const Sky = { top: { value: new T.Color() }, mid: { value: new T.Color() }, haze: { value: new T.Color() }, sunC: { value: new T.Color() }, sunD: { value: new T.Vector3() }, night: { value: 0 } };
  const skyMat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: Sky, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 top,mid,haze,sunC,sunD;uniform float night;varying vec3 d;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(haze,mid,smoothstep(0.,.24,y));c=mix(c,top,smoothstep(.14,.75,y));vec2 q=vec2(atan(v.x,-v.z)*3.,y*11.);float cl=ns(q)*.5+ns(q*2.1+4.)*.3+ns(q*4.3)*.2;cl=smoothstep(.5,.8,cl)*smoothstep(.03,.12,y)*smoothstep(.7,.25,y);
float a=max(dot(v,sunD),0.);vec3 lit=mix(mix(mid,vec3(1.),.35),sunC*1.15,pow(a,3.));c=mix(c,lit,cl*(.62-night*.4));float day=1.-night*.75;c+=sunC*(pow(a,8.)*.28+pow(a,60.)*.5)*day;c+=mix(vec3(1.,.95,.82),vec3(.8,.86,1.),night)*smoothstep(.9988,.9993,a)*mix(1.6,.9,night);
vec2 g=vec2(atan(v.x,-v.z)*70.,v.y*90.);vec2 id=floor(g);float st=step(.972,h2(id))*smoothstep(.32,.02,length(fract(g)-.5));c+=vec3(st*smoothstep(.6,1.,night)*smoothstep(.04,.3,v.y)*(.4+.6*h2(id+7.)));gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` });
  const sky = new T.Mesh(new T.SphereGeometry(900, 40, 24), skyMat); scene.add(sky);
  const pm = new T.PMREMGenerator(ren), inner = new T.Scene(), floorM = new T.MeshBasicMaterial(); inner.add(new T.Mesh(new T.SphereGeometry(50, 24, 16), skyMat), new T.Mesh(new T.CircleGeometry(49, 24).rotateX(-Math.PI / 2).translate(0, -2, 0), floorM)); let env = null, envAt = -99, now = { from: new T.Vector3() };
  const light = p => { // the hour of the day at this point of the road
    let i = 0; while (i < DAY.length - 2 && DAY[i + 1].at < p) i++; const a = DAY[i], b = DAY[i + 1], k = T.MathUtils.smoothstep(p, a.at, b.at), mix = c => new T.Color().lerpColors(a[c], b[c], k), num = c => a[c] + (b[c] - a[c]) * k;
    Sky.top.value.copy(mix('top')); Sky.mid.value.copy(mix('mid')); Sky.haze.value.copy(mix('haze')); Sky.sunC.value.copy(mix('sun')); Sky.night.value = num('night'); now.from.lerpVectors(a.from, b.from, k).normalize(); Sky.sunD.value.copy(now.from); scene.fog.color.copy(Sky.haze.value).lerp(Sky.mid.value, .18); sun.color.copy(Sky.sunC.value); sun.intensity = num('power'); hemi.color.copy(mix('up')); hemi.groundColor.copy(mix('down')); fill.intensity = num('fill'); fill.color.copy(mix('up')).lerp(new T.Color('#fff0df'), .6);
    const n = Sky.night.value; for (const m of glows) m.emissiveIntensity = m.userData.glow + (1.15 - m.userData.glow) * T.MathUtils.smoothstep(n, .12, .8); pool.material.opacity = T.MathUtils.smoothstep(n, .25, .9) * .55; pool.visible = n > .25;
    if (Math.abs(p - envAt) > 1.2) { envAt = p; floorM.color.copy(mix('down')); const e = pm.fromScene(inner, .03); env?.dispose(); env = e; scene.environment = e.texture; scene.environmentIntensity = .55 }
  };

  // ---------- the street: granite setts, kerbs, slabs
  const tile = (n, f) => { const t = canvas(n, n, f); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 16; return t };
  const setts = tile(512, (x, w) => { x.fillStyle = '#665b52'; x.fillRect(0, 0, w, w); for (let j = 0; j < 12; j++) for (let i = -1; i < 9; i++) { const l = 50 + rnd() * 17, X = i * 64 + (j % 2) * 32 + 2.5, Y = j * w / 12 + 2.5, g = x.createLinearGradient(0, Y, 0, Y + 38); g.addColorStop(0, `hsl(${24 + rnd() * 14},13%,${l + 9}%)`); g.addColorStop(.8, `hsl(26,12%,${l}%)`); g.addColorStop(1, `hsl(24,12%,${l - 12}%)`); x.fillStyle = g; x.beginPath(); x.roundRect(X, Y, 59, 38, 6); x.fill() } for (let i = 0; i < 5000; i++) { x.fillStyle = rnd() < .5 ? 'rgba(30,20,10,.07)' : 'rgba(255,245,225,.08)'; x.fillRect(rnd() * w, rnd() * w, 2, 2) } });
  const slabs = tile(512, (x, w) => { x.fillStyle = '#a2937e'; x.fillRect(0, 0, w, w); for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { x.fillStyle = `hsl(${32 + rnd() * 8},${20 + rnd() * 8}%,${70 + rnd() * 10}%)`; x.fillRect(i * 128 + (j % 2) * 64 + 1.5, j * 64 + 1.5, 125, 61) } for (let i = 0; i < 4500; i++) { x.fillStyle = rnd() < .5 ? 'rgba(60,40,20,.05)' : 'rgba(255,250,235,.08)'; x.fillRect(rnd() * w, rnd() * w, 3, 2) } });
  const ribbon = (from, to, y, m, size) => { const n = Math.ceil((LEN + 260) / 3), P = [], Uv = [], I = []; for (let i = 0; i <= n; i++) { const z = 80 - i * 3, x = roadX(z); P.push(x + from, y, z, x + to, y, z); Uv.push(0, z / size, (to - from) / size, z / size); if (i) { const a = i * 2 - 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3) } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(Uv, 2)); g.setIndex(I); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { I.reverse(); g.setIndex(I); g.computeVertexNormals() } const mesh = new T.Mesh(g, m); mesh.receiveShadow = true; scene.add(mesh) };
  ribbon(-3, 3, .03, mat('#ffffff', { map: setts, roughness: .62 }), 3.4); const walk = mat('#ffffff', { map: slabs, roughness: .8 }), kerb = mat('#e4d9c6'); for (const s of [-1, 1]) { ribbon(s < 0 ? -9.4 : 3.3, s < 0 ? -3.3 : 9.4, .1, walk, 3.6); ribbon(s < 0 ? -3.35 : 3, s < 0 ? -3 : 3.35, .13, kerb, 3) }
  { slabs.repeat; const t = slabs.clone(); t.repeat.set(260, 520); t.needsUpdate = true; const ground = new T.Mesh(new T.PlaneGeometry(900, LEN + 900).rotateX(-Math.PI / 2), mat('#d8c4a6', { map: t, roughness: .95 })); ground.position.set(0, -.04, -LEN / 2); ground.receiveShadow = true; scene.add(ground) }

  // ---------- what is built along it
  const clear = [[], []], open = (side, a, b) => { for (const s of side ? [side] : [-1, 1]) clear[s < 0 ? 0 : 1].push([Math.min(a, b), Math.max(a, b)]) }, shut = (side, z, r = 0) => clear[side < 0 ? 0 : 1].some(([a, b]) => z + r > a && z - r < b);
  const spot = i => ({ z: -i * GAP - (NEAR[i]?.[1] ?? (i === 25 ? 25 : i === 39 ? 46 : 17)), side: SIDE[i] });
  stops.forEach((s, i) => { const { z, side } = spot(i); if (side && !NEAR[i]) open(side, z - 14.5, z + 13.5) }); for (const k in SPOTS) { const s = SPOTS[k], z = -s.at * GAP; if (k === 'castilla') open(0, z - 17, z + 15); else if (!s.side) open(0, z - 14, z + 26); else open(s.side, z - 48, z + 46) } open(0, -LEN - 9, -LEN - 400);
  const blocks = {}, fine = m => m.name === 'iron' || m.name === 'glass' || m.name === 'hedge'; // too thin or too flat to be worth a shadow of their own
  const inst = (group, list, shade = true) => group.children.map(q => { const m = new T.InstancedMesh(q.geometry, q.material, list.length); list.forEach((o, i) => m.setMatrixAt(i, o)); m.castShadow = shade && q.geometry.index.count < 9e4 && !q.material.transparent && !(q.material.userData.glow != null) && !fine(q.material); m.receiveShadow = true; scene.add(m); return m });
  const adopt = g => { g.traverse(o => { if (!o.isMesh) return; o.castShadow = !o.material.transparent && !(o.isInstancedMesh && o.count > 200); o.receiveShadow = true; if (o.material.userData.glow != null && !glows.includes(o.material)) { glows.push(o.material); o.material.emissiveIntensity = o.material.userData.glow } }); S.lit = null; return g };
  const put = (x, y, z, a = 0, k = 1, ky = k) => { dummy.position.set(x, y, z); dummy.rotation.set(0, a, 0); dummy.scale.set(k, ky, k); dummy.updateMatrix(); return dummy.matrix.clone() };
  const lots = Array.from({ length: 20 }, () => [[], [], [], []]); // twenty blocks of two stops, four kinds of house in each
  for (const side of [-1, 1]) for (let z = 30, last = -1; z > -LEN - 6;) { const k = .9 + rnd() * .24, w = 9 * k, mid = z - w / 2; z -= w; if (shut(side, mid, w / 2 - .4)) continue; const block = T.MathUtils.clamp(Math.floor(-mid / GAP / 2), 0, 19); let v = Math.floor(rnd() * 4); if (v === last) v = (v + 1) % 4; last = v; lots[block][v].push(put(roadX(mid) + side * 9.3, .02, mid, -side * Math.PI / 2 + lean(mid), k, k * (.94 + rnd() * .16))) }
  // the rest of the city, further off: plain blocks with lit windows, lost in the haze
  { const n = 300, tex = canvas(128, 256, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) { x.fillStyle = '#fffaf0'; x.fillRect(i * 25 + 5, j * 42 + 8, 17, 28); x.fillStyle = '#4c5662'; x.fillRect(i * 25 + 8, j * 42 + 11, 11, 22) } }), lit = canvas(128, 256, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) if (rnd() < .42) { x.fillStyle = ['#ffc878', '#ffdf9e', '#ffb45e'][i % 3]; x.fillRect(i * 25 + 8, j * 42 + 11, 11, 22) } }), m = mat('#ffffff', { map: tex, emissive: '#ffffff', emissiveMap: lit, emissiveIntensity: 0 }); m.userData.glow = 0; glows.push(m); const top = mat('#a0624c'), far = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), [m, m, top, top, m, m], n); far.receiveShadow = false; const C = [['#e2b475', '#d08a68', '#ead9b4'], ['#dba08c', '#b9c4cc', '#e6cf94'], ['#e6dcc8', '#d3c8b8', '#e0b8a4'], ['#c48464', '#e3d8c4', '#cfa58c'], ['#b8bcc4', '#93a3b4', '#c08a70']];
    for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, z = 70 - (i / n) * (LEN + 190) - rnd() * 6, d = T.MathUtils.clamp(Math.floor(-z / GAP / 8), 0, 4), near = i % 3, off = near === 0 && !Object.values(SPOTS).some(s => s.side === side && Math.abs(z + s.at * GAP) < 70) ? 40 + rnd() * 6 : 88 + rnd() * 50, h = (d === 4 ? 14 + rnd() * 26 : 11 + rnd() * 8) * (off > 60 ? 1.25 : 1); far.setMatrixAt(i, (dummy.position.set(roadX(z) + side * off, -.05, z), dummy.rotation.set(0, lean(z) + (rnd() - .5) * .2, 0), dummy.scale.set(12 + rnd() * 6, h, 13 + rnd() * 8), dummy.updateMatrix(), dummy.matrix)); far.setColorAt(i, new T.Color(C[d][Math.floor(rnd() * 3)])) } scene.add(far) }
  // lamps with their pools of light, plane trees, benches and flowers
  const L = { lamp: [], tree: [], bench: [], pot: [] }, busy = (side, z) => shut(side, z, 1.5) || Object.values(SPOTS).some(s => !s.side && Math.abs(z + s.at * GAP) < 17), pools = [];
  for (let i = 0; i * 8.5 < LEN + 30; i++) for (const side of [-1, 1]) { const z = 22 - i * 8.5 - (side > 0 ? 4 : 0), x = roadX(z), sign = stops.some((s, j) => Math.abs(z + j * GAP + 7) < 4.2 && (SIDE[j] || 1) === side); if (Math.abs(((-z / GAP) % 8) - 7.5) < .07) continue; if (i % 2 === (side > 0 ? 0 : 1)) { if (!sign && !(side > 0 && z < -15.8 * GAP && z > -16.85 * GAP)) { L.lamp.push(put(x + side * 4.1, .1, z)); pools.push(put(x + side * 3.4, .16, z)) } } else if (!busy(side, z) && !sign) { L.tree.push(put(x + side * 6.3, .1, z, rnd() * 6, .82 + rnd() * .22)); if (rnd() < .5) L.bench.push(put(x + side * 5, .1, z - 3.6, -side * Math.PI / 2)); else L.pot.push(put(x + side * 4.5, .1, z - 3)) } }
  const pool = new T.InstancedMesh(new T.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: canvas(128, 128, (x, w) => { const g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,205,130,.9)'); g.addColorStop(.4, 'rgba(255,180,95,.35)'); g.addColorStop(1, 'rgba(255,170,80,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w) }), transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }), pools.length); pools.forEach((m, i) => pool.setMatrixAt(i, m)); scene.add(pool);

  // ---------- the signs: big ceramic boards with thick letters, as Madrid names its streets; a gate at the end of each level
  const wrap = (x, text, w) => { const out = ['']; for (const word of text.split(' ')) { const t = (out.at(-1) + ' ' + word).trim(); if (x.measureText(t).width > w && out.at(-1)) out.push(word); else out[out.length - 1] = t } return out }, HEAVY = '"Arial Black","Roboto Black",Roboto,"Helvetica Neue",Arial,system-ui,sans-serif';
  const thick = (x, t, X, Y, w, px) => { x.lineWidth = px * .055; x.lineJoin = 'round'; x.strokeStyle = x.fillStyle; x.strokeText(t, X, Y, w); x.fillText(t, X, Y, w) };
  const plaque = s => canvas(768, 448, (x, w, h) => { x.fillStyle = '#fbf6e9'; x.fillRect(0, 0, w, h); x.fillStyle = '#1b4a94'; x.fillRect(0, 0, w, 20); x.fillRect(0, h - 20, w, 20); x.fillRect(0, 0, 20, h); x.fillRect(w - 20, 0, 20, h); x.strokeStyle = '#e0a526'; x.lineWidth = 7; x.strokeRect(32, 32, w - 64, h - 64); x.fillStyle = '#a3291f'; x.fillRect(36, h - 128, w - 72, 92); x.textAlign = 'center'; x.textBaseline = 'middle';
    const name = s.place.toUpperCase(); let px = 150, lines; do { px -= 4; x.font = `900 ${px}px ${HEAVY}`; lines = wrap(x, name, w - 100) } while (px > 40 && (lines.length * px * 1.02 > h - 178 || lines.some(l => x.measureText(l).width > w - 100))); x.fillStyle = '#143a78'; lines.forEach((l, i) => thick(x, l, w / 2, (h - 90) / 2 + 2 + (i - (lines.length - 1) / 2) * px * 1.02, w - 90, px)); x.fillStyle = '#fff4d6'; x.font = `900 66px ${HEAVY}`; thick(x, `${s.level.toUpperCase()} · ${s.n + 1} / 8`, w / 2, h - 80, w - 120, 60) });
  const base = mat('#cfc4b2', { roughness: .9 }), post = mat('#1d2226', { metalness: .5, roughness: .45 }), faces = {}, face = s => new T.MeshBasicMaterial({ map: plaque(s), toneMapped: false, fog: false });
  for (const s of stops) {
    let z = -s.i * GAP - 7; const side = SIDE[s.i] || 1, g = new T.Group(), W = 4.2, H = 2.45, add = (geo, m, x, y, q = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, q); o.castShadow = true; g.add(o); return o }; add(new T.BoxGeometry(W + .5, .5, .7), base, 0, .25); add(new T.BoxGeometry(W + .2, H + .2, .2), post, 0, .5 + H / 2 + .1, -.12); add(new T.BoxGeometry(W + .46, .14, .4), base, 0, H + .77, -.08); const b = faces[s.i] = add(new T.PlaneGeometry(W, H), post, 0, .6 + H / 2, .0); b.castShadow = false;
    const wide = !SIDE[s.i] || s.i === 16; if (wide) z -= 5; g.position.set(roadX(z) + side * (wide ? 5 : 6.1), .08, z); g.rotation.y = -side * .34 + lean(z); g.scale.setScalar(.8); scene.add(g); if (s.i % 3 === 1 || !s.i) { add(new T.CylinderGeometry(.04, .05, 1.9, 8), post, side * (W / 2 + .75), .95); g.add(noFumar(side * (W / 2 + .75), 2.05, .06, 0, .8)) } if ([0, 6, 24, 33].includes(s.i)) g.add(flag(-side * (W / 2 + .75), -.1, 4.6)); // these stops have something to tell about Europe
    if (s.n === 7 && s.i < N - 1) { const gz = -s.i * GAP - GAP * .5, gate = new T.Group(), stone = mat('#efe3cb'), red = mat('#8e2a22'), put2 = (geo, m, x, y, q = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, q); o.castShadow = o.receiveShadow = true; gate.add(o) }; for (const k of [-1, 1]) { put2(new T.BoxGeometry(1.3, .8, 1.3), stone, k * 4.6, .4); put2(new T.BoxGeometry(.95, 6.2, .95), stone, k * 4.6, 3.8); put2(new T.BoxGeometry(1.4, .35, 1.4), stone, k * 4.6, 7); put2(new T.SphereGeometry(.5, 16, 12), stone, k * 4.6, 7.6) } put2(new T.BoxGeometry(8.4, 2, .3), red, 0, 5.9);
      const name = canvas(1024, 240, (x, w, h) => { x.fillStyle = '#8e2a22'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffd68a'; x.lineWidth = 12; x.strokeRect(16, 16, w - 32, h - 32); x.fillStyle = '#fff4dc'; x.font = `900 138px ${HEAVY}`; x.textAlign = 'center'; x.textBaseline = 'middle'; thick(x, `EXAMEN ${s.level.toUpperCase()}`, w / 2, h / 2 + 6, w - 90, 138) }), fm = new T.MeshBasicMaterial({ map: name, toneMapped: false }); for (const k of [0, Math.PI]) { const f = new T.Mesh(new T.PlaneGeometry(8.4, 1.97), fm); f.position.set(0, 5.9, k ? -.16 : .16); f.rotation.y = k; gate.add(f) } gate.position.set(roadX(gz), 0, gz); gate.rotation.y = lean(gz); scene.add(gate) }
  }

  // ---------- the people, and what is fetched as the road comes near it
  const S = { at: 0, look: null, walking: false, ready: false, dirty: true, drag: 0, monuments: {}, tick: 0, lit: null };
  let people = null, me = null, guides = [], pos = 0, view = 0, speed = 0, last = -1, tier = (navigator.deviceMemory || 8) < 4 ? 1 : 2, slow = 0, count = 0; const asked = {}, parts = {};
  const dress = k => { const p = people.make(k); p.g.traverse(o => { if (o.isMesh) o.castShadow = true }); scene.add(p.g); return p };
  S.setWalker = async (k, w = wear, p = power) => { walker = k; wear = w; power = p; if (!people) return; await people.load(k); if (walker !== k) return; if (me) scene.remove(me.g); me = dress(k); wearing(me, wear, k); if (power) { me.aura = aura(...power); me.g.add(me.aura) } S.faced = false; S.dirty = true };
  const once = (key, f) => asked[key] ||= f().then(() => S.dirty = true, e => { delete asked[key]; throw e }), part = k => parts[k] ||= monument(k).then(adopt).catch(e => { delete parts[k]; throw e });
  const landmark = i => once('s' + i, async () => { const { z, side } = spot(i); if (!side && i !== 39) return; const g = await part('s' + i), b = new T.Box3().setFromObject(g), turn = side ? .56 : 0, off = NEAR[i]?.[0] ?? (side ? 4.4 + b.max.z * Math.cos(turn) * .92 + (b.max.x - b.min.x) / 2 * Math.sin(turn) : 0); g.position.set(roadX(z) + side * off, .06, z); g.rotation.y = side ? -side * (Math.PI / 2 - turn) * (NEAR[i] ? .55 : 1) + lean(z) : lean(z); await ren.compileAsync?.(g, cam, scene); g.userData.at = i; face_(i, g); scene.add(g); S.monuments['s' + i] = g });
  const block = b => once('b' + b, async () => { const d = Math.floor(b / 4); blocks[b] = []; await Promise.all(lots[b].map(async (list, v) => { if (list.length) blocks[b].push(...inst(await part(`h${d}${v}`), list)) })) });
  const great = k => once(k, async () => { const g = adopt(await monument(k)); await ren.compileAsync?.(g, cam, scene); scene.add(g); S.monuments[k] = g });
  const around = (reach, big = reach) => { const c = S.look ?? S.at, jobs = []; for (const k in SPOTS) if (Math.abs(SPOTS[k].at - c) <= big) jobs.push(great(k)); stops.forEach((s, i) => { if (i >= c - reach * .6 && i <= c + reach) jobs.push(landmark(i)) }); for (let b = 0; b < 20; b++) if (c > b * 2 - reach - 1 && c < b * 2 + 2 + reach) jobs.push(block(b)); return Promise.all(jobs) };
  // first what the opening view needs; then, once it is on screen, the guides and the stops ahead
  S.load = async () => {
    const near = Promise.all([around(1, 3), ...Object.keys(L).map(async k => { const c = 90; for (let i = 0; i < L[k].length; i += c) inst(await part(k), L[k].slice(i, i + c), k !== 'pot') })]); people = await cast(); await Promise.all([S.setWalker(walker), near.catch(e => console.error(e))]); S.ready = true; S.dirty = true;
    S.rest = (async () => { for (const k of ['f2', 'biz']) { await people.load(k); guides.push(dress(k)) } S.dirty = true; await around(3, 6).catch(() => { }); S.near = around })();
  };

  let from = 0, reveal = 0, still = 0, clock = 0, side_ = 1; const TURN = stops.map((s, i) => { for (const k of ['sol', 'mayor', 'cibeles']) { const m = SPOTS[k], z = -m.at * GAP; if (m.at - 1 === i) return T.MathUtils.clamp(Math.atan2(roadX(-i * GAP) - roadX(z) - m.side * m.off * .8, -i * GAP - z), -.6, .6) } return -SIDE[i] * .4 }), face_ = (i, g) => { if (i === 0 || i === 8 || i === 39) return; const vz = -i * GAP, vx = roadX(vz), side = SIDE[i], goal = side * (i === 16 ? .1 : .13); let t = 0; for (let n = 0; n < 24; n++) { const yaw = lean(vz) + t, ez = vz + Math.cos(yaw) * 8, ex = T.MathUtils.clamp(vx + Math.sin(yaw) * 8, roadX(ez) - 3, roadX(ez) + 3), look = Math.atan2(vx - Math.sin(yaw) * 16 - ex, ez - vz + Math.cos(yaw) * 16), to = Math.atan2(g.position.x - ex, ez - g.position.z); t -= (to - goal - look) * .6 } TURN[i] = T.MathUtils.clamp(t, -.62, .62); S.lit = null }, blend = f => { const i = T.MathUtils.clamp(Math.floor(view), 0, N - 1), k = T.MathUtils.smoothstep(view - i, .12, .88); return f(i) + (f(Math.min(N - 1, i + 1)) - f(i)) * k };
  S.go = (s, jump) => { from = pos; side_ = -(SIDE[Math.round(s)] || 1); S.at = s; S.look = null; if (jump) { pos = view = from = s; last = -1; placed = false } S.dirty = true };
  S.peek = s => { S.look = s; S.dirty = true };
  S.reveal = () => { if (!calm) reveal = 1 }; // the opening shot: down from the rooftops to the walker
  S.size = () => { const r = cv.getBoundingClientRect(); if (!r.width) return; ren.setPixelRatio(Math.min(devicePixelRatio || 1, [1, 1.3, 1.75][tier])); ren.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); S.dirty = true };
  const eye = new T.Vector3(), aim = new T.Vector3(), tEye = new T.Vector3(), tAim = new T.Vector3(), held = new T.Vector3(), ss = T.MathUtils.smoothstep; let placed = false;
  S.frame = dt => {
    clock += dt; const left = (S.at - pos) * GAP, far = Math.abs(left), whole = Math.abs(S.at - from) * GAP; // metres still to walk, and in all
    if (calm || far > GAP * 6) pos = from = S.at; else if (far > .02) { speed = T.MathUtils.clamp(far * .4, 1.3, whole > 24 ? 4.2 : 1.95); pos += Math.sign(left) * Math.min(far, speed * dt) / GAP }
    S.walking = Math.abs(S.at - pos) * GAP > .03;
    // the camera glides to where it looks; a long way off it simply goes there, rather than rushing past the houses
    const target = S.look ?? pos, off = target - view, reach = S.walking && S.look == null ? 1 : 24 * dt / GAP;
    if (calm || Math.abs(off) > 2.5) { view = target; placed = false } else view += Math.abs(off) < .02 ? off : Math.sign(off) * Math.min(reach, Math.abs(off) * (1 - Math.exp(-dt * 3)));
    if (S.near && ++S.tick % 45 === 0) S.near(3.4, 7).catch(() => { });
    const vz = -view * GAP, vx = roadX(vz), mz = -pos * GAP, tall = cam.aspect < 1.05; if (S.lit == null || Math.abs(S.lit - view) > .02) { S.lit = view; light(view) }
    for (const k in S.monuments) { const g = S.monuments[k], a = g.userData.at ?? SPOTS[k].at; g.visible = Math.abs(a - view) < (g.userData.at == null ? 8.5 : 5.5) || a > 36 && view > 30 } for (const b in blocks) { const on = view > b * 2 - 5.5 && view < +b * 2 + 5; for (const m of blocks[b]) m.visible = on } for (const i in faces) { const on = Math.abs(i - view) < 4; if (on && faces[i].material === post) faces[i].material = face(stops[i]); faces[i].parent.visible = Math.abs(i - view) < 6 }
    // on the move, the camera swings round to walk ahead of you, low and close, then falls in behind as the next stop comes into sight
    const u = whole > .1 ? 1 - Math.abs(S.at - pos) * GAP / whole : 1, film = S.walking && S.look == null && !calm && whole > 5 ? ss(u, .04, .24) * (1 - ss(u, .52, .82)) : 0; still = S.walking || S.drag || S.look != null ? 0 : still + dt; const rest = calm ? 0 : ss(still, .5, 4);
    let yaw = lean(vz) + S.drag + blend(i => TURN[i]) * (1 - film) + side_ * 2.62 * film + rest * Math.sin(clock * .21) * .05; const lift = blend(i => RISE[i] ?? 1.7) * (1 - film);
    reveal = Math.max(0, reveal - dt / 3.6); const drop = reveal * reveal * (3 - 2 * reveal), hop = calm ? 0 : Math.min(1, Math.abs(off)) * 2.4;
    const back = (tall ? 8.4 : 7.6) * (1 - film * .44) + drop * 13, up = (tall ? 3.1 : 2.7) * (1 - film * .5) + drop * 11 + hop + rest * Math.sin(clock * .16) * .14, fov = 52 - film * 11 + drop * 6; if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix() }
    const az = vz + (mz - vz) * film, ax = vx + (roadX(mz) - .5 - vx) * film, ez = az + Math.cos(yaw) * back, room = [SPOTS.alcala, SPOTS.castilla].some(s => Math.abs(ez + s.at * GAP) < 14) ? 1.2 : 3; // stay over the road, clear of trees, signs and gates
    tEye.set(T.MathUtils.clamp(ax + Math.sin(yaw) * back, roadX(ez) - room, roadX(ez) + room), up, ez); const reachA = 16 * (1 - film) + .2; tAim.set(ax - Math.sin(yaw) * reachA, (tall ? 2.7 : 2.2) * (1 - film) ** 2 + 1.15 * film + lift * (1 - film) - drop * 1.5, az - Math.cos(yaw) * reachA); if (placed && !calm && film) { const dx = ax - held.x, dz = az - held.z; if (Math.abs(dz) < 1) { eye.x += dx; eye.z += dz; aim.x += dx; aim.z += dz } } held.set(ax, 0, az);
    if (!placed || calm) { eye.copy(tEye); aim.copy(tAim); placed = true } else { const k = 1 - Math.exp(-dt * (film > .02 ? 4.5 : 5)); eye.lerp(tEye, k); aim.lerp(tAim, k) }
    cam.position.copy(eye); cam.lookAt(aim); sky.position.copy(eye); fill.position.copy(eye).add(dummy.position.set(2, 7, 3)); fill.target.position.copy(aim); fill.target.updateMatrixWorld();
    { const s = 76 / 2048, cx = Math.round((vx - Math.sin(yaw) * 14) / s) * s, cz = Math.round((vz - Math.cos(yaw) * 16) / s) * s; sun.target.position.set(cx, 0, cz); sun.position.set(cx, 0, cz).addScaledVector(now.from, 95); sun.target.updateMatrixWorld() }
    if (me) {
      const x = roadX(mz) - .5; me.g.position.set(x, .03, mz); const rev = S.walking && left < 0;
      const want = heading(mz) + (rev ? Math.PI : 0), d = Math.atan2(Math.sin(want - me.g.rotation.y), Math.cos(want - me.g.rotation.y)); me.g.rotation.y += calm || !S.faced ? d : d * (1 - Math.exp(-dt * 8)); S.faced = true; me.animate(dt, S.walking && !calm ? speed : 0, null); me.aura?.userData.tick(dt);
      const here = T.MathUtils.clamp(Math.round(view), 0, N - 1);
      // two guides share the stops, odd and even, so neither is ever moved while in plain sight
      guides.forEach((g, i) => { const at = i + 2 * Math.round((view - i) / 2); g.g.visible = at >= 0 && at < N; if (!g.g.visible) return; const z = -at * GAP - 2.6, k = SIDE[at] || 1; g.g.position.set(roadX(z) + k * 1.75, .03, z); g.g.rotation.y = -k * .55; g.animate(dt, 0, Math.abs(pos - at) < .6 ? 'talk' : 'idle') });
      if (here !== last) { last = here; onStop(here) }
    }
    // after dark, floodlights pick out the landmark and the street lamps warm whoever stands under them
    { const n = Sky.night.value, i = T.MathUtils.clamp(Math.round(view), 0, N - 1), g = S.monuments['s' + i] || (i === 24 ? S.monuments.alcala : null); near.intensity = n * 15; near.position.set(vx + 3.4, 4.2, vz - 3); flood.intensity = 0; if (g && n > .15) { const { z, side } = spot(i), px = g.position.x || roadX(z), k = 1 - ss(Math.abs(view - i), .2, .48); flood.intensity = n * k * (i === 39 ? 420 : 95); flood.position.set(px + (roadX(z) - px) * .86 - 0, 1.4, z + 9); flood.target.position.set(px, 7, z); flood.target.updateMatrixWorld() } }
    ren.render(scene, cam); S.dirty = false;
    // a device that can't keep up gets a lighter picture: first fewer pixels, then no shadows
    if (dt > 0 && tier) { slow += dt; if (++count === 80) { if (slow / 80 > .032) { tier--; if (!tier) { sun.castShadow = false } S.size() } slow = count = 0 } }
  };
  S.picture = () => { S.frame(0); const c = document.createElement('canvas'), k = Math.min(1, 640 / cv.width); c.width = cv.width * k; c.height = cv.height * k; c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height); return c.toDataURL('image/webp', .75) };
  S.info = () => ({ calls: ren.info.render.calls, triangles: ren.info.render.triangles, pos, view, tier });
  S.size(); return S;
}
