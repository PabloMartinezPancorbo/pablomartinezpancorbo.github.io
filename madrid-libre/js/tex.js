// Procedural PBR textures, drawn once at load. Walls and roofs share one texture array (one draw call per city block).
import * as T from 'three';
export const rng = s => () => ((s = Math.imul(s ^ (s >>> 15), 1 | s), s ^= s + Math.imul(s ^ (s >>> 7), 61 | s)), ((s ^ (s >>> 14)) >>> 0) / 4294967296);
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c };
export function noiseTile(n, cells, seed) { // tileable value noise, Float32 0..1
  const r = rng(seed), g = new Float32Array(cells * cells).map(() => r()), o = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const fx = x / n * cells, fy = y / n * cells, i = fx | 0, j = fy | 0; let u = fx - i, v = fy - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const a = g[j * cells + i], b = g[j * cells + (i + 1) % cells], c = g[(j + 1) % cells * cells + i], d = g[(j + 1) % cells * cells + (i + 1) % cells];
    o[y * n + x] = (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  } return o;
}
export function fbm(n, base, seed, oct = 4) { const o = new Float32Array(n * n); let a = .5, s = 0; for (let k = 0; k < oct && base * 2 ** k <= n; k++) { const t = noiseTile(n, base * 2 ** k, seed + k * 17); for (let i = 0; i < o.length; i++) o[i] += t[i] * a; s += a; a *= .5 } for (let i = 0; i < o.length; i++) o[i] /= s; return o }

