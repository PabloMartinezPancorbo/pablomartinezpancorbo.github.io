// Doing the small right thing: Madrid's five containers on the pavements, litter you can pick up, and what is left of what you eat and drink. Sort it where it belongs.
// The colours and what goes in each one follow the city's own sorting guide (madrid.es, 2025).
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
// [option, colour, what the lid says]
const BINS = [['Brown · organic', '#7a4a26', 'ORGÁNICA'], ['Yellow · packaging', '#f0c21e', 'ENVASES'], ['Blue · paper and cardboard', '#1f6fd0', 'PAPEL'], ['Green · glass', '#2f8f4a', 'VIDRIO'], ['Orange · everything else', '#f07a1c', 'RESTO']];
// [thing, container, why, colour, shape] — 0 organic, 1 packaging, 2 paper, 3 glass, 4 the rest
export const WASTE = [['Banana skin', 0, '', '#e8c93a', 'flat'], ['Napkin with food on it', 0, 'Paper stained with food goes with the organic waste, not with the paper.', '#e9e2d0', 'flat'], ['Drink can', 1, '', '#c9342c', 'can'], ['Juice carton', 1, 'Cartons look like cardboard, but they go in the yellow one.', '#f08a24', 'box'], ['Plastic bottle', 1, '', '#9fd3e6', 'bottle'], ['Old newspaper', 2, '', '#d8d5cb', 'flat'], ['Cardboard box', 2, 'Fold it first, so that it takes up less space.', '#a97c4f', 'box'], ['Glass bottle', 3, '', '#2d6e3f', 'bottle'], ['Jam jar', 3, 'If it had a lid, a cap or a cork, it goes in the green one.', '#b8433a', 'can'], ['Broken drinking glass', 4, 'Drinking glasses are a different glass: they go with everything else.', '#cfe6ea', 'can']];
const CELL = 150, FULL = 6, hash = (a, b, c) => { let t = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x6d2b79f5 | 0, 0xc2b2ae35) ^ Math.imul(c + 7, 0x27d4eb2f); t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 };
const paintGeo = (g, hex, x, y, z) => { g = g.index ? g.toNonIndexed() : g; g.translate(x, y, z); const c = new T.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g };
function island() { // five containers in a row along x, in two draw calls
  const parts = [], labels = [], cv = document.createElement('canvas'); cv.width = 1280; cv.height = 128; const q = cv.getContext('2d');
  BINS.forEach(([, col, name], i) => {
    const x = (i - 2) * 1.5;
    if (i == 3) parts.push(paintGeo(new T.SphereGeometry(.66, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), col, x, .82, 0), paintGeo(new T.CylinderGeometry(.66, .58, .82, 20), col, x, .41, 0), paintGeo(new T.CylinderGeometry(.11, .11, 1.32, 12).rotateX(Math.PI / 2), '#141618', x, 1.12, 0));
    else parts.push(paintGeo(new T.BoxGeometry(1.34, .96, .96), i == 0 || i == 4 ? '#5c646b' : col, x, .64, 0), paintGeo(new T.CylinderGeometry(.5, .5, 1.38, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, .46, 1), col, x, 1.11, 0), ...[-.5, .5].flatMap(u => [-.34, .34].map(v => paintGeo(new T.CylinderGeometry(.09, .09, .1, 10).rotateZ(Math.PI / 2), '#101214', x + u, .09, v))));
    q.fillStyle = col; q.fillRect(i * 256, 0, 256, 128); q.strokeStyle = '#fff'; q.lineWidth = 6; q.strokeRect(i * 256 + 7, 7, 242, 114); q.fillStyle = '#fff'; q.font = '800 44px Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(name, i * 256 + 128, 66, 228);
    for (const s of [1, -1]) { const p = new T.PlaneGeometry(.86, .25), uv = p.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / 5); if (s < 0) p.rotateY(Math.PI); p.translate(x, .66, s * (i == 3 ? .67 : .49)); labels.push(p) }
  });
  const g = new T.Group(), body = new T.Mesh(mergeGeometries(parts), new T.MeshStandardMaterial({ vertexColors: true, roughness: .55 })), map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  body.castShadow = body.receiveShadow = true; g.add(body, new T.Mesh(mergeGeometries(labels), new T.MeshStandardMaterial({ map, roughness: .6 }))); return g;
}
const SHAPE = { can: () => new T.CylinderGeometry(.034, .034, .12, 10).rotateZ(Math.PI / 2).translate(0, .035, 0), bottle: () => mergeGeometries([new T.CylinderGeometry(.042, .042, .18, 10), new T.CylinderGeometry(.016, .03, .08, 8).translate(0, .13, 0)]).rotateZ(Math.PI / 2).translate(0, .043, 0), box: () => new T.BoxGeometry(.18, .07, .11).translate(0, .036, 0), flat: () => new T.CircleGeometry(.1, 7).rotateX(-Math.PI / 2).scale(1, 1, .7).translate(0, .012, 0) };
export class Recycle {
  constructor(G) { this.G = G; this.cells = new Map(); this.litter = []; this.t = 0; this.last = null; this.pocket = [...(G.store.get().waste || [])] }
  save() { this.G.store.set({ waste: this.pocket }) }
  // what stays in your hand once something is eaten or drunk
  got(g) {
    const n = g.n || '', k = /banana|fruit|apple|orange$/i.test(n) ? 0 : /juice|smoothie|milk/i.test(n) ? 3 : /water|agua/i.test(n) ? 4 : /cola|soda|lemonade|fizzy/i.test(n) ? 2 : /beer|wine|cider/i.test(n) ? 7 : /churro|tapas|sandwich|tortilla|paella|salad|bowl|bocadillo|empanada|croquet|pizza|burger|crisps|chocolate/i.test(n) ? 1 : -1;
    if (k >= 0 && this.pocket.length < FULL) { this.pocket.push(k); this.save() }
  }
  clear(x, z, y) { const p = { x, z }; this.G.world.collide(p, .8, y + .5); return Math.hypot(p.x - x, p.z - z) < .05 }
  spot(i, j) { // a place on the pavement, by the kerb, somewhere in this square
    const G = this.G, w = G.world;
    for (let n = 0; n < 12; n++) {
      const x = (i + hash(i, j, n * 2)) * CELL, z = (j + hash(i, j, n * 2 + 1)) * CELL; let best = null, bd = 1e9;
      for (const [e, s, X, Z] of G.net?.near(x, z, 45) || []) { const d = Math.hypot(X - x, Z - z); if (d < bd) { bd = d; best = [e, s, X, Z] } }
      if (!best) continue; const [e, s, X, Z] = best, q = G.net.at(e, s, 0), tx = q.tx, tz = q.tz;
      for (const side of hash(i, j, n + 50) < .5 ? [1, -1] : [-1, 1]) for (let off = 3; off < 11; off += .5) {
        const px = X - tz * off * side, pz = Z + tx * off * side; if (w.road(px, pz)) continue;
        if (![-3.6, -1.8, 0, 1.8, 3.6].every(u => [-.6, .6].every(v => { const a = px + tx * u - tz * v, b = pz + tz * u + tx * v; return !w.road(a, b) && w.surface(a, b) == 'pave' }))) continue;
        const y = w.gh(px, pz); if (![-3, -1.5, 0, 1.5, 3].every(u => this.clear(px + tx * u, pz + tz * u, y))) continue;
        return { x: px, y, z: pz, yaw: Math.atan2(-tz, tx), tx, tz };
      }
    }
    return null;
  }
  place() {
    const G = this.G, p = G.pl, i0 = Math.floor(p.x / CELL), j0 = Math.floor(p.z / CELL);
    for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) {
      const id = i + '_' + j; let c = this.cells.get(id);
      if (!c) { if (Math.hypot((i + .5) * CELL - p.x, (j + .5) * CELL - p.z) > 210) continue; const at = this.spot(i, j); c = { at, n: 0 }; this.cells.set(id, c); if (at) for (let k = -2; k <= 2; k++) G.world.addCirc(at.x + at.tx * k * 1.5, at.z + at.tz * k * 1.5, .68, 1); return } // one square a turn
    }
    for (const { at, m } of this.cells.values()) if (at) { const near = Math.hypot(at.x - p.x, at.z - p.z) < 170; if (near && !m) { const c = [...this.cells.values()].find(c => c.at == at); this.proto ||= island(); c.m = this.proto.clone(); c.m.position.set(at.x, at.y, at.z); c.m.rotation.y = at.yaw; G.scene.add(c.m) } if (m) m.visible = near }
  }
  drop() { // now and then somebody else's rubbish lies on the pavement
    const G = this.G, p = G.pl, w = G.world;
    this.litter = this.litter.filter(l => { if (Math.hypot(l.x - p.x, l.z - p.z) < 70) return true; G.scene.remove(l.m); l.m.geometry.dispose(); return false });
    if (this.litter.length >= 3 || this.last && Math.hypot(p.x - this.last.x, p.z - this.last.z) < 30) return;
    const a = p.yaw + (Math.random() - .5) * 1.4, d = 7 + Math.random() * 14, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d;
    if (w.road(x, z) || w.surface(x, z) != 'pave') return; const y = w.gh(x, z); if (!this.clear(x, z, y)) return;
    const k = Math.random() * WASTE.length | 0, [, , , col, shape] = WASTE[k], m = new T.Mesh(SHAPE[shape](), (this.mats ||= {})[col] ||= new T.MeshStandardMaterial({ color: col, roughness: .45 }));
    m.position.set(x, y + .005, z); m.rotation.y = Math.random() * 7; G.scene.add(m); this.litter.push({ x, z, k, m }); this.last = { x: p.x, z: p.z };
  }
  tick(dt) { if (this.G.room || (this.t -= dt) > 0) return; this.t = .5; this.place(); this.drop() }
  options(p) {
    const G = this.G, o = [], l = this.litter.find(l => Math.hypot(l.x - p.x, l.z - p.z) < 1.5);
    if (l) o.push({ k: 'E', t: 'Pick up litter', f: () => this.take(l) });
    for (const { at } of this.cells.values()) if (at && this.dist(at, p) < 2.4) { o.push({ k: l ? 'R' : 'E', t: 'Recycle', f: () => this.sort() }); break }
    return o;
  }
  dist(at, p) { const u = Math.max(-3.6, Math.min(3.6, (p.x - at.x) * at.tx + (p.z - at.z) * at.tz)); return Math.hypot(p.x - at.x - at.tx * u, p.z - at.z - at.tz * u) }
  take(l) { const G = this.G; if (this.pocket.length >= FULL) return G.toast('Your pockets are full', 'Take it to the recycling containers'); this.pocket.push(l.k); this.save(); G.scene.remove(l.m); l.m.geometry.dispose(); this.litter.splice(this.litter.indexOf(l), 1); G.snd.chime([660, 880]); G.toast(WASTE[l.k][0], 'Take it to the recycling containers') }
  sort() {
    const G = this.G, k = this.pocket[0];
    if (k === undefined) return G.toast('Nothing to recycle yet', 'Litter you pick up, and what is left of your food and drink, goes here');
    const [name, bin, why] = WASTE[k];
    G.street.ask(name, 'Which container does it go in?', [...BINS.map(([t], i) => ({ t, f: () => this.put(i == bin, bin, why) })), { t: 'Later' }]);
  }
  put(right, bin, why) {
    const G = this.G; this.pocket.shift(); const n = (G.store.get().recycled || 0) + 1; this.save(); G.store.set({ recycled: n });
    if (right) { G.morale?.(2); G.snd.chime([784, 1175]); G.toast('Well sorted', why || BINS[bin][0]) } else { G.snd.chime([300, 220]); G.toast('Not that one', why || BINS[bin][0]) }
    if (this.pocket.length) setTimeout(() => this.sort(), 900);
  }
}
