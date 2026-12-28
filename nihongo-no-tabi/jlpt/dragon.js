// The great dragon of wishes, drawn after the painted dragons of temple ceilings, and the seven wish jewels (如意宝珠) that lie on the road before it.
import * as T from './vendor/three.module.min.js';
import { kit } from './landmarks.js?v=10';
const PI = Math.PI, INK = '#141232', V = p => new T.Vector3(...p), C3 = c => new T.Color(c);
const BACK = ['#0f2a66', '#1d4a9c', '#2f6cc4'], BELLY = ['#e9c878', '#c89a44'], MANE = [['#c2321c', '#ff8a34'], ['#e2552a', '#ffc45a'], ['#a82418', '#f26a2c']], HORN = ['#8a6a4a', '#fff0cc'], GOLD = ['#c8902a', '#ffe08a'];

// a body swept along a line: scales on the back, broad plates on the belly, a sawtooth of fins on the spine
function body(k, pts, R, rows = 440, ring = 22) {
  const curve = new T.CatmullRomCurve3(pts.map(V)), pos = [], col = [], nor = [], P = [], fr = []; let up = new T.Vector3(0, .8, -1);
  for (let i = 0; i <= rows; i++) { const u = i / rows, c = curve.getPointAt(u), t = curve.getTangentAt(u), want = new T.Vector3(0, .8, -1); want.addScaledVector(t, -want.dot(t)); if (want.length() > .25) up.lerp(want.normalize(), .12); const s = new T.Vector3().crossVectors(up, t).normalize(); up = new T.Vector3().crossVectors(t, s).normalize(); fr.push([c, t, s, up.clone()]); const r = R(u); P.push(Array.from({ length: ring }, (_, j) => { const a = j / ring * PI * 2, d = new T.Vector3().addScaledVector(s, Math.sin(a)).addScaledVector(up, -Math.cos(a)); return [new T.Vector3().copy(c).addScaledVector(d, r * (Math.cos(a) > .55 ? .93 : 1)), d] })) }
  const B = BACK.map(C3), Y = BELLY.map(C3), q = new T.Color(); // j = 0 is the belly, half way round is the spine
  for (let i = 0; i < rows; i++) for (let j = 0; j < ring; j++) { const a = P[i][j], b = P[i][(j + 1) % ring], c = P[i + 1][j], d = P[i + 1][(j + 1) % ring], m = Math.cos((j + .5) / ring * PI * 2), belly = m > .55; if (belly) q.copy(Y[0]).lerp(Y[1], i % 5 === 0 ? 1 : (i % 5) * .08); else { const z = (i + (j % 2 ? 1 : 0)) % 3; q.copy(B[z === 0 ? 0 : z === 1 ? 1 : 2]).lerp(B[0], Math.max(0, -m - .3) * .5) } for (const x of [a, b, c, b, d, c]) { pos.push(x[0].x, x[0].y, x[0].z); nor.push(x[1].x, x[1].y, x[1].z); col.push(q.r, q.g, q.b) } }
  const g = new T.BufferGeometry(), n = pos.length / 3, fx = new Float32Array(n * 2); for (let i = 0; i < n; i++) fx[i * 2] = .1, fx[i * 2 + 1] = .3; g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3)); g.setAttribute('fx', new T.BufferAttribute(fx, 2)); k.parts.push(g);
  for (let i = 4; i < rows - 6; i += 4) { const [c, t, , u] = fr[i], r = R(i / rows), p = c.clone().addScaledVector(u, r * 1.12), e = new T.Euler().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(u, t).normalize(), u, t)); k.cone(r * .34, r * (.75 + (i % 8 ? .25 : 0)), MANE[i % 3], { p: [p.x, p.y, p.z], r: [e.x - .0, e.y, e.z], k: [.4, 1, 1], n: 5, sway: .1 }) }
  return { curve, at: u => fr[Math.round(u * rows)] };
}
const graft = (k, draw, m) => { const h = kit(11); draw(h); for (const g of h.parts) { g.applyMatrix4(m); const f = g.attributes.fx; for (let i = 0; i < f.count; i++) f.setY(i, Math.max(.3, f.getY(i))); k.parts.push(g) } };