// A layer has three canvases: colour (alpha = lit-window mask), height (grey), and surface (R = roughness, G = metal)
function layer(N) {
  const c = cv(N), h = cv(N), s = cv(N), L = { N, c: c.getContext('2d'), h: h.getContext('2d'), s: s.getContext('2d'), win: [] };
  L.rect = (x, y, w, hh, col, ht, ro, me = 0) => { // unit coords 0..1, y down
    const q = [x * N, y * N, w * N, hh * N];
    if (col) { L.c.fillStyle = col; L.c.fillRect(...q) }
    if (ht != null) { L.h.fillStyle = `rgb(${ht},${ht},${ht})`; L.h.fillRect(...q) }
    if (ro != null) { L.s.fillStyle = `rgb(${ro * 255 | 0},${me * 255 | 0},0)`; L.s.fillRect(...q) }
  }; return L;
}
const G = n => n < .5 ? '#19232b' : n < .75 ? '#222d33' : '#2c2a26';
function glass(L, x, y, w, h, r, curtain = .5) {
  L.rect(x, y, w, h, G(r()), 60, .06, .85); L.win.push([x, y, w, h]);
  if (r() < curtain) { const a = r() * .5 + .25; L.rect(x, y, w, h * a, 'rgba(196,188,170,.55)', null, .5, .1) }
  else if (r() < .4) { L.rect(x, y, w * .3, h, 'rgba(214,208,196,.4)'); L.rect(x + w * .72, y, w * .28, h, 'rgba(214,208,196,.4)') }
}
function finish(L, seed, grain, out, idx, S) {
  const N = L.N, f = fbm(N, 8, seed, 5), g = fbm(N, 64, seed + 3, 3), C = L.c.getImageData(0, 0, N, N).data, H = L.h.getImageData(0, 0, N, N).data, R = L.s.getImageData(0, 0, N, N).data;
  const ht = new Float32Array(N * N); for (let i = 0; i < N * N; i++) { const gl = R[i * 4 + 1] > 150 ? 0 : 1; ht[i] = H[i * 4] / 255 * L.depth + (g[i] - .5) * grain * gl + (gl ? 0 : (f[i] - .5) * .004) }
  const o = idx * N * N * 4, m = (v, n) => (v + n) % n;
  const mask = new Uint8Array(N * N); for (const [x, y, w, h] of L.win) for (let j = y * N | 0; j < (y + h) * N && j < N; j++) mask.fill(255, j * N + (x * N | 0), j * N + Math.min(N, (x + w) * N | 0));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, k = o + ((N - 1 - y) * N + x) * 4, gl = R[i * 4 + 1] > 150, d = gl ? 1 : .84 + f[i] * .22 + (g[i] - .5) * .12;
    out.col[k] = Math.min(255, C[i * 4] * d); out.col[k + 1] = Math.min(255, C[i * 4 + 1] * d); out.col[k + 2] = Math.min(255, C[i * 4 + 2] * d); out.col[k + 3] = mask[i];
    const dx = (ht[y * N + m(x + 1, N)] - ht[y * N + m(x - 1, N)]) * S * N / 1024, dy = (ht[m(y + 1, N) * N + x] - ht[m(y - 1, N) * N + x]) * S * N / 1024, l = 1 / Math.hypot(dx, dy, 1);
    out.nrm[k] = (-dx * l * .5 + .5) * 255; out.nrm[k + 1] = (dy * l * .5 + .5) * 255; out.nrm[k + 2] = Math.min(255, R[i * 4] + (gl ? 0 : (f[i] - .5) * 40)); out.nrm[k + 3] = R[i * 4 + 1];
  }
}
// Facades: 4 bays x 4 floors each
const FACADE = [
  (L, r) => { // 0 castizo stucco: tall french windows, painted surrounds, louvred shutters
    L.rect(0, 0, 1, 1, '#e6dfd2', 128, .9);
    for (let j = 0; j < 4; j++) { L.rect(0, j / 4 + .236, 1, .014, '#d9d2c4', 165, .85); for (let i = 0; i < 4; i++) {
      const x = i / 4 + .07, y = j / 4 + .035, w = .11, h = .197; L.rect(x - .017, y - .02, w + .034, h + .022, '#f3eee4', 158, .8); L.rect(x - .024, y - .03, w + .048, .014, '#eee8dc', 185, .8);
      glass(L, x, y, w, h, r, .6); for (const q of [0, .5, .94]) L.rect(x + w * q, y, w * .06, h, '#e9e4d8', 95, .5); L.rect(x, y + h * .26, w, .006, '#e9e4d8', 95, .5); L.rect(x, y + h * .7, w, h * .3, '#ded8cb', 90, .6);
      if (r() < .45) { const c = r() < .5 ? '#5b4a38' : '#4c5a4a'; for (const s of [x - .052, x + w + .004]) { L.rect(s, y, .048, h, c, 150, .7); for (let k = 0; k < 16; k++) L.rect(s + .006, y + .006 + k * h / 16, .036, .004, 'rgba(0,0,0,.35)', 125) } }
    } } },
  (L, r) => { // 1 Gran Via limestone: rustication, pilasters, paired windows
    L.rect(0, 0, 1, 1, '#ddd4c3', 128, .85);
    for (let k = 0; k < 32; k++) { L.rect(0, k / 32, 1, .0022, '#b9af9c', 95, .9); for (let i = 0; i < 12; i++) L.rect((i + (k % 2) * .5) / 12, k / 32, .0018, 1 / 32, '#c2b8a6', 100) }
    for (let i = 0; i < 4; i++) { L.rect(i / 4 - .017, 0, .034, 1, '#e4dccc', 190, .8); L.rect(i / 4 - .009, 0, .018, 1, '#d6ccba', 175, .8) }
    L.rect(.983, 0, .017, 1, '#e4dccc', 190, .8);
    for (let j = 0; j < 4; j++) { L.rect(0, j / 4 + .228, 1, .022, '#e6decf', 200, .8); L.rect(0, j / 4 + .222, 1, .006, '#a89e8c', 110, .9); for (let i = 0; i < 4; i++) {
      const y = j / 4 + .04; L.rect(i / 4 + .035, y - .018, .18, .19, '#ece5d7', 165, .8); L.rect(i / 4 + .035, y - .026, .18, .012, '#ece5d7', 205, .8);
      for (const x of [i / 4 + .046, i / 4 + .13]) { glass(L, x, y, .074, .165, r, .5); L.rect(x + .034, y, .006, .165, '#4a4035', 90, .5); L.rect(x, y + .05, .074, .005, '#4a4035', 90, .5) }
      L.rect(i / 4 + .046, y + .173, .158, .02, '#cfc5b3', 145, .85);
    } } },
  (L, r) => { // 2 postwar brick: roller shutters, sills
    L.rect(0, 0, 1, 1, '#b9826a', 120, .92); const b = 88, N = L.N;
    for (let j = 0; j < b; j++) { L.rect(0, j / b, 1, 1 / b / 5, '#c2ab98', 88, .95); for (let i = 0; i < 26; i++) { const v = r(); L.rect((i + (j % 2) / 2) / 26, j / b + .003, 1 / 26 - .003, 1 / b - .003, `rgba(${v < .5 ? '70,25,15' : '235,180,150'},${Math.abs(v - .5) * .45})`, 118 + v * 24); } }
    for (let j = 0; j < 4; j++) { L.rect(0, j / 4 + .232, 1, .018, '#cfc3b2', 150, .85); for (let i = 0; i < 4; i++) {
      const x = i / 4 + .045, y = j / 4 + .055, w = .16, h = .135; L.rect(x - .008, y - .01, w + .016, h + .02, '#ded6c8', 140, .8); glass(L, x, y, w, h, r, .35);
      const s = r() < .7 ? r() * .75 : 0; if (s) { L.rect(x, y, w, h * s, '#d8d2c4', 100, .6); for (let k = 0; k < s * 14; k++) L.rect(x, y + k * h / 14, w, .002, 'rgba(60,50,40,.4)', 85) }
      L.rect(x + w / 2 - .003, y + h * s, .006, h * (1 - s), '#cfccc4', 110, .4, .4); L.rect(x - .012, y + h, w + .024, .011, '#d3cabb', 190, .8);
    } } },
  (L, r) => { // 3 curtain wall
    L.rect(0, 0, 1, 1, '#23303a', 100, .1, .85);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const v = r(); L.rect(i / 8, j / 4, .125, .185, v < .3 ? '#2b3b47' : v < .6 ? '#1f2b34' : '#31414c', 100, .05 + v * .05, .9); L.win.push([i / 8 + .006, j / 4, .112, .185]); if (r() < .3) L.rect(i / 8, j / 4, .125, .185 * r(), 'rgba(205,205,200,.3)', null, .4, .2); L.rect(i / 8, j / 4 + .185, .125, .065, '#3b4750', 108, .3, .7) }
    for (let i = 0; i < 9; i++) L.rect(i / 8 - .004, 0, .008, 1, '#a9adae', 190, .35, .8); for (let j = 0; j < 4; j++) for (const y of [.183, .246]) L.rect(0, j / 4 + y, 1, .006, '#a9adae', 180, .35, .8) },
  (L, r) => { // 4 modern residential: pale panels, long terraces with glass
    L.rect(0, 0, 1, 1, '#d9d4ca', 128, .8);
    for (let j = 0; j < 4; j++) { L.rect(0, j / 4 + .236, 1, .014, '#efece5', 200, .7); L.rect(0, j / 4 + .23, 1, .005, '#8f8a80', 90); for (let i = 0; i < 4; i++) { const wide = i % 2; const x = i / 4 + (wide ? .02 : .06), w = wide ? .21 : .12, y = j / 4 + (wide ? .03 : .05), h = wide ? .2 : .14; L.rect(x - .006, y - .006, w + .012, h + .012, '#6d6a64', 90, .5, .3); glass(L, x, y, w, h, r, .4); for (let k = 1; k < (wide ? 3 : 2); k++) L.rect(x + w * k / (wide ? 3 : 2) - .003, y, .006, h, '#55534f', 105, .4, .5); if (wide) L.rect(x, y + h * .62, w, .006, '#c9c9c6', 170, .3, .8) } } },
  (L, r) => { // 5 monumental granite & Colmenar limestone, giant order
    L.rect(0, 0, 1, 1, '#e2dccf', 125, .85); for (let k = 0; k < 24; k++) L.rect(0, k / 24, 1, .002, '#c4bcab', 100, .9);
    for (let i = 0; i < 4; i++) { L.rect(i / 4 - .022, 0, .044, 1, '#ebe6da', 215, .75); for (let k = 0; k < 3; k++) L.rect(i / 4 - .014 + k * .011, 0, .004, 1, '#d2cabb', 180) } L.rect(.978, 0, .022, 1, '#ebe6da', 215, .75);
    for (let j = 0; j < 4; j++) { L.rect(0, j / 4 + .235, 1, .015, '#eee9de', 205, .75); for (let i = 0; i < 4; i++) { const x = i / 4 + .075, y = j / 4 + .05, w = .1, h = .155; L.rect(x - .02, y - .014, w + .04, h + .024, '#f1ece2', 175, .75); L.rect(x - .03, y - .03, w + .06, .018, '#f1ece2', 215, .75); glass(L, x, y, w, h, r, .3); L.rect(x + w / 2 - .003, y, .006, h, '#5a4c3c', 95, .5); for (const q of [.33, .66]) L.rect(x, y + h * q, w, .004, '#5a4c3c', 95, .5) } } },
];
const SHOP = [['#5b1f1d', 'HELADERÍA', '#e9d7a6'], ['#23402f', 'FARMACIA', '#dff5e4'], ['#1e2a44', 'LIBRERÍA', '#e6e2d5'], ['#6b4a26', 'PANADERÍA', '#f5e6c8'], ['#1b1b1d', 'CAFETERÍA', '#f0ede6'], ['#7c2a20', 'CHURRERÍA', '#fbe9b7'], ['#2a3b3c', 'ULTRAMARINOS', '#e9e1c9'], ['#3b2946', 'MERCERÍA', '#eadff0'], ['#77601f', 'JOYERÍA', '#fff3cf'], ['#273a55', 'ZAPATERÍA', '#e6edf5'], ['#4a1530', 'FLORISTERÍA', '#ffe3ee'], ['#20362a', 'FRUTERÍA', '#e6f2cf']];
const shops = k => (L, r) => { // 6-8 street level: 4 units of 4 m, one storey tall in v
  const st = ['#cfc6b6', '#b8b2a8', '#ded6c6'][k]; L.rect(0, 0, 1, 1, st, 128, .8);
  for (let q = 0; q < 8; q++) L.rect(0, q / 8, 1, .005, 'rgba(80,70,60,.5)', 98);
  L.rect(0, 0, 1, .06, '#e3dccd', 205, .8); L.rect(0, .06, 1, .012, 'rgba(60,50,40,.6)', 90); L.rect(0, .9, 1, .1, '#8d8983', 150, .75);
  for (let i = 0; i < 4; i++) {
    const x = i / 4 + .022, w = .206, door = (i + k) % 4 === 3;
    if (door) { L.rect(x + .03, .14, .146, .86, '#e8e1d2', 165, .8); L.rect(x + .048, .19, .11, .81, k == 1 ? '#3a2417' : '#2c3a30', 70, .45); for (let p = 0; p < 2; p++) for (let q = 0; q < 3; q++) L.rect(x + .055 + p * .052, .32 + q * .22, .042, .18, 'rgba(255,255,255,.07)', 92, .4); glass(L, x + .054, .205, .098, .09, r, 0); L.rect(x + .1, .19, .005, .81, '#0c0c0c', 50); L.rect(x + .094, .62, .004, .06, '#caa44c', 110, .25, .9); continue }
    const [bg, name, fg] = SHOP[(k * 4 + i) % 12]; L.rect(x, .1, w, .9, bg, 150, .5); L.rect(x + .01, .29, w - .02, .6, G(r()), 60, .05, .85); L.win.push([x + .012, .3, w - .024, .57]);
    const g = L.c.createLinearGradient(0, .3 * L.N, 0, .88 * L.N); g.addColorStop(0, 'rgba(255,214,150,.32)'); g.addColorStop(1, 'rgba(90,60,40,.3)'); L.c.fillStyle = g; L.c.fillRect((x + .012) * L.N, .3 * L.N, (w - .024) * L.N, .57 * L.N);
    for (let q = 0; q < 9; q++) L.rect(x + .02 + q * .0195, .66 + r() * .12, .012, .16, `hsla(${r() * 360},45%,${35 + r() * 35}%,.6)`);
    for (const q of [0, .36, .66, .985]) L.rect(x + .01 + (w - .02) * q, .29, .005, .6, bg, 135, .4); L.rect(x + .01, .41, w - .02, .008, bg, 135, .4); L.rect(x, .885, w, .115, bg, 150, .5);
    L.c.fillStyle = fg; L.c.font = `600 ${L.N * .062}px Georgia,serif`; L.c.textAlign = 'center'; L.c.textBaseline = 'middle'; L.c.save(); L.c.translate((x + w / 2) * L.N, .195 * L.N); const tw = L.c.measureText(name).width, mx = (w - .03) * L.N; L.c.scale(Math.min(.62, mx / tw), 1.35); L.c.fillText(name, 0, 0); L.c.restore();
  } };
