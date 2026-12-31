// marks.js: scars and traditional face paint. Each is drawn on the skin picture and can be worn together with a mark.
// Everything here is a general kind of scar or a historical kind of make-up, not one character's.
import { shade, mix } from './paint.js?v=19dad5ca';
export const SCARS = ['None', 'Lightning', 'Stitches under the eye', 'Cut through the eye', 'Slash over the eye', 'Three claws', 'Cross on the cheek', 'Stitched forehead', 'Flame on the forehead', 'Across the nose', 'Through the lips', 'Jaw slash', 'Stitched cheek', 'Old burn', 'Small nicks'];
export const PAINTS = ['None', 'Kabuki red', 'Kabuki blue', 'Kabuki brown', 'White face', 'Fox festival', 'Noble brows', 'Red line'];
const R = '#c3202e', two = f => { f(1); f(-1); };

/** White or coloured ground, under every shadow and line. d: { g, size, Z, at, uvp, S } */
export function ground(p, d) {
  const c = { 'Kabuki red': ['#fbf6f0', .94], 'Kabuki blue': ['#f3f4f8', .94], 'Kabuki brown': ['#f2e4d0', .9], 'White face': ['#fdfaf7', .97], 'Noble brows': ['#fbf5f0', .8] }[p.facePaint]; if (!c) return;
  const { g, uvp, S } = d, neck = p.facePaint === 'White face', J = f => { const u = Math.min(39.999, Math.abs(f) / 1.6 * 40), n = Math.floor(u), L = S.jawLine; return neck ? 11.6 : (L ? L[n] + (L[n + 1] - L[n]) * (u - n) : 8) + .15; }, E = 1.42;
  g.save(); g.globalAlpha = c[1]; g.fillStyle = c[0]; g.beginPath(); for (let i = 0; i <= 60; i++) { const f = -E + i / 60 * 2 * E; g.lineTo(...uvp(f, 1.2)); } for (let i = 60; i >= 0; i--) { const f = -E + i / 60 * 2 * E; g.lineTo(...uvp(f, J(f))); } g.fill(); g.restore();
}

/** Brush strokes that swell in the middle, along a smooth line. q: points [x, y], w: width in 1024ths */
function brush(d, q, w, color, a = 1, tail = .15) {
  const { g, at, Z } = d, P = [], n = 26; for (let i = 0; i <= n; i++) { const f = i / n * (q.length - 1), k = Math.min(q.length - 2, Math.floor(f)), v = f - k, A = q[Math.max(0, k - 1)], B = q[k], C = q[k + 1], D = q[Math.min(q.length - 1, k + 2)]; P.push(at(...[0, 1].map(j => .5 * (2 * B[j] + (C[j] - A[j]) * v + (2 * A[j] - 5 * B[j] + 4 * C[j] - D[j]) * v * v + (3 * B[j] - A[j] - 3 * C[j] + D[j]) * v * v * v)))); }
  const L = [], M = []; P.forEach((c, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1, u = i / n, h = w * Z / 2 * (tail + (1 - tail) * Math.pow(Math.sin(Math.PI * Math.min(1, .12 + u * .88)), .7)); L.push([c[0] - y / l * h, c[1] + x / l * h]); M.push([c[0] + y / l * h, c[1] - x / l * h]); });
  g.save(); g.globalAlpha = a; g.fillStyle = color; g.beginPath(); [...L, ...M.reverse()].forEach(k => g.lineTo(...k)); g.fill(); g.restore();
}