function head(k) {
  // skull, brow, muzzle and an open jaw
  k.blob(.98, [BACK[0], BACK[2]], { p: [0, .1, -.25], k: [.98, .86, 1.1], rough: .05, d: 3 }); k.blob(.66, [BACK[0], BACK[2]], { p: [0, .08, .8], k: [.96, .62, 1.35], rough: .04, d: 3 }); k.blob(.44, [BACK[1], '#5a94e0'], { p: [0, .2, 1.55], k: [1.12, .78, .8], rough: .05, d: 3 });
  k.blob(.55, [BELLY[1], BELLY[0]], { p: [0, -.62, .72], k: [.86, .34, 1.45], r: [.3, 0, 0], rough: .03, d: 3 }); k.blob(.5, ['#5a0e18', '#a8242c'], { p: [0, -.36, .75], k: [.86, .34, 1.5], r: [.14, 0, 0], rough: .02, d: 2 }); k.tube([[0, -.45, .2], [0, -.44, .95], [.05, -.5, 1.55], [.16, -.3, 1.95]], .1, ['#c22a3c', '#ff7a80'], { n: 16, sway: .05, axis: 'z' });
  for (const a of [-1, 1]) {
    k.ball(.105, INK, { p: [a * .24, .3, 1.86], k: [1, .8, .7] }); k.ring(.15, .055, [BACK[1], '#5a94e0'], { p: [a * .25, .31, 1.8], r: [-.3, a * .4, 0], n: 16 });
    for (let i = 0; i < 6; i++) k.cone(i === 5 ? .1 : .055, i === 5 ? .46 : .2, ['#fff', '#fff3d4'], { p: [a * (.5 - i * .045), -.24 - (i === 5 ? .06 : 0), .35 + i * .27], r: [PI, 0, a * .1], n: 7 });
    for (let i = 0; i < 5; i++) k.cone(i === 4 ? .085 : .05, i === 4 ? .36 : .17, ['#fff3d4', '#fff'], { p: [a * (.38 - i * .035), -.46 - i * .075, .45 + i * .26], r: [.2, 0, a * -.12], n: 7 });
    // eyes under heavy golden brows
    k.blob(.27, BACK[0], { p: [a * .52, .38, .42], k: [.75, .8, 1], rough: .03 }); k.ball(.2, ['#ffb01c', '#fff2a0'], { p: [a * .6, .4, .52], k: [.7, .8, .9], glow: 1 }); k.box(.05, .27, .1, INK, { p: [a * .7, .4, .62], r: [0, a * .7, 0] }); k.tube([[a * .2, .52, .98], [a * .46, .74, .72], [a * .82, .78, .25], [a * 1.12, 1.0, -.25]], .115, GOLD, { n: 18 }); for (let i = 0; i < 6; i++) k.cone(.075, .4 - i * .02, GOLD, { p: [a * (.34 + i * .14), .78 + i * .045, .84 - i * .2], r: [-.7, 0, a * -(.25 + i * .12)], n: 6 });
    // antlers with three tines
    const H = [[a * .36, .78, -.2], [a * .55, 1.35, -.7], [a * .95, 1.85, -1.2], [a * .9, 2.5, -1.75], [a * 1.25, 3.0, -2.2]]; k.tube(H, .12, HORN, { n: 26 }); k.tube([[a * .6, 1.42, -.78], [a * 1.0, 1.55, -.55], [a * 1.3, 1.95, -.5]], .085, HORN, { n: 12 }); k.tube([[a * .93, 2.05, -1.38], [a * 1.4, 2.2, -1.3], [a * 1.62, 2.62, -1.35]], .075, HORN, { n: 12 }); k.tube([[a * .9, 2.42, -1.68], [a * .55, 2.75, -1.75], [a * .5, 3.15, -1.95]], .065, HORN, { n: 10 });
    k.cone(.2, .8, [BACK[0], '#7ab0ee'], { p: [a * 1.05, .5, -.55], r: [-.5, 0, a * -1.05], k: [1, 1, .4], n: 8, sway: .04 });
    // whiskers: two long ones and two short
    k.tube([[a * .38, .12, 1.62], [a * 1.1, .42, 1.95], [a * 1.8, -.2, 1.75], [a * 2.35, .3, 1.2], [a * 2.9, -.35, .8], [a * 3.3, .1, .1]], .05, GOLD, { n: 46, sway: .5, axis: 'z' }); k.tube([[a * .42, -.1, 1.3], [a * .95, -.45, 1.35], [a * 1.3, -1.05, 1.0], [a * 1.7, -1.1, .6]], .036, GOLD, { n: 26, sway: .3 });
    // mane: locks of flame streaming back from the cheeks and the crown
    for (let i = 0; i < 15; i++) { const h = .75 - i * .115, o = .72 + Math.sin(i * .45) * .3, w = i % 3, L = 1.2 + (i * 5 % 4) * .28; k.tube([[a * o * .8, h, -.35], [a * (o + .5), h + .12 + w * .05, -.95], [a * (o + .55 + w * .1), h - .12, -1.2 - L * .5], [a * (o + .95), h + .22, -1.3 - L]], .125 - i * .003, MANE[(i + w) % 3], { n: 13, sway: .16 }); k.cone(.12 - i * .003, .5, MANE[(i + w) % 3], { p: [a * (o + 1.04), h + .3, -1.42 - L], r: [-1.15, 0, a * -.75], n: 6, sway: .2 }) }
    for (let i = 0; i < 5; i++) k.tube([[a * (.1 + i * .08), -.82, .95 - i * .24], [a * (.14 + i * .1), -1.3, .85 - i * .26], [a * (.05 + i * .13), -1.75 - i * .04, .98 - i * .28]], .09, MANE[i % 3], { n: 10, sway: .14, hang: true });
  }
  for (let i = 0; i < 9; i++) k.tube([[(i - 4) * .13, .86, -.3], [(i - 4) * .2, 1.25 + (i % 2) * .18, -.85], [(i - 4) * .3, 1.0, -1.6 - (i % 3) * .3], [(i - 4) * .34, 1.3, -2.25]], .13, MANE[i % 3], { n: 13, sway: .14 });
  k.blob(.16, ['#ffe08a', '#fffbe0'], { p: [0, .82, .55], k: [1, .9, .8], glow: .6 });
}
// a hand with three claws, as Japanese dragons have
function limb(k, a, b, c, fat = 1) {
  k.tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .14, (a[2] + b[2]) / 2], b], .44 * fat, [BACK[0], BACK[2]], { n: 14 }); k.tube([b, [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2, (b[2] + c[2]) / 2], c], .33 * fat, [BACK[0], BACK[2]], { n: 14 }); k.blob(.6 * fat, [BACK[0], BACK[2]], { p: a, rough: .05 }); k.blob(.45 * fat, [BACK[0], BACK[2]], { p: b, rough: .05 }); k.blob(.42 * fat, [BACK[1], BACK[2]], { p: c, k: [1, .8, 1], rough: .05 });
  for (let i = 0; i < 4; i++) { const t = (i - 1) * .62, back = i === 3, x = c[0] + (back ? 0 : Math.sin(t) * .5), z = c[2] + (back ? -.45 : Math.cos(t) * .5); k.tube([c, [x, c[1] + .1, z], [x + (back ? 0 : Math.sin(t) * .32), c[1] - .35, z + (back ? -.3 : Math.cos(t) * .32)]], .14, [BACK[1], BACK[2]], { n: 9 }); k.cone(.12, .5, ['#fff0c8', '#6a5a4a'], { p: [x + (back ? 0 : Math.sin(t) * .4), c[1] - .6, z + (back ? -.38 : Math.cos(t) * .42)], r: [PI - .3 * Math.cos(t), 0, .3 * Math.sin(t)], n: 7 }) }
  const o = Math.sign(b[0] || 1); for (let i = 0; i < 4; i++) k.tube([[b[0], b[1] + .2, b[2] - .2], [b[0] + o * .3, b[1] + .5 + i * .16, b[2] - .7], [b[0] + o * .4, b[1] + .35 + i * .25, b[2] - 1.3]], .09, MANE[i % 3], { n: 9, sway: .12 });
}

