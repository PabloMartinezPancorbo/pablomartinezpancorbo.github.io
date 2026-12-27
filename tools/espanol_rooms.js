// The places of "Vida real", built from Madrid Libre's own rooms, bus, cars and bikes and packed for the web.
// Driven by tools/espanol_bake.py (python3 tools/espanol_bake.py rooms). A stand-in plays the part of the game; nobody is
// baked in: where the game would put a person, only the place is noted.
import * as T from 'three';
import { Room } from '../madrid-libre/js/rooms.js';
import '../madrid-libre/js/hall.js';
import { FIT } from '../madrid-libre/js/fitout.js';
import { SHOPS } from '../madrid-libre/js/shops.js';
import { print, item as I } from '../madrid-libre/js/stock.js';
import { Garage } from '../madrid-libre/js/cars.js';
import { registerTwo } from '../madrid-libre/js/bikes.js';
import { swing } from '../madrid-libre/js/coach.js';

const any = () => new Proxy(function () { }, { get: (o, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () { } : k === 'length' ? 0 : any(), apply: () => any(), set: () => true });
const H = Math.PI / 2; let spots = [];
Room.prototype.who = function (k, x, z, yaw, pose, o = {}) { spots.push([k, x, o.y || 0, z, yaw, pose].map(v => typeof v === 'number' ? +v.toFixed(2) : v)); return { g: new T.Group(), x, z, yaw } };

// a cervecería of the old kind: tiles to shoulder height, a dark wooden bar with a zinc top, taps, vermouth from the barrel and tapas under glass
SHOPS.push(['CERVECERÍA', 0, '#5a1a1c', '#fbe9c8', 'food', 'cafe'], ['ALQUILER DE COCHES', 1, '#0f4f8a', '#ffffff', 'boxes', 'tech']);
FIT['CERVECERÍA'] = { cafe: 1, room: [10, 8.5, 3.6, 'hydraulic', '#e9d9b6'], pay: [0, 1.75], go(K) {
  const { back: B, left: L, right: R, mid: M, P, D } = K, wood = '#4a2416', v = -D + 1.75; K.walls('azulejo', 0, 1.55); for (const F of [B, L, R]) F.b(F === B ? K.w : K.d, .07, .05, 0, 1.55, .025, wood);
  K.counter(M, -.6, v, 6.4, { col: wood, style: 'panel', top: '#c9ced0', h: 1.06, till: 0 }); M.b(6.5, .05, .05, -.6, .2, v + .42, '#c9a24a', 'm'); K.till(M, -3.4, 1.11, v - .05);
  B.b(7, .92, .55, -.6, 0, .3, wood); B.b(7.05, .04, .6, -.6, .92, .31, '#c9ced0', 'm'); K.barBack(B, -2.7, 2.6); K.barBack(B, 1.5, 2.6);
  for (const [i, u] of [[0, -.95], [1, -.25]]) { B.g(new T.CylinderGeometry(.27, .27, .5, 20).rotateX(H), u, 1.62, .34, '#7a4524'); for (const s of [-.17, .17]) B.g(new T.CylinderGeometry(.278, .278, .035, 20).rotateX(H), u, 1.62, .34 + s, '#2b2d30', 'm'); B.g(new T.CylinderGeometry(.012, .012, .12, 8).rotateX(H), u, 1.44, .64, '#c9a24a', 'm'); B.card(print.slate(P, i ? 'Vermú\nblanco' : 'Vermú\nde grifo'), .34, .2, u, 1.64, .6) } B.b(1.5, .06, .5, -.6, 1.28, .34, wood);
  { const u = .5, y = 1.11; M.b(.62, .04, .3, u, y, v + .02, '#c9ced0', 'm'); M.c(.06, .34, u - .18, y + .03, v, '#e2c25a', .055, 'm'); M.c(.06, .34, u + .18, y + .03, v, '#e2c25a', .055, 'm'); M.b(.6, .1, .13, u, y + .36, v, '#e2c25a', 'm'); for (const [q, c] of [[-.2, '#a3131f'], [0, '#1f5aa8'], [.2, '#17181b']]) { M.b(.035, .19, .035, u + q, y + .47, v + .03, c); M.c(.014, .1, u + q, y + .27, v - .1, '#e9ecec', .014, 'm') } }
  K.vitrine(M, -1.75, v, .01, () => { }, { h: 1.07, base: 1 }); { const w = 1.7, u = -1.75, y = 1.11; M.b(w, .02, .4, u, y, v, '#f4f1ea'); M.z(w, .27, .42, u, y + .02, v); const T_ = [(X, k) => { M.c(.14, .055, X, y + .03, v, '#e8b84a', .14); M.c(.142, .012, X, y + .08, v, '#c98a2a', .13) }, X => { for (let i = 0; i < 9; i++) M.s(.022, X + (i % 3 - 1) * .05, y + .06, v + ((i / 3 | 0) - 1) * .05, '#6f8a3a', 1.2, 1, 1) }, X => { for (let i = 0; i < 6; i++) M.g(new T.CapsuleGeometry(.024, .06, 4, 8).rotateZ(H), X + (i % 2 - .5) * .1, y + .06, v + ((i >> 1) - 1) * .07, '#c98a3a') }, X => { for (let i = 0; i < 12; i++) M.b(.03, .03, .03, X + (i % 4 - 1.5) * .045, y + .05, v + ((i >> 2) - 1) * .06, '#e4b04a'); M.s(.05, X, y + .085, v, '#c8382a', 1.4, .3, 1) }]; T_.forEach((f, i) => { const X = u - .62 + i * .42; M.c(.16, .012, X, y + .02, v, '#ffffff', .17); f(X) }); ['Tortilla', 'Aceitunas', 'Croquetas', 'Bravas'].forEach((s, i) => M.card(print.slate(P, s), .24, .1, u - .62 + i * .42, y + .1, v + .215)) }
  for (let i = 0; i < 5; i++) K.stool(M, -3 + i * 1.25, v + .95, .78, '#7a1c20');
  [[-3.4, .9, 1], [-3.4, 2.9, 0], [3.4, .1, 6], [3.4, 2.1, 0], [0, 2.4, 4]].forEach(([x, z, g]) => { K.cafeSet(M, x, z, { col: '#efe9dc', seat: wood, guest: g && K.guest(g) }); if (g) { for (const s of [-.14, .16]) { M.c(.034, .13, x + s, .745, z, '#e8a72c', .04); M.c(.036, .022, x + s, .875, z, '#fff8e6', .041) } M.c(.1, .012, x, .745, z + .16, '#ffffff', .11); for (let i = 0; i < 6; i++) M.s(.018, x + Math.cos(i) * .05, .77, z + .16 + Math.sin(i) * .05, '#6f8a3a') } });
  B.card(print.menu(P, 'Cervecería', [['Caña', '1,80 €'], ['Doble', '3,20 €'], ['Vermú de grifo', '2,80 €'], ['Tinto de verano', '3,00 €'], ['Tortilla', '3,50 €'], ['Bravas', '6,50 €'], ['Croquetas', '9,00 €']], '#5a1a1c'), 1.5, 1.5, 3.95, 2.3, .03);
  K.poster(L, 2, -1.4, 2.95, .72); K.poster(L, 5, 1.6, 2.95, .72); [0, 2, 1].forEach((t, i) => R.card(print.tile(P, t), .55, .55, -.7 + i * .7, 2.35, .02)); K.spots(-3.6, 2.4, v + 1.1, 6); return [[-1.7, -1.2, Math.PI, 'talk'], [-.7, -1.2, Math.PI, 'listen']]
} };

// a car-hire office: counter, keys on the wall, and three cars waiting on a polished floor
FIT['ALQUILER DE COCHES'] = { room: [15, 12, 4, 'tile', '#eef1f3'], pay: [-3.6, 1.75], go(K) {
  const { back: B, left: L, right: R, mid: M, P, D } = K, blue = '#0f4f8a'; K.floor('grey'); K.wall(B, 'slat', 0, 4, '#c79a62'); B.b(K.w, .5, .04, 0, 3.4, .03, blue); B.card(print.sign(P, 'ALQUILER DE COCHES', blue, '#ffffff', 1000, 114), 4.4, .5, -3.6, 2.85, .036); B.b(4.44, .54, .02, -3.6, 2.58, .022, '#ffffff');
  K.counter(M, -3.6, -D + 1.75, 4.6, { col: blue, top: '#f4f6f7', h: 1.02 }); for (const u of [-4.9, -2.6]) { M.b(.5, .32, .03, u, 1.2, -D + 1.62, '#15171a', 'm'); M.b(.06, .14, .06, u, 1.07, -D + 1.62, '#15171a') } M.b(.3, .02, .22, -3.6, 1.07, -D + 1.86, '#ffffff'); M.b(.2, .03, .1, -3.2, 1.07, -D + 1.9, '#17181b');
  B.b(2, 1, .04, -5.9 + 3.9, 1.2, .04, '#f4f6f7'); for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { const u = -2.85 + i * .28, y = 1.98 - j * .3; B.c(.008, .03, u, y, .08, '#8b949a', .008, 'm'); B.g(new T.TorusGeometry(.028, .006, 5, 14), u, y - .035, .085, '#c9ced0', 'm'); B.b(.05, .09, .015, u, y - .15, .085, ['#17181b', '#a3131f', '#1f5aa8'][(i + j) % 3]) }
  L.card(print.menu(P, 'Tarifas por día', [['Pequeño', '32 €'], ['Familiar', '48 €'], ['Todoterreno', '59 €'], ['Seguro a todo riesgo', '14 €']], blue), 2, 1.5, -1.2, 2.2, .03); K.poster(L, 6, 1.6, 2.7, .95); K.plant(M, -6.9, 4.9, 1.7); K.plant(M, 6.9, -5.4, 1.7);
  for (const u of [-6.2, -5.4]) { M.b(.62, .08, .6, u, .42, 3.2, blue); M.b(.62, .5, .08, u, .48, 3.5, blue); for (const s of [-.27, .27]) M.b(.05, .42, .5, u + s, 0, 3.2, '#b9bfc3', 'm') } for (let i = 0; i < 9; i++) K.R.e(new T.BoxGeometry(1.6, .03, .2), -5 + (i % 3) * 5, 3.96, -3.6 + (i / 3 | 0) * 3.4, '#ffffff'); return []
} };

// a neighbourhood restaurant: laid tables, a kitchen pass, a specials board and the door to the toilets
SHOPS.push(['RESTAURANTE', 0, '#2f4a3a', '#f6efdc', 'food', 'cafe'], ['SALA DE REUNIONES', 1, '#22324a', '#ffffff', 'boxes', 'tech']);
FIT['RESTAURANTE'] = { cafe: 1, room: [11, 9, 3.5, 'wood', '#efe4cd'], pay: [0, 1.4], go(K) {
  const { back: B, left: L, right: R, mid: M, P, D } = K, wood = '#6b452a', green = '#2f4a3a'; for (const F of [B, L, R]) { F.b(F === B ? K.w : K.d, 1.05, .03, 0, .1, .015, green); F.b(F === B ? K.w : K.d, .05, .05, 0, 1.15, .025, wood) }
  B.b(2.6, .95, .04, -.4, 1.35, .02, '#2a2320'); B.glow(2.5, .03, .05, -.4, 2.2, .08, '#ffe3b0'); B.b(2.8, .06, .4, -.4, 1.3, .2, '#c9ced0', 'm'); B.b(2.8, .08, .08, -.4, 2.3, .03, wood); B.b(.08, 1, .08, -1.8, 1.33, .03, wood); B.b(.08, 1, .08, 1, 1.33, .03, wood); for (let i = 0; i < 4; i++) { B.c(.13, .02, -1.3 + i * .6, 1.37, .2, '#ffffff', .15); B.s(.06, -1.3 + i * .6, 1.4, .2, ['#6f8a3a', '#c8382a', '#e4b04a', '#7a9a4a'][i], 1.4, .6, 1.4) }
  B.b(1.05, 2.15, .05, 3.7, 0, .025, wood); B.b(.88, 2.02, .06, 3.7, 0, .03, '#8a6238'); B.c(.03, .02, 4.02, 1, .08, '#c9a24a', .03, 'm'); B.card(print.sign(P, 'ASEOS', green, '#f6efdc', 500, 130), .8, .2, 3.7, 2.34, .03);
  L.card(print.menu(P, 'Menú del día', [['Primeros', ''], ['Gazpacho', ''], ['Lentejas', ''], ['Segundos', ''], ['Pisto con arroz', ''], ['Merluza', ''], ['Pan, bebida y postre', '14,50 €']], green), 1.5, 1.7, -.6, 2.1, .03); K.poster(L, 3, 2, 2.3, .8); [0, 1, 2].forEach((t, i) => R.card(print.tile(P, t), .5, .5, -1 + i * .8, 2.1, .02)); K.barBack(B, -3.9, 2);
  for (const [x, z, g] of [[-3.2, -1.2, 0], [-3.2, 1.6, 0], [3.2, -1, 0], [3.2, 1.7, 0], [0, .9, 0]]) { M.b(1.15, .04, .85, x, .73, z, '#fbf8ef'); for (const a of [-1, 1]) { M.b(1.15, .26, .01, x, .5, z + a * .425, '#fbf8ef'); M.b(.01, .26, .85, x + a * .575, .5, z, '#fbf8ef') } M.c(.05, .7, x, 0, z, '#2b2320', .05); M.c(.25, .03, x, 0, z, '#2b2320', .28);
    for (const a of [-1, 1]) { const cz = z + a * .78; M.b(.42, .05, .4, x, .43, cz, wood); M.b(.42, .5, .04, x, .5, cz + a * .19, wood); for (const p of [-.17, .17]) for (const q of [-.16, .16]) M.b(.035, .43, .035, x + p, 0, cz + q, wood); M.c(.12, .012, x, .77, z + a * .24, '#ffffff', .13); M.b(.015, .006, .17, x + .17, .772, z + a * .24, '#c9ced0', 'm'); M.b(.02, .006, .17, x - .17, .772, z + a * .24, '#c9ced0', 'm'); M.c(.03, .11, x + .24, .77, z + a * .08, '#dfeaf0', .035) } M.c(.035, .16, x - .3, .77, z, '#33553a', .035); M.s(.05, x - .3, .97, z, '#e9b8c4', 1, .8, 1) }
  K.plant(M, -5, 3.9, 1.7); K.spots(-3.6, 3.2, -1, 5); return []
} };

// a meeting room with a long table and the city on the screen
FIT['SALA DE REUNIONES'] = { room: [10, 8, 3.3, 'wood', '#e9ebee'], pay: [0, 1.5], go(K) {
  const { back: B, left: L, right: R, mid: M, P, D } = K, navy = '#22324a'; K.floor('navy'); K.wall(B, 'slat', 0, 3.3, '#8a6238'); B.b(2.9, 1.7, .06, 0, 1.05, .05, '#101216', 'm'); B.card(print.menu(P, 'Resultados', [['Ventas', '+12 %'], ['Costes', '−4 %'], ['Clientes', '1.250'], ['Objetivo', '+18 %']], navy), 2.75, 1.55, 0, 1.9, .085);
  M.b(1.5, .06, 4, 0, .72, .3, '#7a5534'); for (const z of [-1.1, 1.7]) M.b(1, .72, .08, 0, 0, z, '#2b2d30'); for (const s of [-1, 1]) for (const z of [-1, .3, 1.6]) { const x = s * 1.12; M.b(.5, .08, .5, x, .44, z, '#2b2f3a'); M.b(.06, .6, .48, x + s * .25, .52, z, '#2b2f3a'); M.c(.03, .42, x, .04, z, '#b9bfc3', .03, 'm'); M.c(.24, .04, x, 0, z, '#b9bfc3', .26, 'm'); M.b(.22, .006, .3, s * .48, .785, z, '#ffffff') } M.b(.34, .02, .24, -.45, .785, .3, '#c9ced0', 'm'); for (const [x, z] of [[.3, -.6], [-.3, 1.1]]) { M.c(.035, .2, x, .785, z, '#cfe3ec', .035); M.c(.03, .1, x + .12, .785, z, '#e8f0f4', .033) }
  L.b(2.2, .8, .4, -1, 0, .22, '#f2f3f4'); L.b(.3, .36, .3, -1.6, .8, .22, '#17181b'); for (let i = 0; i < 4; i++) L.c(.035, .09, -1 + i * .13, .8, .22, '#ffffff', .04); K.poster(L, 6, 1.6, 2.1, .9); K.poster(R, 4, -1.2, 2.1, .9); K.plant(M, 4.4, -3.4, 1.9); K.plant(M, -4.4, 3.3, 1.7); K.spots(-3, 3, .3, 4); return []
} };

// the inside of a taxi: dashboard, meter, two front seats and the pillars around the windows. You sit in the back.
function cabin() {
  const g = new T.Group(), b = (w, h, d, x, y, z, c, r = 0, o = {}) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color: c, roughness: .8, ...o })); m.position.set(x, y, z); m.rotation.x = r; g.add(m); return m }, dark = '#23252a', grey = '#6f747b';
  b(1.62, .1, 3.2, 0, .3, 0, '#1b1c20'); b(1.6, .05, 2, 0, 1.52, -.15, '#c9c7c0'); b(1.56, .34, .42, 0, .8, 1.02, dark, .1); b(1.56, .05, .5, 0, .99, 1.05, '#15161a', .06); b(.34, .2, .03, 0, .92, .79, '#0f1a24', -.15, { emissive: '#1f5a86', emissiveIntensity: .6 }); b(.24, .5, .9, 0, .5, .45, dark);
  for (const s of [-1, 1]) { b(.52, .16, .52, s * .39, .52, .22, grey); b(.5, .66, .13, s * .39, .86, -.06, grey, -.14); b(.27, .18, .09, s * .39, 1.28, -.11, grey, -.1); b(.05, .42, 3, s * .8, .68, 0, dark); b(.04, .05, 2.9, s * .79, .92, 0, '#3a3d44'); b(.06, .66, .07, s * .75, 1.24, 1.02, '#2b2d33', -.62); b(.06, .62, .1, s * .77, 1.2, -.12, '#2b2d33'); b(.05, .06, 2, s * .75, 1.5, -.1, '#2b2d33') } b(1.5, .06, .08, 0, 1.5, .78, '#2b2d33'); b(1.56, .16, .5, 0, .5, -.85, grey); b(.26, .07, .03, 0, 1.38, .72, '#17181b');
  const w = new T.Mesh(new T.TorusGeometry(.18, .017, 8, 28), new T.MeshStandardMaterial({ color: '#111216', roughness: .6 })); w.position.set(.39, .96, .7); w.rotation.x = -.35; g.add(w); b(.05, .04, .16, .39, .94, .78, '#111216', .35);
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#0b0d10'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#ff5a3a'; x.font = '900 66px monospace'; x.textAlign = 'center'; x.fillText('2,55', 128, 82); x.font = '700 22px Arial'; x.fillStyle = '#9fd0a6'; x.fillText('TARIFA 1', 128, 116); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(.2, .1), new T.MeshBasicMaterial({ map: t })); m.material.name = 'lit'; m.position.set(0, 1.07, .86); m.rotation.y = Math.PI; g.add(m); b(.22, .12, .04, 0, 1.07, .885, '#17181b');
  return g;
}

