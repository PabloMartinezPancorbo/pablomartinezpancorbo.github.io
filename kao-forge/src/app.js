// app.js: the studio. Everything here is interface; the generator lives in the other modules.
import * as THREE from 'three';
import { Character, SHAPE_NAMES } from './character.js?v=426c137f';
import { CAST, ADULTCAST, BODY_LABELS, isMan, isFem, backsFor, backGroups, takesFringe, ownFringe, INKCAST, BLADECAST, SIEGECAST, CURSECAST, QUESTCAST, BASE, BODIES, GROUPS, randomRecipe, cleanRecipe, EYE_DESIGNS, eyeSet } from './recipe.js?v=426c137f';
import { FRINGES, BACKS, BEARDS } from './hair.js?v=426c137f';
import { TOPS, EXTRAS } from './wear.js?v=426c137f';
import { IRIS_STYLES, MARKS, look, shade, mix } from './paint.js?v=426c137f';
import { SCARS, PAINTS } from './marks.js?v=426c137f';
import { EXPRESSIONS, VISEMES, Performer, textToVisemes, audioToVisemes, voice, voiceWav, wav } from './perform.js?v=426c137f';
import { zip, zipBlobs, pngBytes } from './exporter.js?v=426c137f';
import { headGLB } from './bake.js?v=426c137f';
import { OPENING } from './face.js?v=426c137f';
import { KIT } from './kit.js?v=426c137f';

const $ = id => document.getElementById(id), el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const k in o) k === 'on' ? Object.entries(o.on).forEach(([n, f]) => e.addEventListener(n, f)) : k in e && k !== 'list' ? e[k] = o[k] : e.setAttribute(k, o[k]); e.append(...kids.filter(x => x != null)); return e; };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('kao.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('kao.' + k, JSON.stringify(v)); } catch { } } };
let msgT; const say = (t, ms = 2600) => { $('msg').textContent = t; $('msg').hidden = false; clearTimeout(msgT); if (ms) msgT = setTimeout(() => $('msg').hidden = true, ms); };
const wait = (ms = 0) => new Promise(r => setTimeout(r, ms));

// ---- stage -----------------------------------------------------------------
const stage = $('stage'), canvas = $('view'), gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), sun = new THREE.DirectionalLight('#fff', Math.PI); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -1.8, right: 1.8, top: 1.9, bottom: -2.1, near: .1, far: 12 }); sun.shadow.bias = -.0015; sun.shadow.normalBias = .02; scene.add(sun);
const cam = new THREE.PerspectiveCamera(24, 1, .1, 60), hero = new Character(), mini = new Character(), act = new Performer(); scene.add(hero.group); mini.group.visible = false; scene.add(mini.group);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches; act.idle = !calm;
const O = { yaw: .42, pitch: .02, zoom: 1, ty: -.16, spin: false, follow: true, light: .38, high: 2.6 };
const aim = (c, yaw, pitch, dist, ty) => { c.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, ty + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist); c.lookAt(0, ty, -.05); };
/** Key light stays with the viewer, and swaps side so a profile is lit from the front of the face. */
function keyAt(yaw) { const y = Math.atan2(Math.sin(yaw), Math.cos(yaw)), l = O.light, t = Math.max(0, Math.min(1, (y * Math.sign(l || 1) - .5) / .6)), o = l * (1 - 2 * t * t * (3 - 2 * t)); look.rimSide.value = o >= 0 ? -1 : 1; sunAt(yaw + o); }
function sunAt(yaw) { sun.position.set(Math.sin(yaw) * 4.3, O.high, Math.cos(yaw) * 4.3); }
// Lighting scenes: shadow edge and depth, rim colour, colour grade and backdrop, all in one tap.
const SCENES = {
  Duel: { light: .72, high: 2.6, edge: .55, depth: 1.25, rim: '#ffb070', k: .9, grade: '#fff4ec', a: '#d8342c', b: '#2a0c12' },
  Night: { light: -.75, high: 2.8, edge: .52, depth: 1.2, rim: '#7ae0ff', k: 1, grade: '#a4b2ee', a: '#2c4a9c', b: '#0a1030' },
  Aura: { light: .5, high: 2.4, edge: .56, depth: 1.3, rim: 'eye', k: 1, grade: '#d8c8f0', a: 'eye', b: '#120c1c' },
  Menace: { light: .25, high: -3.2, edge: .52, depth: 1.35, rim: '#ff4a4a', k: .8, grade: '#e8c4c8', a: '#6a1420', b: '#0c0608' },
  Dusk: { light: .6, high: 3.0, edge: .52, depth: 1.2, rim: '#ffd890', k: .8, grade: '#f6e6cc', a: '#a8743a', b: '#2a1c14' },
  Daylight: { light: .45, high: 3.6, edge: .46, depth: .85, rim: '#ffffff', k: .4, grade: '#fffdf6', a: null, b: null },
  Studio: { light: .38, high: 2.6, edge: .5, depth: 1, rim: '#ffffff', k: 0, grade: '#ffffff', a: null, b: null }
}; let sceneName = store.get('scene3', 'Duel');
function setScene(n) { const s = SCENES[n] || SCENES.Duel; sceneName = SCENES[n] ? n : 'Duel'; store.set('scene3', sceneName); O.light = s.light; O.high = s.high; look.edge.value = s.edge; look.depth.value = s.depth; look.rimK.value = s.k; look.grade.value.set(s.grade); backdrop(); }
function backdrop() {
  const s = SCENES[sceneName], h = new THREE.Color(R.eye).getHSL({}, THREE.SRGBColorSpace), c = (dh, st, l) => '#' + new THREE.Color().setHSL((h.h + dh) % 1, st, l, THREE.SRGBColorSpace).getHexString(); look.rimC.value.set(s.rim === 'eye' ? c(0, .85, .70) : s.rim);
  stage.classList.toggle('dark', !!s.a); stage.style.setProperty('--field', s.a ? (s.a === 'eye' ? c(0, .62, .42) : s.a) : c(0, .58, .70)); stage.style.setProperty('--field2', s.b || c(.09, .75, .88));
}
const size = () => { const r = stage.getBoundingClientRect(); gl.setPixelRatio(Math.min(2, devicePixelRatio || 1)); gl.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); };
const obs = new ResizeObserver(size); obs.observe(stage);
const dist = () => (cam.aspect < 1 ? 6.9 / Math.max(.55, cam.aspect) : 7.1) / O.zoom;
function draw() { aim(cam, O.yaw, O.pitch, dist(), O.ty); keyAt(O.yaw); hero.ghost(Math.cos(O.yaw - act.pose[1])); gl.render(scene, cam); }