/** e: { X, W, ey, H, Lh, my, tip, mw } where the eyes, nose and mouth are */
export function facePaint(p, d, e) {
  const { X, W, ey, H, my, mw } = e, top = ey + H, n = p.facePaint, B = (q, w, c, a, t) => brush(d, q, w, c, a, t);
  const kuma = (c, k) => { two(s => {
    B([[s * .035, ey - .04], [s * .075, ey + .13], [s * (X - .06), top + .13], [s * (X + W * .7), top + .22], [s * (X + W * 1.45), top + .42]], 30, c, .95); B([[s * .055, ey + .20], [s * .12, top + .20], [s * (X), top + .30], [s * (X + W * .5), top + .46]], 20, c, .92);
    B([[s * .085, ey - .12], [s * (X - W * .3), ey - .15], [s * (X + W * .8), ey - .10], [s * (X + W * 1.75), ey + .12]], 24, c, .95); B([[s * .13, ey - .24], [s * (X), ey - .27], [s * (X + W * 1.1), ey - .20], [s * (X + W * 1.75), ey - .02]], 17, c, .9);
    B([[s * (mw + .02), my + .005], [s * (mw + .10), my - .06], [s * (mw + .13), my - .20]], 17, c, .92); if (k) B([[s * .16, my - .17], [s * .10, my - .24], [s * .02, my - .27]], 14, c, .9); }); B([[0, top + .42], [0, top + .28], [0, top + .13]], 15, c, .9); };
  if (n === 'Kabuki red') kuma(R, 0); if (n === 'Kabuki blue') kuma('#24407e', 1); if (n === 'Kabuki brown') kuma('#7a4526', 1);
  if (/Kabuki/.test(n)) lips(p, d, e, n === 'Kabuki red' ? R : '#2a2030', .85, 1);
  if (n === 'White face') { two(s => { B([[s * (X + W * .35), ey - .055], [s * (X + W * 1.0), ey - .012], [s * (X + W * 1.45), ey + .055]], 15, R, .85); d.soft(...d.at(s * (X + W * .3), top + .03), 34 * d.Z, 14 * d.Z, '#e88a92', .5); }); lips(p, d, e, R, .95, .62); }
  if (n === 'Fox festival') { two(s => { B([[s * (X - W * .95), ey - .02], [s * X, ey - .105], [s * (X + W * .95), ey - .02], [s * (X + W * 1.75), ey + .13]], 13, R, .95); B([[s * (X + W * .2), top + .035], [s * (X + W * 1.05), top - .0], [s * (X + W * 1.6), top + .10]], 11, R, .9); for (const k of [0, 1, 2]) B([[s * (.27 + k * .02), ey - .235 - k * .055], [s * .40, ey - .225 - k * .062], [s * (.54 - k * .03), ey - .185 - k * .065]], 9, R, .92); }); B([[0, top + .33], [0, top + .20]], 20, R, .95, 0); two(s => B([[s * .05, top + .30], [s * .075, top + .21]], 11, R, .9)); }
  if (n === 'Noble brows') { two(s => d.soft(...d.at(s * .17, top + .30), 30 * d.Z, 17 * d.Z, '#2a2430', 1)); two(s => d.soft(...d.at(s * .17, top + .30), 24 * d.Z, 13 * d.Z, '#2a2430', .8)); const { g, at, Z } = d; g.save(); g.fillStyle = R; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, [u, v] = at(Math.sin(a) * .024, top + .17 + Math.cos(a) * .024); g.beginPath(); g.ellipse(u, v, 5.5 * Z, 5.5 * Z, 0, 0, 7); g.fill(); } g.restore(); lips(p, d, e, R, .9, .7); }
  if (n === 'Red line') { B([[-.52, ey - .13], [-.25, ey - .165], [0, ey - .15], [.25, ey - .165], [.52, ey - .13]], 20, R, .92, .5); B([[0, my - .06], [0, my - .22]], 13, R, .9); }
}
/** Lipstick in the shape of the mouth. wide: 1 = the whole mouth */
export function lips(p, d, { my, mw }, color, a, wide = 1) {
  const { g, at } = d, up = [], lo = []; for (let i = 0; i <= 24; i++) { const s = i / 12 - 1, k = 1 - s * s; up.push(at(s * mw * .94 * wide, my + .027 * k * (1 - .34 * Math.exp(-(s * s) / .03)))); lo.push(at(s * mw * .88 * wide, my - .038 * Math.pow(k, .85))); } const mid = up.map((q, i) => at((i / 12 - 1) * mw * .94 * wide, my)).reverse(), fill = (l, c) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); l.forEach(k => g.lineTo(...k)); g.fill(); };
  g.save(); fill([...up, ...mid], shade(color, -.08)); fill([...lo, ...mid], color); g.globalAlpha = a * .55; d.soft(...at(-mw * .12 * wide, my - .018), 11 * d.Z, 4 * d.Z, '#ffffff', .5 * a); g.restore();
}

