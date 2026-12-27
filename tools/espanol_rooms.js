// The six places of "Vida real", built from Madrid Libre's own rooms, bus, cars and bikes and packed for the web.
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
  // the bus: body and cabin, one leaf of its doors, and a wheel
  { const C = cars.coach, g = new T.Group(); for (const [q, m] of C.parts('gas', 0)) { const mm = m.clone(); if (m === C.inner) Object.assign(mm, { onBeforeCompile: () => { }, vertexColors: true }); g.add(new T.Mesh(q, mm)) } for (const z of [3.18, -2.72]) for (const s of [1, -1]) { const w = new T.Mesh(C.w, cars.trim); w.position.set(s * 1.06, .48, z); g.add(w) } const s = C.body('gas'); C.still((q, m, x, y, z, a) => { if (q === s.led || q === s.mark) g.add(new T.Mesh(q, m)) }, 'gas', 0, 0, 0, 0, '3', 'Puerta de Toledo'); out['r-bus'] = g; const d = new T.Group(); d.add(new T.Mesh(C.leaf[0], C.coat), new T.Mesh(C.leaf[1], C.clear)); out['r-hoja'] = d; notes.swing = [0, 1, 2, 3].map(i => [0, 1].map(o => swing(i, o).toArray().map(v => +v.toFixed(4)))) }
  return { out, notes };
}
