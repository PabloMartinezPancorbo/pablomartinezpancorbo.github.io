// surface.js: the smooth mathematical head every other part sits on.
// A head is 15 key rings (crown to shoulders). Each ring passes through a front, side and back point.
// surf(phi, t): phi 0 = front, PI/2 = character's left (+x), PI = back. t = ring number, 4 = eye line, 6 = mouth line.

export const EYE_T = 4, NOSE_T = 5, MOUTH_T = 6, LAST_T = 14;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
/** 1 at zero distance, easing to 0 at distance 1 */
export const fall = d => d <= 0 ? 1 : d >= 1 ? 0 : 1 - d * d * (3 - 2 * d);
export const gauss = (v, s) => Math.exp(-(v * v) / (2 * s * s));

export function rng(seed) {
  let a = seed >>> 0;
  const r = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  r.range = (lo, hi) => lo + (hi - lo) * r();
  r.pick = list => list[Math.floor(r() * list.length)];
  r.chance = p => r() < p;
  return r;
}

//           Fy     Fz     W     Sy     Sz     By     Bz    ky (jaw pointiness)
const RINGS = [
  [1.03, -.09, 0, 1.03, -.09, 1.03, -.09, 1],
  [.935, .27, .40, .935, -.10, .915, -.47, 1],
  [.66, .53, .66, .66, -.11, .63, -.77, 1],
  [.23, .645, .735, .25, -.11, .20, -.885, 1],
  [-.20, .615, .70, -.16, -.09, -.22, -.83, 1],
  [-.47, .62, .65, -.38, -.06, -.50, -.68, 1.1],
  [-.655, .595, .565, -.52, -.03, -.69, -.55, 1.35],
  [-.855, .55, .455, -.62, -.01, -.83, -.46, 1.9],
  [-.95, .455, .39, -.69, -.03, -.92, -.43, 2.2],
  [-.93, .22, .30, -.80, -.08, -1.01, -.415, 1.6],
  [-.985, .055, .255, -.97, -.15, -1.10, -.405, 1],
  [-1.13, .02, .225, -1.13, -.18, -1.20, -.405, 1],
  [-1.30, .05, .28, -1.27, -.21, -1.31, -.45, 1],
  [-1.44, .19, .62, -1.39, -.21, -1.41, -.52, 1],
  [-1.76, .29, .88, -1.64, -.21, -1.70, -.53, 1]
];

// Life-like proportions: eyes at mid skull, long cranium, jaw corner, thick neck, trapezius and shoulders.
const REAL = [
  [.935, -.16, 0, .935, -.16, .935, -.16, 1],
  [.865, .19, .375, .865, -.17, .845, -.56, 1],
  [.62, .505, .605, .63, -.18, .60, -.87, 1],
  [.20, .635, .672, .25, -.17, .20, -.97, 1],
  [-.03, .590, .665, .01, -.15, -.06, -.94, 1],
  [-.385, .600, .605, -.26, -.11, -.40, -.77, 1.1],
  [-.545, .603, .538, -.41, -.13, -.61, -.65, 1.35],
  [-.775, .582, .468, -.555, -.17, -.78, -.595, 2.1],
  [-.885, .490, .402, -.645, -.18, -.92, -.580, 1.95],
  [-.875, .245, .345, -.765, -.20, -1.02, -.585, 1.3],
  [-.945, .045, .335, -.93, -.24, -1.10, -.600, 1],
  [-1.15, .015, .340, -1.13, -.28, -1.19, -.650, 1],
  [-1.34, .030, .450, -1.24, -.32, -1.20, -.71, 1],
  [-1.48, .140, .880, -1.39, -.34, -1.33, -.77, 1],
  [-1.88, .330, 1.170, -1.74, -.32, -1.70, -.79, 1]
];

// Action-anime build of the same skull: eyes a touch lower and larger, cheeks that cut to a narrow chin.
const CEL = REAL.map(r => r.slice());
[[3, [.19, .632, .655, .23, -.17, .19, -.97, 1]], [4, [-.10, .600, .642, -.05, -.15, -.10, -.94, 1]], [5, [-.375, .608, .572, -.27, -.11, -.40, -.77, 1.2]], [6, [-.520, .602, .515, -.40, -.13, -.61, -.65, 1.5]], [7, [-.705, .578, .418, -.505, -.16, -.76, -.595, 1.75]], [8, [-.795, .500, .325, -.590, -.18, -.88, -.58, 1.9]], [9, [-.790, .250, .325, -.725, -.20, -.98, -.585, 1.3]], [10, [-.875, .050, .330, -.87, -.24, -1.02, -.60, 1]], [11, [-1.03, .020, .335, -1.02, -.28, -1.08, -.65, 1]], [12, [-1.20, .035, .450, -1.12, -.32, -1.08, -.71, 1]], [13, [-1.35, .145, .880, -1.28, -.34, -1.22, -.77, 1]], [14, [-1.82, .330, 1.17, -1.68, -.32, -1.64, -.79, 1]]].forEach(([i, r]) => { CEL[i] = r; });