export function scars(p, d, e) {
  const n = p.scar; if (!n || n === 'None') return; const { X, W, ey, H, Lh, my } = e, top = ey + H, bot = ey - Lh, deep = mix(p.skin, '#96282f', .74), pale = shade(p.skin, .13, -.06), dark = mix(shade(p.skin, -.40), '#3a1218', .5), B = (q, w, c, a, t) => brush(d, q, w, c, a, t);
  const cut = (q, w = 1) => { B(q, 17 * w, deep, .92, .12); B(q, 6 * w, pale, .95, .1); }, stitch = (q, k, len = .034, off = 0) => { cut(q, .85); for (let i = 0; i < k; i++) { const u = (i + .5) / k * (q.length - 1), j = Math.min(q.length - 2, Math.floor(u)), v = u - j, x = q[j][0] + (q[j + 1][0] - q[j][0]) * v, y = q[j][1] + (q[j + 1][1] - q[j][1]) * v, a = q[j + 1][0] - q[j][0], b = q[j + 1][1] - q[j][1], l = Math.hypot(a, b); B([[x - b / l * len, y + a / l * len + off], [x + b / l * len, y - a / l * len - off]], 8.5, dark, .95, .6); } };
  const zig = q => { for (let i = 0; i < q.length - 1; i++) B([q[i], q[i + 1]], 21, deep, .95, .5); for (let i = 0; i < q.length - 1; i++) B([q[i], q[i + 1]], 7.5, pale, .95, .4); };
  if (n === 'Lightning') { zig([[.20, top + .40], [.13, top + .275], [.205, top + .26], [.125, top + .12]]); zig([[.205, top + .26], [.265, top + .20]]); }
  if (n === 'Stitches under the eye') stitch([[X - W * 1.05, bot - .085], [X - W * .2, bot - .125], [X + W * .6, bot - .085]], 3, .040);
  if (n === 'Cut through the eye') { cut([[-X - .02, top + .30], [-X, top + .15], [-X + .005, top + .01]], 1.15); cut([[-X + .008, bot - .02], [-X + .02, bot - .15], [-X + .035, bot - .29]], 1.15); }
  if (n === 'Slash over the eye') { B([[X + W * .75, top + .30], [X + W * .35, top + .13], [X + W * .1, top + .005]], 30, mix(p.skin, '#7a2a3a', .6), .8, .1); B([[X - W * .05, bot - .01], [X - W * .35, bot - .12], [X - W * .55, bot - .25]], 26, mix(p.skin, '#7a2a3a', .6), .8, .05); cut([[X + W * .75, top + .30], [X + W * .35, top + .13], [X + W * .1, top + .005]], .7); cut([[X - W * .05, bot - .01], [X - W * .35, bot - .12], [X - W * .55, bot - .25]], .7); }
  if (n === 'Three claws') for (const k of [0, 1, 2]) cut([[-.19 - k * .095, bot - .04 + k * .01], [-.225 - k * .10, bot - .15], [-.205 - k * .10, bot - .29 + k * .035]], 1.15);
  if (n === 'Cross on the cheek') { cut([[-.24, bot - .07], [-.34, bot - .15], [-.43, bot - .25]], 1.1); cut([[-.44, bot - .09], [-.34, bot - .16], [-.25, bot - .25]], 1.1); }
  if (n === 'Stitched forehead') stitch([[-.50, top + .25], [-.25, top + .30], [0, top + .315], [.25, top + .30], [.50, top + .25]], 9, .036);
  if (n === 'Flame on the forehead') { const { g, at } = d, f = (k, c, a) => { g.save(); g.globalAlpha = a; g.fillStyle = c; g.beginPath(); const x = -.21, y = top + .25; [[0, -.12], [.075, -.085], [.115, .0], [.085, .045], [.10, .13], [.045, .085], [.02, .175], [-.03, .09], [-.085, .125], [-.075, .03], [-.12, -.01], [-.075, -.085]].forEach(q => g.lineTo(...at(x + q[0] * k, y + q[1] * k))); g.closePath(); g.fill(); g.restore(); }; f(1, mix(p.skin, '#a8323a', .72), .92); f(.55, mix(p.skin, '#8a2430', .85), .7); }
  if (n === 'Across the nose') cut([[-.24, ey - .135], [-.08, ey - .115], [.06, ey - .125], [.25, ey - .155]], 1.25);
  if (n === 'Through the lips') cut([[.075, my + .12], [.062, my + .02], [.075, my - .06], [.058, my - .13]], 1);
  if (n === 'Jaw slash') cut([[.47, my + .17], [.36, my + .05], [.20, my - .11]], 1.4);
  if (n === 'Stitched cheek') stitch([[e.mw + .015, my + .012], [e.mw + .11, my + .055], [e.mw + .22, my + .15]], 5, .034);
  if (n === 'Old burn') { const { soft, at, Z } = d, c = mix(p.skin, '#96403c', .72); for (const [x, y, r, q] of [[.36, ey - .19, 60, 44], [.46, ey - .08, 40, 46], [.28, ey - .29, 40, 26], [.45, top + .14, 30, 26]]) soft(...at(x, y), r * Z, q * Z, c, .8); for (const q of [[[.36, ey - .12], [.44, ey - .17], [.52, ey - .13]], [[.32, ey - .24], [.42, ey - .27], [.50, ey - .23]], [[.50, ey + .10], [.54, ey + .0], [.53, ey - .08]]]) B(q, 6, pale, .7, .1); }
  if (n === 'Small nicks') { cut([[-.36, bot - .11], [-.24, bot - .155]], .8); cut([[.25, bot - .10], [.35, bot - .13]], .8); cut([[.05, my - .17], [.13, my - .115]], .75); cut([[-.09, top + .22], [.03, top + .265]], .8); }
}