let last = performance.now(), busy = false; function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; if (busy || !R) return; if (O.spin) O.yaw += dt * .7; if (O.to != null) { O.yaw += (O.to - O.yaw) * (calm ? 1 : 1 - Math.exp(-dt * 10)); if (Math.abs(O.to - O.yaw) < .002) O.to = null; }
  const y = Math.atan2(Math.sin(O.yaw), Math.cos(O.yaw)), f = O.follow && Math.abs(y) < 1.6 ? 1 : 0; act.look = [f * Math.max(-1, Math.min(1, y * 1.05)) * (1 - .7 * Math.max(0, Math.min(1, (Math.abs(y) - .9) / .5))), f * Math.max(-1, Math.min(1, O.pitch * 1.3))];
  act.tick(dt); act.applyTo(hero); draw(); if (tab === 'Speak') drawLine();
}
const ptr = new Map(); let pinch = 0; canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); O.to = null; pinch = 0; });
canvas.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; if (ptr.size === 1) { O.yaw -= (e.clientX - p[0]) * .009; O.pitch = Math.max(-.7, Math.min(.8, O.pitch + (e.clientY - p[1]) * .006)); } p[0] = e.clientX; p[1] = e.clientY; if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(d / pinch); pinch = d; } });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { ptr.delete(e.pointerId); pinch = 0; }); const zoom = k => { O.zoom = Math.max(.55, Math.min(3.2, O.zoom * k)); }; canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0012)); }, { passive: false });
document.querySelectorAll('[data-yaw]').forEach(b => b.onclick = () => { const w = +b.dataset.yaw, n = Math.round((O.yaw - w) / (2 * Math.PI)); O.to = w + n * 2 * Math.PI; O.pitch = .02; });

// Thumbnails and sprites use their own renderer, so the stage never flickers or resizes.
let gl2, dark, g2 = 0; function side(w, h) { if (!gl2) { dark = document.createElement('canvas'); gl2 = new THREE.WebGLRenderer({ canvas: dark, alpha: true, antialias: true, preserveDrawingBuffer: true }); gl2.shadowMap.enabled = true; gl2.shadowMap.type = THREE.PCFSoftShadowMap; } if (g2 !== w + 'x' + h) { gl2.setSize(w, h, false); g2 = w + 'x' + h; } return gl2; }
/** Render a character to a small canvas with a transparent ground. */
function snap(ch, w, h, { yaw = .3, pitch = .02, dist: d = 6.6, ty = -.12, weights = {}, into, ss = 2 } = {}) {
  const old = ch.weights, vis = [hero.group.visible, mini.group.visible], rot = Object.values(ch.bones).map(b => b.rotation.clone()); hero.group.visible = ch === hero; mini.group.visible = ch === mini; Object.values(ch.bones).forEach(b => b.rotation.set(0, 0, 0));
  ch.apply(weights); const r2 = side(w * ss, h * ss), c = new THREE.PerspectiveCamera(24, w / h, .1, 60); aim(c, yaw, pitch, d, ty); keyAt(yaw); ch.ghost(Math.cos(yaw)); r2.render(scene, c);
  const o = into || el('canvas', { width: w, height: h }), g = o.getContext('2d'); if (!into) { o.width = w; o.height = h; } else g.clearRect(0, 0, o.width, o.height); g.imageSmoothingQuality = 'high'; g.drawImage(dark, 0, 0, o.width, o.height);
  ch.apply(old);[hero.group.visible, mini.group.visible] = vis; Object.values(ch.bones).forEach((b, i) => b.rotation.copy(rot[i])); return o;
}

const STYLES = {
  Blade: { name: 'Blade', cast: BLADECAST, bodies: ['Blade', 'Blade woman', 'Blade boy'], scene: 'Duel', note: 'Large slanted ringed eyes, bold contours, colour-tipped hair.' },
  Siege: { name: 'Siege', cast: SIEGECAST, bodies: ['Siege', 'Siege woman'], scene: 'Dusk', note: 'Long square faces, heavy low brows, the thickest ink, muted uniforms.' },
  Curse: { name: 'Curse', cast: CURSECAST, bodies: ['Curse', 'Curse woman'], scene: 'Night', note: 'Narrow lidded eyes, tiny irises, long noses, cold light.' },
  Quest: { name: 'Kids', cast: QUESTCAST, bodies: ['Quest', 'Quest woman'], scene: 'Daylight', note: 'Round faces, big jewel eyes, tiny noses, bright daylight.' },
  Soft: { scene: 'Studio', name: 'Teens', cast: CAST, bodies: ['Boy', 'Girl'], note: 'Older than the kids: big-eyed, light-hearted characters.' },
  Mixed: { scene: 'Studio', name: 'Mixed', cast: [BLADECAST, SIEGECAST, CURSECAST, QUESTCAST, CAST].flatMap(c => c.slice(0, 2)).concat(ADULTCAST), bodies: Object.keys(BODIES), note: 'A bit of everything.' }
};
// ---- recipe state ------------------------------------------------------------
let R = null, tab = 'Cast', hist = [], at = -1, lock = new Set(), crowd = [], saved = store.get('saved', []).map(cleanRecipe), custom = store.get('custom', {}), mood = 'Neutral', power = 1, tuned = null, quality = .65, style = store.get('style3', 'Blade'), full, epoch = 0; if (!STYLES[style]) style = 'Blade';
const line = { text: "Hey! I'm ready for my big scene. Shall we begin?", lang: 'auto', rate: 1, open: 1, sound: true, tl: null, src: null };
const EX = { outline: true, bust: false, clips: true, talk: false, sprite: 512 };
const levelOf = k => k === 'beard' ? 'all' : GROUPS.Colour.includes(k) || ['irisStyle', 'highlights', 'mark', 'scar', 'facePaint'].includes(k) ? 'paint' : GROUPS.Hair.includes(k) || k === 'top' ? 'hair' : 'all';
const rank = { paint: 0, hair: 1, all: 2 };
let pend = null; function change(o, live) {
  let lv = 'paint'; for (const k in o) { const l = levelOf(k); if (rank[l] > rank[lv]) lv = l; } R = { ...R, ...o }; if (!pend) { pend = lv; requestAnimationFrame(() => { const l = pend; pend = null; rebuild(l); }); } else if (rank[lv] > rank[pend]) pend = lv; if (!live) commit();
}
function commit() { if (hist[at] === R) return; hist = hist.slice(Math.max(0, at - 60), at + 1); hist.push(R); at = hist.length - 1; store.set('now4', R); undoUI(); }
function undoUI() { $('undo').disabled = at < 1; $('redo').disabled = at >= hist.length - 1; }
function go(i) { if (!hist[i]) return; at = i; R = hist[i]; rebuild('all'); show(); undoUI(); store.set('now4', R); }
/** Fast pass now with only the blendshapes in use; the full set follows when things settle. */
function rebuild(level = 'all') {
  const only = SHAPE_NAMES.filter(k => (act.target[k] || act.now[k] || 0) > .01), light = level === 'all'; hero.build(R, { detail: quality, level, shapes: light ? [...only, 'blinkLeft', 'blinkRight', 'lookUp', 'lookDown', 'lookLeft', 'lookRight'] : true }); epoch++;
  backdrop(); if (document.activeElement !== $('name')) $('name').value = R.name; stats(); $('load').hidden = true;
  if (light) { clearTimeout(full); full = setTimeout(ensureFull, 380); }
}
function ensureFull() { clearTimeout(full); if (hero.only) hero.build(R, { detail: quality }); stats(); if (tab === 'Express' && faceEpoch !== epoch) thumbsFaces(); }
function stats() { const s = hero.stats(); $('stat').textContent = `${Math.round(s.tris / 100) / 10}k triangles`; }
function use(r) { R = cleanRecipe(r); rebuild('all'); commit(); show(); }