export function rooms(view) {
  const cars = new Garage({ post: false }); registerTwo(cars); const out = {}, notes = {}, ren = new T.WebGLRenderer(), G = new Proxy({ ren, garage: cars, q: { post: false }, night: 0, scene: { environment: null }, sky: { sun: {} }, people: { src: {} }, hour: 11, fares: { card: null } }, { get: (o, k) => k in o ? o[k] : any() });
  const std = o => new T.MeshStandardMaterial(o), take = (k, scene) => { const g = new T.Group(); for (const o of [...scene.children]) if (!o.isLight && !o.isCamera) g.add(o); g.traverse(o => { if (o.isMesh && o.material.isMeshBasicMaterial && !o.material.name) o.material.name = 'lit' }); out['r-' + k] = g; notes[k] = spots; spots = []; return g };
  const shop = (k, name) => { const r = new Room(G, 'store', { t: SHOPS.findIndex(s => s[0] === name), seed: 5, view }); return take(k, r.scene) };
  // the ticket hall of Sol; one lane is left without its glass leaves so that they can open
  { const r = new Room(G, 'hall', { st: 'Sol', seed: 5 }); const l = r.lanes[3]; for (const p of l.lv) p.removeFromParent(); take('metro', r.scene); notes.lane = [l.x, l.w] }
  shop('bar', 'CERVECERÍA'); shop('ropa', 'MODA GRAN VÍA');
  const still = (g, x, z, a, y = 0) => { g.position.set(x, y, z); g.rotation.y = a; return g };
  { const g = shop('bici', 'BICICLETAS'); for (const [t, c, x, z, a] of [['bici', '#1c74d8', -.4, 1.5, .5], ['road', '#d8261c', .55, 1.2, .5]]) g.add(still(cars.make(t, c).g, x, z, a)) }
  { const g = shop('coche', 'ALQUILER DE COCHES'); for (const [t, c, x, z, a] of [['micro', '#e9c51c', 1.6, -3, -.5], ['estate', '#1d3557', 4.4, .2, -.7], ['suv', '#e9e9e6', 2.4, 3.6, -1.1]]) g.add(still(cars.make(t, c).g, x, z, a)) }
  for (const [k, name] of [['super', 'SUPERMERCADO'], ['farmacia', 'FARMACIA'], ['cafe', 'CAFETERÍA'], ['resto', 'RESTAURANTE'], ['sala', 'SALA DE REUNIONES']]) shop(k, name);
  for (const [k, kind] of [['clinica', 'clinic'], ['oficina', 'office'], ['biblio', 'library']]) take(k, new Room(G, kind, { seed: 5, view, title: '' }).scene);
  { const g = new T.Group(); g.add(cars.make('taxi', '#ffffff').g); out['r-taxi'] = g; out['r-cabina'] = cabin(); const c = new T.Group(); c.add(cars.make('police', '#ffffff').g); out['r-patrulla'] = c }
  // the bus: body and cabin, one leaf of its doors, and a wheel
  { const C = cars.coach, g = new T.Group(); for (const [q, m] of C.parts('gas', 0)) { const mm = m.clone(); if (m === C.inner) Object.assign(mm, { onBeforeCompile: () => { }, vertexColors: true }); g.add(new T.Mesh(q, mm)) } for (const z of [3.18, -2.72]) for (const s of [1, -1]) { const w = new T.Mesh(C.w, cars.trim); w.position.set(s * 1.06, .48, z); g.add(w) } const s = C.body('gas'); C.still((q, m, x, y, z, a) => { if (q === s.led || q === s.mark) g.add(new T.Mesh(q, m)) }, 'gas', 0, 0, 0, 0, '3', 'Puerta de Toledo'); out['r-bus'] = g; const d = new T.Group(); d.add(new T.Mesh(C.leaf[0], C.coat), new T.Mesh(C.leaf[1], C.clear)); out['r-hoja'] = d; notes.swing = [0, 1, 2, 3].map(i => [0, 1].map(o => swing(i, o).toArray().map(v => +v.toFixed(4)))) }
  return { out, notes };
}
