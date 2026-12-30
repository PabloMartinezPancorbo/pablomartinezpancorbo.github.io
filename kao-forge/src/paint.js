// paint.js: painted textures (skin, eyes, hair, effects) and the cel-shaded materials.
import { STYLES } from './styles.js?v=5c345e57';
import { ground, facePaint, scars, lips } from './marks.js?v=5c345e57';
import * as THREE from 'three';
import { clamp, lerp } from './surface.js?v=5c345e57';
import { hairlineT } from './hair.js?v=5c345e57';

export const IRIS_STYLES = ['Piercing', 'Mist', 'Blank', 'Jewel', 'Classic', 'Gem', 'Ringed', 'Slit', 'Star', 'Flower', 'Galaxy', 'Hollow', 'Flat'];
export const MARKS = ['None', 'Freckles', 'Cheek scar', 'Eye scar', 'War paint', 'Whisker marks', 'Beauty mark', 'Plaster', 'Runes', 'Eye bars', 'Split brow', 'Shard tattoo', 'Fang stripes', 'Third mark', 'Tear lines'];

const col = c => new THREE.Color(c), hex = c => '#' + c.getHexString();
export const mix = (a, b, k) => { const A = col(a), B = col(b); A.r = lerp(A.r, B.r, k); A.g = lerp(A.g, B.g, k); A.b = lerp(A.b, B.b, k); return hex(A); };
export const shade = (c, dl, ds = 0, dh = 0) => { const h = {}; col(c).getHSL(h, THREE.SRGBColorSpace); const o = new THREE.Color(); o.setHSL((h.h + dh + 1) % 1, clamp(h.s + ds), clamp(h.l + dl), THREE.SRGBColorSpace); return hex(o); };
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const soft = (g, x, y, rx, ry, c, a) => { a = clamp(a); g.save(); g.translate(x, y); g.scale(rx, ry); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1), k = Math.round(a * 255).toString(16).padStart(2, '0'); r.addColorStop(0, c + k); r.addColorStop(.45, c + Math.round(a * 170).toString(16).padStart(2, '0')); r.addColorStop(1, c + '00'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };

