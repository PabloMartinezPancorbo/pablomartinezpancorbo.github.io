// What people order, down to the flavour. The same object is on the card, in the kitchen, on the way back and in the customer's hand.
import * as T from 'three';
import { Kit, rbox, scoop, canvas, tex, PI } from './kit.js';
export const FLAVOURS = { strawberry: ['Strawberry', '#ff8fab'], vanilla: ['Vanilla', '#fff0c9'], mint: ['Mint', '#8fdcc4'], chocolate: ['Chocolate', '#7a4a2f'], lemon: ['Lemon', '#ffd34f'] }, TUBS = Object.keys(FLAVOURS);
export const STICKS = { choc: ['Choc bar', '#6b3320'], lolly: ['Ring lolly', '#ff5f86'], twin: ['Twin pop', '#ffa04a'], stripes: ['Stripy pop', '#58c48a'], planet: ['Planet lolly', '#b48cf0'] }, POPS = Object.keys(STICKS);
export const hue = (kind, f) => (kind == 'popsicle' ? STICKS : FLAVOURS)[f][1];
export const wish = { scoop: ['strawberry', 'mint'], swirl: ['vanilla'], popsicle: ['choc'] }; // what the menu cards start with
export const any = kind => { const p = (L) => L[Math.random() * L.length | 0]; return kind == 'scoop' ? [p(TUBS), p(TUBS)] : [p(kind == 'swirl' ? TUBS : POPS)] };
export const nameOf = (kind, w) => kind == 'scoop' ? (w[0] == w[1] ? `double ${w[0]} scoop` : `${w[0]} and ${w[1]} scoop`) : kind == 'swirl' ? `${w[0]} swirl` : STICKS[w[0]][0].toLowerCase();
export const queryOf = (kind, w) => kind == 'popsicle' ? '?stick=' + w[0] : kind == 'swirl' ? '?flavour=' + w[0] : '?flavours=' + w.join(',');

