// Opens a shop: picks the interior made for its trade, prints its labels and puts staff and customers in it.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SHOPS } from './shops.js';
import { Print } from './stock.js';
import { Kit } from './kit.js';
import { toWC } from './towc.js';
import { CAST } from './people.js';
import { FOOD } from './fit-food.js';
import { WEAR } from './fit-wear.js';
import { THINGS } from './fit-things.js';
import { FUN } from './fit-fun.js';
export const FIT = { ...FOOD, ...WEAR, ...THINGS, ...FUN };
export const fitRoom = o => { const r = FIT[SHOPS[o.t]?.[0]]?.room; return typeof r == 'function' ? r(o) : r };
export function fit(R) {
  const t = R.o.t, f = FIT[SHOPS[t][0]]; R.P = new Print(!!R.G.q.post); R.prints = { n: [], e: [] }; R.panes = []; R.trash = [R.P.t]; R.title = SHOPS[t][0]; const K = new Kit(R, t), guests = f.go(K), room_ = f.cafe && SHOPS[t][0] != 'BAR' && (() => { const F = K.right, u = R.d / 2 - .75, [x, z] = F.at(u, .85); F.b(.9, 2.05, .05, u, 0, .03, '#4a2f1c'); F.b(.05, .14, .06, u - .34, 1, .07, '#d9b45a', 'm'); K.sign(F, 'ASEOS', u, 2.3, .7, .18, '#17181b', '#f2c21a'); R.use(x, z, 'Restroom', () => toWC(R.G), .9); return 1 })(), [px, pz] = f.pay, z = -R.d / 2 + pz, map = R.P.t; R.labels = R.P.k.size;
  for (const e of ['n', 'e']) if (R.prints[e].length) { const m = new T.Mesh(mergeGeometries(R.prints[e]), e == 'e' ? new T.MeshBasicMaterial({ map }) : new T.MeshStandardMaterial({ map, roughness: .55 })); m.receiveShadow = e == 'n'; R.scene.add(m) }
  if (R.panes.length) { const m = new T.Mesh(mergeGeometries(R.panes), new T.MeshStandardMaterial({ color: '#dcecf0', transparent: true, opacity: .16, roughness: .04, metalness: .25, depthWrite: false })); m.renderOrder = 2; R.scene.add(m) } map.needsUpdate = true; R.P = R.prints = R.panes = null;
  const s = f.staff, k = R.keeper = R.who(s?.body || CAST[(t * 5 + 1) % CAST.length], px, z - .75, 0, 'listen', { keeper: 1, look: s?.top ? { top: s.top } : null }); const L = R.G.locals; L.keeper(k, R.o); const come = R.o.door ? L.inside(R.o.door) : []; guests.forEach(([x, z, a, pose, o], i) => come[i] ? L.dress(R.who(come[i].k, x, z, a, pose, { ...o, look: come[i].look, name: come[i].n }), come[i]) : R.who(CAST[(t * 3 + i * 4 + 2) % CAST.length], x, z, a, pose, o)); for (let i = guests.length; i < come.length; i++) { const at = [1.35, -1.35, 2, -2].map(d => [px + d, z + 1]).find(([x, y]) => { const q = { x, z: y }; R.collide(q, .3); return Math.hypot(q.x - x, q.z - y) < .02 }); if (at) L.dress(R.who(come[i].k, at[0], at[1], Math.PI, 'listen', { look: come[i].look, name: come[i].n }), come[i]) } /* somebody you may know, at the counter */ return { keeper: k, at: [px, z + .8], cafe: f.cafe }
}