// ---- small controls ------------------------------------------------------------
const slider = (label, val, lo, hi, on, reset) => { const o = el('output', {}, (+val).toFixed(2)), i = el('input', { type: 'range', min: lo, max: hi, step: .01, value: val, ariaLabel: label }); i.addEventListener('input', () => { o.value = (+i.value).toFixed(2); on(+i.value, true); }); i.addEventListener('change', () => on(+i.value, false)); const l = el('span', {}, label); if (reset !== undefined) i.ondblclick = () => { i.value = reset; o.value = (+reset).toFixed(2); on(+reset, false); }; return el('label', { className: 'sl' }, l, i, o); };
const S = (k, label, lo = -1, hi = 1) => slider(label, R[k], lo, hi, (v, live) => change({ [k]: v }, live), BASE[k]);
const bodyName = k => BODY_LABELS[k] || k;
const chips = (list, cur, on, multi) => el('div', { className: 'chips' }, ...list.map(x => el('button', { type: 'button', className: (multi ? cur.includes(x) : cur === x) ? 'on' : '', ariaPressed: String(multi ? cur.includes(x) : cur === x), on: { click: () => { on(x); } } }, x)));
const pick = (k, list) => chips(list, R[k], x => { change({ [k]: x }); show(true); });
const colour = (k, label) => { const i = el('input', { type: 'color', value: R[k] }); i.addEventListener('input', () => change({ [k]: i.value }, true)); i.addEventListener('change', () => change({ [k]: i.value })); return el('label', { className: 'co' }, i, label); };
const swatch = (list, on) => el('div', { className: 'sw' }, ...list.map(c => { const a = [].concat(c), b = el('button', { type: 'button', ariaLabel: 'Use ' + a.join(' and '), on: { click: () => { on(a); show(true); } } }); b.style.background = a.length > 1 ? `linear-gradient(135deg,${a[0]} 50%,${a[1]} 50%)` : a[0]; return b; }));
const H = t => el('h2', {}, t), P = t => el('p', {}, t), Btn = (t, f, c = '') => el('button', { type: 'button', className: c, on: { click: f } }, t);
const card = (name, on, cur) => { const c = el('canvas', { width: 168, height: 168 }), b = el('button', { type: 'button', className: cur ? 'on' : '', on: { click: on } }, c, name); b.cv = c; return b; };

// ---- thumbnails ----------------------------------------------------------------
let queue = 0; async function thumbs(cards) { const me = ++queue; for (const [r, c] of cards) { await wait(12); if (me !== queue || !c.isConnected) { if (me !== queue) return; continue; } mini.build(r, { detail: .45, shapes: false }); snap(mini, 168, 168, { into: c, dist: 6.9, ty: -.05, ss: 2 }); } }
let faceEpoch = -1, faceRun = 0; async function thumbsFaces() { const me = ++faceRun, ep = epoch; for (const b of document.querySelectorAll('[data-face]')) { await wait(4); if (me !== faceRun || !b.isConnected) return; snap(hero, 168, 168, { into: b.cv, weights: faceOf(b.dataset.face), yaw: .28, dist: 5.0, ty: -.24, ss: 2 }); } faceEpoch = ep; }
const faceOf = n => custom[n] || EXPRESSIONS[n] || {}, scaled = (w, k) => Object.fromEntries(Object.entries(w).map(([a, b]) => [a, Math.min(1, b * k)]));
const setMood = n => { mood = n; tuned = null; act.set(scaled(faceOf(n), power)); };