// fourteen units tall above the clouds, with as much tail again below them. Faces +z. Arms and legs grow in pairs, each pair from one place on the body and at one height
export function greatDragon(k) {
  const pts = [[-1.2, -27, -3], [1.8, -24, -4.2], [-1.8, -20, -3.2], [2.2, -16, -4.4], [-2.2, -12, -3.2], [2.6, -8.2, -4.2], [-2.4, -4.6, -3.4], [1.9, -1.6, -3.6], [1.0, .7, -1.6], [0, 2.4, -.5], [-.3, 4.0, -.5], [-2.3, 5.1, -1.9], [-1.7, 6.3, -4.0], [1.5, 6.9, -4.1], [2.4, 7.5, -2.0], [.5, 8.3, -.5], [0, 9.6, 0], [-.1, 10.8, .8], [-.1, 11.1, 2.1]];
  const R = u => u < .45 ? .1 + .84 * (u / .45) ** .8 : u > .88 ? .94 - (u - .88) * 1.9 : .94; body(k, pts, R);
  // the tail ends in a plume of flame
  for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2; k.tube([[-1.2, -26.6, -3], [-1.5 + Math.cos(a) * .5, -27.8, -2.8 + Math.sin(a) * .5], [-1.9 + Math.cos(a) * .35, -29.6 - (i % 3) * .4, -2.4 + Math.sin(a) * .3]], .16, MANE[i % 3], { n: 9, sway: .16 }) }
  graft(k, head, new T.Matrix4().compose(new T.Vector3(-.15, 10.75, 2.9), new T.Quaternion().setFromEuler(new T.Euler(.42, -.03, 0)), new T.Vector3(1.24, 1.24, 1.24)));
  for (const s of [-1, 1]) { limb(k, [s * .75, 9.0, -.1], [s * 2.35, 8.3, .9], [s * 2.1, 7.5, 2.5]); limb(k, [s * .75, 3.1, -.3], [s * 2.5, 2.7, .9], [s * 2.3, 1.5, 1.9], 1.12) }
  k.ball(.46, ['#7ad8ff', '#ffffff'], { p: [2.1, 6.78, 2.8], glow: 1 }); for (let i = 0; i < 5; i++) k.cone(.16, .7, ['#ff7a2a', '#ffe08a'], { p: [2.1 + (i - 2) * .22, 7.22 - Math.abs(i - 2) * .16, 2.6], r: [0, 0, (2 - i) * .3], n: 6, glow: 1, sway: .06 });
}
// the storm clouds he rises from. They stay when he leaves
export function stormCloud(k) { for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 1.4 + (i % 8) * .56; k.blob(.75 + (i % 4) * .22, ['#6a6f9c', '#e8e6fa'], { p: [Math.cos(a) * r, .1 + (i % 5) * .22, -1.8 + Math.sin(a) * r * .8], k: [1.25, .72, 1], d: 2, rough: .1, sway: .06 }) } }
export function wisps(k) { for (const [x, y, z, s] of [[-3.8, 5.0, -2.4, 1], [3.9, 6.4, -3.6, 1.1], [3.4, 4.4, -2.8, .8], [-3.4, 8.4, -4.2, .9]]) for (let i = 0; i < 6; i++) k.blob(.5 * s, ['#8a8fbc', '#f4f2ff'], { p: [x + Math.cos(i * 1.2) * .75 * s, y + Math.sin(i * 1.9) * .22, z + Math.sin(i * 1.2) * .5], k: [1.3, .65, 1], d: 2, rough: .1, sway: .1 }) }

