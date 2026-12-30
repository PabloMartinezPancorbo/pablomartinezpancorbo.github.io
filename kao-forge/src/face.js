// face.js: skin mesh with real eye and mouth openings, plus eyes, lashes, brows, teeth, tongue, ears, effects.
// Every part has eval(expression) -> positions, so a blendshape is just eval(shape) - eval(neutral).
import { makeSurface, EYE_T, MOUTH_T, clamp, lerp, smooth, fall, gauss, eyeX, eyeW, mouthW } from './surface.js?v=5c345e57';
import { buildBeard } from './hair.js?v=5c345e57';

/** Drawn lid curves: [s, height] from inner corner (-1) to outer (1). Upper is in units of eye height, lower in units of lower-lid depth. */
export const LIDS = {
  Round: { up: [[-1, 0], [-.88, .46], [-.55, .86], [-.05, 1], [.45, .93], [.84, .55], [1, 0]], lo: [[-1, 0], [-.8, .48], [-.35, .92], [.2, 1], [.7, .72], [1, 0]] },
  Doe: { up: [[-1, 0], [-.84, .60], [-.45, .95], [.05, 1], [.55, .84], [.86, .46], [1, 0]], lo: [[-1, 0], [-.75, .42], [-.2, .86], [.4, 1], [.82, .62], [1, 0]] },
  Calm: { up: [[-1, 0], [-.86, .50], [-.5, .80], [0, .90], [.5, .90], [.86, .66], [1, 0]], lo: [[-1, 0], [-.7, .45], [-.1, .9], [.45, 1], [.85, .6], [1, 0]] },
  Fierce: { up: [[-1, 0], [-.75, .24], [-.3, .58], [.2, .88], [.6, 1], [.88, .74], [1, 0]], lo: [[-1, 0], [-.6, .30], [0, .72], [.5, 1], [.85, .72], [1, 0]] },
  Hawk: { up: [[-1, 0], [-.7, .34], [-.15, .74], [.3, .96], [.6, .98], [.9, .60], [1, 0]], lo: [[-1, 0], [-.55, .22], [.1, .55], [.6, .74], [.9, .45], [1, 0]] },
  Blaze: { up: [[-1, 0], [-.86, .40], [-.45, .74], [.1, .95], [.55, 1], [.88, .70], [1, 0]], lo: [[-1, 0], [-.7, .55], [-.1, .95], [.4, 1], [.84, .60], [1, 0]] },
  Stern: { up: [[-1, 0], [-.7, .36], [-.2, .66], [.3, .80], [.7, .78], [.92, .44], [1, 0]], lo: [[-1, 0], [-.6, .40], [0, .80], [.5, .9], [.88, .5], [1, 0]] },
  Demon: { up: [[-1, 0], [-.8, .20], [-.45, .66], [.05, .98], [.45, .94], [.8, .60], [1, 0]], lo: [[-1, 0], [-.55, .20], [.05, .62], [.5, .92], [.82, .70], [1, 0]] }
};
/** Smooth monotone curve through the points. */
const curve = P => { const n = P.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0])); m.push(d[0] * 1.5); for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])); m.push(d[n - 2] * 1.5); return x => { if (x <= P[0][0] || x >= P[n - 1][0]) return 0; let i = 0; while (x > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], u = (x - P[i][0]) / h, v = u * u, w = v * u; return Math.max(0, (2 * w - 3 * v + 1) * P[i][1] + (w - 2 * v + u) * h * m[i] + (3 * v - 2 * w) * P[i + 1][1] + (w - v) * h * m[i + 1]); }; };
const eye0 = () => ({ blink: 0, smile: 0, wide: 0, squint: 0, half: 0, ang: 0, sad: 0 });
const brow0 = () => ({ up: 0, ang: 0, sad: 0, knit: 0 });
export const FX = ['blush', 'tears', 'sweat', 'vein', 'heartEyes', 'starEyes', 'dizzyEyes', 'gloom'];

/** The resting expression for a character. */
export function neutral(p) {
  return {
    L: eye0(), R: eye0(), bL: brow0(), bR: brow0(), look: [0, 0], pupil: 1, puff: 0, tongueOut: 0, fx: {},
    m: { w: mouthW(p), up: 0, lo: 0, corner: .008 + (p.mouthCurve || 0) * .03, jaw: 0, pU: 2, pL: 2, tU: 0, tL: 0, tongue: 0, asym: 0, cat: 0, wave: 0 }
  };
}

const both = (e, k, v) => { e.L[k] = v; e.R[k] = v; };
const brows = (e, k, v) => { e.bL[k] = v; e.bR[k] = v; };
const mouth = o => e => { const w = e.m.w; Object.assign(e.m, o); e.m.w = w * (o.w ?? 1); };