// ---- tabs ------------------------------------------------------------------------
const SKINS = ['#fdeadf', '#fbe0d0', '#f6d2b8', '#efc3a2', '#dba77f', '#c08a62', '#a06c48', '#7d5036', '#5f3b2a', '#c9d4ea', '#b8dcb0', '#d8a8c8'];
const HAIRC = [['#26232e', '#4a4668'], ['#5a3a2a', '#a87a50'], ['#e2b04a', '#f8e29a'], ['#eceaf0', '#aab4d8'], ['#a8332c', '#f0703a'], ['#e88aa8', '#ffd6c4'], ['#2f4f94', '#6fb8e8'], ['#2b8f86', '#a8ecd0'], ['#6a4aa8', '#d08ae0'], ['#3f7a44', '#c0dc70'], ['#d85a2c', '#ffc24a'], ['#8f93a4', '#d6d9e4']];
const EYEC = ['#2f8fd0', '#1fa58e', '#4f9c3f', '#c9384c', '#d98a1e', '#8a58c9', '#7a5230', '#e0559a', '#4a5470'], CLOTHC = [['#26304a', '#e8b23a'], ['#1d1d26', '#e04458'], ['#f4f0e8', '#3f6fb8'], ['#d9482b', '#26304a'], ['#2f5b48', '#e6cf84'], ['#5a3a6a', '#f0b8c8'], ['#e8c24a', '#3a2a24'], ['#2f7f9c', '#ffd9a0']];
const TABS = {
  Cast(b) {
    const grid = (list, del) => el('div', { className: 'cards' }, ...list.map((r, i) => card(r.name, () => use(r), false))), list = STYLES[style].cast, a = grid(list), c = grid(crowd), s = grid(saved);
    b.append(H('Style'), chips(Object.values(STYLES).map(s => s.name), STYLES[style].name, x => { style = Object.keys(STYLES).find(k => STYLES[k].name === x); store.set('style3', style); setScene(STYLES[style].scene); use({ ...STYLES[style].cast[0] }); show(true); }), P(STYLES[style].note), H('Make a batch'), P('Twelve new characters at once. Lock what you want to keep from the current one.'), el('div', { className: 'chips' }, ...Object.keys(GROUPS).map(g => el('button', { type: 'button', className: lock.has(g) ? 'on' : '', ariaPressed: String(lock.has(g)), on: { click() { lock.has(g) ? lock.delete(g) : lock.add(g); show(true); } } }, 'Keep ' + g.toLowerCase()))), Btn('Generate 12 characters', () => { crowd = []; while (crowd.length < 12) { const r = randomRecipe(Math.random() * 1e9 | 0, R, [...lock], style); if (!crowd.some(x => x.name === r.name)) crowd.push(r); } show(true); }, 'hot'));
    if (crowd.length) b.append(H('New batch'), c); b.append(H('My cast'), el('div', { className: 'chips' }, Btn('Save current character', () => { const i = saved.findIndex(x => x.name === R.name); i < 0 ? saved.push({ ...R }) : saved[i] = { ...R }; store.set('saved', saved); say(R.name + (i < 0 ? ' added to your cast' : ' updated in your cast')); show(true); }), saved.some(x => x.name === R.name) ? Btn('Remove ' + R.name, () => { saved = saved.filter(x => x.name !== R.name); store.set('saved', saved); show(true); }) : null)); if (saved.length) b.append(s); else b.append(P('Saved characters stay in this browser. Export a recipe to move them elsewhere.'));
    b.append(H(STYLES[style].name + ' cast'), a); thumbs([...crowd.map((r, i) => [r, c.children[i].cv]), ...saved.map((r, i) => [r, s.children[i].cv]), ...list.map((r, i) => [r, a.children[i].cv])]);
  },
  Face(b) {
    b.append(H('Body type'), chips(STYLES[style].bodies.map(bodyName), bodyName(R.body), y => { const x = STYLES[style].bodies.find(k => bodyName(k) === y); change({ ...Object.fromEntries([...GROUPS.Face, ...GROUPS.Eyes].filter(k => k in BASE).map(k => [k, BASE[k]])), ...BODIES[x], body: x, ...(isMan(x) ? {} : { beard: 'None' }), ...(isFem(x) && !backsFor(x).includes(R.back) ? { back: 'Soft Buzz' } : {}) }); show(true); }), ...(R.sculpt ? [H('Bone and muscle'), S('brow', 'Brow ridge', 0, 1.3), S('cheekbone', 'Cheekbones', 0, 1.3), S('hollow', 'Hollow cheeks', 0, 1.2), S('chin', 'Chin', 0, 1.2), S('cleft', 'Cleft chin', 0), S('muscle', 'Neck muscle', 0, 1.3), S('adam', 'Adam\'s apple', 0), S('age', 'Age lines', 0), S('noseHump', 'Nose bump', 0), S('noseTip', 'Upturned nose', 0), S('lipTint', 'Lip colour', 0)] : [H('Edge'), S('edge', 'Cut planes', 0, 1.2), S('jawEdge', 'Jaw angle', 0, 1.2)]), S('faceLines', 'Inked lines', 0, 1), H('Side profile'), S('profSoft', 'Softness', 0), S('profNose', 'Nose reach', 0, 1.2), S('profTip', 'Nose tip lift', 0), S('profBrow', 'Brow', 0), S('profSlope', 'Forehead slope', 0), S('profLip', 'Lips', 0), S('profChin', 'Chin forward', 0, 1.2), ...(R.cel ? [H('Jaw and ears'), S('jawBone', 'Jaw fullness', 0, 1.2), S('chinWidth', 'Chin width', 0, 1.2), S('earY', 'Ear height'), S('gaunt', 'Gaunt cheeks', 0), S('noseLine', 'Nose bridge', 0)] : []), ...(R.cel ? [H('Ink'), S('inkWeight', 'Contour', .3, 2), S('noseInk', 'Nose lines', 0), S('faceLines', 'Face lines', 0)] : []), H('Head'), S('faceWidth', 'Face width'), S('faceLength', 'Face length'), S('cheeks', 'Cheeks'), S('jawWidth', 'Jaw width'), S('chinPoint', 'Chin point'), S('chinForward', 'Chin forward'), S('cranium', 'Skull height'), S('neck', 'Neck'),
      H('Nose and mouth'), S('noseSize', 'Nose size'), S('noseWidth', 'Nose width'), S('noseY', 'Nose height'), S('noseBridge', 'Bridge', 0), S('mouthWidth', 'Mouth width'), S('mouthCurve', 'Resting curve'), S('fangs', 'Fangs', 0), S('teethLines', 'Teeth lines', 0), S('lipFull', 'Lip fullness', 0), H('Ears'), S('earSize', 'Ear size'), S('elfEars', 'Elf points', 0));
  },
  Eyes(b) {
    b.append(...(R.cel ? [H('Eye design'), chips(Object.keys(EYE_DESIGNS), R.eyeShape, x => { change(eyeSet(x, R.body)); show(true); })] : []), H('Iris'), pick('irisStyle', IRIS_STYLES), S('irisSize', 'Iris size', .4, 1.3), S('irisAspect', 'Iris width', .6, 1.05), S('irisY', 'Iris height'), S('highlights', 'Highlights', 0, 1.4), H('Eye shape'), S('eyeEdge', 'Blade shape', 0), S('eyeBags', 'Tired shadow', 0), ...(R.cel ? [S('eyeDrop', 'Eye line drop', -.3, 1.2)] : []), S('eyeHeight', 'Openness', -1.4), S('eyeWidth', 'Width'), S('eyeSpacing', 'Spacing'), S('eyeTilt', 'Tilt'), S('eyeSharp', 'Sharpness', 0), S('eyeLid', 'Heavy lid', 0), S('crease', 'Lid crease', 0),
      H('Lashes'), S('lashThick', 'Thickness'), S('lashFlick', 'Flick', 0), S('lashCount', 'Spikes', 0), S('lashPlus', 'Fuller lashes', 0), H('Brows'), S('browY', 'Height'), S('browThick', 'Thickness'), S('browLength', 'Length'), S('browArch', 'Arch', 0), S('browTilt', 'Tilt'), check('Show brows through the fringe', R.ghostBrows, v => { R = { ...R, ghostBrows: v }; hero.p = R; hero.dress(); commit(); }));
  },
  Hair(b) {
    b.append(...(isMan(R.body) ? [H('Moustache and beard'), pick('beard', BEARDS)] : []), ...(takesFringe(R.back) ? [H('Fringe'), pick('fringe', FRINGES)] : []), ...backGroups(R.body).flatMap(([g, l]) => [H(g === 'Everyday' ? 'Back and sides' : g), chips(l, R.back, x => { change({ back: x, ...(ownFringe(x) ? { fringe: ownFringe(x) } : {}) }); show(true); })]), H('Shape'), S('fringeLength', 'Fringe length', 0), S('hairLength', 'Back length', 0), S('hairVolume', 'Volume'), S('hairSharp', 'Sharpness', 0), S('hairMess', 'Messiness', 0), S('clump', 'Clump size'), S('sweep', 'Sweep'), S('sideLocks', 'Side locks', 0), S('ahoge', 'Loose strand', 0), Btn('New strand layout', () => change({ seed: 1 + Math.random() * 9998 | 0 })));
  },
  Colour(b) {
    b.append(H('Skin'), swatch(SKINS, ([c]) => change({ skin: c, lipColor: shade(c, -.18, .15, -.03) })), el('div', { className: 'cols' }, colour('skin', 'Skin'), colour('shadeTone', 'Shadow tone')), H('Hair'), swatch(HAIRC, ([a, c]) => change({ hair: a, tip: c })), el('div', { className: 'cols' }, colour('hair', 'Roots'), colour('tip', 'Tips'), colour('streakColor', 'Streaks')), S('tipAmount', 'Tip fade', 0), S('streaks', 'Streak count', 0), S('shine', 'Shine', 0),
      H('Eyes'), swatch(EYEC, ([c]) => change({ eye: c })), el('div', { className: 'cols' }, colour('eye', 'Iris'), colour('eye2', 'Second iris')), check('Two different eyes', R.hetero, v => change({ hetero: v })), H('Make-up'), el('div', { className: 'cols' }, colour('blushColor', 'Blush'), colour('lipColor', 'Lips'), colour('shadowColor', 'Eye shadow'), colour('markColor', 'Markings')), S('blush', 'Blush', 0), S('lipstick', 'Lipstick', 0), S('eyeShadow', 'Eye shadow', 0), H('Clothes'), swatch(CLOTHC, ([a, c]) => change({ cloth: a, accent: c })), el('div', { className: 'cols' }, colour('cloth', 'Main'), colour('accent', 'Trim')));
  },
  Style(b) {
    b.append(H('Top'), pick('top', TOPS), H('Accessories'), chips(EXTRAS, R.extras, x => { change({ extras: R.extras.includes(x) ? R.extras.filter(k => k !== x) : [...R.extras, x] }); show(true); }, true), H('Face markings'), pick('mark', MARKS), H('Scars'), pick('scar', SCARS), H('Traditional face paint'), pick('facePaint', PAINTS), H('Lighting scene'), chips(Object.keys(SCENES), sceneName, x => { setScene(x); show(true); }), H('Render look'), slider('Outline', look.line.value * 100, 0, 1.6, v => look.line.value = v / 100, .75), slider('Shadow size', look.edge.value, .2, .8, v => look.edge.value = v), slider('Shadow edge', look.soft.value, .004, .4, v => look.soft.value = v, .025), slider('Shadow depth', look.depth.value, 0, 1.4, v => look.depth.value = v), slider('Rim light', look.rimK.value, 0, 1, v => look.rimK.value = v), slider('Light angle', O.light, -1.5, 1.5, v => O.light = v), slider('Light height', O.high, -4, 5, v => O.high = v));
  },
  Express(b) {
    const names = [...Object.keys(custom), ...Object.keys(EXPRESSIONS)], g = el('div', { className: 'cards' }, ...names.map(n => { const c = card(n, () => { setMood(n); [...g.children].forEach(x => x.classList.toggle('on', x === c)); }, n === mood); c.dataset.face = n; return c; }));
    const cur = () => tuned || scaled(faceOf(mood), power), nm = el('input', { type: 'text', id: 'exname', placeholder: 'Name this expression', maxLength: 24, ariaLabel: 'Expression name' });
    b.append(H('Expressions'), slider('Intensity', power, 0, 1, v => { power = v; setMood(mood); }, 1), g, el('details', {}, el('summary', {}, `Mix your own (${SHAPE_NAMES.length} blendshapes)`), P('Every slider is a named blendshape in the exported model.'), ...SHAPE_NAMES.map(k => slider(k.replace(/^fx_/, 'fx '), cur()[k] || 0, 0, 1, v => { tuned = { ...cur(), [k]: v }; act.set(tuned); }, 0)), el('div', { className: 'row' }, nm, Btn('Save expression', () => { const n = nm.value.trim(); if (!n) { say('Give it a name first'); nm.focus(); return; } custom[n] = Object.fromEntries(Object.entries(cur()).filter(([, v]) => v > .005)); store.set('custom', custom); setMood(n); show(true); say(n + ' saved. It is included in exports.'); }, 'hot'))), custom[mood] ? Btn('Delete ' + mood, () => { delete custom[mood]; store.set('custom', custom); setMood('Neutral'); show(true); }) : '');
    ensureFull(); thumbsFaces();
  },
  Speak(b) {
    const t = el('textarea', { id: 'say', rows: 3, value: line.text, ariaLabel: 'Line to speak' }); t.oninput = () => { line.text = t.value; line.src = null; line.tl = null; retime(); };
    const sel = (list, v, f, id) => { const s = el('select', { id, on: { change: () => f(s.value) } }, ...list.map(([k, n]) => el('option', { value: k, selected: k === v }, n))); return s; }, file = el('input', { type: 'file', id: 'audio', accept: 'audio/*', hidden: true }); file.onchange = () => file.files[0] && loadAudio(file.files[0]);
    b.append(H('Line'), t, el('div', { className: 'chips' }, ...[["What?! You ate my last rice cracker?", 'English'], ['おはよう！きょうも いっしょに がんばろうね。', 'Japanese'], ['¡Vamos, equipo! Esta noche ganamos seguro.', 'Spanish']].map(([s, n]) => Btn(n + ' sample', () => { line.text = s; line.src = null; line.tl = null; line.lang = 'auto'; show(true); speak(); }))), el('canvas', { id: 'line', ariaLabel: 'Mouth shape timeline' }), el('div', { className: 'row' }, Btn('Speak', speak, 'hot'), Btn('Stop', hush), Btn('Use a voice recording', () => file.click())), file,
      el('div', { className: 'row' }, el('label', {}, 'Mood while talking', sel([...Object.keys(custom), ...Object.keys(EXPRESSIONS)].map(k => [k, k]), mood, setMood, 'mood')), el('label', {}, 'Language', sel([['auto', 'Detect'], ['en', 'English'], ['ja', 'Japanese (kana)'], ['es', 'Spanish']], line.lang, v => { line.lang = v; line.tl = null; retime(); }, 'lang'))),
      slider('Speed', line.rate, .5, 1.8, v => { line.rate = v; if (!line.src) line.tl = null; retime(); }, 1), slider('Voice pitch', R.voice, .4, 2, (v, l) => { R = { ...R, voice: v }; if (!l) commit(); }, 1), slider('Mouth size', line.open, .3, 1.3, v => { line.open = act.amount = v; }, 1), check('Play the built-in chatter voice', line.sound, v => line.sound = v), P('The chatter voice is a synth babble timed to the text, like dialogue in handheld games. For real words, load a recording and the mouth follows it.'), H('Try a mouth shape'), el('div', { className: 'chips' }, ...VISEMES.map(v => Btn({ aa: 'A', ih: 'I', ou: 'U', ee: 'E', oh: 'O', mm: 'M, B, P', ff: 'F, V' }[v], () => { hush(); act.say({ list: [{ t: 0, d: .7, v, w: 1 }], length: .8 }, clockFrom(performance.now())); }))));
    retime(); ensureFull();
  },
  Export(b) {
    const row = (n, d, f) => el('div', { className: 'ex' }, el('b', {}, n), el('span', {}, d), Btn('Export', e => run(e.target, f)));
    const opt = (id, items, cur, on) => el('select', { id, on: { change: e => on(e.target.value) } }, ...items.map(([v, n]) => el('option', { value: v, selected: v === cur }, n))), n = x => `${x} head${x === 1 ? '' : 's'}`, mb = k => Math.max(1, Math.round(k * (quality < .5 ? 1.7 : quality > .9 ? 5.6 : 3.2))) + ' MB', every = everyHead();
    b.append(H('Game-ready heads'), P('Each head is a .glb with the ink, hair strands and shadows baked in, so any engine that reads glTF shows it like this: three.js, Godot, Unity, Unreal, Blender. Every download includes a preview picture, a ready-made three.js module and a Godot script.'),
      el('div', { className: 'row' }, el('label', {}, 'Detail', opt('lod', [['1', 'Hero, for close-ups'], ['0.65', 'Game, best for most uses'], ['0.42', 'Crowd, many on screen']], String(quality), v => { quality = +v; rebuild('all'); ensureFull(); show(true); })), el('label', {}, 'Neck', opt('neck', [['0', 'Head and neck, for your own body'], ['1', 'With shoulders and clothes']], EX.bust ? '1' : '0', v => { EX.bust = v === '1'; }))),
      check('Ink outline (doubles the triangles)', EX.outline, v => EX.outline = v), check('Animation clip for every expression, plus blink and idle', EX.clips, v => EX.clips = v), check('Add the current spoken line to the single head', EX.talk, v => EX.talk = v),
      row(R.name, `Just this head, about ${mb(1)}`, exOne), row(`All ${STYLES[style].name} heads`, `${n(STYLES[style].cast.length)}, about ${mb(STYLES[style].cast.length)}`, e => exHeads(e, STYLES[style].cast, STYLES[style].name)),
      ...(crowd.length ? [row('New batch', `${n(crowd.length)} you just generated, about ${mb(crowd.length)}`, e => exHeads(e, crowd, 'new batch'))] : []), ...(saved.length ? [row('My cast', `${n(saved.length)} you saved, about ${mb(saved.length)}`, e => exHeads(e, saved, 'my cast'))] : []),
      row('Every head', `${n(every.length)}: all styles${crowd.length || saved.length ? ', plus your own' : ''}, about ${mb(every.length)}. Takes a few minutes; keep this page open.`, e => exHeads(e, every, 'all heads')), el('div', { id: 'stop', hidden: true }, Btn('Stop export', () => { halt = true; })),
      H('Free to use, with credit'), P('Use your characters for anything, paid games included. Just credit them (licence: CC BY 4.0). Copy this line into your credits:'), el('textarea', { id: 'credit', rows: 4, readOnly: true, value: CREDIT, ariaLabel: 'Credit line' }), el('div', { className: 'row' }, Btn('Copy credit', async () => { try { await navigator.clipboard.writeText(CREDIT); say('Credit copied'); } catch { $('credit').select(); say('Select and copy the text above'); } }), el('a', { href: CC, target: '_blank', rel: 'noopener', className: 'lk' }, 'Licence')),
      H('2D sprites'), el('div', { className: 'row' }, el('label', {}, 'Sprite size', (() => { const s = el('select', { id: 'spr', on: { change: () => EX.sprite = +s.value } }, ...[256, 512, 768].map(v => el('option', { value: v, selected: v === EX.sprite }, v + ' px'))); return s; })())), row('Expression sheet', 'Every expression, transparent PNG with a JSON atlas', exFaces), row('Talking sprites', 'Eight mouth frames in the current mood', exTalk), row('Turnaround', 'Eight directions, transparent PNG', exTurn), row('Portrait', 'The view on stage at high resolution', exShot),
      H('Recipe'), P('A recipe is the whole character as a few lines of text. Paste one to load it.'), el('textarea', { id: 'rec', rows: 4, value: JSON.stringify(R), ariaLabel: 'Recipe JSON', spellcheck: false }), el('div', { className: 'row' }, Btn('Copy recipe', async () => { try { await navigator.clipboard.writeText(JSON.stringify(R)); say('Recipe copied'); } catch { $('rec').select(); say('Select and copy the text above'); } }), Btn('Load recipe', () => { try { use(JSON.parse($('rec').value)); say('Loaded ' + R.name); } catch { say('That text is not a valid recipe'); } })));
  }
};
function check(label, v, f) { const i = el('input', { type: 'checkbox', checked: v }); i.onchange = () => f(i.checked); return el('label', { className: 'ck' }, i, label); }
function show(keep) { const b = $('body'), y = keep ? b.scrollTop : 0; queue++; faceRun++; b.replaceChildren(); [...$('tabs').children].forEach(t => t.setAttribute('aria-selected', String(t.textContent === tab))); TABS[tab](b); b.scrollTop = y; }
Object.keys(TABS).forEach(n => $('tabs').append(el('button', { type: 'button', role: 'tab', on: { click: e => { tab = n; show(); e.target.scrollIntoView({ inline: 'center', block: 'nearest' }); } } }, n)));
$('tabs').addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const c = [...$('tabs').children], n = c[(c.indexOf(document.activeElement) + d + c.length) % c.length]; n.focus(); n.click(); } });