// the world, with its lands: where the seven jewels come down
const LAND = `....................................
.......####......##....#####........
..####.####....#####################
.###########...####################.
...#######.....###################..
...######......##.###############...
....####......#.#..##############...
....###......#####..###.#####.##....
......##....#########..##..##.......
.......####..#######...#...###......
........####..#####.........####....
........#####..####.........##.##...
........####...###...........####...
........###....##.............####..
........##......#..............##...
........#...........................
....................................
.######.###########################.`.split('\n');
export function globe() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#0d2a78'); q.addColorStop(.5, '#1a58b8'); q.addColorStop(1, '#0d2a78'); g.fillStyle = q; g.fillRect(0, 0, 1024, 512); const w = 1024 / 36, h = 512 / 18; let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
  for (const [col, k] of [['#f4e6b0', 1.02], ['#4f9a56', .86], ['#7cc06a', .5]]) { g.fillStyle = col; r = 7; LAND.forEach((l, y) => [...l].forEach((ch, x) => { if (ch !== '#') return; g.beginPath(); for (let i = 0; i < 3; i++) g.ellipse((x + .2 + rnd() * .6) * w, (y + .2 + rnd() * .6) * h, w * .62 * k, h * .66 * k, 0, 0, 7); g.fill() })) }
  g.fillStyle = '#ffffffcc'; for (let i = 0; i < 90; i++) { g.beginPath(); g.ellipse(rnd() * 1024, 60 + rnd() * 392, 20 + rnd() * 46, 3 + rnd() * 6, 0, 0, 7); g.fill() } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

// the seven jewels: drops of coloured crystal in a small flame, on a lotus. No two have the same colour
export const JEWEL = [['#e23a3a', '#ffd0c0'], ['#f08a24', '#ffe6b0'], ['#f2c81e', '#fffbd0'], ['#2fae5a', '#d0ffd8'], ['#1fa8d8', '#d8f8ff'], ['#3f55d8', '#d4dcff'], ['#a33ad0', '#f6d4ff']];
export function jewel(k, i) { const c = JEWEL[i % 7]; for (let n = 0; n < 8; n++) { const a = n / 8 * PI * 2; k.blob(.12, ['#d85a8a', '#ffe0ea'], { p: [Math.cos(a) * .19, .07, Math.sin(a) * .19], k: [1, .55, 1], d: 1 }) } k.turn([[.02, .06], [.15, .1], [.225, .24], [.2, .36], [.1, .46], [.015, .58]], c, { n: 26, glow: .75 }); k.ball(.045, '#fff', { p: [-.08, .34, .17], glow: 1 }); for (let n = 0; n < 5; n++) { const a = -.9 + n * .45; k.cone(.05, .26 - Math.abs(n - 2) * .04, ['#ff8a2a', '#fff0a8'], { p: [Math.sin(a) * .28, .34 + Math.cos(a) * .26, -.06], r: [0, 0, -a], n: 5, glow: 1, sway: .03 }) } }