const mul = (a, b, k) => { const A = col(a), B = col(b); return mix(a, hex(A.multiply(B)), k); };
export function skinTint(skin, cool = '#b98aa6') { const h = col(skin).getHSL({}, THREE.SRGBColorSpace), c = new THREE.Color().setHSL(h.h, .5, .80, THREE.SRGBColorSpace); return mix(hex(c), cool, .30); }
// ---- painted skin for sculpted heads -----------------------------------------
/** Layered like a digital painting: base, colour zones, cavity shading from the sculpt itself, brushwork, features. */
export function paintSkinReal(p, S, eye, size = 2048) {
  const [c, g] = cv(size), Z = size / 1024, at = (x, y) => { const [f, t] = S.solve(x, y); return [(f / (2 * Math.PI) + .5) * size, t / 14 * size]; }, uvp = (f, t) => [(f / (2 * Math.PI) + .5) * size, t / 14 * size];
  const r = (() => { let a = (p.seed || 1) * 7 + 3; return () => (a = (a * 16807) % 2147483647) / 2147483647; })(), L = col(p.skin).getHSL({}, THREE.SRGBColorSpace).l, dk = L < .5, red = mix(p.skin, dk ? '#8a2f28' : '#d8574e', .55), cool = mix(p.skin, dk ? '#4a4058' : '#8f8fa6', .5), gold = mix(p.skin, '#e8c070', .35), deep = mix(shade(p.skin, dk ? -.14 : -.30, .02, -.02), '#4a2434', .35);
  g.fillStyle = p.skin; g.fillRect(0, 0, size, size);
  const X = eye.xc, W = eye.hw, ey = eye.y, my = S.surf(0, 6, [0, 0, 0])[1], N = S.nose, man = p.muscle ?? .5, sp = (x, y, rx, ry, cc, a) => { const [u, v] = at(x, y); soft(g, u, v, rx * Z, ry * Z, cc, a); }, two = fn => { fn(1); fn(-1); };
  const cel = !!p.cel, ctx = { g, size, Z, at, uvp, S, soft: (u, v, rx, ry, cc, a) => soft(g, u, v, rx, ry, cc, a) }; ground(p, ctx); if (!cel) {
  // colour zones of a face: golden forehead, flushed middle, cool jaw
  sp(0, ey + .52, 190, 70, gold, .55); two(s => { sp(s * .36, ey - .27, 78, 44, red, .42 + (p.blush || 0) * .4); sp(s * .56, ey - .20, 60, 50, red, .22); }); sp(0, N.tip, 34, 26, red, .55); sp(0, ey - .17, 60, 26, red, .24);
  sp(0, my - .20, 120, 44, cool, .20 + .28 * man); two(s => sp(s * .36, my - .06, 80, 60, cool, .16 + .26 * man)); for (const s of [1, -1]) { const [u, v] = uvp(s * 1.62, 4.7); soft(g, u, v, 60 * Z, 60 * Z, red, .5); } { const [u, v] = uvp(0, 12.4); soft(g, u, v, 150 * Z, 40 * Z, red, .22); }
  // cavity map: read the curvature of the sculpt, darken creases, lift edges
  { const w = 300, h = 300, [cc, cg] = cv(w, h), im = cg.createImageData(w, h), H = new Float32Array(w * h), f0 = -1.35, f1 = 1.35, t0 = 1.9, t1 = 8.6, q = [0, 0, 0];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { S.surf(lerp(f0, f1, i / (w - 1)), lerp(t0, t1, j / (h - 1)), q); H[j * w + i] = S.relief(q[0], q[1]) + (Math.abs(q[1] - my) < .13 ? S.lipShape(q[0], q[1] - my) : 0); }
    const D = col(deep), hi = col(mix(p.skin, '#fff4e4', .55)); D.convertLinearToSRGB(); hi.convertLinearToSRGB();
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let k = 0; for (const n of [3, 7]) { const a = (x, y) => H[clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)]; k += (a(i - n, j) + a(i + n, j) + a(i, j - n) + a(i, j + n) - 4 * a(i, j)) / n * (n === 3 ? 30 : 34); } const m = j * w + i << 2, e = Math.min(1, Math.min(i, w - 1 - i, j, h - 1 - j) / 14), K = k > 0 ? D : hi; im.data[m] = K.r * 255; im.data[m + 1] = K.g * 255; im.data[m + 2] = K.b * 255; im.data[m + 3] = clamp(k > 0 ? k * .85 : -k * .42, 0, k > 0 ? .62 : .34) * 255 * e; }
    cg.putImageData(im, 0, 0); const [x0, y0] = uvp(f0, t0), [x1, y1] = uvp(f1, t1); g.imageSmoothingQuality = 'high'; g.drawImage(cc, x0, y0, x1 - x0, y1 - y0); }
  // brushwork: short directional strokes in neighbouring hues
  g.lineCap = 'round'; for (let i = 0; i < 2600; i++) { const x = r() * size, y = r() * size, front = Math.abs(x / size - .5) < .24, l = (front ? 9 : 22) * Z * (.5 + r()), a = -.5 + (x / size - .5) * 5 + r() * .7; g.globalAlpha = .035 + r() * .05; g.strokeStyle = [red, gold, cool, shade(p.skin, .07), shade(p.skin, -.09)][i % 5]; g.lineWidth = (front ? 3.5 : 8) * Z * (.5 + r()); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + 2 * Z, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } g.globalAlpha = 1;
  }
  const poly = (q, cc, a) => { g.globalAlpha = a; g.fillStyle = cc; g.beginPath(); q.forEach(k => g.lineTo(...at(...k))); g.closePath(); g.fill(); g.globalAlpha = 1; }, st = (q, w, cc, a) => { g.globalAlpha = a; g.strokeStyle = cc; g.lineWidth = w * Z; g.lineJoin = 'round'; g.beginPath(); q.forEach(k => g.lineTo(...at(...k))); g.stroke(); g.globalAlpha = 1; };
  if (cel) { // key-animation finish: flat colour, hard shadow shapes, ink
    const F = p.faceLines ?? .6, sh = mul(p.skin, skinTint(p.skin, p.shadeTone), .95), ln = mix(shade(p.skin, -.42, -.05, -.02), '#2a1218', .62), top = ey + eye.H, bot = ey - eye.Lh, T = N.tip, Bs = N.base, w = N.w;
    two(s => { sp(s * .40, ey - .24, 58, 24, p.blushColor || red, .10 + (p.blush || 0) * .5);
      poly([[s * (X - W * 1.02), ey - .01], [s * (X - W * 1.28), ey + .06], [s * (X - W * 1.12), top + .045], [s * (X - W * .3), top + .064], [s * (X + W * .55), top + .058], [s * (X + W * .2), top + .018], [s * (X - W * .45), ey + eye.H * .72]], sh, F * .95);
      if (F > .2) st([[s * (X - W * .50), bot - .022], [s * (X - W * .15), bot - .036], [s * (X + W * .22), bot - .032]], 2.6, ln, F * .75);
      if (p.eyeBags > .03) poly([[s * (X - W * .92), bot + .03], [s * (X - W * .5), bot - .036], [s * (X + W * .2), bot - .046], [s * (X + W * .75), bot - .004], [s * (X + W * .35), bot + .016], [s * (X - W * .4), bot + .008]], mix(sh, '#6a4a78', .30), p.eyeBags);
      if (F > .95) { st([[s * .43, my + .15], [s * .385, my + .05]], 2.2, ln, (F - .4)); st([[s * .455, my + .13], [s * .415, my + .045]], 1.6, ln, (F - .45) * .8); }
      if (F > .65) st([[s * .034, top + .085], [s * .042, top + .018]], 2.6, ln, F * .7); if (p.age > .4) st([[s * .013, top + .075], [s * .016, top + .030]], 2, ln, F * .5); if (p.age > .2) { st([[s * .115, T - .02], [s * .165, my + .05], [s * .19, my - .01]], 2.4, ln, p.age); st([[s * (X + W * 1.05), ey], [s * (X + W * 1.35), ey - .02]], 2, ln, p.age * .8); } });
    // nose: most faces get a tip mark only. The long bridge shadow is drawn for noseLine characters.
    const NI = p.noseInk ?? .7, NL = p.noseLine ?? 0;
    if (NL > .05) { poly([[-.006, ey + .02], [-.034 * w, ey - .08], [-.052 * w, T + .03], [-.098 * w, T - .012], [-.085 * w, Bs + .012], [0, Bs + .002], [-.010, T + .02]], sh, NL * .9); st([[-.094 * w, T - .006], [-.086 * w, Bs + .010], [-.054 * w, Bs + .012]], 3, ln, NL * .8); st([[.092 * w, T - .014], [.080 * w, Bs + .010], [.056 * w, Bs + .012]], 2.6, ln, NL * .5); }
    else poly([[-.004, T + .026 + .022 * NI], [-.026 - .008 * NI, T + .006], [-.030 - .008 * NI, Bs + .014], [-.004, Bs + .006]], sh, .9);
    st([[-.024 * w, Bs + .003], [.002, Bs - .004], [.018 * w, Bs + .003]], 2.4, ln, .4 + NI * .45);
    st([[-.040, my - .058], [.036, my - .060]], 2.6, ln, .25 + F * .35); if (F > .3) poly([[-.052, my - .064], [.048, my - .066], [.024, my - .090], [-.026, my - .089]], sh, .85); poly([[-.022, my + .060], [.010, my + .062], [.004, my + .026], [-.014, my + .026]], sh, F * .6);
    if (p.gaunt > .03) two(s => { const c = (a, b, d, e) => [...Array(15).keys()].map(i => { const u = i / 14, v = 1 - u; return [s * (v * v * v * a[0] + 3 * v * v * u * b[0] + 3 * v * u * u * d[0] + u * u * u * e[0]), v * v * v * a[1] + 3 * v * v * u * b[1] + 3 * v * u * u * d[1] + u * u * u * e[1]]; }), A = [.585, ey - .20], T2 = [.262, my + .0], B2 = [.565, ey - .335]; poly([...c(A, [.50, ey - .25], [.36, ey - .27], T2), ...c(T2, [.34, my + .06], [.44, my + .09], B2)], sh, Math.min(1, p.gaunt * 1.1)); }); // hollow cheek: starving, ill or undead only
    // jawline, seen from the side: heavier at the corner, open towards the chin
    two(s => { const JL = S.jawLine, J = f => { const u = Math.min(39.999, f / 1.6 * 40), n = Math.floor(u); return JL ? lerp(JL[n], JL[n + 1], u - n) + .08 : 8; }; g.strokeStyle = ln; g.lineCap = 'round'; for (let i = 0; i < 40; i++) { const u = i / 40, f = lerp(.62, 1.70, u), f2 = lerp(.62, 1.70, (i + 1) / 40); g.globalAlpha = .85; g.lineWidth = Z * (.4 + 3.0 * Math.pow(Math.sin(Math.PI * Math.min(1, u * .98 + .02)), .7)); g.beginPath(); g.moveTo(...uvp(s * f, J(f))); g.lineTo(...uvp(s * f2, J(f2))); g.stroke(); } g.globalAlpha = 1; });
    // throat and collarbone inks
    const nk = (q, wd, a) => { g.globalAlpha = a; g.strokeStyle = ln; g.lineWidth = wd * Z; g.beginPath(); q.forEach(k => g.lineTo(...uvp(...k))); g.stroke(); g.globalAlpha = 1; }; two(s => { nk([[s * 1.25, 9.7], [s * .75, 11.0], [s * .24, 12.1]], 3, .3 + man * .5); nk([[s * .22, 12.45], [s * .6, 12.62], [s * 1.0, 12.82]], 3, .3 + man * .45); }); if (p.adam > .1) nk([[-.10, 10.3], [-.02, 10.62], [.09, 10.5]], 2.6, p.adam * .7);
    if (p.eyeShadow > .02) two(s => { sp(s * (X + W * .5), top - .01, 34, 13, p.shadowColor, p.eyeShadow); poly([[s * (X - W * .2), bot - .006], [s * (X + W * .6), bot + .0], [s * (X + W * 1.18), ey + .035], [s * (X + W * 1.0), ey - .005], [s * (X + W * .5), bot - .022]], p.shadowColor, p.eyeShadow); });
  }
  if (!cel) {
  // eyes: warm socket, dark lid edge, tired shadow, make-up
  const plum = mix(deep, dk ? '#2a1420' : '#7a3a48', .5); two(s => { sp(s * (X - .02), ey + .015, 46, 21, plum, .34 + (p.eyeBags || 0) * .35); sp(s * (X - W * .95), ey + .0, 15, 15, red, .55); sp(s * X, ey + eye.H * 1.0, 34, 9, plum, .42); sp(s * (X + .01), ey - eye.Lh - .012, 32, 7, plum, .34 + (p.eyeBags || 0) * .5); if (p.eyeBags > .03) sp(s * (X - .02), ey - eye.Lh - .045, 36, 12, mix(plum, '#4a3a68', .35), p.eyeBags * .6); if (p.eyeShadow > .02) { sp(s * X, ey + eye.H + .012, 40, 13, p.shadowColor, p.eyeShadow); sp(s * (X + W * .9), ey + .012, 18, 13, p.shadowColor, p.eyeShadow * .9); } });
  // nostrils and wing creases
  two(s => { const [u, v] = at(s * .043 * N.w, N.base + .006); g.save(); g.translate(u, v); g.rotate(s * .35); g.fillStyle = mix(deep, '#1c0c12', .6); g.globalAlpha = .9; g.beginPath(); g.ellipse(0, 0, 5.2 * Z * N.w, 2.7 * Z, 0, 0, 7); g.fill(); g.restore(); st([[s * .112 * N.w, N.tip + .014], [s * .122 * N.w, N.tip - .018], [s * .108 * N.w, N.tip - .046]], 2.2, deep, .42); });
  // lips, painted to the exact shape of the sculpt
  { const lw = (p.sculpt ? .150 : .108) * (1 + (p.mouthWidth || 0) * .25), lc = p.lipColor || red, f = 1 + (p.lipFull || 0) * .8, a = .30 + (p.lipTint ?? .35) * .65, up = [], lo = []; for (let i = 0; i <= 24; i++) { const s = i / 12 - 1, k = Math.pow(1 - s * s, .8); up.push([s * lw, my + (.043 * f) * k * (1 - .26 * Math.exp(-(s * s) / .02)) + .001]); lo.push([s * lw * .97, my - .053 * Math.sqrt(f) * Math.pow(1 - s * s, .75)]); } const mid = up.map(q => [q[0], my]).reverse(); g.filter = `blur(${1.6 * Z}px)`; poly([...up, ...mid], shade(lc, -.09), a); poly([...lo, ...mid], lc, a * .88); g.filter = 'none'; sp(0, my - .024, 20, 5, shade(lc, .20), .35 + .3 * (p.lipTint ?? .35)); st(up.map(q => [q[0], my + .001]), 2.4, mix(deep, '#3a1018', .5), .7); sp(0, my - .078, 30, 8, deep, .30); two(s => sp(s * lw * 1.03, my, 8, 6, deep, .5)); }
  } else if ((p.lipTint ?? 0) > .45) { const lw = S.mw, lc = p.lipColor || red, a = (p.lipTint - .2), up = [], lo = []; for (let i = 0; i <= 20; i++) { const s = i / 10 - 1, k = 1 - s * s; up.push([s * lw * .92, my + .024 * k * (1 - .3 * Math.exp(-(s * s) / .03))]); lo.push([s * lw * .85, my - .034 * k]); } const mid = up.map(q => [q[0], my]).reverse(); poly([...up, ...mid], shade(lc, -.08), a); poly([...lo, ...mid], lc, a); }
  const spots = { X, W, ey, H: eye.H, Lh: eye.Lh, my, mw: S.mw || .128, tip: N.tip }; if (p.lipstick > .02) lips(p, ctx, spots, p.lipColor || '#c8404c', Math.min(1, .25 + p.lipstick * .7)); facePaint(p, ctx, spots); scars(p, ctx, spots);
  // hairline, brushed in strand by strand
  const own = STYLES[p.back]?.scalp; if (own) { // styles with a shaved part: hair, stubble and bare skin, column by column
    const hair = mix(p.hair, '#1a1420', .10), stub = mix(p.skin, mix(p.hair, '#3a4a5e', .35), .40), roots = mix(p.skin, p.hair, .72), n = 380, a = [0, 0, 0], w = size / n + 1; for (let i = 0; i < n; i++) { const f = ((i + .5) / n - .5) * 2 * Math.PI, H = hairlineT(f, p) - .10; let from = 0, now = -1; for (let t = 0; t <= H + .03; t += .03) { S.surf(f, t, a); const k = t > H ? -1 : own(a[0], a[1], a[2]); if (k !== now) { if (now > 0) { g.globalAlpha = now === 1 ? 1 : .85; g.fillStyle = now === 1 ? hair : now > .6 ? roots : stub; g.fillRect(i / n * size, from / 14 * size, w, (t - from) / 14 * size + 1); } from = t; now = k; } } } g.globalAlpha = 1;
    for (let i = 0; i < 3800; i++) { const f = (r() - .5) * 2 * Math.PI, t = r() * hairlineT(f, p); S.surf(f, t, a); if (own(a[0], a[1], a[2]) % 1 === 0) continue; const [u, v] = uvp(f, t); g.globalAlpha = .35; g.strokeStyle = p.hair; g.lineWidth = Z; g.beginPath(); g.moveTo(u, v); g.lineTo(u + (r() - .5) * 2 * Z, v + 4 * Z); g.stroke(); } g.globalAlpha = 1; }
  else if (p.back !== 'Bald') { const buzz = /Buzz/.test(p.back) || p.back === 'Undercut', under = cel && !buzz ? mix(p.hair, '#1a1420', .10) : shade(p.hair, -.07, 0, .01); g.fillStyle = under; g.beginPath(); g.moveTo(0, 0); for (let i = 0; i <= 256; i++) { const f = (i / 256 - .5) * 2 * Math.PI; g.lineTo(i / 256 * size, (hairlineT(f, p) - .12) / 14 * size); } g.lineTo(size, 0); g.closePath(); g.globalAlpha = buzz ? .82 : 1; g.fill(); g.strokeStyle = under; if (!cel || buzz) for (let i = 0; i < 4200; i++) { const f = (r() - .5) * 2 * Math.PI, t = hairlineT(f, p) - .22 + r() * r() * (buzz ? .30 : .24), [u, v] = uvp(f, t); g.globalAlpha = .12 + r() * .3; g.lineWidth = (.5 + r() * .8) * Z; g.beginPath(); g.moveTo(u, v - 6 * Z); g.lineTo(u + ((r() - .5) * 5 + Math.sin(f) * 3) * Z, v + (1 + r() * 4) * Z); g.stroke(); } if (buzz) for (let i = 0; i < 5000; i++) { const f = (r() - .5) * 2 * Math.PI, [u, v] = uvp(f, r() * hairlineT(f, p)); g.globalAlpha = .3; g.strokeStyle = i % 2 ? shade(p.hair, .06) : shade(p.hair, -.14); g.lineWidth = Z; g.beginPath(); g.moveTo(u, v); g.lineTo(u + (r() - .5) * 3 * Z, v + 5 * Z); g.stroke(); } g.globalAlpha = 1; }
  // stubble, beard, scars and paint
  const m = p.mark, mc = p.markColor || '#c23b3b', scar = q => { st(q, 14, mix(p.skin, '#96282f', .72), .9); st(q, 5, shade(p.skin, .12, -.05), .9); };
  if (/Stubble|Short|Full|Long/.test(p.beard)) { const m = 'Stubble', hc = shade(p.hair, -.12, -.1), n = m === 'Goatee' ? 2600 : 3600; if (m === 'Stubble') { sp(0, my - .19, 110, 46, hc, .34); two(s => { sp(s * .34, my - .05, 60, 56, hc, .32); if (!cel) sp(s * .50, my + .10, 30, 60, hc, .30); }); sp(0, my + .060, 46, 9, hc, .32); } for (let i = 0; i < n; i++) { let x, y; if (m === 'Goatee') { const k = r(); if (k < .62) { x = (r() - .5) * .22; y = my - .075 - r() * .22; if (Math.abs(x) > .11 - Math.abs(y - my + .17) * .35) continue; } else { x = (r() - .5) * .34; y = my + .052 + (r() - .5) * .030 - Math.abs(x) * Math.abs(x) * 2.2; } } else { x = (r() - .5) * 1.0; y = my + .06 - r() * .36; const a = Math.abs(x); if (y > my - .075 && a < .19 && y < my + .038) continue; if (a > .22 && y > my + .0 + (a - .22) * .55) continue; } const [u, v] = at(x, y); g.strokeStyle = i % 3 ? hc : shade(p.hair, .06); g.globalAlpha = m === 'Goatee' ? .7 : .42; g.lineWidth = (m === 'Goatee' ? 1.5 : 1) * Z; g.beginPath(); g.moveTo(u, v); g.lineTo(u + (r() - .5) * 3 * Z + x * 6 * Z, v + (m === 'Goatee' ? 7 : 3.2) * Z); g.stroke(); } g.globalAlpha = 1; }
  if (m === 'Fang stripes') two(s => { for (const q of [[[.60, ey + .02], [.34, ey - .15], [.60, ey - .06]], [[.58, ey - .12], [.26, ey - .26], [.55, ey - .20]], [[.52, ey - .26], [.24, ey - .37], [.46, ey - .33]], [[.30, ey + .62], [.17, ey + .30], [.20, ey + .60]], [[.46, ey + .56], [.33, ey + .27], [.37, ey + .56]]]) poly(q.map(k => [s * k[0], k[1]]), mc, .92); });
  if (m === 'Third mark') { poly([[0, ey + .46], [.045, ey + .36], [0, ey + .24], [-.045, ey + .36]], mc, .95); two(s => poly([[s * .07, ey + .42], [s * .19, ey + .40], [s * .08, ey + .33]], mc, .9)); }
  if (m === 'Tear lines') two(s => { poly([[s * (X - .035), ey - .085], [s * (X + .035), ey - .085], [s * (X + .005), ey - .40]], mc, .9); });
  if (m === 'Freckles') for (let i = 0; i < 150; i++) { const x = (r() - .5) * .95, y = ey - .16 - r() * .20 - Math.abs(x) * .06, [u, v] = at(x, y); g.globalAlpha = .45 + r() * .4; g.fillStyle = shade(p.skin, -.26, .1, -.01); g.beginPath(); g.ellipse(u, v, (1.3 + r() * 2.1) * Z, (1.1 + r() * 1.8) * Z, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
  if (m === 'Eye scar') { scar([[-X - .03, ey + .27], [-X + .005, ey + .10]]); scar([[-X + .015, ey - .075], [-X + .055, ey - .27]]); } if (m === 'Cheek scar') scar([[.20, ey - .34], [.34, ey - .27], [.48, ey - .24]]); if (m === 'Split brow') scar([[X + .075, ey + .25], [X + .055, ey + .11]]);
  if (m === 'War paint') two(s => { st([[s * .17, ey - .16], [s * .50, ey - .12]], 17, mc, .8); st([[s * .20, ey - .23], [s * .47, ey - .20]], 12, mc, .75); }); if (m === 'Eye bars') two(s => { for (const k of [-.03, .05]) st([[s * (X + k), ey - .085], [s * (X + k), ey - .25]], 11, mc, .85); });
  if (m === 'Shard tattoo') { for (const q of [[[.56, ey + .06], [.36, ey - .10], [.60, ey - .06]], [[.60, ey - .11], [.30, ey - .24], [.55, ey - .20]], [[.55, ey - .26], [.27, ey - .40], [.47, ey - .34]]]) poly(q, mc, .85); } if (m === 'Runes') { two(s => { st([[s * (X + .07), ey - .10], [s * (X), ey - .19], [s * (X + .07), ey - .28]], 5, mc, .9); sp(s * (X - .07), ey - .19, 4, 4, mc, 1); }); st([[0, ey + .52], [0, ey + .34]], 6, mc, .9); st([[-.05, ey + .46], [0, ey + .38], [.05, ey + .46]], 5, mc, .9); }
  if (m === 'Beauty mark') { const [u, v] = at(X - .02, ey - .20); g.fillStyle = '#3a2020'; g.beginPath(); g.arc(u, v, 5 * Z, 0, 7); g.fill(); } if (m === 'Plaster') { st([[-.13, ey - .21], [.13, ey - .21]], 25, '#e6cba0', 1); st([[-.04, ey - .21], [.04, ey - .21]], 21, '#cfa878', 1); } if (m === 'Whisker marks') two(s => { for (const k of [0, 1, 2]) st([[s * .28, ey - .27 - k * .05], [s * (.46 - k * .02), ey - .25 - k * .065]], 4, deep, .7); });
  return c;
}
export function paintBrow(color) { return color; }

export function paintSkin(p, S, eye, size) {
  if (p.sculpt) return paintSkinReal(p, S, eye, size);
  const [c, g] = cv(1024), at = (x, y) => { const [f, t] = S.solve(x, y); return [(f / (2 * Math.PI) + .5) * 1024, t / 14 * 1024]; };
  g.fillStyle = p.skin; g.fillRect(0, 0, 1024, 1024);
  const warm = shade(p.skin, -.10, .12, -.02), pink = p.blushColor || '#f0707a';
  for (const s of [1, -1]) {
    const [x, y] = at(s * (eye.xc + .06), eye.y - eye.Lh - .09); soft(g, x, y, 62, 28, pink, .16 * (1 - .8 * (p.edge || 0)) + (p.blush || 0) * .5);
    if (p.eyeShadow > .02) { const [a, b] = at(s * (eye.xc + .03), eye.y + eye.H * .75); soft(g, a, b, 58, 24, p.shadowColor || '#b0506a', p.eyeShadow * .8); const [a2, b2] = at(s * (eye.xc + eye.hw * .9), eye.y + .01); soft(g, a2, b2, 22, 18, p.shadowColor || '#b0506a', p.eyeShadow * .7); }
  }
  { const [x, y] = at(0, eye.y - .27); soft(g, x, y, 20, 12, pink, .12 * (1 - (p.edge || 0)) + (p.blush || 0) * .22); }
  { const y = eye.y - .302 + (p.noseY || 0) * .07, q = [[-.016, y - .004], [.002, y - .014], [.026, y + .002]]; g.strokeStyle = shade(p.skin, -.20, .1, -.02); g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); q.forEach((k, i) => { const [a, b] = at(...k); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.stroke(); }
  const fl = p.faceLines || 0; if (fl > .03) { // inked anatomy: deep-set eyes, nose plane, lids, lip and brow creases
    const X = eye.xc, W = eye.hw, y0 = eye.y, top = y0 + eye.H, Y = y0 - eye.Lh, sh = mul(p.skin, skinTint(p.skin, p.shadeTone), .92), ln = mix(shade(p.skin, -.36, -.05, -.02), '#4a2028', .45), my = S.surf(0, 6, [0, 0, 0])[1], ny = y0 - .27 + (p.noseY || 0) * .07;
    const poly = (q, a = 1) => { g.globalAlpha = Math.min(1, fl * 1.3) * a; g.fillStyle = sh; g.beginPath(); q.forEach(k => g.lineTo(...at(...k))); g.closePath(); g.fill(); g.globalAlpha = 1; }, st = (q, w, a = 1) => { g.globalAlpha = Math.min(1, fl * 1.2) * a; g.strokeStyle = ln; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); q.forEach(k => g.lineTo(...at(...k))); g.stroke(); g.globalAlpha = 1; };
    for (const s of [1, -1]) { poly([[s * .075, y0 + .035], [s * .10, top + .015], [s * (X - W * .35), top + .05], [s * (X + W * .30), top + .045], [s * (X - W * .35), y0 + eye.H * .8], [s * (X - W * .98), y0 + .0]]); st([[s * (X - W * .86), Y + .012], [s * (X - W * .60), Y - .022], [s * (X - W * .22), Y - .040]], 2.8, .7); if (p.eyeBags > .03) { g.save(); g.globalAlpha = p.eyeBags; g.fillStyle = mix(sh, '#8a5a78', .35); g.beginPath(); for (const k of [[X - W * .95, Y + .05], [X - W * .5, Y - .055], [X + W * .15, Y - .075], [X + W * .75, Y - .02], [X + W * .5, Y + .03], [X, Y + .02]]) g.lineTo(...at(s * k[0], k[1])); g.fill(); g.restore(); } }
    poly([[-.012, ny + .17], [-.032, ny + .06], [-.062, ny - .012], [-.045, ny - .04], [0, ny - .035], [-.004, ny + .02]]); st([[-.060, ny - .008], [-.052, ny - .036], [-.028, ny - .038]], 3.4); st([[.030, ny - .038], [.050, ny - .030]], 3, .8);
    st([[-.045, my - .062], [.04, my - .064]], 3.2, .75); poly([[-.05, my - .066], [.045, my - .068], [.02, my - .088], [-.03, my - .087]], .8);
    if (fl > .5) { st([[-.028, top + .10], [-.034, top + .015]], 2.6, fl - .3); st([[.030, top + .085], [.032, top + .02]], 2.4, fl - .4); for (const s of [1, -1]) st([[s * .44, my + .17], [s * .37, my + .02]], 2.6, (fl - .4) * .8); }
  }
  // scalp under the hair
  if (p.back !== 'Bald') {
    const under = shade(p.hair, -.05, 0, .01), buzz = p.back === 'Buzz' || p.back === 'Undercut'; g.fillStyle = under; g.beginPath(); g.moveTo(0, 0);
    for (let i = 0; i <= 256; i++) { const f = (i / 256 - .5) * 2 * Math.PI; g.lineTo(i * 4, hairlineT(f, p) / 14 * 1024); } g.lineTo(1024, 0); g.closePath(); g.fill();
    if (buzz) { g.globalAlpha = .5; g.lineWidth = 7; g.strokeStyle = under; g.stroke(); g.globalAlpha = 1; }
  }
  const line = (pts, w, color, a = 1) => { g.save(); g.globalAlpha = a; g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach((q, i) => { const [x, y] = at(...q); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); g.restore(); };
  const m = p.mark, X = eye.xc, Y = eye.y - eye.Lh, mc = p.markColor || '#c23b3b';
  if (m === 'Freckles') { const r = [.1, .33, .7, .2, .55, .85, .42, .95, .05, .62, .28, .78]; for (const s of [1, -1]) r.forEach((k, i) => { const [x, y] = at(s * (.16 + k * .26), Y - .05 - r[(i * 5 + 2) % 12] * .09); g.fillStyle = shade(p.skin, -.22, .1, -.01); g.globalAlpha = .75; g.beginPath(); g.ellipse(x, y, 2.6, 2.2, 0, 0, 7); g.fill(); g.globalAlpha = 1; }); }
  if (m === 'Cheek scar') { line([[.24, Y - .12], [.44, Y - .05]], 6, shade(p.skin, -.24, .1, -.03)); line([[.24, Y - .12], [.44, Y - .05]], 2, shade(p.skin, .08)); }
  if (m === 'Eye scar') { line([[-X - .04, eye.y + eye.H + .17], [-X + .01, eye.y + eye.H + .01]], 6, shade(p.skin, -.24, .12, -.03)); line([[-X + .03, Y - .01], [-X + .06, Y - .17]], 6, shade(p.skin, -.24, .12, -.03)); }
  if (m === 'War paint') for (const s of [1, -1]) { line([[s * .20, Y - .06], [s * .50, Y - .025]], 11, mc); line([[s * .24, Y - .13], [s * .47, Y - .10]], 9, mc); }
  if (m === 'Whisker marks') for (const s of [1, -1]) for (const k of [0, 1, 2]) line([[s * .30, Y - .07 - k * .05], [s * (.48 - k * .02), Y - .05 - k * .065]], 4, shade(p.skin, -.3, .1, -.02));
  if (m === 'Beauty mark') { const [x, y] = at(X + .02, Y - .10); g.fillStyle = '#3a2323'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
  if (m === 'Plaster') { line([[-.26, Y - .12], [-.46, Y - .07]], 24, '#f4dcb8'); line([[-.33, Y - .102], [-.39, Y - .088]], 20, '#e2bd8c'); }
  if (m === 'Runes') for (const s of [1, -1]) { line([[s * (X + .10), Y - .04], [s * (X + .03), Y - .13], [s * (X + .10), Y - .22]], 5, mc); const [x, y] = at(s * (X - .05), Y - .12); g.fillStyle = mc; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); if (s > 0) { line([[0, eye.y + .50], [0, eye.y + .34]], 6, mc); line([[-.05, eye.y + .43], [0, eye.y + .37], [.05, eye.y + .43]], 5, mc); } }
  if (m === 'Eye bars') for (const s of [1, -1]) for (const k of [0, 1]) line([[s * (X - .06 + k * .11), Y - .035], [s * (X - .05 + k * .10), Y - .15 + k * .03]], 9, mc);
  if (m === 'Shard tattoo') { const poly = q => { g.fillStyle = mc; g.beginPath(); q.forEach(k => g.lineTo(...at(...k))); g.closePath(); g.fill(); }; poly([[.56, eye.y + .10], [.40, Y - .06], [.60, Y - .02]]); poly([[.60, Y - .06], [.33, Y - .19], [.55, Y - .16]]); poly([[.54, Y - .20], [.30, Y - .33], [.46, Y - .29]]); }
  if (/Stubble|Short|Full|Long/.test(p.beard)) { const m = 'Stubble'; const c0 = shade(p.hair, -.05), my = S.surf(0, 6, [0, 0, 0])[1]; if (m === 'Stubble') { for (const [x, y, a, b2] of [[0, my - .20, 90, 34], [.26, my - .12, 46, 34], [-.26, my - .12, 46, 34], [.42, my + .03, 28, 40], [-.42, my + .03, 28, 40], [0, my + .055, 40, 9]]) { const [u, v] = at(x, y); soft(g, u, v, a, b2, shade(p.hair, -.1, -.2), .30); } } else { g.fillStyle = c0; g.beginPath(); for (const q of [[-.075, my - .10], [0, my - .085], [.075, my - .10], [.105, my - .17], [.05, my - .27], [0, my - .29], [-.05, my - .27], [-.105, my - .17]]) g.lineTo(...at(...q)); g.fill(); for (const s of [1, -1]) line([[s * .015, my + .058], [s * .09, my + .045], [s * .145, my - .01]], 9, c0); } }
  // clothing hides the lower ring, so the bust under it stays skin
  void warm; return c;
}

export function paintIris(p, right) {
  const [c, g] = cv(256), base = right && p.hetero ? p.eye2 : p.eye, dark = shade(base, -.24, .05, .02), light = shade(base, .20, .08, -.03), glow = p.eyeGlow || shade(base, .30, .1, -.06), st = p.irisStyle, ink = shade(base, -.42, -.05, .02);
  g.fillStyle = ink; g.fillRect(0, 0, 256, 256);
  const clip = r => { g.beginPath(); g.arc(128, 128, r, 0, 7); };
  if (st === 'Blank') { g.fillStyle = p.sclera || '#f3eff0'; g.fillRect(0, 0, 256, 256); g.lineWidth = 5; g.strokeStyle = '#a9a2ba'; g.globalAlpha = .55; clip(112); g.stroke(); g.globalAlpha = 1; return c; }
  if (st === 'Mist') { // no pupil: dark lid shadow melting into a pale lower half
    let q = g.createLinearGradient(0, 16, 0, 244); q.addColorStop(0, shade(base, -.34, 0, .02)); q.addColorStop(.34, shade(base, -.17)); q.addColorStop(.60, shade(base, .06)); q.addColorStop(1, shade(base, .30, -.05)); g.fillStyle = q; g.fillRect(0, 0, 256, 256);
    soft(g, 128, 120, 60, 54, shade(base, -.26), .55); g.fillStyle = shade(base, .36); g.globalAlpha = .75; g.beginPath(); g.moveTo(46, 176); g.quadraticCurveTo(128, 262, 210, 176); g.quadraticCurveTo(128, 220, 46, 176); g.fill(); g.globalAlpha = 1;
    g.lineWidth = 11; g.strokeStyle = ink; clip(118); g.stroke(); const h = p.highlights ?? 1; if (h > .05) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(90, 76, 27 * h, 22 * h, -.3, 0, 7); g.fill(); } return c;
  }
  let v = g.createLinearGradient(0, 14, 0, 242); v.addColorStop(0, ink); v.addColorStop(.32, dark); v.addColorStop(.62, base); v.addColorStop(1, light); g.fillStyle = v; clip(114); g.fill(); g.save(); clip(114); g.clip();
  soft(g, 128, 208, 84, 56, glow, st === 'Flat' ? 0 : .85);
  const spin = (n, fn) => { for (let i = 0; i < n; i++) { g.save(); g.translate(128, 128); g.rotate(i / n * Math.PI * 2); fn(i); g.restore(); } };
  if (st === 'Piercing') { const q = g.createRadialGradient(128, 128, 30, 128, 128, 116); q.addColorStop(0, light); q.addColorStop(.55, base); q.addColorStop(.86, dark); q.addColorStop(1, ink); g.fillStyle = q; g.fillRect(0, 0, 256, 256); g.fillStyle = ink; g.globalAlpha = .55; g.fillRect(0, 0, 256, 74); g.globalAlpha = 1; spin(18, i => { g.globalAlpha = .5; g.fillStyle = i % 2 ? glow : dark; g.beginPath(); g.moveTo(-2.5, 34); g.lineTo(2.5, 34); g.lineTo(0, 88 + i % 3 * 8); g.fill(); g.globalAlpha = 1; }); }
  if (st === 'Jewel') { const q = g.createLinearGradient(0, 20, 0, 240); q.addColorStop(0, ink); q.addColorStop(.38, dark); q.addColorStop(.62, base); q.addColorStop(1, shade(light, .08)); g.fillStyle = q; g.fillRect(0, 0, 256, 256); g.fillStyle = shade(light, .14); g.globalAlpha = .9; g.beginPath(); g.moveTo(44, 170); g.quadraticCurveTo(128, 262, 212, 170); g.quadraticCurveTo(128, 214, 44, 170); g.fill(); g.globalAlpha = 1; }
  if (st === 'Classic' || st === 'Slit' || st === 'Star') { g.globalAlpha = .35; spin(26, i => { g.fillStyle = i % 2 ? light : dark; g.beginPath(); g.moveTo(-3, 50); g.lineTo(3, 50); g.lineTo(0, 100 - i % 3 * 10); g.fill(); }); g.globalAlpha = 1; }
  if (st === 'Gem') spin(8, i => { g.globalAlpha = .4; g.fillStyle = i % 2 ? light : dark; g.beginPath(); g.moveTo(0, 30); g.lineTo(44, 112); g.lineTo(-44, 112); g.fill(); g.globalAlpha = 1; });
  if (st === 'Ringed') for (const r of [100, 78, 58]) { g.strokeStyle = r === 78 ? light : dark; g.globalAlpha = .7; g.lineWidth = 7; clip(r); g.stroke(); g.globalAlpha = 1; }
  if (st === 'Galaxy') { soft(g, 90, 160, 70, 46, shade(base, .1, .2, .14), .8); soft(g, 170, 110, 60, 50, shade(base, 0, .2, -.14), .8); for (let i = 0; i < 40; i++) { g.fillStyle = '#fff'; g.globalAlpha = .4 + (i % 5) * .12; g.beginPath(); g.arc(128 + Math.cos(i * 2.4) * (20 + i * 2.2), 128 + Math.sin(i * 2.4) * (20 + i * 2.2), 1.4 + i % 3, 0, 7); g.fill(); } g.globalAlpha = 1; }
  g.restore();
  g.fillStyle = ink; const star = (n, R, r) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI - Math.PI / 2, k = i % 2 ? r : R; g.lineTo(128 + Math.cos(a) * k, 128 + Math.sin(a) * k); } g.closePath(); g.fill(); };
  if (st === 'Slit') { g.beginPath(); g.ellipse(128, 128, 13, 72, 0, 0, 7); g.fill(); } else if (st === 'Star') { g.fillStyle = shade(base, .36, .1); star(4, 66, 17); } else if (st === 'Flower') { spin(6, () => { g.fillStyle = ink; g.beginPath(); g.ellipse(0, 34, 15, 26, 0, 0, 7); g.fill(); }); g.fillStyle = glow; g.beginPath(); g.arc(128, 128, 13, 0, 7); g.fill(); } else if (st === 'Hollow') { g.lineWidth = 9; g.strokeStyle = ink; clip(38); g.stroke(); } else { const pk = st === 'Piercing' ? .70 : 1; g.beginPath(); g.ellipse(128, 126, 36 * pk, 44 * pk, 0, 0, 7); g.fill(); }
  g.lineWidth = 12; g.strokeStyle = ink; clip(118); g.stroke();
  const h = p.highlights ?? 1; if (h > .05) { const s = right ? -1 : 1; void s; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(88, 74, 25 * h, 31 * h, .35, 0, 7); g.fill(); g.beginPath(); g.ellipse(172, 178, 12 * h, 15 * h, .35, 0, 7); g.fill(); g.globalAlpha = .75; g.beginPath(); g.arc(70, 122, 7 * h, 0, 7); g.fill(); g.globalAlpha = 1; }
  return c;
}
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Ear drawn the anime way: dark bowl, one ink for the rim, one for the inner fold. */
export function paintEar(p, tint, ln) {
  const [c, g] = cv(256), sh = mul(p.skin, tint, 1), dk = mix(sh, ln, .22), P = (th, r) => [128 + Math.cos(th) * r * 120, 128 - Math.sin(th) * r * 120], line = (q, w) => { g.lineWidth = w; g.strokeStyle = ln; g.lineCap = g.lineJoin = 'round'; g.beginPath(); q.forEach(k => g.lineTo(...P(...k))); g.stroke(); };
  g.fillStyle = p.skin; g.fillRect(0, 0, 256, 256);
  const arc = (a, b, r, n = 24, r2 = r) => [...Array(n + 1).keys()].map(i => [lerp(a, b, i / n), lerp(r, r2, i / n)]);
  g.fillStyle = sh; g.beginPath(); [...arc(2.5, -1.15, .80), ...arc(-1.15, -2.7, .55), ...arc(-2.7, -3.6, .60)].forEach(k => g.lineTo(...P(...k))); g.fill();
  g.fillStyle = p.skin; g.beginPath(); [...arc(1.35, -1.2, .66), ...arc(-1.2, 1.35, .46)].forEach(k => g.lineTo(...P(...k))); g.fill();
  g.fillStyle = dk; g.beginPath(); [...arc(1.2, -1.3, .42), ...arc(-1.3, -2.6, .40), ...arc(-2.8, -4.4, .30)].forEach(k => g.lineTo(...P(...k))); g.fill();
  line(arc(2.75, -.95, .80), 5); line(arc(1.25, -1.35, .46, 24, .42), 4); return c;
}
export function paintTeeth(p) { const [c, g] = cv(256, 32); g.fillStyle = '#fffaf6'; g.fillRect(0, 0, 256, 32); const k = p.teethLines ?? 0; if (k > .03) { g.globalAlpha = k; g.fillStyle = '#b59a9a'; for (const x of [28, 56, 82, 106, 128, 150, 174, 200, 228]) g.fillRect(x - 1.5, 0, 3, 32); } return c; }
export function paintWhite(p) { const [c, g] = cv(64), w = p.sclera || (p.cel ? '#f3eff0' : '#ffffff'), v = g.createLinearGradient(0, 0, 0, 64); v.addColorStop(0, mix(w, '#7d83b5', .62)); v.addColorStop(.34, mix(w, '#8f96c4', .42)); v.addColorStop(.44, w); v.addColorStop(1, w); g.fillStyle = v; g.fillRect(0, 0, 64, 64); return c; }
/** x = root to tip (left half main, right half streaks), y = height on the head, where the shine band sits. */
export function paintHair(p) {
  const [c, g] = cv(256, 512); [[0, p.hair, p.tip], [128, p.streakColor || p.tip, p.streakColor || p.tip]].forEach(([x, a, b]) => {
    const v = g.createLinearGradient(x, 0, x + 120, 0), k = p.tipAmount ?? .5; v.addColorStop(0, shade(a, -.05)); v.addColorStop(.25, a); v.addColorStop(clamp(1 - k * .7, .3, .95), a); v.addColorStop(1, mix(a, b, Math.min(1, k * 1.8))); g.fillStyle = v; g.fillRect(x, 0, 128, 512);
    const s = p.shine ?? .6; if (s > .03 && !p.cel) { const hi = mix(a, shade(a, .34, .05, -.03), Math.min(1, s * 1.3)); g.fillStyle = hi; g.globalAlpha = Math.min(1, s * 1.25); g.fillRect(x, 512 * (1 - (p.cel ? .832 : .842)), 128, p.cel ? 8 : 15); g.globalAlpha = 1; }
  }); return c;
}
export function paintFx() {
  const [c, g] = cv(1024, 512), at = (k, fn) => { g.save(); g.translate(k % 4 * 256 + 128, Math.floor(k / 4) * 256 + 128); fn(); g.restore(); };
  at(0, () => { soft(g, 0, 0, 122, 118, '#f2545f', .75); g.strokeStyle = '#d9333f'; g.lineWidth = 9; g.lineCap = 'round'; for (const x of [-52, -8, 36]) { g.beginPath(); g.moveTo(x + 14, -38); g.lineTo(x - 10, 38); g.stroke(); } });
  at(1, () => { const v = g.createLinearGradient(0, -120, 0, 120); v.addColorStop(0, '#bfe9ffcc'); v.addColorStop(.8, '#8fd4ffee'); v.addColorStop(1, '#ffffff'); g.fillStyle = v; for (const [x, w, h] of [[-48, 24, 96], [44, 28, 118]]) { g.beginPath(); g.moveTo(x - w * .5, -122); g.lineTo(x + w * .5, -122); g.quadraticCurveTo(x + w * .6, h * .4, x + w, h - w); g.arc(x, h - w, w, 0, Math.PI); g.quadraticCurveTo(x - w * .6, h * .4, x - w * .5, -122); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - w * .4, h - w * 1.1, 5, 10, .3, 0, 7); g.fill(); g.fillStyle = v; } });
  at(2, () => { g.fillStyle = '#8fd8ff'; g.strokeStyle = '#2a78b8'; g.lineWidth = 11; g.beginPath(); g.moveTo(0, -104); g.bezierCurveTo(24, -40, 66, -4, 66, 42); g.arc(0, 42, 66, 0, Math.PI); g.bezierCurveTo(-66, -4, -24, -40, 0, -104); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-28, 46, 11, 25, .3, 0, 7); g.fill(); });
  at(3, () => { g.strokeStyle = '#e0242f'; g.lineWidth = 25; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2 + .2); g.beginPath(); g.moveTo(24, -96); g.quadraticCurveTo(26, -26, 96, -24); g.stroke(); g.restore(); } });
  const full = (k, a, b, fn) => at(k, () => { g.fillStyle = a; g.beginPath(); g.arc(0, 0, 127, 0, 7); g.fill(); g.fillStyle = b; fn(); });
  full(4, '#ffd9e4', '#f02d62', () => { g.beginPath(); g.moveTo(0, 100); g.bezierCurveTo(-150, 0, -92, -112, 0, -46); g.bezierCurveTo(92, -112, 150, 0, 0, 100); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-46, -32, 14, 21, .5, 0, 7); g.fill(); });
  full(5, '#3a2a10', '#ffd23c', () => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 5 * Math.PI - Math.PI / 2, r = i % 2 ? 48 : 112; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-24, -24, 14, 0, 7); g.fill(); });
  full(6, '#ffffff', '#fff', () => { g.strokeStyle = '#2b2531'; g.lineWidth = 17; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 90; i++) { const a = i * .21, r = 6 + i * 1.15; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); });
  at(7, () => { const v = g.createLinearGradient(0, -128, 0, 128); v.addColorStop(0, '#3a3f78e0'); v.addColorStop(.55, '#4a5090a0'); v.addColorStop(1, '#5a60a000'); g.fillStyle = v; g.fillRect(-126, -126, 252, 252); g.strokeStyle = '#23264fcc'; g.lineWidth = 4; for (let x = -112; x < 120; x += 17) { g.beginPath(); g.moveTo(x, -124); g.lineTo(x, 10 + (x * 7 % 40)); g.stroke(); } });
  return c;
}
export const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