/** Atomic blendshapes. L/R are the character's own sides. aa/ih/ou/ee/oh use VRM names. */
export const SHAPES = {
  viewSide: e => { e.view = 1; },
  viewSideOpen: e => { SHAPES.mouthShout(e); e.combo = 1; }, // extra side correction for open mouths; weight = viewSide x mouth opening
  viewSideShut: e => { both(e, 'blink', 1); e.combo = 2; }, // the same for closed eyes
  blinkLeft: e => { e.L.blink = 1; }, blinkRight: e => { e.R.blink = 1; },
  smileEyeLeft: e => { e.L.smile = 1; }, smileEyeRight: e => { e.R.smile = 1; },
  eyeWide: e => both(e, 'wide', 1), eyeSquint: e => both(e, 'squint', 1), eyeHalf: e => both(e, 'half', 1),
  eyeAngry: e => both(e, 'ang', 1), eyeSad: e => both(e, 'sad', 1),
  browUpLeft: e => { e.bL.up = 1; }, browUpRight: e => { e.bR.up = 1; },
  browAngry: e => brows(e, 'ang', 1), browSad: e => brows(e, 'sad', 1), browKnit: e => brows(e, 'knit', 1),
  lookUp: e => { e.look = [0, 1]; }, lookDown: e => { e.look = [0, -1]; }, lookLeft: e => { e.look = [1, 0]; }, lookRight: e => { e.look = [-1, 0]; },
  pupilSmall: e => { e.pupil = .58; }, pupilBig: e => { e.pupil = 1.16; },
  aa: mouth({ w: 1.12, up: .022, lo: .135, jaw: .075, pL: 2.4, tU: .024, tongue: .8 }),
  ih: mouth({ w: 1.22, up: .018, lo: .05, jaw: .02, corner: .022, pU: 3, pL: 2.6, tU: .026, tL: .012, tongue: .2 }),
  ou: mouth({ w: .46, up: .024, lo: .042, jaw: .018, corner: 0, pU: 2, pL: 2, tongue: .2 }),
  ee: mouth({ w: 1.12, up: .022, lo: .078, jaw: .038, corner: .016, pU: 2.6, pL: 2.4, tU: .024, tongue: .6 }),
  oh: mouth({ w: .74, up: .036, lo: .10, jaw: .055, corner: 0, pU: 2, pL: 2, tU: .008, tongue: .4 }),
  mm: mouth({ w: .86, up: 0, lo: 0, corner: -.006 }),
  ff: mouth({ w: .95, up: .014, lo: .014, corner: .004, pU: 3, pL: 3, tU: .034 }),
  mouthSmile: mouth({ w: 1.32, corner: .045 }),
  mouthJoy: mouth({ w: 1.62, up: .016, lo: .135, jaw: .06, corner: .062, pU: 2, pL: 1.9, tU: .034, tongue: .9 }),
  mouthGrin: mouth({ w: 1.7, up: .024, lo: .05, jaw: .015, corner: .058, pU: 2.4, pL: 2.2, tU: .034, tL: .04 }),
  mouthFrown: mouth({ w: 1.05, corner: -.042 }),
  mouthSob: mouth({ w: 1.3, up: .05, lo: .06, jaw: .045, corner: -.05, pU: 2, pL: 4, tU: .026, tongue: .6 }),
  mouthShout: mouth({ w: 1.5, up: .055, lo: .185, jaw: .11, corner: .004, pU: 3.2, pL: 3, tU: .038, tL: .02, tongue: 1 }),
  mouthGrit: mouth({ w: 1.42, up: .034, lo: .04, jaw: .01, corner: -.018, pU: 5, pL: 5, tU: .04, tL: .046 }),
  mouthPout: mouth({ w: .5, up: .008, lo: .008, corner: -.022 }),
  mouthCat: mouth({ w: 1.2, corner: .03, cat: 1 }), mouthWavy: mouth({ w: 1.35, corner: -.006, wave: 1 }),
  smirkLeft: mouth({ w: 1.15, corner: .034, asym: 1 }), smirkRight: mouth({ w: 1.15, corner: .034, asym: -1 }),
  tongueOut: e => { mouth({ w: 1.25, up: .012, lo: .062, jaw: .026, corner: .036, pU: 3, tongue: 1 })(e); e.tongueOut = 1; },
  cheekPuff: e => { e.puff = 1; },
  ...Object.fromEntries(FX.map(k => ['fx_' + k, e => { e.fx[k] = 1; }]))
};

/** How far each mouth shape opens, relative to a shout. Drives viewSideOpen. */
export const OPENING = Object.fromEntries(Object.keys(SHAPES).filter(k => /^(aa|ih|ou|ee|oh|ff|mouth|tongue)/.test(k)).map(k => { const m = neutral({}).m, e = { m, L: {}, R: {}, bL: {}, bR: {}, fx: {}, look: [0, 0] }; SHAPES[k](e); return [k, (m.up / .055 + (m.lo + m.jaw) / .295) / 2]; }));
export function shapeState(p, name) { const e = neutral(p); SHAPES[name]?.(e); return e; }