// ---- speech ------------------------------------------------------------------------
let ctx, stopVoice, playT = null; const clockFrom = t0 => () => (performance.now() - t0) / 1000;
function retime() { if (!line.tl) line.tl = textToVisemes(line.text, line.lang, line.rate); drawLine(); }
function hush() { stopVoice?.(); stopVoice = null; act.hush(); playT = null; }
function speak() { hush(); ensureFull(); retime(); if (!line.tl.list.length) { say('Write a line first'); return; } let clock = clockFrom(performance.now() + 60); if (line.sound || line.src) try { ctx ||= new AudioContext(); ctx.resume(); const t0 = ctx.currentTime + .08; if (line.src) { const s = ctx.createBufferSource(); s.buffer = line.src; s.connect(ctx.destination); s.start(t0); stopVoice = () => { try { s.stop(); } catch { } }; } else stopVoice = voice(ctx, ctx.destination, line.tl, R.voice, .08); const wall = clock; clock = () => ctx.state === 'running' ? ctx.currentTime - t0 : wall(); } catch { } playT = clock; act.say(line.tl, clock); act.done = () => { playT = null; }; }
async function loadAudio(f) { try { ctx ||= new AudioContext(); say('Reading the recording…', 0); const b = await ctx.decodeAudioData(await f.arrayBuffer()); await wait(20); line.src = b; line.tl = audioToVisemes(b); say(`Lip-sync ready: ${b.duration.toFixed(1)} seconds`); speak(); } catch { say('That file could not be read as audio'); } }
const VC = { aa: '#e8382a', ih: '#2f8fd0', ou: '#8a58c9', ee: '#1fa58e', oh: '#e8962a', mm: '#17171d', ff: '#8b8b99' };
function drawLine() { const c = $('line'); if (!c || !line.tl) return; const w = c.clientWidth, h = c.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (c.width !== w * d) { c.width = w * d; c.height = h * d; } const g = c.getContext('2d'), L = line.tl.length || 1; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); for (const q of line.tl.list) { g.fillStyle = q.v === 'mm' ? getComputedStyle(c).color : VC[q.v]; const k = q.w * (q.v === 'mm' ? .16 : q.v === 'ff' ? .3 : q.v === 'aa' ? .9 : .65) * h; g.fillRect(q.t / L * w, (h - k) / 2, Math.max(1.5, q.d / L * w - 1), k); } if (playT) { g.fillStyle = getComputedStyle(c).color; g.fillRect(playT() / L * w, 0, 2, h); } }