export const lump = (M, f) => { const k = new Kit(), g = new T.Group(); f(k); k.build(g, M); return g };
export const R0 = .2; // a cone's radius is a fifth of its height
export const cone = (M, h) => lump(M, k => { const r = h * R0, w = h * .022, g = new T.LatheGeometry([[0, 0], [r * .3, h * .3], [r * .72, h * .72], [r, h], [r - w, h + w * .4], [r - w * 2, h], [r * .3, h * .36], [0, h * .3]].map(v => new T.Vector2(...v)), 30), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2, u.getY(i) * 1.3); k.add(g, '#ffffff', 0, 0, 0, 'waffle') }); // hollow, like a real one, and standing on its tip
const cream = c => new T.MeshStandardMaterial({ color: c, roughness: .42 });
export const ball = (r, c, seed = 2) => { const m = new T.Mesh(scoop(r, seed, 26), cream(c)); m.castShadow = true; return m };
// soft serve: one ridged rope that winds inwards and upwards. Drawn from the bottom, so it can be shown while it is being laid
export const TURNS = 3.35;
export const ropeAt = (s, r, o = new T.Vector3()) => { const a = s * TURNS * 2 * PI, q = r * .62 * (1 - s) ** .8; return o.set(Math.cos(a) * q, r * (.1 + 2.15 * s ** 1.12), Math.sin(a) * q) };
export function rope(r) {
  const N = 150, K = 14, P = [], I = [], a = new T.Vector3(), b = new T.Vector3(), t = new T.Vector3(), n = new T.Vector3(), u = new T.Vector3(); for (let i = 0; i <= N; i++) { const s = i / N; ropeAt(s, r, a); ropeAt(Math.min(1, s + .004), r, b); if (s == 1) b.copy(a).y += .001; t.subVectors(b, a).normalize(); u.set(0, 1, 0).addScaledVector(t, -t.y).normalize(); if (u.lengthSq() < .1) u.set(1, 0, 0); n.crossVectors(t, u).normalize(); u.crossVectors(n, t); const w = r * (.43 * (1 - s) ** .55 + .015) * Math.min(1, s * 14 + .3); for (let j = 0; j <= K * 2; j++) { const f = j / K * PI, q = w * (j % 2 ? .84 : 1.05); P.push(a.x + (n.x * Math.cos(f) + u.x * Math.sin(f)) * q, a.y + (n.y * Math.cos(f) + u.y * Math.sin(f)) * q, a.z + (n.z * Math.cos(f) + u.z * Math.sin(f)) * q) } }
  const V = K * 2 + 1; for (let i = 0; i < N; i++) for (let j = 0; j < K * 2; j++) { const p = i * V + j; I.push(p, p + V, p + 1, p + 1, p + V, p + V + 1) } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); g.userData.all = I.length; g.userData.seg = K * 12; return g
}
export const lay = (m, s) => { const g = m.geometry, e = g.userData; m.visible = s > .002; g.setDrawRange(0, Math.min(e.all, Math.ceil(s * e.all / e.seg) * e.seg)) };
export const soft = (r, c) => { const m = new T.Mesh(rope(r), cream(c)); m.castShadow = true; return m };
// ice creams on sticks. They hang from their top, where the robot holds them. The number is half their thickness there
const D = Math.PI / 2, TREAT = {
  choc: [.052, k => { k.add(new T.CapsuleGeometry(.1, .17, 8, 24).scale(1, 1, .52), '#6b3320', 0, -.185, 0, 'gloss'); for (let i = 0; i < 16; i++) k.add(new T.CapsuleGeometry(.006, .012, 2, 6).rotateZ(i * 2.1), i % 2 ? '#e8c48c' : '#8a5230', Math.cos(i * 2.4) * .05, -.19 + ((i * .37) % 1 - .5) * .22, i % 4 < 2 ? .048 : -.048, 'cream') }],
  lolly: [.03, k => { k.add(new T.CylinderGeometry(.14, .14, .05, 34).rotateX(D), '#ff5f86', 0, -.14, 0, 'gloss'); for (const s of [-1, 1]) for (let i = 1; i < 4; i++) k.add(new T.TorusGeometry(i * .036, .009, 8, 30), '#fff', 0, -.14, s * .024, 'gloss') }],
  twin: [.05, k => { for (const s of [-.054, .054]) k.add(new T.CapsuleGeometry(.05, .21, 8, 18), s < 0 ? '#ffb347' : '#ff7a59', s, -.155, 0, 'gloss') }],
  stripes: [.045, k => { [['#ff5f6d', -.05], ['#ffd34f', -.148], ['#58c48a', -.246]].forEach(([c, y]) => k.add(rbox(.19, .1, .09, .03, 3), c, 0, y, 0, 'gloss')) }],
  planet: [.055, k => { k.add(new T.SphereGeometry(.125, 28, 18).scale(1, 1, .42), '#b48cf0', 0, -.125, 0, 'gloss'); k.add(new T.SphereGeometry(.1265, 30, 6, 0, 7, 1.38, .36).scale(1, 1, .43).rotateZ(.25), '#fff', 0, -.125, 0, 'gloss') }],
};
export const half = f => TREAT[f][0], STICK = .51; // from the top of the ice cream to the end of its stick
export const treat = (M, f) => lump(M, k => { TREAT[f][1](k); if (f == 'twin') for (const s of [-.054, .054]) k.add(rbox(.03, .24, .014, .006, 1), '#e8c48c', s, -.39, 0); else k.add(rbox(.034, .24, .014, .006, 1), '#e8c48c', 0, -.39, 0) });
// the finished article, at the size it is made
export const SIZE = { scoop: [.21, .046], swirl: [.3, .062] };
export function product(M, kind, w) { const g = new T.Group(); if (kind == 'popsicle') { g.add(treat(M, w[0])); return g } const [h, r] = SIZE[kind]; g.add(cone(M, h)); if (kind == 'scoop') w.forEach((f, i) => { const b = ball(r, hue(kind, f), i + 1); b.position.y = h + r * (.42 + i * 1.32); g.add(b) }); else { const s = soft(r, hue(kind, w[0])); s.position.y = h - r * .12; g.add(s) } return g }
export const carry = { scoop: [2.5, -.19], swirl: [2.05, -.21], popsicle: [1.65, .27] }; // on the road it is drawn larger, so you can follow it: scale, and the height that puts its middle in the middle

// the slip pinned up in each kitchen: exactly what was ordered
export class Slip {
  constructor(s, w, x, y, z, ry = -PI / 2, tilt = 0) { this.c = canvas(420, 260, () => { }); this.x = this.c.getContext('2d'); this.t = tex(this.c); const m = new T.Mesh(new T.PlaneGeometry(w, w * 260 / 420), new T.MeshStandardMaterial({ map: this.t, roughness: .75, side: 2 })); m.position.set(x, y, z); m.rotation.set(tilt, ry, 0, 'YXZ'); s.add(m); this.m = m; this.put(null) }
  put(o) { slip(this.x, o); this.t.needsUpdate = true }
}
export function slip(x, o) { x.fillStyle = '#fffdf6'; x.fillRect(0, 0, 420, 260); x.fillStyle = '#ff7d9c'; x.fillRect(0, 0, 420, 62); x.fillStyle = '#43180f'; x.textAlign = 'left'; x.font = '40px "Lilita One",Arial'; x.fillText(o ? `Order ${o.no}` : 'Next order', 20, 45); if (!o?.want.length) return; o.want.forEach((f, i) => { const y = 118 + i * 72; x.fillStyle = hue(o.kind, f); x.beginPath(); x.arc(50, y, 27, 0, 7); x.fill(); x.lineWidth = 3; x.strokeStyle = '#43180f55'; x.stroke(); x.fillStyle = '#43180f'; x.font = '700 42px Figtree,Arial'; x.fillText((o.kind == 'popsicle' ? STICKS : FLAVOURS)[f][0], 96, y + 14) }); if (o.want.length < 2) { x.fillStyle = '#7c5146'; x.font = '600 34px Figtree,Arial'; x.fillText({ swirl: 'one soft swirl', popsicle: 'one, on a stick' }[o.kind], 96, 178) } }