const ROOF = [
  (L, r) => { L.rect(0, 0, 1, 1, '#e2dacb', 128, .92); for (let i = 0; i < 40; i++) L.rect(r(), r() * .5, .004 + r() * .01, r() * .5, 'rgba(90,80,65,.07)') }, // 9 plain render
  (L, r) => { const n = 26; L.rect(0, 0, 1, 1, '#a8755a', 128, .9); for (let j = 0; j < 16; j++) for (let i = 0; i < n; i++) { const v = r(); for (let q = 0; q < 6; q++) { const h = 60 + 170 * Math.sin((q + .5) / 6 * Math.PI) - j % 1; L.rect((i + q / 6) / n, j / 16, 1 / n / 6 + .001, 1 / 16, `hsl(${15 + v * 10},${26 + v * 14}%,${38 + v * 16 + (q > 1 && q < 5 ? 7 : -9)}%)`, h, .9) } L.rect(i / n, j / 16, 1 / n, .008, 'rgba(40,15,5,.5)', 50) } }, // 10 clay tile
  (L, r) => { L.rect(0, 0, 1, 1, '#a89f92', 128, .95); for (let i = 0; i < 5; i++) L.rect(i / 5, 0, .004, 1, '#857c70', 150); for (let i = 0; i < 60; i++) L.rect(r(), r(), r() * .1, r() * .1, `rgba(${r() < .5 ? '70,65,58' : '205,198,188'},.13)`) }, // 11 gravel
];
export const LAYERS = 12;
export async function buildArray(N, aniso, tick) {
  const col = new Uint8Array(N * N * 4 * LAYERS), nrm = new Uint8Array(N * N * 4 * LAYERS), all = [...FACADE, shops(0), shops(1), shops(2), ...ROOF];
  for (let i = 0; i < all.length; i++) { const L = layer(N); L.depth = i == 10 ? .9 : i == 3 ? .5 : 1; all[i](L, rng(i * 91 + 5)); finish(L, i * 31 + 7, [.06, .05, .1, 0, .03, .05, .04, .04, .04, .1, .1, .35][i], { col, nrm }, i, i > 8 ? 4 : 7); await tick(i / all.length) }
  const mk = (d, s) => { const t = new T.DataArrayTexture(d, N, N, LAYERS); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; if (s) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t };
  return { col: mk(col, 1), nrm: mk(nrm, 0) };
}
function tile(N, aniso, fn, S) { // fn(x,y,i)->[r,g,b,height,rough]
  const a = cv(N), b = cv(N), c = cv(N), A = a.getContext('2d'), B = b.getContext('2d'), Cx = c.getContext('2d'), ia = A.createImageData(N, N), ib = B.createImageData(N, N), ic = Cx.createImageData(N, N), h = new Float32Array(N * N), m = v => (v + N) % N;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, q = fn(x, y, i); ia.data.set([q[0], q[1], q[2], 255], i * 4); h[i] = q[3]; ic.data.set([255, q[4] * 255, 0, 255], i * 4) }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = (h[y * N + m(x + 1)] - h[y * N + m(x - 1)]) * S, dy = (h[m(y + 1) * N + x] - h[m(y - 1) * N + x]) * S, l = 1 / Math.hypot(dx, dy, 1); ib.data.set([(-dx * l * .5 + .5) * 255, (dy * l * .5 + .5) * 255, (l * .5 + .5) * 255, 255], (y * N + x) * 4) }
  A.putImageData(ia, 0, 0); B.putImageData(ib, 0, 0); Cx.putImageData(ic, 0, 0);
  const mk = (k, s) => { const t = new T.CanvasTexture(k); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = aniso; if (s) t.colorSpace = T.SRGBColorSpace; return t };
  return { map: mk(a, 1), normalMap: mk(b), roughnessMap: mk(c) };
}
export function ground(N, an) {
  const f = fbm(N, 4, 11, 6), g = fbm(N, 128, 23, 2), p = fbm(N, 16, 5, 4), r = rng(4);
  const slab = new Float32Array(4096).map(() => r());
  const crack = i => Math.abs(p[i] - .5) < .006 && f[i] > .55;
  return {
    road: tile(N, an, (x, y, i) => { const v = 46 + f[i] * 26 + (g[i] - .5) * 46, c = crack(i) ? .55 : 1; return [v * c, v * c, (v + 2) * c, g[i] * .8 - (crack(i) ? .5 : 0), .72 + f[i] * .2] }, 2.2),
    pave: tile(N, an, (x, y, i) => { const S = N / 8, row = y / S | 0, xx = (x + (row % 2) * S / 2) % N, cx = xx / S | 0, e = Math.min(xx % S, y % S, S - xx % S, S - y % S) < N / 340 + .6, q = slab[row * 8 + cx], v = 136 + q * 34 + (g[i] - .5) * 44 + (f[i] - .5) * 40, k = e ? .62 : 1; return [v * k, v * k * .975, v * k * .93, e ? 0 : .6 + q * .1 + g[i] * .12, .7 + q * .15] }, 1.6),
    grass: tile(N, an, (x, y, i) => { const v = f[i] * .7 + g[i] * .6; return [38 + v * 52, 58 + v * 62, 22 + v * 22, g[i] * 1.6, .95] }, 2),
    wall: tile(N, an, (x, y, i) => { const v = 205 + (f[i] - .5) * 46 + (g[i] - .5) * 26; const e = y % (N / 4) < 2 || (x + ((y / (N / 4) | 0) % 2) * N / 4) % (N / 2) < 2; return [v * (e ? .7 : 1), v * .965 * (e ? .7 : 1), v * .9 * (e ? .7 : 1), e ? 0 : .5 + g[i] * .3, .82] }, 1.4),
  };
}
export function leafTex() { const N = 512, c = cv(N), x = c.getContext('2d'), r = rng(9); for (let k = 0; k < 15; k++) { const a = r() * 6.28, d = Math.sqrt(r()) * 150, cx = N / 2 + Math.cos(a) * d, cy = N / 2 + Math.sin(a) * d; for (let i = 0; i < 95; i++) { const b = r() * 6.28, e = Math.sqrt(r()) * 82, l = 17 + i / 95 * 15 + r() * 9; x.save(); x.translate(cx + Math.cos(b) * e, cy + Math.sin(b) * e); x.rotate(r() * 6.28); x.scale(.72, .72); x.fillStyle = `hsl(${74 + r() * 26},${26 + r() * 16}%,${l}%)`; x.beginPath(); x.moveTo(0, -11); x.quadraticCurveTo(9, -4, 6, 6); x.lineTo(0, 12); x.lineTo(-6, 6); x.quadraticCurveTo(-9, -4, 0, -11); x.fill(); x.restore() } } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t }
export function railTex() { const c = cv(256, 128), x = c.getContext('2d'); x.strokeStyle = '#141414'; x.fillStyle = '#141414'; x.lineWidth = 5; for (let i = 0; i <= 16; i++) { x.fillRect(i * 16 - 2, 0, 4, 128) } x.fillRect(0, 0, 256, 11); x.fillRect(0, 117, 256, 11); for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(i * 32 + 16, 44, 11, 0, 7); x.stroke() } const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; return t }
export function glowTex() { const c = cv(128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c) }