// ---- credit ----
const HOME = 'https://pablomartinezpancorbo.github.io/kao-forge/', BY = 'Pablo Martinez Pancorbo', CC = 'https://creativecommons.org/licenses/by/4.0/', CREDIT = `Characters made with Kao Forge by ${BY} (${HOME}), CC BY 4.0. Changes: none.`;
const LICENCE = `CHARACTERS (models, pictures and sprites)
Creative Commons Attribution 4.0 International: ${CC}
Use them for anything, in free or paid work, and change them as you like. Give credit, link the licence, and say if you changed them. This line does it:

  ${CREDIT}

If you edited a character, say what you changed instead of "none".

CODE (kao-head.js, kao_head.gd, example.html)
MIT License. Copyright (c) 2026 ${BY}
Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
`;

// ---- exports --------------------------------------------------------------------------
let dl; const ready = window.claude?.use ? window.claude.use('downloads').then(d => dl = d).catch(() => { }) : null;
async function deliver(name, data, direct) { // direct: [name, bytes] to save as-is where any file type is allowed
  if (window.claude?.use) { if (!dl) await Promise.race([ready, wait(4000)]); if (!dl) { say('Saving files is not available in this view. Open the page in a browser.', 5000); return; } try { await dl.save({ filename: name, data }); say('Saved ' + name); } catch (e) { say({ declined: 'Save cancelled', host_unavailable: 'This app cannot save files. Open the page in a browser to export.', rate_limited: 'Another save is waiting. Try again in a moment.' }[e.code] || 'The file could not be saved here (' + (e.code || 'unknown') + ')', 5000); } return; }
  const [n, d] = direct || [name, data], u = URL.createObjectURL(d instanceof Blob ? d : new Blob([d])); el('a', { href: u, download: n }).click(); setTimeout(() => URL.revokeObjectURL(u), 9e3); say('Saved ' + n);
}
async function run(btn, f) { btn.disabled = true; const t = btn.textContent; btn.textContent = 'Working…'; await wait(30); try { ensureFull(); await f(btn); } catch (e) { console.error(e); say('Export failed: ' + e.message, 5000); } busy = false; btn.disabled = false; btn.textContent = t; }
const slug = r => (r.name || 'character').replace(/[^\p{L}\p{N}_-]+/gu, '_'), json = o => JSON.stringify(o, null, 2), allFaces = () => ({ ...EXPRESSIONS, ...custom });
const README = list => `Kao Forge heads (${list.length})

Each .glb in the heads folder is one character:
- glTF 2.0 with an unlit material: no lights or custom shader needed. Outline, hair strands and shading are baked in.
- One texture, two meshes (Face and Hair) plus Effects (tears, sweat, anger mark) which stays hidden until used.
- Origin at the base of the neck, facing +Z, in metres. The head is about 25 cm tall. Scale it to fit your body.
- Bones: Root > Neck > Head > HairA > HairB > HairC. Use the Hair bones for spring physics.
- ${SHAPE_NAMES.length} blendshapes. aa, ih, ou, ee, oh follow the VRM vowel names. Left and Right are the character's own sides.
${EX.clips ? '- Clips: Expr_<name>, Blink, Idle. Expression clips ease in, hold, and ease out.\n' : ''}
three.js: copy kao-head.js next to your code.
  import { loadHead } from './kao-head.js';
  const head = await loadHead('heads/${list[0].file.split('/')[1]}');
  scene.add(head.object);            // or head.attachTo(neckBone, { scale: 1 })
  head.express('Angry');  head.say('You are late.');  head.lookAt(player.position);  head.tint('#8899cc');
  head.update(delta, camera);        // every frame
example.html shows it working. It needs a web server.

Godot 4: drop the .glb files into your project and put kao_head.gd on the head's root node.
Unity: install the glTFast package, then drag the .glb in. Unreal and Blender import .glb directly.

Side view: anime profiles are redrawn, not rotated. kao-head.js and kao_head.gd do this for you. In another engine, every frame:
  view = 1 - smoothstep(0.10, 0.78, z / length(x, z))   where x, z = camera position in the head bone's space
  viewSide = view;  viewSideOpen = view * how far the mouth is open;  viewSideShut = view * how far the eyes are closed

heads.json lists every head with its file, preview and recipe. Paste a recipe into Kao Forge to edit that character again.

Free for any use, with credit. LICENSE.txt has the terms and a line to copy.
`;
let halt = false; const everyHead = () => { const seen = new Set(); return [...Object.entries(STYLES).filter(([k]) => k !== 'Mixed').flatMap(([, s]) => s.cast), ...ADULTCAST, ...saved, ...crowd].filter(r => { const k = JSON.stringify(cleanRecipe(r)); return !seen.has(k) && seen.add(k); }); };
const headOf = (ch, r, talk) => headGLB(ch, { outline: EX.outline ? 1 : 0, bust: EX.bust, size: quality < .5 ? 1024 : 2048, clips: EX.clips, custom, recipe: r, mood: scaled(faceOf(mood), power), line: talk ? line.tl : null });
const kitFiles = list => [['heads.json', json({ made_with: 'Kao Forge', credit: CREDIT, license: CC, heads: list })], ...Object.entries(KIT).map(([n, t]) => [n, t.replace('__EXPRESSIONS__', JSON.stringify(allFaces())).replace('__OPENING__', JSON.stringify(OPENING))]), ['README.txt', README(list)], ['LICENSE.txt', LICENCE]];
const entry = (n, r, g) => ({ name: r.name, file: `heads/${n}.glb`, preview: `previews/${n}.png`, triangles: g.tris, bytes: g.bytes.length, recipe: r });
const preview = async ch => pngBytes(snap(ch, 384, 384, { yaw: -.45, dist: 6.6 }));
async function exOne() { if (EX.talk) retime(); const pic = await preview(hero); busy = true; const g = await headOf(hero, R, EX.talk), n = slug(R), e = entry(n, R, g), files = [[e.file, g.bytes], [e.preview, pic], ...kitFiles([e])]; if (EX.talk) files.push(['line.wav', line.src ? wav(line.src) : await voiceWav(line.tl, R.voice)]); await deliver(n + '_head.zip', zip(files)); }
/** Many heads in one zip. Very large sets are split so phones can save them. */
async function exHeads(btn, list, label) {
  halt = false; $('stop').hidden = false; const LIMIT = 172e6, base = label.toLowerCase().replace(/[^a-z0-9]+/g, '_'), seen = {}; let files = [], done = [], size = 0, part = 1; const parts = [];
  const close = () => { if (done.length) parts.push([[...files, ...kitFiles(done)], done.length]); files = []; done = []; size = 0; part++; };
  for (const [i, r0] of list.entries()) {
    if (halt) break; btn.textContent = `${i + 1} of ${list.length}`; await wait(16); const r = cleanRecipe(r0); let n = slug(r); seen[n] = (seen[n] || 0) + 1; if (seen[n] > 1) n += '_' + seen[n];
    busy = true; mini.build(r, { detail: quality }); const pic = await preview(mini), g = await headOf(mini, r, false), e = entry(n, r, g); busy = false; if (size + g.bytes.length > LIMIT) close(); files.push([e.file, new Blob([g.bytes])], [e.preview, new Blob([pic])]); done.push(e); size += g.bytes.length;
  }
  if ($('stop')) $('stop').hidden = true; if (halt) { say('Export stopped'); return; } close();
  for (const [k, [f]] of parts.entries()) { btn.textContent = 'Zipping…'; await wait(16); await deliver(`kao_heads_${base}${parts.length > 1 ? `_${k + 1}_of_${parts.length}` : ''}.zip`, await zipBlobs(f)); if (k < parts.length - 1) { btn.textContent = 'Next part…'; await wait(1500); } }
}
async function sheet(cells, cols, s, btn) { const c = el('canvas', { width: cols * s, height: Math.ceil(cells.length / cols) * s }), g = c.getContext('2d'), frames = {}; for (const [i, [n, o]] of cells.entries()) { if (i % 3 === 0) { btn.textContent = `${i + 1} of ${cells.length}`; await wait(4); } const x = i % cols * s, y = Math.floor(i / cols) * s; g.drawImage(snap(hero, s, s, { ss: s > 512 ? 1 : 2, ...o }), x, y); frames[n] = { x, y, w: s, h: s }; } return [c, frames]; }
async function exSheet(btn, kind, cells, cols) { const [c, frames] = await sheet(cells, cols, EX.sprite, btn), n = slug(R) + '_' + kind; await deliver(n + '.zip', zip([[n + '.png', await pngBytes(c)], [n + '.json', json({ image: n + '.png', size: { w: c.width, h: c.height }, frames, credit: CREDIT, license: CC })], ['LICENSE.txt', LICENCE]])); }
const exFaces = b => exSheet(b, 'expressions', Object.entries(allFaces()).map(([k, w]) => [k, { weights: w, yaw: .28, dist: 6.4 }]), 6);
const exTalk = b => { const w = scaled(faceOf(mood), power), m = Object.fromEntries(Object.entries(w).filter(([k]) => !/^(mouth|smirk|tongue|cheek)/.test(k) && !VISEMES.includes(k))); return exSheet(b, 'talk', [['closed', w], ...VISEMES.map(v => [v, { ...m, [v]: 1 }])].map(([k, q]) => [k, { weights: q, yaw: .28, dist: 6.4 }]), 4); };
const exTurn = b => exSheet(b, 'turnaround', ['front', 'front_left', 'left', 'back_left', 'back', 'back_right', 'right', 'front_right'].map((n, i) => [n, { yaw: i * Math.PI / 4, weights: scaled(faceOf(mood), power), dist: 6.9 }]), 4);
async function exShot() { const c = snap(hero, 1536, 1536, { yaw: O.yaw, pitch: O.pitch, dist: 6.6 / O.zoom, weights: { ...act.now }, ss: 1 }); await deliver(slug(R) + '_portrait.png', new Blob([await pngBytes(c)])); }