let ramp; const linearRamp = () => { if (!ramp) { const d = new Uint8Array(1024); for (let i = 0; i < 256; i++) d.set([i, i, i, 255], i * 4); ramp = new THREE.DataTexture(d, 256, 1); ramp.needsUpdate = true; } return ramp; };
export const look = { view: { value: 0 }, edge: { value: .5 }, soft: { value: .025 }, line: { value: .0075 }, depth: { value: 1 }, rimC: { value: new THREE.Color('#ffffff') }, rimK: { value: 0 }, rimSide: { value: -1 }, grade: { value: new THREE.Color('#ffffff') }, fill: { value: new THREE.Color('#5a6a90') } };

/** Two-tone cel material. tint multiplies the colour on the shaded side. */
export function toon({ shine = 0, jaw = 0, jawLine = null, strands = 0, rimMax = 1, color = '#ffffff', map = null, tint = '#c79ab0', rim = .18, two = false, flat = 0, bias = 0, rimAt = .50 }) {
  const m = new THREE.MeshToonMaterial({ color, map, gradientMap: linearRamp(), side: two ? THREE.DoubleSide : THREE.FrontSide }), T = { value: new THREE.Color(tint) };
  m.userData.tint = T; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTint: T, uEdge: look.edge, uSoft: look.soft, uDepth: look.depth, uRimC: look.rimC, uRimK: look.rimK, uRimSide: look.rimSide, uGrade: look.grade }); if (jaw) s.uniforms.uJaw = { value: jawLine || Array(41).fill(8) };
    if (strands) s.uniforms.uShine = { value: shine };
    if (strands) s.vertexShader = 'attribute vec3 aStrand; varying vec3 vS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vS = aStrand;');
    s.fragmentShader = (jaw ? 'uniform float uJaw[41];\n' : '') + (strands ? 'varying vec3 vS; uniform float uShine;\n' : '') + 'uniform vec3 uTint; uniform vec3 uRimC, uGrade; uniform float uEdge,uSoft,uDepth,uRimK,uRimSide;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 dc = diffuseColor.rgb; ${strands ? `if (vS.z < 5.0) { float ax = abs(vS.x); float gl = min(abs(vS.x + .36), abs(vS.x - .42)), gw = .055 * smoothstep(.12, .35, vS.y) * (1.0 - smoothstep(.62 + vS.z * .25, .90 + vS.z * .1, vS.y)); // ink in the two grooves
        float g1 = (1.0 - smoothstep(gw * .5, max(gw, .001), gl)) * step(.004, gw); dc *= 1.0 - g1 * .46;
        float hx = abs(vS.x - .06 - vS.z * .25), hw = .10 * (1.0 - abs(vS.y - .34 - vS.z * .10) * 7.5); if (hw > .0 && hx < hw) dc = mix(dc, dc * 2.1 + dc / (max(max(dc.r, dc.g), dc.b) + .02) * .035, ${(.95).toFixed(2)} * uShine); }` : ''} float li = dot(reflectedLight.directDiffuse, vec3(1.0)) / max(dot(dc, vec3(1.0)), 1e-4);
      float lit = max(smoothstep(uEdge - uSoft, uEdge + uSoft, li + ${bias.toFixed(3)}), ${flat.toFixed(2)});
      ${jaw ? `{ float ph = abs(vMapUv.x - .5) * 6.28318, rt = (1.0 - vMapUv.y) * 14.0;
        float ji = min(ph / 1.6, 1.0) * 40.0; int j0 = int(min(floor(ji), 39.0)); float a = mix(uJaw[j0], uJaw[j0 + 1], ji - float(j0)) + .08;
        float b1 = 10.35 - .95 * ph, b2 = 8.95 - 3.4 * (ph - 1.40), hb = clamp(.5 + .5 * (b2 - b1) / .5, 0.0, 1.0), b = mix(b2, b1, hb) - .5 * hb * (1.0 - hb);
        b = mix(b, a - .1, smoothstep(1.45, 1.98, ph)); float w = fwidth(rt) + .012; lit = mix(1.0, lit, smoothstep(a - w, a + w, rt)); lit *= 1.0 - smoothstep(a - w, a + w, rt) * (1.0 - smoothstep(b - w, b + w, rt)) * 1.0; lit = max(lit, 0.0);
        ${jaw > 1 ? 'lit *= max(smoothstep(-w, w, rt - 2.75 - .11 * cos(ph * 9.0)), step(1.34, ph));' : ''} }` : ''}
      float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 4.0) * ${rim.toFixed(2)};
      outgoingLight = mix(dc * mix(vec3(1.0), uTint, uDepth), dc, lit) + dc * fr * (0.4 + 0.6 * lit);
      ${flat < 1 ? `outgoingLight *= uGrade; float nv = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0); outgoingLight = mix(outgoingLight, uRimC, uRimK * ${rimMax.toFixed(2)} * smoothstep(${rimAt.toFixed(2)}, ${(rimAt + .05).toFixed(2)}, nv) * smoothstep(.15, .4, normal.x * uRimSide));` : 'outgoingLight *= mix(vec3(1.0), uGrade, .35);'}
      #include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'toon' + rim + flat + bias + rimAt + rimMax + strands + jaw; return m;
}
/** Inked outline: the same mesh, slightly inflated, seen from inside. */
export function ink(color, taper, weight = 1) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide }); m.onBeforeCompile = s => { s.uniforms.uLine = look.line; s.uniforms.uView = look.view; s.vertexShader = (taper > 1 ? 'attribute vec3 aInk;\n' : '') + (taper === 3 ? 'uniform float uView; attribute float aUnder;\n' : '') + 'uniform float uLine;\n' + s.vertexShader.replace('#include <morphtarget_vertex>', '#include <morphtarget_vertex>\n transformed += ' + (taper === 3 ? 'mix(normal, aInk, uView) * (1.0 - 1.04 * aUnder)' : taper === 2 ? 'aInk' : 'normal') + ' * uLine * ' + weight.toFixed(2) + (taper && taper < 3 ? ' * (1.0 - .92 * smoothstep(.30, .47, mod(uv.x, .5)))' : '') + ';'); }; m.customProgramCacheKey = () => 'ink' + (taper || 0) + weight; return m;
}
/** Pulls a flat colour toward the camera, so brows and lashes ghost through the fringe. */
export function through(color, opacity) {
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vec4 pull = mvPosition; pull.xyz *= 1.0 - 0.32 / length(pull.xyz); vec4 pp = projectionMatrix * pull; gl_Position.z = pp.z / pp.w * gl_Position.w;'); }; m.customProgramCacheKey = () => 'through'; return m;
}