const JN = 40;
export function makeSurface(p) {
  const real = !!p.sculpt, K = (p.cel ? CEL : real ? REAL : RINGS).map(r => r.slice());
  // Character sliders reshape the key rings; everything downstream follows.
  K.forEach((r, i) => {
    if (i >= 3 && i <= 9) r[2] *= 1 + (p.faceWidth || 0) * .16;
    if (i <= 2) r[2] *= 1 + (p.faceWidth || 0) * .08;
    if (i === 5 || i === 6) r[2] *= 1 + (p.cheeks || 0) * .10;
    if (i >= 6 && i <= 8) r[2] *= 1 + (p.jawWidth || 0) * (real && i > 6 ? .34 : .22);
    if (real && i === 5) r[2] *= 1 + (p.jawWidth || 0) * .12;
    if (i >= 5 && i <= 8) { r[7] *= 1 + (p.chinPoint || 0) * .45; r[3] -= (p.jawWidth || 0) * .05; }
    if (p.edge && i >= 2 && i <= 5) r[2] *= 1 - [.03, .07, .055, .03][i - 2] * p.edge;
    if (p.jawEdge) { const k = p.jawEdge; if (i === 6) r[2] *= 1 + .05 * k; if (i === 7) { r[2] *= 1 + .09 * k; r[3] -= .09 * k; } if (i === 8) { r[2] *= 1 + .08 * k; r[3] -= .06 * k; } if (i === 6) r[3] -= .05 * k; }
    const drop = [0, 0, 0, 0, 0, .35, .6, 1, 1, .8, .5, .1, 0, 0, 0][i] * (p.faceLength || 0) * .13;
    r[0] -= drop; r[3] -= drop * .6;
    if (p.eyeDrop && i >= 3 && i <= 5) { const k = p.eyeDrop * [.05, .075, .03][i - 3]; r[0] -= k; r[3] -= k; r[5] -= k; }
    if (i === 7 || i === 8) r[1] += (p.chinForward || 0) * .06;
    if (i <= 3) { const k = [1, .95, .6, .15][i] * (p.cranium || 0) * .12; r[0] += k; r[3] += k; r[5] += k; }
    if (i >= 9 && i <= 12) { const n = 1 + (p.neck || 0) * [0, .22, .30, .22][i - 9]; r[2] *= n; r[1] = -.18 + (r[1] + .18) * n; r[6] = -.18 + (r[6] + .18) * n; }
    if (i >= 13) r[2] *= 1 + (p.neck || 0) * .18;
  });
  // Mirror a ghost ring through the crown so the top is round, then bake a fine table.
  const g0 = K[1], ghost = [g0[5], g0[6], -g0[2], g0[3], g0[4], g0[0], g0[1], 1];
  const at = i => i < 0 ? ghost : K[Math.min(i, LAST_T)];
  const N = 32, T = new Float32Array((LAST_T * N + 1) * 8);
  for (let i = 0; i <= LAST_T * N; i++) {
    const t = i / N, k = Math.min(LAST_T - 1, Math.floor(t)), u = t - k, a = at(k - 1), b = at(k), c = at(k + 1), d = at(k + 2);
    for (let j = 0; j < 8; j++) T[i * 8 + j] = .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u);
  }
  const R = new Float64Array(8);
  const ring = t => {
    const f = clamp(t, 0, LAST_T) * N, i = Math.min(LAST_T * N - 1, Math.floor(f)), u = f - i;
    for (let j = 0; j < 8; j++) R[j] = T[i * 8 + j] * (1 - u) + T[i * 8 + 8 + j] * u;
    return R;
  };
  let jaw = null; // front contour, filled in below
  function surf(phi, t, out = [0, 0, 0]) {
    const r = ring(t), c = Math.cos(phi), s = Math.sin(phi), front = c >= 0;
    const face = smooth(2, 3.5, t) * (1 - smooth(8, 10, t));
    out[0] = r[2] * (s + (front ? .05 * face * Math.sin(2 * phi) : 0));
    const a = Math.abs(c), ay = front ? Math.pow(a, r[7]) : a;
    out[1] = front ? r[3] + (r[0] - r[3]) * ay : r[3] + (r[5] - r[3]) * a;
    out[2] = front ? r[4] + (r[1] - r[4]) * a : r[4] + (r[6] - r[4]) * a;
    if (jaw && t > 3.8 && t < 11) { const f = Math.abs(phi); if (f < 1.98) { // pull the surface onto the drawn jaw line
      const u = Math.min(JN - .001, f / 1.6 * JN), n = Math.floor(u), v = u - n, T = lerp(jaw.t[n], jaw.t[n + 1], v), d = t - T, w = (d < 0 ? fall(-d / 2.4) : lerp(Math.pow(Math.max(0, 1 - d / 1.9), 1.5), fall(d / 2.5), smooth(.45, .95, f))) * (1 - smooth(1.6, 1.98, f));
      if (w > 0) { out[0] += Math.sign(phi) * w * lerp(jaw.x[n], jaw.x[n + 1], v); out[1] += w * lerp(jaw.y[n], jaw.y[n + 1], v); out[2] += w * lerp(jaw.z[n], jaw.z[n + 1], v); } } }
    return out;
  }
  if (p.cel) { // One jaw line, earlobe to chin, in 3D. Shape, ink and shadow all follow it, so it stays a single clean curve from any angle.
    const q = [0, 0, 0], ey = surf(0, EYE_T, q)[1]; let yb = 9, tb = 8; for (let t = 7; t <= 9; t += .02) { surf(0, t, q); if (q[1] < yb) { yb = q[1]; tb = t; } } for (let t = 7; t <= tb; t += .02) if (surf(0, t, q)[1] < yb + .012) { tb = Math.min(8.3, t); break; }
    const zc = surf(0, tb, q)[2], ye = surf(1.6, 4.62, q)[1] - .10; let te = 5; for (let t = 4.6; t < 8; t += .01) if (surf(1.6, t, q)[1] < ye) { te = t; break; }
    surf(1.6, te, q); const xe = q[0], ze = q[2], my = surf(0, MOUTH_T, q)[1], bone = p.jawBone ?? .5, cw = p.chinWidth ?? .4, pz = lerp(1.35, 1.6, cw), zk = ze + .075; // zk: the jaw bone corner sits under the front of the ear
    // Front view: cheek line and jaw line are straight; only the corner and the chin tip are rounded.
    const cx = xe * (lerp(.80, .93, bone) + (p.jawWidth || 0) * .05), cy = my + lerp(.035, -.085, bone), h = lerp(.035, .20, cw) * (1 - (p.chinPoint || 0) * .3), s2 = (cy - yb) / (cx - h), s1 = (ye - cy) / (xe - cx), smax = (a, b, k) => { const e = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + e * e * k * .25; };
    const X = [], Yy = [], Z = [], T = [], front = x => smax(smax(yb, yb + s2 * (x - h), Math.max(.02, Math.min(s2 * h, .11))), cy + s1 * (x - cx), lerp(.20, .13, bone)), end = front(xe) - ye, soft = clamp(((p.profSoft ?? .4) - .4) / .4 + (p.cheeks || 0) * .6), nn = lerp(1.65, 2.6, bone), mm = 1 / lerp(1.5, 2.05, cw), top = ey - .02, ue = (top - ye) / (top - yb), kk = Math.pow(1 - Math.pow(ue, nn), mm); // soft: 0 = straight cut (men), 1 = gentle curve (women, kids, heavy faces)
    for (let i = 0; i <= JN; i++) { const f = i / JN, x = xe * Math.sin(Math.PI / 2 * f); X.push(x); Yy.push(lerp(front(x) - end * Math.pow(x / xe, 8), top - (top - yb) * Math.pow(Math.max(0, 1 - Math.pow(x / xe * kk, 1 / mm)), 1 / nn), soft)); Z.push(x < cx ? zk + (zc - zk) * Math.pow(Math.max(0, 1 - Math.pow(x / cx, pz)), 1 / lerp(1, pz, .6)) : lerp(zk, ze, (x - cx) / (xe - cx))); }
    for (let k = 0; k < 3; k++) { const c = Z.slice(); for (let i = 1; i < JN; i++) Z[i] = (c[i - 1] + 2 * c[i] + c[i + 1]) / 4; }
    { // the grid row that already lies closest to that line, traced as one smooth path
      const S0 = 4.5, dS = .05, NS = 88, C = [], B = []; for (let i = 0; i <= JN; i++) { const c = new Float32Array(NS), b = new Int16Array(NS); for (let j = 0; j < NS; j++) { surf(1.6 * i / JN, S0 + j * dS, q); let own = ((q[0] - X[i]) ** 2 + (q[1] - Yy[i]) ** 2 + .5 * (q[2] - Z[i]) ** 2) * 40; if (i === 0) own = Math.abs(S0 + j * dS - tb) * 50; if (i === JN) own = Math.abs(S0 + j * dS - te) * 50; if (i) { let m = 1e9; for (let k = Math.max(0, j - 8); k <= Math.min(NS - 1, j + 8); k++) { const v = C[i - 1][k] + (k - j) ** 2 * .012; if (v < m) { m = v; b[j] = k; } } own += m; } c[j] = own; } C.push(c); B.push(b); }
      let j = 0; for (let k = 0; k < NS; k++) if (C[JN][k] < C[JN][j]) j = k; for (let i = JN; i >= 0; i--) { T[i] = S0 + j * dS; j = B[i][j]; } T[0] = tb; T[JN] = te; for (let k = 0; k < 14; k++) { const c = T.slice(); for (let i = 1; i < JN; i++) T[i] = (c[i - 1] + 2 * c[i] + c[i + 1]) / 4; }
    }
    const D = X.map((_, i) => { surf(1.6 * i / JN, T[i], q); return [X[i] - q[0], Yy[i] - q[1], Z[i] - q[2]]; }); jaw = { t: T, x: D.map(d => d[0]), y: D.map(d => d[1]), z: D.map(d => d[2]) };
  }
  const A = [0, 0, 0], B = [0, 0, 0], C = [0, 0, 0];
  function normal(phi, t, out = [0, 0, 0]) {
    const e = .02; surf(phi, t, A); surf(phi + e, t, B); surf(phi, t + e, C);
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
    let x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux; const l = Math.hypot(x, y, z) || 1;
    out[0] = x / l; out[1] = y / l; out[2] = z / l; return out;
  }
  /** Find (phi, t) on the front of the face whose surface point has this x, y. */
  function solve(x, y, phi, t, it = 4) {
    if (phi === undefined) { t = 4; for (let k = 0; k <= 9; k += .5) if (Math.abs(surf(0, k, A)[1] - y) < Math.abs(surf(0, t, B)[1] - y)) t = k; phi = Math.asin(clamp(x / Math.max(.2, ring(t)[2] * 1.05), -.98, .98)); }
    const e = .004;
    for (let i = 0; i < it; i++) {
      surf(phi, t, A); surf(phi + e, t, B); surf(phi, t + e, C);
      const a = (B[0] - A[0]) / e, b = (C[0] - A[0]) / e, c = (B[1] - A[1]) / e, d = (C[1] - A[1]) / e, D = a * d - b * c, ex = x - A[0], ey = y - A[1];
      if (Math.abs(D) < 1e-5) break;
      phi += clamp((ex * d - ey * b) / D, -.3, .3); t = clamp(t + clamp((a * ey - c * ex) / D, -.5, .5), .05, 13.9);
    }
    return [phi, t];
  }
  // Fine relief: nose, sockets, philtrum. Added along z so features stay crisp from the front.
  const ny = surf(0, NOSE_T)[1] + .035 + (p.noseY || 0) * .07, nh = .078 * (1 + (p.noseSize || 0) * .7), nw = .042 * (1 + (p.noseWidth || 0) * .6), br = p.noseBridge ?? .4;
  const my = surf(0, MOUTH_T)[1], ey = surf(0, EYE_T)[1];
  const ex = eyeX(p), ew = eyeW(p), E = p.edge || 0;
  // ---- sculpted anatomy (static: bone and cartilage; the soft parts live in soft()) ----
  const cel = p.cel ? 1 : 0, nT = clamp(ey - (cel ? .262 : .310) + (p.noseY || 0) * .05, cel ? my + .152 : -9, cel ? my + .188 : 9), nB = nT - .056, proj = (cel ? .122 : .150) * (1 + (p.noseSize || 0) * .35), nW = (cel ? .80 : 1) * (1 + (p.noseWidth || 0) * .35), hump = p.noseHump || 0, tipUp = p.noseTip || 0, bridge = p.noseBridge ?? .5, flat = cel ? 1 - clamp(p.noseLine ?? 0) : 0, brow = p.brow ?? .5, cb = p.cheekbone ?? .5, hol = p.hollow ?? .4, chn = p.chin ?? .5, mus = p.muscle ?? .5;
  const soft = cel ? .45 : 1, G = (v, s) => { const q = v / s; return q > 4 || q < -4 ? 0 : Math.exp(-.5 * q * q); };
  function anatomy(x, y) {
    const a = Math.abs(x); let z = 0;
    // nose: ridge rises from the root to the tip, flat-topped with sloping sides, then tucks under
    const root = ey + .055, u = (root - y) / (root - nT);
    if (y > nB - .05 && y < root + .12 && a < .3) {
      const h = u <= 0 ? (.028 + .030 * bridge) * (1 - .75 * flat) * G(y - root, .055) : u <= 1 ? lerp((.028 + .030 * bridge) * (1 - .75 * flat), proj, Math.pow(u, 1.12 + 1.9 * flat)) + hump * .022 * G(u - .42, .16) - (1 - bridge) * .010 * G(u - .3, .2) : proj * Math.sqrt(Math.max(0, 1 - Math.pow((nT - y) / .066, 2.2)));
      const w = lerp(.040, .060, Math.pow(clamp(u), 1.5)) * nW, core = Math.exp(-Math.pow(a / w, 2.3)), base = G(a, lerp(.070, .084, clamp(u)) * nW);
      z += h * (.52 * core + .48 * base);
      z += (.020 + .006 * tipUp) * G(a, .036 * nW) * G(y - nT - .006 - tipUp * .012, .030);                   // tip ball
      z += .060 * (cel ? .5 : 1) * Math.exp(-Math.pow(Math.abs(a - .076 * nW) / (.034 * nW), 2.2)) * (y > nT - .014 ? G(y - nT + .014, .034) : Math.sqrt(Math.max(0, 1 - Math.pow((nT - .014 - y) / .046, 2))));                                       // wings
      z -= .020 * soft * G(a - .122 * nW, .012) * G(y - nT + .018, .030);                                             // wing crease
      z -= .016 * G(a - .042 * nW, .017) * G(y - nB - .006, .014);                                             // nostrils
    }
    // eyes: sockets, eyeballs under the lids, brow ridge
    const dx = a - ex, dy = y - ey;
    z -= (cel ? .7 : 1) * (.058 + .026 * brow) * G(a - ex + .035, .115) * G(dy - .030, .070);
    z -= .030 * G(a - ex + ew * 1.05, .035) * G(dy - .005, .055);
    z += .066 * Math.exp(-(dx * dx) / (2 * .0098) - (dy * dy) / (2 * .0060));
    z += .046 * brow * G(a - .215, .135) * G(dy - .205 + .10 * Math.max(0, .2 - a), .042) + .016 * brow * G(a, .07) * G(dy - .19, .05);
    z -= .010 * G(a - ex, .10) * G(dy + .105, .022);
    // cheekbone, hollow, muzzle, folds
    z += .070 * (cel ? .55 : 1) * cb * G(a - .425, .090) * G(dy + .185, .062) + .020 * cb * G(a - .27, .08) * G(dy + .19, .05);
    z -= .088 * hol * G(a - .400, .085) * G(y - my + .035, .105);
    z += .026 * soft * G(a, .175) * G(y - my, .085);
    { const f = clamp((nT - .01 - y) / .19), lx = lerp(.128, .215, f); z -= (.010 * (cel ? 0 : 1) + .016 * (p.age || 0)) * G(a - lx, .016) * smooth(0, .18, f) * (1 - smooth(.75, 1, f)); }
    z -= .034 * (cel ? .6 : 1) * G(a, .105) * G(y - my + .108, .024);
    z += (.036 + .034 * chn) * G(a, .078 + .028 * chn) * G(y - my + (cel ? .175 : .195), .050); z -= .012 * chn * (p.cleft || 0) * G(a, .012) * G(y - my + .205, .03);
    z -= .034 * G(a - (cel ? .60 : .575), .075) * G(y - ey - .245, .13);
    z += .012 * G(a - .16, .10) * G(y - .46, .10);
    return z;
  }
  /** Soft tissue, carried by the skin as it moves: lips, philtrum, lid fold. d = height above the mouth line. */
  const lf = (cel ? .50 : 1) * (1 + (p.lipFull || 0) * .8), mw = mouthW(p);
  function lipShape(x, d) {
    const s = Math.abs(x) / mw; if (s > 1.25 || Math.abs(d) > .14) return 0; const k = Math.pow(Math.max(0, 1 - s * s), 1.05) * 1.12;
    let z = d >= 0 ? .030 * lf * k * G(d - .016, .017) * (1 - .22 * G(x, .018)) : .036 * lf * k * G(d + .026, .020) * (1 - .10 * G(x, .02));
    if (d > 0) z += -.012 * G(x, .013) * G(d - .080, .030) + .008 * G(Math.abs(x) - .029, .010) * G(d - .072, .028);
    z -= .009 * G(Math.abs(x) - mw * 1.05, .026) * G(d, .026); return z;
  }
  /** Neck and collar: tendon, throat, notch, collarbones. Displaces along the normal. */
  function neckShape(phi, t) {
    if (t < 8.6) return 0; const a = Math.abs(phi); let h = 0;
    const f = clamp((t - 8.8) / 3.45), line = lerp(1.62, .16, f), on = smooth(8.8, 9.6, t) * (1 - smooth(12.1, 12.5, t));
    h += .036 * mus * on * G(a - line, .15) - .018 * mus * on * G(a - line + .30, .13) * (a < line ? 1 : 0) - .020 * mus * on * G(a - line - .36, .18);
    h += .042 * (p.adam || 0) * G(a, .12) * G(t - 10.45, .20);
    h -= .046 * (.5 + .5 * mus) * G(a, .13) * G(t - 12.22, .16);
    const cl = 12.42 + .42 * a; h += .040 * (.45 + .6 * mus) * G(t - cl, .11) * smooth(.06, .22, a) * (1 - smooth(1.0, 1.45, a)); h -= .034 * mus * G(t - cl + .32, .15) * smooth(.3, .6, a) * (1 - smooth(1.0, 1.4, a));
    h += .030 * mus * smooth(13, 13.9, t) * G(a - .55, .33); return h;
  }
  function relief(x, y) {
    if (real) return anatomy(x, y);
    const dy = y - ny, a = Math.abs(x);
    let z = nh * gauss(x, nw * (1 + clamp(-dy * 5 + .1, 0, .5))) * (dy > 0 ? gauss(dy, .075) : gauss(dy, .032));
    if (dy > 0) z += nh * br * .55 * gauss(x, .04) * gauss(dy - .10, .13);
    z -= .042 * gauss(a - ex, ew * .95) * gauss(y - ey - .01, .15);
    z += .010 * gauss(x, .09) * gauss(y - my + .045, .024) + .008 * gauss(x, .08) * gauss(y - my - .03, .022);
    z -= .010 * gauss(x, .10) * gauss(y - my + .10, .03);
    if (E) z += E * (.030 * gauss(a - .50, .09) * gauss(y - ey + .21, .06) - .042 * gauss(a - .40, .10) * gauss(y - ey + .43, .12) + .022 * gauss(a - .24, .17) * gauss(y - ey - .20, .05) - .012 * gauss(a - .12, .05) * gauss(y - ey - .03, .08));
    z += .014 * gauss(a - ex * 1.15, .13) * gauss(y - ny - .01, .10);
    return z;
  }
  // ---- side view: anime profiles are drawn, not rotated. A target contour per character, blended in as the head turns.
  const PR = { nose: p.profNose ?? .5, tip: p.profTip ?? .3, lip: p.profLip ?? .5, chin: p.profChin ?? .5, brow: p.profBrow ?? .4, slope: p.profSlope ?? .3, soft: p.profSoft ?? .4 };
  const pT = real ? nT : ny - .02, zB = surf(0, EYE_T)[2], half2 = v => lerp(v, v * v * (3 - 2 * v), .7);
  const sf = PR.soft, bY = Math.max(pT - .058, my + .092), tY = Math.max(pT + .004, bY + .058) + .026 * PR.tip, tZ = zB + .086 + .112 * PR.nose * (1 - .24 * (1 - clamp(p.noseLine ?? 0))); // nose base always clears the lip
  let yb = 0; for (let t = 7; t <= 9.2; t += .05) yb = Math.min(yb, surf(0, t, [0, 0, 0])[1]); // lowest point of the chin
  const cy0 = lerp(my, yb, lerp(.62, .55, sf)), cz0 = zB - .002 + .050 * PR.chin, cR = lerp(.085, .115, sf); // the chin turns under on an arc
  const chinArc = [0, .3, .5, .68, .82, .92, 1].map(v => [lerp(cy0, yb, v), cz0 - cR * (1 - Math.sqrt(1 - v * v * .98)), 0]).concat([[yb - .1, cz0 - cR - .02, 0]]);
  const contour = [
    [ey + .66, zB - .10 - .10 * PR.slope, 1], [ey + .42, zB + .010 - .05 * PR.slope, 1], [ey + .20, zB + .026 + .048 * PR.brow, 1], [ey + lerp(.035, .0, sf), zB - lerp(.026, .012, sf) - .010 * PR.brow, .6],
    [lerp(ey, tY, .55), lerp(zB - .012, tZ, lerp(.50, .36, sf) - .10 * (1 - clamp(p.noseLine ?? 0))), .2], [tY, tZ, .2], [tY - .030, tZ - .020 - .014 * PR.nose, .4], [bY, zB + .036 + .010 * PR.nose, .7],
    [my + .056, zB + lerp(.030, .026, sf), .8], [my + .024, zB + .036 + .026 * PR.lip, .8], [my + .001, zB + .016 + .012 * PR.lip, .6], [my - .026, zB + .024 + .024 * PR.lip, .8], [my - .072, zB - .006 + .014 * PR.chin, .9],
    ...chinArc];
  contour.sort((a, b) => b[0] - a[0]);
  const contourZ = y => { let i = 0; while (i < contour.length - 2 && y < contour[i + 1][0]) i++; const a = contour[i], b = contour[i + 1], u = clamp((a[0] - y) / (a[0] - b[0])); return lerp(a[1], b[1], lerp(u, half2(u), a[2])); };
  const CN = 220, cTop = ey + .66, cBot = yb - .04, pushZ = new Float32Array(CN + 1), lineZ = new Float32Array(CN + 1);
  { const L = []; for (let t = 1; t <= 8.05; t += .02) { const q = surf(0, t, [0, 0, 0]); L.push([q[1], q[2] + relief(0, q[1]) + (real ? lipShape(0, q[1] - my) : 0)]); }
    for (let i = 0; i <= CN; i++) { const y = lerp(cTop, cBot, i / CN); let k = 0; while (k < L.length - 2 && L[k + 1][0] > y) k++; const u = clamp((L[k][0] - y) / Math.max(1e-5, L[k][0] - L[k + 1][0])); let c = 0, W = 0; const sg = lerp(.005, .019, sf) * (Math.abs(y - my) < .05 ? .55 : 1); for (let n = -6; n <= 6; n++) { const k = Math.exp(-n * n / 8); c += k * contourZ(y + n * sg / 2); W += k; } // round the drawn line by its softness
      lineZ[i] = c / W; pushZ[i] = c / W - lerp(L[k][1], L[k + 1][1], u); } }
  const G4 = v => Math.exp(-(v * v * v * v));
  const eyeZ = surf(phiAt(ex - ew * .55, EYE_T), EYE_T)[2] + relief(ex - ew * .55, ey);
  /** Moves a point of the face to where an artist would draw it from the side. */
  function sideWarp(q, drawn = 0) {
    const a = Math.abs(q[0]), y = q[1], z = q[2], f = smooth(.05, .36, z); let dy = 0, dz = 0;
    const u = clamp((cTop - y) / (cTop - cBot)) * CN, i = Math.min(CN - 1, Math.floor(u)), P = lerp(pushZ[i], pushZ[i + 1], u - i) * smooth(cTop + .22, cTop, y);
    const nz = clamp(1 - Math.abs(y - pT - .03) / .15), w = lerp(.24, .095, smooth(0, .5, nz)); dz += P * (P < 0 ? G4(a / .27) : Math.exp(-Math.pow(a / w, 2))) * f;
    const k = G4((a - ex - .02) / .27) * G4((y - ey - .02) / .23) * smooth(.02, .22, z); dz += (eyeZ - .030 - z) * .40 * k; // eye reads as a short wedge, not an almond
    dy += lerp(.050, .062, sf) * G(z - .33, .125) * G(y - (my - .30), .07);                                                     // chin underside climbs to the neck
    if (y < my - .30 && y > -1.12) dz -= .085 * smooth(my - .30, my - .42, y) * smooth(-1.12, -1.0, y) * smooth(.0, .25, z);
    dz -= .050 * G(a - mw * 1.0, .045) * G(y - my - .004, .035) * f;                                              // mouth corners sit back, so the mouth is one short stroke
    if (drawn) { const g = (1 - smooth(.045, .17, a)) * smooth(cTop, cTop - .2, y) * smooth(yb - .02, yb + .05, y) * smooth(.3, .42, z); dz = lerp(dz, lerp(lineZ[i], lineZ[i + 1], u - i) - (1.1 + 5 * smooth(0, .5, nz)) * a * a - z, g); }
    q[1] += dy; q[2] += dz; return q;
  }
  /** Place a point on the face at frontal x, y, floated off the skin by off. */
  function on(x, y, off = 0, out = [0, 0, 0]) {
    const [phi, t] = solve(x, y); surf(phi, t, out); const n = normal(phi, t);
    const z = relief(out[0], out[1]);
    out[0] += n[0] * off; out[1] += n[1] * off; out[2] += n[2] * off + z; return out;
  }
  /** Azimuth on ring t with this x. */
  function phiAt(x, t) { let lo = 0, hi = 1.35; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; surf(m, t, A)[0] < x ? lo = m : hi = m; } return (lo + hi) / 2; }

  // Radius map (height x azimuth) used to keep hair outside the head, neck and shoulders.
  const HY = 56, HA = 48, y0 = -2, y1 = 1.2, map = new Float32Array(HY * HA);
  for (let i = 0; i <= 420; i++) for (let j = 0; j < 144; j++) {
    const q = surf(j / 144 * Math.PI * 2, i / 420 * LAST_T, A), dz = q[2] + .12, r = Math.hypot(q[0], dz), az = Math.atan2(q[0], dz);
    const a = Math.floor((az / (2 * Math.PI) + 1) % 1 * HA), h = Math.floor((q[1] - y0) / (y1 - y0) * HY);
    if (h >= 0 && h < HY && r > map[h * HA + a]) map[h * HA + a] = r;
  }
  for (let h = 0; h < 6; h++) for (let a = 0; a < HA; a++) map[h * HA + a] = Math.max(map[h * HA + a], map[6 * HA + a]);
  function radius(y, az) {
    const h = clamp((y - y0) / (y1 - y0) * HY - .5, 0, HY - 1.001), a = ((az / (2 * Math.PI) + 2) % 1) * HA - .5, h0 = Math.floor(h), a0 = Math.floor(a), u = h - h0, v = a - a0, g = (i, j) => map[i * HA + (j + HA) % HA];
    return lerp(lerp(g(h0, a0), g(h0, a0 + 1), v), lerp(g(h0 + 1, a0), g(h0 + 1, a0 + 1), v), u);
  }
  // Same idea measured from the middle of the skull, for the dome.
  const cy = .12, cz = -.12, SE = 24, SA = 48, dome = new Float32Array(SE * SA);
  for (let i = 0; i <= 200; i++) for (let j = 0; j < 144; j++) {
    const q = surf(j / 144 * Math.PI * 2, i / 200 * 5.5, A), X = q[0], Y = q[1] - cy, Z = q[2] - cz, r = Math.hypot(X, Y, Z), a = Math.floor((Math.atan2(X, Z) / (2 * Math.PI) + 1) % 1 * SA), h = Math.min(SE - 1, Math.floor((Math.asin(Y / r) / Math.PI + .5) * SE));
    if (r > dome[h * SA + a]) dome[h * SA + a] = r;
  }
  for (let h = SE - 3; h < SE; h++) for (let a = 0; a < SA; a++) if (!dome[h * SA + a]) dome[h * SA + a] = 1.03 - cy;
  function domeR(el, az) {
    const h = clamp((el / Math.PI + .5) * SE - .5, 0, SE - 1.001), a = ((az / (2 * Math.PI) + 2) % 1) * SA - .5, h0 = Math.floor(h), a0 = Math.floor(a), u = h - h0, v = a - a0, g = (i, j) => dome[i * SA + (j + SA) % SA];
    return lerp(lerp(g(h0, a0), g(h0, a0 + 1), v), lerp(g(h0 + 1, a0), g(h0 + 1, a0 + 1), v), u);
  }
  function pushOut(q, off) {
    if (q[1] > cy) {
      const Y = q[1] - cy, Z = q[2] - cz, r = Math.hypot(q[0], Y, Z) || 1e-4, m = domeR(Math.asin(clamp(Y / r, -1, 1)), Math.atan2(q[0], Z)) + off;
      if (r < m) { const k = m / r; q[0] *= k; q[1] = cy + Y * k; q[2] = cz + Z * k; }
      return q;
    }
    const dz = q[2] + .12, r = Math.hypot(q[0], dz) || 1e-4, m = q[1] > 1.08 ? 0 : radius(q[1], Math.atan2(q[0], dz));
    if (m && r < m + off) { const k = (m + off) / r; q[0] *= k; q[2] = -.12 + dz * k; }
    return q;
  }
  return { jawLine: jaw && jaw.t, sideWarp, real, mw, lipShape, neckShape, nose: { tip: nT, base: nB, w: nW }, surf, normal, solve, relief, on, phiAt, ring, pushOut, p };
}

export const mouthW = p => (p.cel ? .128 : p.sculpt ? .150 : .108) * (1 + (p.mouthWidth || 0) * (p.sculpt ? .25 : .4));
export const eyeX = p => p.sculpt ? (p.cel ? .318 : .306) + (p.eyeSpacing || 0) * .03 : .322 - .018 * (p.eyeEdge || 0) + (p.eyeSpacing || 0) * .05;
export const eyeW = p => p.sculpt ? (p.cel ? .186 : .160) * (1 + (p.eyeWidth || 0) * .2) : .192 * (1 - .10 * (p.eyeEdge || 0)) * (1 + (p.eyeWidth || 0) * .25);