/** Builds all face parts for parameters p. detail 1 = hero, .6 = in-game, .4 = crowd. */
export function buildFace(p, detail = 1) {
  const real = !!p.sculpt, cel = !!p.cel, S = makeSurface(p), parts = [], q = n => Math.max(2, Math.round(n * detail));
  const xc = eyeX(p), hw = eyeW(p), H = (cel ? .122 : real ? .090 : .180) * (1 + (p.eyeHeight || 0) * .4) * (1 - .12 * (p.eyeEdge || 0)), Lh = (cel ? .078 : real ? .058 : .114) * (1 + (p.eyeHeight || 0) * .3) * (1 - .42 * (p.eyeEdge || 0));
  const tilt = (p.eyeTilt || 0) * .055, pp = lerp(2.6, 1.7, p.eyeSharp ?? .3), qq = lerp(.52, .85, p.eyeSharp ?? .3), flat = p.eyeLid || 0, ee = p.eyeEdge || 0, fang = p.fangs || 0;
  const slitY = phi => S.surf(phi, EYE_T, [0, 0, 0])[1];
  const phiIn = S.phiAt(xc - hw, EYE_T), phiOut = S.phiAt(xc + hw, EYE_T);

  const drawnLid = LIDS[p.eyeShape], upC = drawnLid && curve(drawnLid.up), loC = drawnLid && curve(drawnLid.lo);
  /** Upper and lower lid heights (relative to the eye line) at s in -1 (inner) .. 1 (outer). */
  function lids(s, v) {
    const a = Math.min(1, Math.abs(s)), sp = clamp(s + .16 * (1 - s * s), -1, 1), C = tilt * clamp(s, -1.6, 1.6);
    const arch = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(sp), pp)), qq) * (a >= 1 ? 0 : 1), low = Math.pow(Math.max(0, 1 - Math.pow(a, 2.3)), .8), bow = 1 - a * a;
    let h = H * arch, l = Lh * low;
    if (ee) { const k = .30, sh = a >= 1 ? 0 : s < k ? Math.pow((s + 1) / (1 + k), .62) : Math.pow(1 - Math.pow((s - k) / (1 - k), 1.7), .75); h = lerp(h, H * sh, ee); const sl = a >= 1 ? 0 : s < .35 ? Math.pow((s + 1) / 1.35, .8) : Math.pow(1 - Math.pow((s - .35) / .65, 2), .7); l = lerp(l, Lh * .82 * sl, ee); }
    if (drawnLid) { h = H * upC(clamp(s, -1, 1)); l = Lh * loC(clamp(s, -1, 1)); }
    h = lerp(h, Math.min(h, H * .5), flat); h *= 1 + .17 * v.wide; l *= 1 + .12 * v.wide;
    h = lerp(h, Math.min(h, H * .30), v.half);
    h -= H * .62 * arch * v.ang * (.52 - .48 * s) + H * .5 * arch * v.sad * (.5 + .5 * s);
    l = lerp(l, l * .30, v.squint); h = lerp(h, h * .82, v.squint);
    let U = C + h, D = C - l;
    const shut = C - Lh * .52 * bow, arc = C + H * .34 * bow - Lh * .12;
    U = lerp(U, shut, v.blink); D = lerp(D, shut, v.blink); U = lerp(U, arc, v.smile); D = lerp(D, arc, v.smile);
    return [U, D, C];
  }
  /** Lip heights relative to the mouth line at s in -1 .. 1 (+ = character's left). */
  function lips(s, m) {
    const a = Math.min(1, Math.abs(s));
    const mid = m.corner * (Math.pow(a, 1.8) - .3) * (1 + m.asym * clamp(s, -1, 1)) - m.cat * .017 * Math.abs(Math.sin(Math.PI * s)) + m.wave * .013 * Math.sin(3 * Math.PI * s);
    return [mid + m.up * Math.pow(1 - Math.pow(a, m.pU), .6), mid - m.lo * Math.pow(1 - Math.pow(a, m.pL), .6)];
  }

  // ---- skin grid -------------------------------------------------------------
  const nA = q(real ? 16 : 8), nE = q(real ? 22 : 18), nO = q(real ? 12 : 7), nB = q(real ? 11 : 9), HN = nA + nE + nO + nB, half = [];
  for (let i = 0; i < nA; i++) half.push(phiIn * i / nA);
  for (let i = 0; i <= nE; i++) { const u = i / nE * 2 - 1, s = lerp(u, Math.sin(u * Math.PI / 2), .75); half.push(S.phiAt(xc + hw * s, EYE_T)); }
  for (let i = 1; i <= nO; i++) half.push(lerp(phiOut, Math.PI / 2, i / nO));
  for (let i = 1; i <= nB; i++) half.push(lerp(Math.PI / 2, Math.PI, i / nB));
  half[nA] = phiIn; half[nA + nE] = phiOut;
  const NC = 2 * HN + 1, rows = [0], seg = real ? [4, 5, 8, 15, 24, 13, 14, 7, 5, 6, 7, 6, 8, 4] : [4, 4, 5, 9, 9, 8, 8, 5, 3, 3, 3, 2, 4, 3];
  let rowEye, rowMouth;
  seg.forEach((n, k) => { if (k === EYE_T) rowEye = rows.length - 1; if (k === MOUTH_T) rowMouth = rows.length - 1; const m = q(n); for (let i = 1; i <= m; i++) { const u = i / m; rows.push(k + (!real || i === m ? u : k === 4 ? 1 - Math.pow(1 - u, 1.45) : k === 3 ? 1 - Math.pow(1 - u, 1.35) : k === 6 ? Math.pow(u, 1.3) : u)); } });
  const V = [], vid = (i, j) => i * NC + j, lowEye = {}, lowMouth = {};
  const colPhi = j => Math.sign(j - HN) * half[Math.abs(j - HN)];
  rows.forEach((t, i) => { for (let j = 0; j < NC; j++) V.push({ t, j, phi: colPhi(j), row: i, low: false }); });
  for (let j = 0; j < NC; j++) {
    const c = Math.abs(j - HN);
    if (c > nA && c < nA + nE) { lowEye[j] = V.length; V.push({ t: EYE_T, j, phi: colPhi(j), row: rowEye, low: true }); }
    if (c < nA) { lowMouth[j] = V.length; V.push({ t: MOUTH_T, j, phi: colPhi(j), row: rowMouth, low: true }); }
  }
  const x6 = Math.abs(S.surf(phiIn, MOUTH_T, [0, 0, 0])[0]);
  for (const v of V) {
    const a = S.surf(v.phi, v.t, [0, 0, 0]); v.x = a[0]; v.y = a[1]; v.z = a[2];
    v.front = Math.abs(v.phi) < 1.45 && v.t > 1.8 && v.t < 9.5;
    const e = S.surf(v.phi, EYE_T, [0, 0, 0]); v.side = v.phi >= 0 ? 'L' : 'R'; v.s = (Math.abs(e[0]) - xc) / hw; v.ye = e[1];
    const m = S.surf(v.phi, MOUTH_T, [0, 0, 0]); v.mx = m[0]; v.my = m[1]; v.ms = v.phi / phiIn;
  }
  const idx = [];
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < NC - 1; j++) {
    const top = c => i === rowEye && lowEye[c] !== undefined ? lowEye[c] : i === rowMouth && lowMouth[c] !== undefined ? lowMouth[c] : vid(i, c);
    const a = top(j), b = top(j + 1), c = vid(i + 1, j), d = vid(i + 1, j + 1);
    if (i > 0) idx.push(a, c, b); idx.push(b, c, d);
  }
  // Eyelid thickness: a lip of skin folded back behind each eye opening.
  const rim = [];
  for (const sg of [1, -1]) {
    const loop = []; for (let c = nA; c <= nA + nE; c++) loop.push([vid(rowEye, HN + sg * c), 1]);
    for (let c = nA + nE - 1; c > nA; c--) loop.push([lowEye[HN + sg * c], -1]);
    const st = V.length + rim.length; loop.forEach(([src, d]) => { rim.push([src, 0, 0], [src, d * (real ? .006 : .012), real ? -.034 : -.075]); });
    const n = loop.length; for (let i = 0; i < n; i++) { const a = st + i * 2, b = st + (i + 1) % n * 2; sg > 0 ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const inside = s => Math.abs(s) < 1 ? Math.sqrt(1 - s * s) : 0;
  const jawW = (t, ms, phi, low) => {
    if (t > 11) return 0; const r = smooth(5.6, 7.2, t), side = 1 - smooth(.35, 1.45, Math.abs(phi)), k = inside(ms);
    const v = (low || t > MOUTH_T + 1e-6) ? lerp(r, 1, k) : r * (1 - k); return v * side * (1 - smooth(8.6, 10.6, t));
  };
  const nV = V.length + rim.length, cache = {};
  function skin(e) {
    const P = new Float32Array(nV * 3), out = [0, 0, 0], nrm = [0, 0, 0], m = e.m;
    for (let i = 0; i < V.length; i++) {
      const v = V[i]; let dx = 0, dy = 0;
      if (v.front) {
        if (v.t < 5.4 && v.s > -2 && v.s < 2.2) {
          const d = v.y - v.ye, up = d > 1e-6 || (v.row === rowEye && !v.low), o = Math.abs(v.s), key = v.side + v.j, l = lids(clamp(v.s, -1, 1), e[v.side]);
          const k = (o > 1 ? fall((o - 1) / 1) : 1) * (1 - smooth(phiOut + .02, phiOut + .20, Math.abs(v.phi))); dy += (up ? l[0] : l[1]) * k * fall(Math.abs(d) / (real ? up ? (cel ? .22 : .17) : cel ? .17 : .13 : up ? .46 : .30));
        }
        if (v.t > 4.7 && Math.abs(v.mx) < .5) {
          const d = v.y - v.my, up = d > 1e-6 && v.t < MOUTH_T || (v.row === rowMouth && !v.low), o = Math.abs(v.ms), cl = clamp(v.ms, -1, 1), l = lips(cl, m);
          const k = o > 1 ? fall((Math.abs(v.mx) - x6) / .24) : 1, f = fall(Math.abs(d) / (up ? .15 : .24));
          dx += (o > 1 ? (m.w - x6) * Math.sign(v.ms) * k : m.w * v.ms - v.mx) * f;
          dy += ((up ? l[0] : l[1]) + (up ? 0 : m.jaw * jawW(MOUTH_T, cl, v.phi, true))) * k * f;
        }
      }
      let phi = v.phi, t = v.t, x = v.x, y = v.y, z = v.z;
      if (Math.abs(dx) + Math.abs(dy) > 1e-6) { [phi, t] = S.solve(x + dx, y + dy, phi, t, 3); S.surf(phi, t, out); x = out[0]; y = out[1]; z = out[2]; }
      if (v.front) z += S.relief(x, y) * smooth(1.45, 1.1, Math.abs(v.phi)) * smooth(1.8, 2.6, v.t);
      if (real) {
        if (v.front && v.t > 4.9 && v.t < 7.2) z += S.lipShape(Math.abs(v.ms) <= 1 ? v.ms * mouthW(p) : mouthW(p) + Math.abs(v.mx) - x6, v.low ? -1e-4 : v.y - v.my) * (Math.abs(v.ms) <= 1.6 ? 1 : 0);
        if (v.front && v.t < 4 + 1e-6 && !v.low && Math.abs(v.s) < 1.3) { const d = v.y - v.ye, c = 1 - Math.min(1, Math.abs(v.s) / 1.3) ** 2; z -= .013 * (cel ? .5 : 1) * (p.crease ?? .7) * c * gauss(d - .042, .011); z += .006 * c * gauss(d - .070, .016); }
        const h = S.neckShape(phi, t); if (h) { S.normal(phi, t, nrm); x += nrm[0] * h; y += nrm[1] * h; z += nrm[2] * h; }
      }
      if (e.puff && v.front) { const g = e.puff * .06 * gauss(Math.abs(x) - .33, .13) * gauss(y + .60, .12); x += Math.sign(x) * g * .8; z += g * .7; }
      if (m.jaw) { const w = m.jaw * jawW(v.t, v.ms, v.phi, v.low); y -= w; z -= w * .22; }
      P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
    }
    rim.forEach(([src, d, z], i) => { const o = (V.length + i) * 3; P[o] = P[src * 3]; P[o + 1] = P[src * 3 + 1] + d; P[o + 2] = P[src * 3 + 2] + z; });
    return P;
  }
  const uv = new Float32Array(nV * 2), tw = new Float32Array(nV);
  for (let i = 0; i < nV; i++) { const v = i < V.length ? V[i] : V[rim[i - V.length][0]]; uv[i * 2] = v.phi / (2 * Math.PI) + .5; uv[i * 2 + 1] = 1 - v.t / 14; tw[i] = v.t; }
  const calm = v => { if (!v.front) return 0; const a = Math.abs(v.x); return smooth(.05, .17, a) * (1 - smooth(.28, .46, a)) * smooth(v.my - .25, v.my - .10, v.y) * (1 - smooth(v.ye + .10, v.ye + .28, v.y)); }; // inner face: ink fades out in side view, see ink()
  const inkW = Float32Array.from({ length: nV }, (_, i) => { const v = i < V.length ? V[i] : V[rim[i - V.length][0]], w = 1 - 1.35 * calm(v);
    return i >= V.length || v.row === rowEye && Math.abs(v.s) <= 1.02 ? Math.min(w, 0) : v.row === rowMouth && Math.abs(v.ms) <= 1.02 ? Math.min(w, .25) : w; }); // lids and lips have their own ink
  const under = Float32Array.from({ length: nV }, (_, i) => { if (!cel || i >= V.length) return 0; const v = V[i], f = Math.abs(v.phi), u = Math.min(39.99, f / 1.6 * 40), n = Math.floor(u), d = v.t - lerp(S.jawLine[n], S.jawLine[n + 1], u - n); return smooth(.10, .75, d) * (1 - smooth(9.3, 10.2, v.t)) * smooth(.28, .48, f) * (1 - smooth(1.75, 2.0, f)); }); // skin under the jaw is never inked, from any view
  parts.push({ name: 'Face', mat: 'skin', idx, uv, eval: skin, ring: tw, inkW, under, seam: [rows.length, NC] });

  // ---- helpers for thin surface-hugging pieces -------------------------------
  const strip = (n, m = 2) => { const id = []; for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; id.push(a, b, a + 1, a + 1, b, b + 1); } return id; };
  const flip = id => { const o = []; for (let i = 0; i < id.length; i += 3) o.push(id[i], id[i + 2], id[i + 1]); return o; };
  const gridUV = (n, m) => { const u = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) u.push(i / (n - 1), j / (m - 1)); return u; };
  const sideOf = { L: 1, R: -1 };
  const lidPoint = (sd, s, v, up) => { const x = xc + hw * s, l = lids(s, v), y = slitY(S.phiAt(Math.max(.02, x), EYE_T)); return [x, y + (up ? l[0] : l[1])]; };
  const eyeMidY = slitY(S.phiAt(xc, EYE_T));

  for (const sd of ['L', 'R']) {
    const sg = sideOf[sd], N = q(16), M = q(12), fix = id => sg > 0 ? id : flip(id);
    // Eye white
    const white = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const s = lerp(-1.14, 1.14, i / N), y = eyeMidY + tilt * s + lerp(-Lh - (real ? .02 : .05), H * 1.18 + (real ? .02 : .05), j / M), a = S.on(xc + hw * s, y, real ? -.016 : -.052); white.push(sg * a[0], a[1], a[2]); }
    const wp = new Float32Array(white);
    parts.push({ name: 'EyeWhite_' + sd, mat: 'white', idx: fix(strip(N + 1, M + 1)), uv: gridUV(N + 1, M + 1), eval: () => wp });
    // Iris disc riding on the curved eye
    const rn = q(5), an = q(26), ry = (H + Lh) * .5 * (p.irisSize ?? 1) * (real ? 1.12 : 1.02), rx = ry * (p.irisAspect ?? .82) * 1.06, cy = eyeMidY + (H - Lh) * .5 - .006 + ee * (real ? .004 : .012) + (cel ? .016 : 0) + (p.irisY || 0) * .03, iuv = [], iid = [];
    for (let r = 0; r <= rn; r++) for (let a = 0; a <= an; a++) { const th = a / an * Math.PI * 2, k = r / rn; iuv.push(.5 + .5 * k * Math.cos(th) * sg, .5 + .5 * k * Math.sin(th)); if (r < rn && a < an) { const A = r * (an + 1) + a, B = A + an + 1; iid.push(A, B, A + 1, A + 1, B, B + 1); } }
    const disc = (e, off, kx = 1, ky = 1) => { const o = []; for (let r = 0; r <= rn; r++) for (let a = 0; a <= an; a++) { const th = a / an * Math.PI * 2, k = r / rn * e.pupil, a3 = S.on(xc - .012 + (e.view || 0) * (cel ? .040 : .012) + sg * e.look[0] * (cel ? .046 : real ? .036 : .058) + k * rx * kx * Math.cos(th), cy + e.look[1] * (real ? .016 : .042) + k * ry * ky * Math.sin(th), off); o.push(sg * a3[0], a3[1], a3[2]); } return o; };
    parts.push({ name: 'Iris_' + sd, mat: 'iris' + sd, idx: fix(iid), uv: iuv, eval: e => new Float32Array(disc(e, real ? -.0095 : -.040)) });

    // Upper lash: tapered band with an outer flick, optional spikes
    const LN = q(20), more = p.lashPlus || 0, thick = (cel ? .030 : real ? .0155 : .036) * (1 + (p.lashThick || 0) * .8 + more * .28), flick = (p.lashFlick ?? .4) + more * .55, spikes = Math.round((p.lashCount || 0) * 4 + more * 3), id = strip(LN + 1, 3);
    for (let k = 0; k < spikes; k++) { const b = (LN + 1) * 3 + k * 3; id.push(b, b + 1, b + 2); }
    const base2 = (LN + 1) * 3 + spikes * 3, low = strip(LN + 1, 2).map(i => i + base2), crs = strip(LN + 1, 2).map(i => i + base2 + (LN + 1) * 2);
    id.push(...low, ...crs);
    const lash = e => {
      const v = e[sd], o = [], xm = S.ring(EYE_T)[2] * .93, put = (x, y, off) => { const a = S.on(clamp(x, .01, xm), y, off); o.push(sg * a[0], a[1], a[2]); }, shut = Math.max(v.blink, v.smile);
      for (let i = 0; i <= LN; i++) {
        const s = lerp(-1.03, 1.0 + .22 * flick, i / LN), ov = Math.max(0, s - 1), [x, y] = lidPoint(sd, Math.min(s, 1), v, true), u = i / LN;
        const xx = x + ov * hw, yy = y + ov * hw * lerp(.55, -.1, shut) * (1 + tilt * 4), pr = thick * (lerp(.28, .62, ee) + lerp(.72, .38, ee) * Math.pow(u, .7)) * (1 - smooth(.86, 1, u) * .95) * smooth(-.02, .12, u) * (1 - .25 * shut);
        put(xx, yy - .005 * (1 - ov * 4) * (real ? .5 : 1), .004); put(xx + pr * .12, yy + pr * .5, real ? .010 : .016); put(xx + pr * .25, yy + pr, real ? .004 : .007);
      }
      for (let k = 0; k < spikes; k++) { const s = .98 - k * .2, [x, y] = lidPoint(sd, s, v, true), [x2, y2] = lidPoint(sd, s - .13, v, true), len = ((cel ? .044 : real ? .026 : .055) - .004 * k) * (1 + more * .45), dn = lerp(1, -.3, shut); put(x2, y2 + thick * .5, .012); put(x, y + thick * .3, .012); put(x + len * (.75 - k * .12), y + thick * .6 + len * .75 * dn, .02); }
      for (let i = 0; i <= LN; i++) { const s = lerp(-.55, 1, i / LN), [x, y] = lidPoint(sd, s, v, false), h = (cel ? .0088 : real ? .0050 : .0085) * (.3 + .7 * i / LN) * (1 + (p.lashThick || 0) * .5) * (1 - shut); put(x, y + .002, .005); put(x, y - h, .007); }
      for (let i = 0; i <= LN; i++) { const s = lerp(-.8, .92, i / LN), [x, y] = lidPoint(sd, s, v, true), g = thick + (real && !cel ? .022 : lerp(.024, .012, shut)), h = (cel ? .0075 : real ? .0042 : .0065) * Math.sin(Math.PI * i / LN) * (p.crease ?? .7); put(x + .004, y + g, .004); put(x + .004, y + g + h, .005); }
      return new Float32Array(o);
    };
    parts.push({ name: 'Lash_' + sd, mat: 'lash', idx: fix(id), uv: null, eval: lash, two: true });

    // Brow
    const BN = q(14), bw = (cel ? .172 : real ? .150 : .165) * (1 + (p.browLength || 0) * .3), bt = (cel ? .046 : real ? .044 : .036) * (1 + (p.browThick || 0) * .8), by = eyeMidY + H + (cel ? .066 : real ? .062 : .115 - .035 * ee) + (p.browY || 0) * .05;
    const brow = e => {
      const v = e['b' + sd], o = [];
      for (let i = 0; i <= BN; i++) {
        const u = i / BN, s = u * 2 - 1, inn = (1 - s) / 2, x = xc + .012 + bw * s - v.knit * .035 - v.ang * .018;
        const y = by + (p.browArch ?? .5) * lerp(.045 * (1 - Math.pow(Math.abs(s - .25), 1.8)), .075 * (s < .4 ? (s + 1) / 1.4 : 1 - (s - .4) * 1.1) - .03, ee) + (p.browTilt || 0) * .035 * s + v.up * .065 + v.ang * (real ? .6 : 1) * (.03 * s - .092 * inn * inn - .012) + v.sad * (.075 * inn - .048 * (1 - inn)) - v.knit * .012 * inn;
        const h = bt * lerp(.35 + .65 * Math.pow(1 - u, .6), 1.15 * (1 - .55 * u), ee) * smooth(-.04, lerp(.08, .03, ee), u) * (1 - lerp(.75, .97, ee) * smooth(lerp(.7, .5, ee), 1, u));
        for (const [k, off] of (real ? [[-1, .003], [0, .012], [1, .003]] : [[-1, .010], [0, .022], [1, .010]])) { const a = S.on(Math.max(.012, x), y + k * h * .5 + .003 * k * v.ang, off); o.push(sg * a[0], a[1], a[2]); }
      }
      return new Float32Array(o);
    };
    parts.push({ name: 'Brow_' + sd, mat: 'brow', idx: fix(strip(BN + 1, 3)), uv: null, eval: brow, two: true });
    sd === 'L' && (cache.iris = {}); cache.iris[sd] = { iid: fix(iid), iuv, disc };
  }

  // ---- mouth ---------------------------------------------------------------
  const rest = MOUTH_T, myAt = x => S.surf(S.phiAt(Math.min(Math.abs(x), .4), MOUTH_T), MOUTH_T, [0, 0, 0])[1];
  const lipPoint = (s, m, up, dy = 0, off = 0) => { const w = clamp(s, -1, 1), x = m.w * s, l = lips(w, m), j = up ? 0 : m.jaw * inside(w), a = S.on(x, myAt(x) + (up ? l[0] : l[1] + j) + dy, off); a[1] -= j; a[2] -= j * .22; if (real) a[2] += S.lipShape(w * mouthW(p), up ? 0 : -1e-4); return a; };
  const MN = q(16);
  { // cavity
    const loopN = MN * 2, D = [[1, -.004], [1, -.05], [.86, -.13], [.45, -.2]], id = [];
    for (let r = 0; r < D.length - 1; r++) for (let i = 0; i < loopN; i++) { const a = r * loopN + i, b = r * loopN + (i + 1) % loopN; id.push(a, a + loopN, b, b, a + loopN, b + loopN); }
    const tip = D.length * loopN; for (let i = 0; i < loopN; i++) id.push((D.length - 1) * loopN + i, tip, (D.length - 1) * loopN + (i + 1) % loopN);
    parts.push({
      name: 'MouthInner', mat: 'cavity', idx: id, uv: null, two: true, eval: e => {
        const L = []; for (let i = 0; i < MN; i++) L.push(lipPoint(-1 + 2 * i / MN, e.m, true)); for (let i = 0; i < MN; i++) L.push(lipPoint(1 - 2 * i / MN, e.m, false));
        const c = [0, 0, 0]; L.forEach(a => a.forEach((k, i) => { c[i] += k / loopN; })); const o = [];
        for (const [k, z] of D) for (const a of L) o.push(c[0] + (a[0] - c[0]) * k, c[1] + (a[1] - c[1]) * k, a[2] + z); o.push(c[0], c[1], c[2] - .21); return new Float32Array(o);
      }
    });
  }
  { // teeth
    const row = strip(MN + 1, 2), tuv = [], id = [...row.map(i => i), ...row.map(i => i + (MN + 1) * 2)];
    parts.push({
      name: 'Teeth', mat: 'teeth', idx: id, uv: (() => { for (const up of [0, 1]) for (let i = 0; i <= MN; i++) tuv.push(i / MN, up ? 1 : 0, i / MN, up ? 0 : 1); return tuv; })(), two: true, eval: e => {
        const o = [], m = e.m; for (const up of [true, false]) for (let i = 0; i <= MN; i++) {
          const s = lerp(-.93, .93, i / MN), th = (up ? m.tU : m.tL) * (.35 + .65 * inside(s)) * (1 + fang * 1.1 * gauss(Math.abs(s) - .52, .07)) + (up ? fang * .012 * gauss(Math.abs(s) - .52, .07) : 0), lim = Math.max(0, lips(s, m)[0] - lips(s, m)[1]), h = Math.min(th, lim * .96);
          const sh = h > .004 ? h : -.012, a = lipPoint(s, m, up, up ? .006 : -.006, -.016), b = lipPoint(s, m, up, up ? -sh : sh, -.022); up ? o.push(...a, ...b) : o.push(...b, ...a);
        } return new Float32Array(o);
      }
    });
  }
  { // tongue
    const A = q(14), B = q(8), id = []; for (let i = 0; i < B; i++) for (let j = 0; j < A; j++) { const a = i * (A + 1) + j, b = a + A + 1; id.push(a, a + 1, b, b, a + 1, b + 1); }
    parts.push({
      name: 'Tongue', mat: 'tongue', idx: id, uv: null, eval: e => {
        const m = e.m, c = lipPoint(0, m, false), k = m.tongue, to = e.tongueOut, rx = m.w * .60, ry = .012 + .036 * k * (1 - to), rz = .055, o = [];
        const cx = c[0], cy = c[1] + (k ? .008 : .0) - (1 - k) * .012 + to * .008, cz = c[2] - .085 + to * .035;
        for (let i = 0; i <= B; i++) for (let j = 0; j <= A; j++) {
          const th = i / B * Math.PI, ph = j / A * Math.PI * 2; let x = Math.sin(th) * Math.cos(ph), y = Math.cos(th), z = Math.sin(th) * Math.sin(ph), f = Math.max(0, z);
          o.push(cx + x * rx * lerp(1, .82, to), cy + y * ry - to * f * f * .075 - to * .004, cz + z * rz * (1 + to * f * .9));
        } return new Float32Array(o);
      }
    });
  }
  { // ink line on the lips, plus optional lip colour
    const id = [...strip(MN + 1, 2), ...strip(MN + 1, 2).map(i => i + (MN + 1) * 2)];
    parts.push({
      name: 'MouthLine', mat: 'line', idx: id, uv: null, two: true, eval: e => {
        const o = [], m = e.m; for (const up of [true, false]) for (let i = 0; i <= MN; i++) { const s = lerp(-1.06, 1.06, i / MN), h = (real && !cel ? up ? .0062 : .0030 : up ? .0095 : .006) * (.3 + .7 * inside(s / 1.07)); const a = lipPoint(s, m, up, up ? h * .75 : .001, .005), b = lipPoint(s, m, up, up ? -h * .25 : -h, .005); o.push(...a, ...b); } return new Float32Array(o);
      }
    });
    const f = real ? 0 : p.lipFull || 0; if (f > .02) parts.push({
      name: 'Lips', mat: 'lip', idx: id, uv: null, two: true, eval: e => {
        const o = [], m = e.m; for (const up of [true, false]) for (let i = 0; i <= MN; i++) { const s = lerp(-1, 1, i / MN), k = inside(s), h = f * (up ? .026 * k * (1 - .35 * gauss(s, .16)) : .034 * k); const a = lipPoint(s, m, up, up ? h : 0, .003), b = lipPoint(s, m, up, up ? 0 : -h, .003); o.push(...a, ...b); } return new Float32Array(o);
      }
    });
  }

  if ((p.extras || []).includes('Half mask')) { // cloth pulled tight from the bridge of the nose to the chin: it spans every hollow and nothing can poke through
    const n = Math.max(15, q(20)), k = Math.max(15, Math.round(q(48) / 2)) * 2, id = strip(n + 1, k + 1), zc = -.12, W = k + 1;
    parts.push({ name: 'Mask', mat: 'accent', idx: id, uv: null, two: true, own: true, eval: e => {
      const Y = new Float32Array((n + 1) * W), R = new Float32Array(Y.length), A = new Float32Array(Y.length), v = [0, 0, 0], nn = [0, 0, 0];
      for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) { const phi = lerp(-2.05, 2.05, j / k), a = Math.abs(phi), t = lerp(4.24 + .40 * smooth(.0, .46, a) + .06 * smooth(.3, .9, a), 10.5, Math.pow(i / n, 1.12)), c = i * W + j; let r = -1; // the farthest the face reaches between this thread and the next
        for (const [di, dj] of [[0, 0], [.33, 0], [-.33, 0], [0, .25], [0, -.25], [.5, .5], [-.5, .5], [0, .5], [.5, -.5], [-.5, -.5], [0, -.5]]) { const f = phi + dj * 4.1 / k, T = Math.max(4.4, t + di * 6 / n); S.surf(f, T, v); if (Math.abs(f) < 1.3) v[2] += S.relief(v[0], v[1]); if (e.view) S.sideWarp(v); const h = Math.hypot(v[0], v[2] - zc); if (!di && !dj) { Y[c] = v[1]; A[c] = Math.atan2(v[0], v[2] - zc); } r = Math.max(r, h); } R[c] = r; void nn; }
      // stretch it: down each thread, then around the face
      const H = R.slice(); for (let j = 0; j <= k; j++) for (let i = 0; i < n; i++) for (let m = i + 2; m <= n; m++) { const p0 = i * W + j, p1 = m * W + j; if (Y[p0] - Y[p1] > .85) break; for (let c = i + 1; c < m; c++) { const q0 = c * W + j, u = (Y[p0] - Y[q0]) / (Y[p0] - Y[p1] || 1); if (u > 0 && u < 1) H[q0] = Math.max(H[q0], lerp(R[p0], R[p1], u)); } }
      const G = H.slice(); for (let i = 0; i <= n; i++) for (let j = 0; j < k; j++) for (let m = j + 2; m <= k; m++) { const p0 = i * W + j, p1 = i * W + m, d = A[p1] - A[p0]; if (d > 1.25) break; for (let c = j + 1; c < m; c++) { const q0 = i * W + c, a = A[q0] - A[p0]; if (a <= 0 || a >= d) continue; const r = H[p0] * H[p1] * Math.sin(d) / (H[p0] * Math.sin(a) + H[p1] * Math.sin(d - a)); if (r > G[q0]) G[q0] = r; } }
      const o = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) { const c = i * W + j, a = Math.abs(A[c]), u = i / n, s = (G[Math.max(0, i - 1) * W + j] + G[Math.min(n, i + 1) * W + j] + G[i * W + Math.max(0, j - 1)] + G[i * W + Math.min(k, j + 1)]) / 4, folds = .010 * smooth(.45, 1.0, a) * Math.sin(u * 15 + a * 3.2) * smooth(.05, .3, u), r = Math.max(G[c] + .4 * (s - G[c]), G[c]) + .020 + .012 * smooth(0, .12, u) + .010 * gauss(A[c], .20) * smooth(.02, .10, u) * (1 - smooth(.35, .7, u)) + folds, t = lerp(4.6, 10.5, u), w = e.m.jaw * smooth(5.6, 7.0, t) * (1 - smooth(8.6, 10.4, t)) * (1 - smooth(.35, 1.45, a)) * 1.08; o.push(Math.sin(A[c]) * r, Y[c] - w - .030 * smooth(.42, .62, u), zc + Math.cos(A[c]) * r - w * .2); }
      return new Float32Array(o);
    } });
  }

  // ---- ears ----------------------------------------------------------------
  {
    const RN = 6, AN = q(22), id = [], elf = p.elfEars || 0, size = 1 + (p.earSize || 0) * .35, o = [], cnt = (RN + 1) * (AN + 1);
    const prof = [[0, -.018], [.35, -.022], [.6, -.012], [.76, .014], [.9, .02], [1, .004], [1.0, -.012]], back = [[1, -.012], [.7, -.05], [0, -.07]];
    const all = [...prof, ...back], euv = [];
    if (real) { // helix, antihelix, bowl, tragus and lobe
      const RR = q(16), AA = q(44), bump = (v, c, s) => gauss(v - c, s), ang = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), id2 = id, sz = (cel ? 1.14 - .09 * (p.profSoft ?? .4) : 1.14) + (p.earSize || 0) * .25, fl = (cel ? .56 : .62) + (p.earOut || 0) * .3 + elf * (cel ? .20 : 0);
      const depth = (r, th) => { const up = smooth(-1.25, -.6, th) , front = Math.exp(-(ang(th, Math.PI) ** 2) / .55), bk = 1 - front, lobe = Math.exp(-(ang(th, -1.62) ** 2) / .16);
        let d = .030 * bump(r, .90, .060) * bk * (1 - lobe * .8) - .012 * bump(r, .765, .055) * bk * (1 - lobe); d += .024 * bump(r, .60, .070) * Math.exp(-(ang(th, .25) ** 2) / 1.5) ; d -= .040 * Math.exp(-Math.pow(r / .47, 4)) ; d += .034 * bump(r, .50, .09) * Math.exp(-(ang(th, -2.95) ** 2) / .09); d += .016 * bump(r, .52, .08) * Math.exp(-(ang(th, -1.35) ** 2) / .10); d += .010 * lobe * bump(r, .75, .16); void up; return d; };
      for (const sg of [1, -1]) {
        const a = S.surf(cel ? 1.61 : 1.70, 4.62, [0, 0, 0]), st = o.length / 3, w = [fl, 0, -Math.sqrt(1 - fl * fl)], u = [.10, .960, -.26], n = [w[2] * -1, .08, w[0]];
        for (let i = 0; i <= RR + 3; i++) for (let j = 0; j <= AA; j++) {
          const th = j / AA * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), g = gauss(ang(th, 1.0), .40), rr = i <= RR ? i / RR : [1.0, .82, .30][i - RR - 1], dd = i <= RR ? depth(rr, th) + .012 * rr * rr : [-.012, -.030, -.040][i - RR - 1];
          euv.push(.5 + .47 * c * Math.min(1, i / RR), .5 + .47 * s * Math.min(1, i / RR)); const lob = smooth(-.35, -1, s); let W = .088 + (cel ? .106 : .092) * c * (1 + .16 * s) * (1 - (cel ? .26 : .42) * lob) - .018 * lob + g * elf * .26, U = .172 * s * (s < 0 ? 1.04 : 1) * (1 - .10 * c) + g * elf * .15;
          W = .078 + (W - .078) * rr; U = -.012 + (U + .012) * rr; W *= sz; U *= sz;
          o.push(sg * (a[0] - (cel ? -.006 : .028) + w[0] * W + u[0] * U + n[0] * dd), a[1] + (cel ? .062 + (p.earY || 0) * .06 : .02) + u[1] * U + n[1] * dd, a[2] + w[2] * W + u[2] * U + n[2] * dd);
        }
        for (let i = 0; i < RR + 3; i++) for (let j = 0; j < AA; j++) { const A = st + i * (AA + 1) + j, B = A + AA + 1; sg > 0 ? id2.push(A, B, A + 1, A + 1, B, B + 1) : id2.push(A, A + 1, B, A + 1, B + 1, B); }
      }
    } else
    for (const sg of [1, -1]) {
      const a = S.surf(1.60, 4.55, [0, 0, 0]), st = o.length / 3, w = [.60, 0, -.80], u = [.06, .975, -.21], n = [.79, .1, .60];
      for (const [r, d] of all) for (let j = 0; j <= AN; j++) {
        const th = j / AN * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), g = gauss(th - .95, .42);
        let W = (.082 + .078 * c * (1 + .28 * s)) * size + g * elf * .30 * r, U = (.165 * s * (s < 0 ? .95 : 1)) * size * (1 - .12 * c) + g * elf * .16 * r + .02;
        W = .075 + (W - .075) * r; U = .01 + (U - .01) * r; const k = .72 + .28 * size;
        o.push(sg * (a[0] - .035 + w[0] * W + u[0] * U + n[0] * d * k), a[1] + u[1] * U + n[1] * d, a[2] + w[2] * W + u[2] * U + n[2] * d * k);
      }
      for (let i = 0; i < all.length - 1; i++) for (let j = 0; j < AN; j++) { const A = st + i * (AN + 1) + j, B = A + AN + 1; sg > 0 ? id.push(A, B, A + 1, A + 1, B, B + 1) : id.push(A, A + 1, B, A + 1, B + 1, B); }
    }
    const P = new Float32Array(o); parts.push({ name: 'Ears', mat: 'ear', idx: id, uv: euv.length ? euv : null, eval: () => P });
  }

  { // moustache and beard ride on the jaw and lips
    const B = buildBeard(p, S, detail); if (B) { const Q = B.pos, my = S.surf(0, MOUTH_T, [0, 0, 0])[1], c0 = neutral(p).m.corner;
      parts.push({ ...B, eval: e => { const m = e.m, o = new Float32Array(Q); for (let i = 0; i < o.length; i += 3) { const a = Math.abs(o[i]), d = o[i + 1] - my, low = smooth(.012, -.035, d), side = 1 - smooth(.22, .54, a), near = 1 - smooth(.10, .30, a), J = m.jaw * low * side; o[i + 1] += (d > 0 ? m.up * .75 * fall(d / .18) : 0) * near - m.lo * low * fall(-d / .26) * near - J + (m.corner - c0) * (Math.pow(Math.min(1.2, a / m.w), 1.6) - .3) * fall(Math.abs(d) / .16) * near; o[i + 2] -= J * .22; } return o; } }); } }

  // Side-view corrective: every face part follows the same drawn profile.
  const chinY = S.surf(0, S.jawLine ? S.jawLine[0] : 8, [0, 0, 0])[1] + .05; for (const q of parts) if (q.name !== 'Ears') { const f = q.eval, drawn = /^Face$|MouthLine/.test(q.name), out = /MouthLine/.test(q.name) ? .007 : 0, sink = /EyeWhite/.test(q.name) ? .012 : /Iris/.test(q.name) ? .004 : 0; q.eval = e => { if (e.combo) { const n = neutral(p), rest = f(n), sideRest = q.eval({ ...n, view: 1, loose: 1 }), open = { ...e, combo: 0 }, a = f(open), b = q.eval({ ...open, view: 1, loose: 1 }), o = new Float32Array(rest); if (a === rest) return a; for (let i = 0; i < o.length; i++) o[i] += b[i] - a[i] - sideRest[i] + rest[i]; if (e.combo === 1) for (let i = 0; i < o.length; i += 3) { const x = Math.abs(a[i]), y = a[i + 1], my = S.surf(0, MOUTH_T)[1], g = gauss(Math.max(0, .15 - x) + Math.max(0, x - .19), .045) * gauss(Math.max(0, Math.abs(y - my + .08) - .07), .035); if (a[i + 2] > .2) { o[i + 2] -= .115 * g; if (x < .26) { o[i + 1] -= .034 * gauss(Math.max(0, Math.abs(y - my - .045) - .015), .022); o[i + 2] -= .016 * gauss(y - my - .05, .03) * gauss(x, .1); } } } return o; }
    const a = f(e); if (!e.view || q.own) return a; const o = new Float32Array(a), v = [0, 0, 0]; for (let i = 0; i < o.length; i += 3) { v[0] = o[i]; v[1] = o[i + 1]; v[2] = o[i + 2]; if (q.name === 'Beard') { const y = Math.max(v[1], chinY), z = v[1] < chinY ? Math.max(v[2], .40) : v[2]; v[1] = y; v[2] = z; S.sideWarp(v); o[i] = v[0]; o[i + 1] += v[1] - y; o[i + 2] += (v[2] - z) * (1 - smooth(.30, .50, Math.abs(o[i]))); continue; } S.sideWarp(v, drawn && !e.loose); o[i] = v[0] + Math.sign(v[0]) * out * Math.min(1, Math.abs(v[0]) / .03); o[i + 1] = v[1]; o[i + 2] = v[2] - sink; } return o; }; }

  // ---- anime effects: hidden inside the head until their shape is raised --------
  {
    const G = 5, id = [], uv = [], defs = [], cell = (k, u, v) => [(k % 4 + u) / 4, 1 - (Math.floor(k / 4) + 1 - v) / 2];
    const patch = (k, x, y, w, h, off, flipX) => { const st = uv.length / 2; for (let i = 0; i <= G; i++) for (let j = 0; j <= G; j++) uv.push(...cell(k, flipX ? 1 - i / G : i / G, j / G)); strip(G + 1, G + 1).forEach(i => id.push(st + i)); defs.push({ k, x, y, w, h, off }); };
    const cheek = eyeMidY - Lh - .085;
    for (const s of [1, -1]) { patch(0, s * (xc + .055), cheek, .27, .135, .008, s < 0); patch(1, s * (xc + .01), eyeMidY - Lh - .17, .23, .40, .012, s < 0); }
    patch(2, -.50, .20, .17, .24, .13); patch(3, .40, .40, .24, .24, .23); patch(7, 0, .10, 1.02, .58, .012);
    const eyes = [[4, 'heartEyes', 1.15, 1], [5, 'starEyes', 1.1, 1], [6, 'dizzyEyes', 1.2, 1]];
    const gridN = uv.length / 2; for (const [k] of eyes) for (const sd of ['L', 'R']) { const st = uv.length / 2, C = cache.iris[sd]; for (let i = 0; i < C.iuv.length; i += 2) uv.push(...cell(k, .5 + (C.iuv[i] - .5) * .98, .5 + (C.iuv[i + 1] - .5) * .98)); C.iid.forEach(i => id.push(st + i)); }
    parts.push({
      name: 'Effects', mat: 'fx', idx: id, uv, two: true, eval: e => {
        const o = []; for (const d of defs) { const k = e.fx[FX[d.k]] || 0; for (let i = 0; i <= G; i++) for (let j = 0; j <= G; j++) { if (!k) { o.push(0, 0, -.1); continue; } const x = d.x + (i / G - .5) * d.w, y = d.y + (j / G - .5) * d.h, a = S.on(Math.abs(x), y, d.off); o.push(lerp(0, Math.sign(x) * a[0], k), lerp(0, a[1], k), lerp(-.1, a[2], k)); } }
        for (const [n, key, kx, ky] of eyes) for (const sd of ['L', 'R']) { const k = e.fx[key] || 0; if (k) { const a = cache.iris[sd].disc({ ...e, pupil: 1 }, -.030, kx, ky); for (let i = 0; i < a.length; i += 3) o.push(a[i] * k, a[i + 1] * k, lerp(-.1, a[i + 2], k)); } else for (let i = 0; i < cache.iris[sd].iuv.length / 2; i++) o.push(0, 0, -.1); }
        return new Float32Array(o);
      }
    });
  }
  return { parts, S, eye: { xc, y: eyeMidY, hw, H, Lh } };
}