// ---- start ------------------------------------------------------------------------------
$('undo').onclick = () => go(at - 1); $('redo').onclick = () => go(at + 1); $('shuffle').onclick = () => use(randomRecipe(Math.random() * 1e9 | 0, R, [...lock], style)); $('name').addEventListener('change', () => { R = { ...R, name: $('name').value.trim() || 'Unnamed' }; commit(); if (tab === 'Export' || tab === 'Cast') show(true); });
addEventListener('keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range') return; if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); go(at + (e.shiftKey ? 1 : -1)); } });
const start = d => { if (d?.R) { R = cleanRecipe(d.R); tab = TABS[d.tab] ? d.tab : tab; line.text = d.text ?? line.text; crowd = (d.crowd || []).map(cleanRecipe); } else { const n = store.get('now4', null); R = n ? cleanRecipe(n) : { ...INKCAST[0] }; } size(); setMood(d?.mood && (EXPRESSIONS[d.mood] || custom[d.mood]) ? d.mood : 'Determined'); rebuild('all'); setScene(d?.scene || sceneName); commit(); show(); requestAnimationFrame(frame); };
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ R, tab, text: line.text, crowd, mood, scene: sceneName })); hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
window.kao = { hero, act, O, use, get recipe() { return R; }, headGLB, voiceWav, textToVisemes };
