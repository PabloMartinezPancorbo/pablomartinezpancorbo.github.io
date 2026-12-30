// hair.js: hair built from tapered clumps. Three ways to lay a clump:
//   comb: hugs the scalp from the crown, then falls free (fringes, layers, long hair)
//   flow: leaves the scalp in a direction and bends (spikes, quiffs, tails)
//   arc:  pulled tight over the scalp to a tie point (ponytails, buns, slick back)
import { rng, clamp, lerp, smooth } from './surface.js?v=426c137f';
import { STYLES, toolkit } from './styles.js?v=426c137f';

export const FRINGES = ['Messy', 'Curtain', 'Side swept', 'Blunt', 'Choppy', 'Spiky', 'One eye', 'Quiff', 'Slick back', 'Wispy', 'Shards', 'Fangs', 'Swept up', 'None'];
export const BACKS = ['Short', 'Wild', 'Windswept', 'Long wild', 'Top knot', 'Spiky', 'Hero spikes', 'Undercut', 'Bob', 'Wolf cut', 'Curly', 'Long', 'Long wavy', 'Ponytail', 'High ponytail', 'Twin tails', 'Buns', 'Braid', 'Pixie', 'Soft Buzz', 'Buzz', 'Bald', ...Object.keys(STYLES)];
/** The fringe that is really worn: styles with a front of their own (or a shaved one) take none. */
export const fringeOf = p => p.back === 'Bald' || STYLES[p.back] && !STYLES[p.back].front ? 'None' : p.fringe;
/** No hair over the brow: used for the drawn shadow of a fringe. */
export const openBrow = p => /Buzz|Bald|Undercut/.test(p.back) || /None|Slick|Swept|Quiff/.test(fringeOf(p));

export const BEARDS = ['None', 'Stubble', 'Moustache', 'Handlebar', 'Goatee', 'Van Dyke', 'Chin strap', 'Short beard', 'Full beard', 'Long beard', 'Mutton chops'];
/** Moustache and beard as sculpted locks. Kept apart from the scalp hair because it has to move with the jaw. */
export function buildBeard(p, S, detail) { return !p.beard || /None|Stubble/.test(p.beard) || (p.extras || []).includes('Half mask') ? /* a beard stays under the cloth */ null : buildHair({ ...p, beardOnly: true, fringe: 'None', back: 'Bald', sideLocks: 0, ahoge: 0, clump: 0 }, S, detail)[0]; }

/** Painted hairline: scalp is coloured where t is smaller than this. */
export function hairlineT(phi, p) {
  if (p.back === 'Bald') return 0; if (fringeOf(p) !== p.fringe) p = { ...p, fringe: 'None' };
  const a = Math.abs(phi), front = 2.22 + .12 * Math.cos(a * 5) - (p.fringe === 'Quiff' || p.fringe === 'Slick back' || p.fringe === 'Swept up' ? .0 : -.15) + (/Quiff|Slick|Swept up|None/.test(p.fringe) ? .34 : p.sculpt ? -.12 : .06) * (p.edge || 0);
  let t = lerp(front, 2.7, smooth(.55, 1.0, a)); t = p.cel ? lerp(t, 4.95, Math.pow(clamp((a - .98) / .36), 1.5)) : lerp(t, 4.7, smooth(1.0, 1.22, a)); t = lerp(t, p.cel ? 3.72 : 3.55, p.cel ? smooth(1.41, 1.50, a) : smooth(1.42, 1.52, a)); return lerp(t, 7.0, p.cel ? smooth(1.68, 1.96, a) : smooth(1.72, 2.2, a));
}

const norm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function buildHair(p, S, detail = 1) {
  const X = p.beardOnly ? null : STYLES[p.back]; if (X && !X.front) p = { ...p, fringe: 'None', ahoge: 0, sideLocks: 0 };
  if (p.back === 'Bald') p = { ...p, fringe: 'None', ahoge: 0, sideLocks: 0 }; // nothing grows on a bald head
  if (p.back === 'Pixie') p = { ...p, back: 'Short', hairLength: .12, hairVolume: (p.hairVolume || 0) * .5 - .28, hairMess: Math.min(.3, p.hairMess ?? .3), sideLocks: Math.max(.22, p.sideLocks || 0) }; else if (p.back === 'Soft Buzz') p = { ...p, sideLocks: 0 };
  const r = rng((p.seed || 1) * 7919 + 13), pos = [], uv = [], idx = [], tie = { pos: [], idx: [] }, petals = { pos: [], idx: [] };
  const vol = (1 + (p.hairVolume || 0) * .7) * (p.cel ? 1.45 : 1), strand = [], L = p.hairLength ?? .5, mess = p.hairMess ?? .4, cw = 1 + (p.clump || 0) * .5, fl = p.fringeLength ?? .5, dens = clamp(detail + .25, .55, 1.15) * (p.cel ? 1.0 : p.sculpt ? 1.2 : 1);
  const SEG = Math.max(5, Math.round(12 * detail)), PI = Math.PI, sharp = p.hairSharp || 0, num = n => Math.max(3, Math.round(n * dens * (1 + .3 * sharp) / (1 + (p.clump || 0) * .35)));
  const j = k => (r() - .5) * 2 * k * (.35 + mess);

  /** Sculpted lock for the anime styles: thick, grooved, fattest near the middle, ending in a long hooked tip. */
  const locks = [], RING = [[-1, 0], [-.70, .62], [-.36, .50], [.04, 1], [.42, .56], [.74, .64], [1, 0], [0, -.45]], RC = RING.length, eyeY = S.on(.318, S.surf(0, 4)[1])[1], clearEyes = p.fringe !== 'One eye';
  function lock(pts, o) {
    if (clearEyes && !o.keep && !o.free) { let cut = 0; for (let i = 2; i < pts.length; i++) { const q = pts[i], a = Math.abs(q[0]); if (q[2] > .12 && a > .10 && a < .60 && q[1] < eyeY + .15 && q[1] > eyeY - .30) { cut = i; break; } } if (cut) pts = pts.slice(0, Math.max(4, cut)); } // hair never crosses the eyes
    let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]);
    const n = Math.max(6, Math.min(pts.length + 2, Math.round(13 * detail) + 1)), P = []; for (let i = 0; i < n; i++) { const f = i / (n - 1) * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(f)), v = f - k, a = pts[Math.max(0, k - 1)], b = pts[k], c = pts[k + 1], d = pts[Math.min(pts.length - 1, k + 2)]; P.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * v + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * v * v + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * v * v * v))); }
    const st = pos.length / 3, acc = r.chance(p.streaks || 0) ? 1 : 0, w = Math.min(o.w * cw * 1.02, L * .30) * (.82 + r() * .36), th = Math.max(w * .52, Math.min(o.th ?? w * .5, w * .8)), sk = (r() - .5) * .9, hook = o.hook ?? (r() < .5 ? -1 : 1) * (.10 + r() * .16) * (o.tone === .35 ? 0 : o.keep ? .35 : 1), Lh = Math.min(L, .55 + (L - .55) * .15), lift = .05 + r() * .09, root = Math.min(.8, (o.root ?? .35) + .15); let B0;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], T = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), q = P[i]; let N = o.N ? o.N : norm([q[0], Math.max(0, q[1] - .12), q[2] + .12]), B = cross(T, N); if (Math.hypot(...B) < .15) B = B0 || cross(T, [0, 0, 1]); B = norm(B);
      if (B0) { if (B[0] * B0[0] + B[1] * B0[1] + B[2] * B0[2] < 0) B = B.map(x => -x); B = norm([0, 1, 2].map(j => lerp(B0[j], B[j], .55))); } B0 = B; N = norm(cross(B, T)); const hk = o.hookTo ? Math.abs(hook) * 1.35 * (Math.sign(B[0] * o.hookTo[0] + B[1] * o.hookTo[1] + B[2] * o.hookTo[2]) || 1) : hook;
      const e = Math.pow(Math.max(0, (u - .42) / .58), 2) * Lh, sway = Math.sin(u * Math.PI * 1.1) * hk * -.22 * Lh, k = lerp(root, 1, smooth(0, .42, u)) * (o.blunt ? 1 - .20 * smooth(.55, 1, u) : Math.pow(Math.max(0, 1 - Math.pow(u, 2.1)), .92)), W = Math.max(.0012, w * k), H = Math.max(.001, th * k), c = [0, 1, 2].map(j => q[j] + B[j] * (e * hk + sway) + N[j] * e * (o.blunt ? 0 : lift));
      if (!o.free && c[2] > .1 && Math.abs(c[0]) > .3 && c[1] < eyeY + .12 && c[1] > -.7) c[0] = Math.sign(c[0]) * Math.max(Math.abs(c[0]), .53); // beside the face, not over it
      if (i > 1 && !o.free) S.pushOut(c, .012 + H * (c[1] < eyeY + .2 && c[2] > 0 ? .62 : .4));
      RING.forEach(([x, y], v) => { strand.push(y < 0 ? 0 : x, o.blunt ? u * .66 : u, sk); const nk = o.blunt && i === n - 1 ? W * [.22, 0, .34, .03, .38, .05, .26, .15][v] : 0; const e3 = [c[0] + B[0] * W * x + N[0] * H * y - T[0] * nk, c[1] + B[1] * W * x + N[1] * H * y - T[1] * nk, c[2] + B[2] * W * x + N[2] * H * y - T[2] * nk]; if (i > 1 && y >= 0 && !o.free && c[2] > -.12 && c[1] < eyeY + .25 && c[1] > -.9) S.pushOut(e3, .008 + H * .5 * y); pos.push(...e3); /* no edge of a lock cuts into the face */ uv.push(.012 + u * .47 * (o.tone ?? 1) + acc * .5, clamp((q[1] + 2.6) / 3.9, .01, .99)); });
      if (i < n - 1) for (let c = 0; c < RC; c++) { const A = st + i * RC + c, D = st + i * RC + (c + 1) % RC; idx.push(A, D, A + RC, D, D + RC, A + RC); }
    }
    locks.push(st, n, RC, acc);
    for (let c = 1; c < RC - 1; c++) { idx.push(st, st + c + 1, st + c); if (o.blunt) { const en = st + (n - 1) * RC; idx.push(en, en + c, en + c + 1); } }
  }
  /** Turn a centre line into a solid tapered blade. */
  function blade(pts, o) {
    if (p.cel) return lock(pts, o.blunt ? { ...o, hook: 0, root: .7 } : o);
    if (sharp > .2 && !o.sliver && !o.blunt && o.w > .07 && r.chance((p.cel ? .16 : .55) * sharp * dens)) { // loose slivers beside the big clumps
      const a = pts[0], z = pts[pts.length - 1], m = pts[pts.length >> 1], c = norm([m[2] + .12, 0, -m[0]]), s = r.chance(.5) ? 1 : -1, k = o.w * (.75 + r() * .5); void a; void z;
      blade(pts.map((q, i) => { const u = i / (pts.length - 1), f = s * k * u * (.5 + u * .7); return S.pushOut([q[0] + c[0] * f, q[1] - .05 * u * u * r(), q[2] + c[2] * f], .03); }), { ...o, w: o.w * .30, th: o.w * .16, ts: .1, sliver: true });
    }
    const n = pts.length, st = pos.length / 3, acc = r.chance(p.streaks || 0) ? 1 : 0, w = o.w * cw * (p.cel ? 1.22 : 1 - .16 * sharp), th = (o.th ?? w * .42), ts = o.blunt ? .9 : lerp(o.ts ?? .5, Math.min(.12, o.ts ?? .5), sharp), root = o.root ?? .35, hv = (r() - .5) * .12, stripe = r(), sk = (r() - .5) * .9;
    let B0;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], T = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), q = pts[i];
      let N = o.N ? o.N : norm([q[0], Math.max(0, q[1] - .12), q[2] + .12]); let B = cross(T, N); if (Math.hypot(...B) < .15) B = B0 || cross(T, [0, 0, 1]); B = norm(B);
      if (B0) { if (B[0] * B0[0] + B[1] * B0[1] + B[2] * B0[2] < 0) B = B.map(x => -x); B = norm([lerp(B0[0], B[0], .6), lerp(B0[1], B[1], .6), lerp(B0[2], B[2], .6)]); } B0 = B; N = norm(cross(B, T));
      const tip = u < ts ? 1 : o.blunt ? .86 : Math.pow(Math.max(0, 1 - Math.pow((u - ts) / (1 - ts), 1.7 - .6 * sharp)), .8 + .15 * sharp), k = lerp(root, 1, smooth(0, .32, u)) * tip, W = Math.max(.0015, w * k), H = Math.max(.001, th * k);
      const ring = [[-1, 0], [-.6, .62], [.06, 1], [.62, .58], [1, 0], [0, -.35]];
      ring.forEach(([x, y], c) => {
        strand.push(c === 5 ? 0 : x, u, sk);
        pos.push(q[0] + B[0] * W * x + N[0] * H * y, q[1] + B[1] * W * x + N[1] * H * y, q[2] + B[2] * W * x + N[2] * H * y);
        if (p.sculpt && !p.cel) uv.push(.012 + u * .47 * (o.tone ?? 1) + acc * .5, (stripe + c / 6 * .22) % 1); else uv.push(.012 + u * .47 * (o.tone ?? 1) + acc * .5, clamp((q[1] + 2.6 + (p.cel ? [-.10, .0, .05, .0, -.10, 0] : [-.05, .015, -.015, .03, -.04, 0])[c] + hv * (p.cel ? .7 : 1)) / 3.9, .01, .99));
      });
      if (i < n - 1) for (let c = 0; c < 6; c++) { const A = st + i * 6 + c, D = st + i * 6 + (c + 1) % 6; idx.push(A, D, A + 6, D, D + 6, A + 6); }
    }
    idx.push(st, st + 5, st + 4, st, st + 4, st + 2, st, st + 2, st + 1, st + 2, st + 4, st + 3);
  }
  function fly(pts, dir, o) {
    const n = Math.max(3, Math.round((o.seg ?? SEG) * .7)), step = o.len / n; let q = pts[pts.length - 1].slice(), d = norm(dir), tuck; const f0 = r() * 6, side = cross(d, [0, 1, 0]);
    for (let i = 1; i <= n; i++) {
      const u = i / n, g = o.g ?? 1.6, rad = norm([q[0], 0, q[2] + .12]), out = (o.out || 0) * smooth(.35, 1, u), b = o.bend || [0, -1, 0], k = clamp(g * step * 2.2, 0, .6);
      d = norm([lerp(d[0], b[0], k) + rad[0] * out * step * 5 + (o.side || 0) * rad[2] * step, lerp(d[1], b[1], k) + Math.max(0, out) * step * 1.2, lerp(d[2], b[2], k) + rad[2] * out * step * 5 - (o.side || 0) * rad[0] * step]);
      q = [q[0] + d[0] * step, q[1] + d[1] * step, q[2] + d[2] * step]; S.pushOut(q, o.gap ?? .05);
      if (collar && q[1] < -.70) { const h = clamp((q[1] + 1.24) / .5), f = 1.18 + .55 * h, R = Math.hypot(q[0] / .335, (q[2] + .18) / .44) || .01; tuck ??= R < f + .05; const k = tuck ? Math.min(1, (f - .22) / R) : Math.max(1, (f + .16) / R); q[0] *= k; q[2] = -.18 + (q[2] + .18) * k; if (tuck) q[1] = Math.max(q[1], -1.12); }
      if (o.curl) { const c = Math.sin(f0 + u * (o.freq || 9)) * o.curl, c2 = Math.cos(f0 + u * (o.freq || 9)) * o.curl; pts.push(S.pushOut([q[0] + rad[2] * c + rad[0] * c2 * .6, q[1], q[2] - rad[0] * c + rad[2] * c2 * .6], .03)); } else pts.push(q.slice());
    }
  }
  const collar = p.cel && p.top === 'High collar';
  const openEar = p.cel && !/^(Bob|Long|Long wavy|Braid|Curly|Long wild)$/.test((p.elfEars || 0) > .3 ? '' : p.back);
  function comb(o) {
    if (p.cel && !o.blunt) { // sides sweep back from the temple; the ear stays clear
      const a = Math.abs(o.phi), s = Math.sign(o.phi), k = o.keep ? 0 : smooth(.80, 1.15, a) * (1 - smooth(2.3, 2.9, a)); o = { ...o, drift: (o.drift || 0) + s * .42 * k, len: o.len * (1 + (r() - .5) * .5) };
      const e = a + .42 * k; if (openEar && !o.keep && a > 1.02 && e > 1.36 && e < 2.02 + .22 * (p.elfEars || 0)) { o.t1 = Math.min(o.t1, 3.35 + r() * .3); o.len = Math.min(o.len, .13 + r() * .08); o.ts = .08; o.out = (o.out || 0) * .4; }
    }
    const n = Math.max(4, Math.round(SEG * .7)), pts = [], P = [0, 0, 0], N = [0, 0, 0];
    for (let i = 0; i <= n; i++) { const u = i / n, phi = o.phi + (o.drift || 0) * u * u, t = lerp(o.t0 ?? .3, o.t1, u); S.surf(phi, t, P); S.normal(phi, Math.max(t, .05), N); const l = lerp(.02, o.lift ?? .07, Math.sqrt(u)) * vol + (o.puff || 0) * Math.sin(PI * u) * vol; pts.push([P[0] + N[0] * l, P[1] + N[1] * l, P[2] + N[2] * l]); }
    const a = pts[n - 1], b = pts[n]; if (o.len > .01) fly(pts, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], o); blade(pts, o);
  }
  function flow(o) {
    let q = o.at, N; if (!q && !X && o.t > 1.9 && Math.abs(o.phi) < 1.36) { let a = Math.abs(o.phi); while (a < 1.36 && o.t > hairlineT(a, p) - .12) a += .03; o = { ...o, phi: (o.phi < 0 ? -1 : 1) * a, t: a < 1.42 ? Math.min(o.t, hairlineT(Math.min(a, 1.36), p) - .12) : o.t }; } // hair grows from the scalp, never from the face
    if (!q) { q = S.surf(o.phi, o.t, [0, 0, 0]); N = S.normal(o.phi, Math.max(.05, o.t), [0, 0, 0]); q = [q[0] - N[0] * .02, q[1] - N[1] * .02, q[2] - N[2] * .02]; }
    const pts = [q.slice()], d = o.dir || N, k = o.mixN ?? 0; fly(pts, N ? [d[0] + N[0] * k, d[1] + N[1] * k, d[2] + N[2] * k] : d, o); blade(pts, o);
  }
  function arc(phi, t, end, o) {
    end = S.pushOut(end.slice(), .03);
    const n = SEG, a = S.surf(phi, t, [0, 0, 0]), pts = []; for (let i = 0; i <= n; i++) { const u = i / n; pts.push(S.pushOut([lerp(a[0], end[0], u), lerp(a[1], end[1], u), lerp(a[2], end[2], u)], lerp(-.012, o.lift ?? .05, Math.sin(PI * Math.min(1, u * 1.1) / 2)) * vol + (o.puff || 0) * Math.sin(PI * u))); }
    blade(pts, { root: .12, ts: .85, ...o });
  }
  function ball(c, R, sc = [1, 1, 1], swirl = 0, dst) {
    const A = 16, B = 10, tgt = dst || null, st = (tgt ? tgt.pos : pos).length / 3;
    for (let i = 0; i <= B; i++) for (let k = 0; k <= A; k++) { const th = i / B * PI, ph = k / A * 2 * PI, bump = 1 + (swirl ? .055 * Math.cos(ph * 5 + th * swirl) : 0), q = [c[0] + Math.sin(th) * Math.cos(ph) * R * sc[0] * bump, c[1] + Math.cos(th) * R * sc[1] * bump, c[2] + Math.sin(th) * Math.sin(ph) * R * sc[2] * bump]; if (tgt) tgt.pos.push(...q); else { pos.push(...q); strand.push(0, 0, 9); uv.push(.1 + .3 * i / B, clamp((q[1] + 2.6) / 3.9 + .012 * Math.cos(ph * 5), 0, 1)); } }
    const I = tgt ? tgt.idx : idx; for (let i = 0; i < B; i++) for (let k = 0; k < A; k++) { const a = st + i * (A + 1) + k, b = a + A + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  if (p.beardOnly) {
    const b = p.beard, my = S.surf(0, 6, [0, 0, 0])[1], JL = S.jawLine || Array(41).fill(8), J = f => { const u = Math.min(39.99, Math.abs(f) / 1.6 * 40), n = Math.floor(u); return lerp(JL[n], JL[n + 1], u - n); }, q = [0, 0, 0], N = [0, 0, 0], dn = Math.max(.6, Math.min(1, detail + .2)), nn = n => Math.max(3, Math.round(n * dn));
    const sk = (phi, t, off) => { S.surf(phi, t, q); S.normal(phi, t, N); const z = Math.abs(phi) < 1.2 ? S.relief(q[0], q[1]) * smooth(9.4, 8.2, t) : 0; return [q[0] + N[0] * off, q[1] + N[1] * off, q[2] + N[2] * off + Math.max(z, -.02)]; };
    const L = (pts, w, o = {}) => lock(pts, { w, th: w * .55, free: true, root: .12, tone: .8, hook: (r() - .5) * .16, ...o });
    /** Rows of locks laid down the cheek and over the jaw line. up: how far above it they start; drop: how far they hang below. */
    const cover = (n, from, to, up, drop, w) => { for (const s of [1, -1]) for (let i = 0; i < nn(n); i++) { const f = lerp(from, to, (i + .5) / nn(n)) + (r() - .5) * .05, T = J(f), t0 = Math.max(f < .34 ? 6.62 : 5, T - up(f)), d = drop(f) * (.8 + r() * .4), a = [0, .35, .7, 1].map((u, k) => sk(s * (f - .07 * u), lerp(t0, T + .1, u), .004 + .026 * u)), e = a[3]; a.push([e[0] * .97, e[1] - d * .5, e[2] + d * .10], [e[0] * .90, e[1] - d, e[2] + d * .04]); L(a, w * (.8 + r() * .4)); } };
    const tache = (len, fall, curl, w) => { for (const s of [1, -1]) { const y0 = my + .058; for (let i = 0; i < (curl ? 3 : 4); i++) { const u0 = i * .10, x1 = .016 + len * (.62 + i * .13), P = [0, .3, .65, 1].map(u => { const x = lerp(.010 + u0 * .22, x1, u), y = y0 - i * .008 - fall * Math.pow(u, 1.6) * (1.1 - i * .12) + .008 * Math.sin(Math.PI * u); return S.on(x, y, .012 + .014 * Math.sin(Math.PI * Math.min(1, u + .2))); }); if (curl && i === 2) { const e = P[3]; P.push([e[0] + .030, e[1] + curl * .10, e[2] + .004], [e[0] + .048, e[1] + curl * .55, e[2] + .006], [e[0] + .036, e[1] + curl * 1.05, e[2] + .012]); } L(P.map(a => [a[0] * s, a[1], a[2]]), w * (1 - i * .08), { hook: 0, root: .62 }); } } };
    const chin = (n, wd, drop, w) => { for (let i = 0; i < nn(n); i++) { const k = (i + .5) / nn(n) * 2 - 1, x = k * wd, d = drop * (1 - k * k * .62) * (.85 + r() * .3), a = [my - .098, my - .15, my - .20].map((y, j) => { const c = S.on(Math.abs(x) * (1 - j * .08), y, .008 + j * .012); return [Math.sign(x) * c[0], c[1], c[2]]; }), e = a[2]; a.push([e[0] * .9, e[1] - .05 - d * .4, e[2] + .012], [e[0] * .7, e[1] - .05 - d, e[2] - .005]); L(a, w * (.8 + r() * .4)); } };
    const soul = () => L([S.on(.001, my - .046, .008), S.on(.001, my - .066, .016), S.on(.001, my - .092, .014)], .024, { hook: 0 });
    if (/Moustache|Van Dyke|Short|Full|Long/.test(b)) tache(/Full|Long/.test(b) ? .17 : .145, /Moustache/.test(b) ? .040 : .060, 0, /Full|Long/.test(b) ? .034 : .027);
    if (b === 'Handlebar') tache(.17, .030, .070, .030);
    if (/Goatee|Van Dyke/.test(b)) { chin(7, .085, b === 'Goatee' ? .07 : .11, .034); soul(); }
    if (b === 'Handlebar') soul();
    if (b === 'Chin strap') cover(17, .02, 1.42, () => .55, () => .015, .040);
    if (b === 'Mutton chops') cover(12, .72, 1.44, f => 1.1 + .5 * smooth(.9, 1.4, f), () => .035, .058);
    if (/Short|Full|Long/.test(b)) { const k = b === 'Short beard' ? 0 : b === 'Full beard' ? 1 : 2, w = [.046, .058, .062][k]; cover([15, 16, 16][k], .03, 1.44, f => lerp(1.0, 1.75, smooth(.15, 1.3, f)) + k * .12, f => [.03, .12, .20][k] * (1 - .75 * smooth(.3, 1.35, f)), w); cover([10, 11, 12][k], .02, .95, () => .55, f => [.04, .17, .42][k] * (1 - .8 * smooth(.1, .9, f)), w * 1.05); chin([8, 9, 10][k], .16, [.04, .16, .46][k], w * .9); soul(); }
    return [{ name: 'Beard', mat: 'beard', idx, uv, strand, locks, pos: new Float32Array(pos) }];
  }
  const spread = (n, a, b, fn) => { for (let i = 0; i < n; i++) fn(lerp(a, b, n > 1 ? i / (n - 1) : .5), i, n); };
  /** All the way round the head except the fringe zone. */
  const around = (n, gap, fn) => spread(n, gap, 2 * PI - gap, (a, i, m) => fn(a > PI ? a - 2 * PI : a, i, m));

  const sw0 = p.sweep ?? 0;
  // ---- back and sides ------------------------------------------------------
  const layer = (n, gap, o) => around(num(n), gap, (phi, i) => { const f = typeof o === 'function' ? o(phi, i) : o; comb({ phi: p.cel && Math.abs(phi) < 1.16 ? Math.sign(phi || 1) * (1.16 + r() * .08) : phi + j(.08), ...f, len: f.len * (1 + j(.22)), t1: f.t1 + j(.25), side: (f.side || 0) + j(1.6), out: (f.out || 0) + j(.25) }); });
  const back = p.back, tail = (at, dir, n, o) => { at = S.pushOut(at.slice(), .05); for (let i = 0; i < num(n); i++) { const a = i / num(n) * 2 * PI, k = .055; flow({ at: [at[0] + Math.cos(a) * k, at[1] + Math.sin(a) * k * .6, at[2] + Math.sin(a) * k], dir: [dir[0] + Math.cos(a) * .42 + j(.15), dir[1] + Math.sin(a) * .25 + j(.1), dir[2] + Math.sin(a) * .42], N: undefined, g: 1.5, w: .105, th: .06, root: .5, ts: .45, gap: .06, ...o, len: o.len * (1 + j(.18)) }); } ball(at, .075, [1, 1, 1], 0, tie); };
  const parted = ends => { if (p.cel) for (const e of ends) for (let i = 0; i < num(9); i++) { const u = i / num(9); arc(Math.sign(e[0]) * (PI - .05 - .10 * u), lerp(.4, 6.7, u), e, { w: .24, th: .035, lift: .05 }); } };
  const short = (g = 1.0) => { layer(15, 1.0, { t1: 4.0, lift: .085, len: .26 + L * .3, w: .15, out: .25, g: 1.6 }); layer(15, 1.2, phi => ({ t1: Math.abs(phi) > 2 ? 5.4 : 3.5, lift: .05, len: .16 + L * .28, w: .13, out: .15 })); layer(9, .8, { t0: .15, t1: 2.6, lift: .13, len: .24 + L * .2, w: .16, out: .35, g: 1.1 }); };
  const pulled = (ends, o = {}) => { around(num(26), p.fringe === 'Slick back' || /Quiff|Swept up|None/.test(p.fringe) ? .0 : .75, phi => { const e = ends.length > 1 ? (phi >= 0 ? ends[0] : ends[1]) : ends[0]; const a = Math.abs(phi); if (p.cel && a > .98 && a < 2.0) { arc(phi, 3.10 + .10 * Math.sin(a * 9), e, { w: .085, th: .035, lift: .045, ...o }); return; } if (a > 1.36 && a < 1.7) return; arc(phi, Math.min(hairlineT(phi, p) - .1, a > 1.7 ? 6.6 : 4.4), e, { w: .125, th: .035, lift: .045, ...o }); }); };

  if (X) X.draw(toolkit({ S, p, r, L, num, comb, flow, blade, SEG, detail, pos, uv, idx, strand, tie, petals }, X, f => hairlineT(f, p)));
  else if (back === 'Short') short();
  else if (p.cel && (back === 'Spiky' || back === 'Hero spikes')) {
    const big = back === 'Hero spikes', s = sw0 < 0 ? -1 : 1, k = (big ? .62 : .50) * (.78 + L * .5), jt = a => (r() - .5) * 2 * a;
    layer(13, 1.1, { t1: 4.2, lift: .05, len: .16, w: .14, out: .1, g: 1.4, side: 0 });
    for (const [t, n, up, back0, len] of [[4.1, 9, -.10, .75, .72], [3.2, 9, .06, .85, .85], [2.35, 9, .22, .85, .95], [1.6, 8, .42, .75, 1.05], [.95, 6, .60, .62, 1.1], [.35, 3, .72, .55, 1.0]]) {
      const lo = t > 2 ? 1.30 : t > 1.2 ? .55 : .1; spread(Math.max(3, Math.round(n * Math.min(1, dens))), lo, 2 * PI - lo, a => { const phi = (a > PI ? a - 2 * PI : a) + jt(.07), x = Math.sin(phi), b = back0 * (big ? .8 : 1);
        flow({ phi, t: t + jt(.12), dir: [x * .45 + s * .14, up + (big ? .22 : .05), -b], mixN: big ? .55 : .42, bend: [x * .30 + s * .22, up * .9 + .10, -b], g: .9, len: k * len * (1 + jt(.13)), w: big ? .185 : .165, th: .095, root: .62, gap: .03, hook: .17, hookTo: [s * .15, 1, .1], side: 0 }); }); }
  } else if (back === 'Spiky' || back === 'Hero spikes') {
    const big = back === 'Hero spikes', k = (big ? .55 : p.cel ? .50 : .34) * (.75 + L * .6);
    layer(14, 1.05, { t1: 4.3, lift: .06, len: .2 + L * .15, w: .13, out: .6, g: .8 });
    for (const [t, n] of [[.25, 4], [1.0, 9], [1.7, 13], [2.6, 15], [3.6, 13]]) around(num(n), t < 1.4 ? .2 : t < 2 ? .7 : 1.05, phi => { const a = Math.abs(phi); flow({ phi: phi + j(.12), t: t + j(.12), dir: big ? [0, .75 - t * .16, -.22] : [0, .35 - t * .15, -.1], mixN: big ? .75 : .7, bend: big ? [0, .55, -.45] : [0, -.35, -.1], g: big ? .5 : .9, len: k * (1 + j(.3)) * (1 - t * .06), w: big ? .15 : p.cel ? .14 : .115, th: big ? .085 : .06, root: .8, ts: .12, gap: .03, side: j(2) }); });
  } else if (back === 'Undercut') {
    spread(num(11), -1.25, 1.25, phi => arc(phi, 2.15 + Math.abs(phi) * .25, [phi * .16, .62, -.80], { w: .13, th: .06, lift: .08 + L * .08, puff: .03, ts: .7 }));
    for (let i = 0; i < num(14); i++) { const phi = lerp(-2.4, 2.4, (i + .5) / num(14)); flow({ phi, t: 1.5 + j(.4), dir: [Math.sin(phi) * .3, .35, -.8], bend: [Math.sin(phi) * .4, -.35, -.9], g: 1, len: .42 + L * .3 + j(.12), w: .12, th: .055, root: .7, ts: .3, gap: .06, side: j(1.5) }); }
  } else if (back === 'Bob') { const o = { t1: 3.5, lift: .11, g: 2, w: .16, ts: .62 }; layer(17, .95, { ...o, len: .42 + L * .45, out: -.35, puff: .02 }); layer(14, 1.2, { ...o, t1: 4.2, lift: .07, len: .3 + L * .4, out: -.15 }); layer(9, .8, { t0: .15, t1: 2.8, lift: .12, len: .5 + L * .3, w: .17, out: -.1, g: 1.8 }); }
  else if (back === 'Wolf cut') { layer(12, .9, { t0: .15, t1: 2.5, lift: .15, len: .36, w: .15, out: .8, g: 1 }); layer(16, 1.05, { t1: 3.6, lift: .1, len: .45 + L * .3, w: .14, out: .55 }); around(num(12), 1.75, phi => comb({ phi: phi + j(.1), t1: 5.4, lift: .06, len: .45 + L * .7 + j(.12), w: .11, out: .55, side: j(1.5) })); }
  else if (back === 'Curly') {
    for (const [t, n] of [[.2, 4], [.9, 9], [1.7, 14], [2.6, 15], [3.6, 14], [4.7, 11]]) around(num(n), t < 1.4 ? .1 : 1.0, phi => { for (let i = 0; i < 2; i++) flow({ phi: phi + j(.25), t: t + j(.3), dir: [j(.5), .05, j(.5)], mixN: .55, bend: [0, -1, 0], g: 2.6, len: .30 + L * .3 + (t > 3 ? L * .2 : 0), curl: .05, freq: 7 + r() * 4, seg: Math.round(SEG * 1.7), w: .10, th: .075, root: .8, ts: .75, tone: .5, gap: .07 }); });
    // the back of the head: a close layer that hides the scalp, then curls between the rows
    for (const [t, n] of [[2.4, 12], [3.9, 12], [5.4, 11]]) around(num(n), 1.72, phi => comb({ phi: phi + j(.06), t0: t - 2.1, t1: t + j(.2), lift: .012, len: .16 + L * .1, w: .20 / (1 + Math.max(0, p.clump || 0) * .6), th: .035, ts: .8, side: j(1.2), tone: .5 }));
    for (const [t, n] of [[2.1, 7], [3.1, 8], [4.1, 8], [5.3, 8]]) around(num(n), 1.75, phi => flow({ phi: phi + j(.2), t: t + j(.25), dir: [j(.5), .05, j(.5)], mixN: .55, bend: [0, -1, 0], g: 2.6, len: .30 + L * .3, curl: .05, freq: 7 + r() * 4, seg: Math.round(SEG * 1.7), w: .13, th: .075, root: .8, ts: .75, tone: .5, gap: .08 }));
  } else if (back === 'Long' || back === 'Long wavy' || back === 'Braid') {
    const wv = back === 'Long wavy', len = back === 'Braid' ? .35 : .95 + L * 1.25;
    layer(12, .95, { t0: .15, t1: 3.0, lift: .1, len: (back === 'Braid' ? .3 : .75 + L * .8), w: .17, out: .05, g: 2, ts: .6, curl: wv ? .045 : 0 });
    around(num(17), 1.42, phi => comb({ phi: phi + j(.05), t1: 4.4, lift: .08, len: len * (1 + j(.1)), w: .165, out: wv ? .1 : .02, g: 2.2, side: j(.7), ts: .68, curl: wv ? .05 : 0, freq: 11 }));
    if (back === 'Braid') { const m = Math.round(6 + L * 7); for (let i = 0; i < m; i++) { const u = i / m, x = (i % 2 ? 1 : -1) * .045, y = -.72 - i * .115, q = S.pushOut([x, y, -.66], .10), R = lerp(.115, .07, u); ball(q, R, [1.05, 1.05, .8], i % 2 ? 4 : -4); } const y = -.72 - m * .115, q = S.pushOut([0, y, -.64], .1); ball(q, .055, [1, .8, 1], 0, tie); for (let i = 0; i < 6; i++) flow({ at: q, dir: [j(.6), -1, j(.4)], len: .22, w: .045, root: .6, g: 1 }); }
  } else if (back === 'Ponytail' || back === 'High ponytail') { const hi = back === 'High ponytail', e = hi ? [0, .72, -.86] : [0, .12, -1.03]; pulled([e]); tail(e, hi ? [0, .55, -.9] : [0, .05, -1], 13, { len: .7 + L * 1.3, out: .02, w: .12, side: 0 }); }
  else if (back === 'Twin tails') { const e = [[.80, .42, -.42], [-.80, .42, -.42]]; pulled(e); parted(e); e.forEach(a => tail(a, [Math.sign(a[0]) * .95, .25, -.2], 11, { len: .7 + L * 1.4, w: .11, out: .03 })); }
  else if (back === 'Buns') { const e = [[.56, .84, -.22], [-.56, .84, -.22]]; pulled(e); parted(e); e.forEach(a => { ball([a[0] * 1.12, a[1] + .07, a[2] - .03], .2 + L * .1, [1, .95, 1], 5); }); around(num(6), 2.4, phi => comb({ phi, t0: 6, t1: 7, lift: .03, len: .14, w: .04, side: j(3) })); }

  else if (back === 'Wild' || back === 'Long wild') { // layered shards that lift off the crown, then drop
    const lg = back === 'Long wild', k = .75 + L * .6;
    layer(13, 1.1, { t1: 4.2, lift: .06, len: .2, w: .13, out: .3, g: 1.4 });
    for (const [t, n, up] of [[.2, 4, .5], [.9, 10, .42], [1.6, 13, .28], [2.5, 15, .1], [3.5, 14, -.05], [4.8, 10, -.25]]) around(num(n), t < 1.4 ? .35 : t < 2 ? .85 : t > 4 ? 1.75 : 1.08, phi => flow({ phi: phi + j(.14), t: t + j(.2), dir: [Math.sin(phi) * .35 + j(.35), up - .15 * (t > 2) + j(.2), Math.cos(phi) * .3 - .25], mixN: t > 2 ? .22 : .42, bend: [Math.sin(phi) * .16 + j(.15), -1, Math.cos(phi) * .15 - .15], g: t > 2 ? 2 : 1.25, len: (lg ? (t < 1.4 ? .6 : .85 + L * .7) : .46) * k * (1 + j(.3)), w: .135, th: .065, root: .75, ts: .15, gap: .04, side: j(1.8), out: lg ? .06 : .16 }));
  } else if (back === 'Windswept') { const s = sw0 < 0 ? -1 : 1, k = .75 + L * .6; // everything blown to one side and back
    layer(13, 1.1, { t1: 4.0, lift: .05, len: .2, w: .13, out: .2, g: 1.2, side: -s });
    for (const [t, n] of [[.2, 4], [.9, 9], [1.7, 13], [2.6, 14], [3.6, 12]]) around(num(n), t < 1.4 ? .3 : t < 2 ? .8 : 1.08, phi => flow({ phi: phi + j(.12), t: t + j(.18), dir: [s * .55, .42 - t * .1, -.35], mixN: t > 2 ? .25 : .5, bend: [s * (t > 2 ? .4 : .7), -.45 - .15 * t + j(.2), -.6], g: 1.2, len: .52 * k * (1 + j(.3)) * (1 - t * .05), w: .14, th: .065, root: .75, ts: .15, gap: .035, side: j(1.5) }));
  } else if (back === 'Top knot') { const e = [0, .98, -.62]; pulled([e]); ball([0, 1.05, -.68], .12 + L * .05, [1, .9, 1], 5); for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; flow({ at: [Math.cos(a) * .05, 1.08, -.70 + Math.sin(a) * .05], dir: [Math.cos(a) * .7, .8, Math.sin(a) * .7 - .3], bend: [Math.cos(a) * .5, -.8, -.5], g: 1.3, len: .22 + L * .25 + j(.1), w: .055, th: .035, root: .7, ts: .2, gap: .03 }); } }

  if (/^(Wild|Windswept|Spiky|Hero spikes)$/.test(back)) around(num(9), 1.95, phi => comb({ phi: phi + j(.05), t0: 3.4, t1: 6.0 + j(.3), lift: .035, len: .13 + L * .1, w: .17, out: .15, side: j(1.5) })); // the nape under the spikes

  // ---- fringe ----------------------------------------------------------------
  const f = p.fringe, sw = p.sweep ?? 0, fr = (phi, o) => comb({  phi, t0: .32, t1: 2.55, lift: .105, w: .135, len: .16 + fl * .48, g: 1.7, ...o, ...(p.sculpt ? { len: (o.len ?? .16 + fl * .48) * .80 * (p.cel && Math.abs(phi) > .62 && Math.abs(phi) < 1.0 && !o.blunt ? .74 : 1) } : {}) });
  const second = (n, a, o = {}) => spread(num(n), -a, a, phi => fr(phi + j(.09), { lift: .14, t0: .2, t1: 2.2, w: .11, drift: sw * .5 + j(.25), side: j(2), len: .2 + fl * .32 + j(.08), ...o }));
  if (f === 'Messy') { spread(num(8), -1.08, 1.08, (phi, i) => fr(phi + j(.05), { drift: sw * .45 + (i % 2 ? .1 : -.1), len: .16 + fl * .46 + j(.09), side: sw * 2 + (i % 2 ? 1.4 : -1.4) + j(1), w: .15 })); second(5, .85); }
  else if (f === 'Curtain') { const c = sw * .4; for (const s of [1, -1]) spread(num(5), .03, .62, (d, i, n) => fr(c + s * d * .5, { t0: .5, drift: s * (.42 + d * .75), t1: 2.7 + d * .5, lift: .12 - d * .03, len: .30 + fl * .5 + d * .1, side: s * 1.3, out: .25, w: .13, puff: .035 })); }
  else if (f === 'Side swept') { const s = sw < 0 ? -1 : 1; spread(num(8), -.55, 1.0, (d, i) => fr(-s * .45 + s * d * .55, { drift: s * (.35 + (d + .55) * .42), len: .22 + fl * .5 + j(.05), side: s * 2.4, w: .145, lift: .13, puff: .03 })); spread(3, .5, .95, d => fr(-s * (.4 + d * .6), { drift: -s * .2, side: -s * 1.5, len: .2 + fl * .4 })); }
  else if (f === 'Blunt' && p.cel) spread(num(14), -1.10, 1.10, (phi, i) => fr(phi, { len: .19 + fl * .36 + j(.012), lift: .105 + (i % 2) * .014, blunt: true, w: .098, th: .05, side: 0, g: 2.2 }));
  else if (f === 'Blunt') spread(num(11), -1.12, 1.12, phi => fr(phi, { len: .19 + fl * .36, blunt: true, w: .125, th: .035, side: 0, g: 2.2, root: .3 }));
  else if (f === 'Choppy') spread(num(11), -1.1, 1.1, (phi, i) => fr(phi + j(.05), { len: .10 + fl * .34 + (i % 3) * .06 + j(.06), ts: .72, w: .115, side: j(1.6) }));
  else if (f === 'Spiky' && p.cel) { const s = sw < 0 ? -1 : 1, q = [1, .72, 1.12, .84, 1.05, .70, .95]; spread(num(6), -.98, .98, (phi, i) => fr(phi - s * .10, { t0: .5, t1: 2.2, lift: .15, drift: s * .26, side: s * 1.5, len: (.24 + fl * .42) * q[i % 7], w: .135, th: .075, puff: .05, g: 1.6, hook: .15, hookTo: [s, .15, 0] })); for (const [phi, l] of [[-.62, .8], [-.12, 1.1], [.40, .9], [.85, .7]]) flow({ phi, t: 1.15, dir: [s * .35 + phi * .2, .85, .10], mixN: .35, bend: [s * .55, .35, -.75], g: 1.1, len: (.34 + fl * .22) * l, w: .135, th: .085, root: .6, gap: .10, hook: .17, hookTo: [s * .2, 1, 0], side: 0 }); }
  else if (f === 'Spiky') { spread(num(7), -.95, .95, (phi, i) => flow({ phi: phi + j(.06), t: 1.9, dir: [0, .15, .5], mixN: .55, bend: [Math.sign(phi + sw) * .35, -1, .15], g: 1.5, len: .42 + fl * .45 + j(.1), w: .125, th: .065, root: .85, ts: .15, gap: .06, side: j(2) })); second(5, .8, { ts: .2 }); }
  else if (f === 'One eye') { const s = sw < 0 ? -1 : 1; spread(num(7), -.25, .95, (d, i) => fr(-s * .3 + s * d * .5, { drift: s * (.1 + d * .5), len: .5 + fl * .55 - Math.abs(d - .45) * .2, side: s * .8, w: .16, lift: .13 })); spread(3, .3, .9, d => fr(-s * (.3 + d * .7), { drift: -s * .25, side: -s * 1.6, len: .18 + fl * .3 })); }
  else if (f === 'Quiff') { spread(num(9), -.85, .85, (d, i) => flow({ phi: d + j(.05), t: 2.2, dir: [d * .3 + sw * .5, .75, .45], bend: [sw * .7 + d * .25, .1, -1], g: 1.5, len: .62 + fl * .45 + j(.08), w: .14, th: .07, root: .8, ts: .4, gap: .13, side: j(1) })); spread(2, .2, .5, d => flow({ phi: -(sw < 0 ? -1 : 1) * d, t: 2.1, dir: [-.2 * (sw < 0 ? -1 : 1), .5, .8], bend: [-.5 * (sw < 0 ? -1 : 1), -1, .1], g: 1.8, len: .5 + fl * .5, w: .06, root: .8, ts: .2, gap: .07 })); }
  else if (f === 'Slick back') { if (!/tail|Buns|Undercut|knot/.test(back)) spread(num(13), -1.2, 1.2, d => arc(d, 2.15 + .3 * (p.edge || 0) + Math.abs(d) * .3, [d * .45, .45, -.92], { w: .13, th: .05, lift: .1 * (1 + fl), puff: .03 })); }
  else if (f === 'Wispy') spread(num(9), -1.0, 1.0, phi => fr(phi + j(.12), { len: .16 + fl * .45 + j(.12), w: .06, side: j(2.5), ts: .2 }));

  else if (f === 'Shards') { const c = sw * .35, ln = [.42, .30, .52, .24, .46, .34, .5, .3, .4]; spread(num(8), -1.05, 1.05, (phi, i) => fr(phi + j(.05), { t0: .3, drift: (phi - c) * .22 + sw * .2, t1: 2.35 + Math.abs(phi - c) * .25, lift: .13, len: .10 + ln[i % 9] * (.35 + fl * 1.05), side: (phi > c ? 1 : -1) * .9 + j(1.4), w: .15 - (i % 3) * .025, ts: .12, g: 1.5, puff: .02 })); spread(3, -.25, .3, (phi, i) => fr(c + phi, { t0: .2, t1: 2.1, lift: .17, len: .28 + fl * (.62 - i * .12), w: .065, ts: .08, side: (i - 1) * 1.6, drift: (i - 1) * .1 })); }
  else if (f === 'Fangs') { const c = sw * .3; for (const s of [1, -1]) { spread(num(5), .06, .85, (d, i) => fr(c + s * d * .6, { t0: .4, drift: s * (.3 + d * .6), t1: 2.55 + d * .4, lift: .14 - d * .03, len: .30 + fl * .5 + (i % 2) * .12, side: s * 1.1, w: .135, ts: .12, puff: .035, out: .15 })); } fr(c - .05, { t1: 2.2, lift: .17, len: .45 + fl * .55, w: .06, ts: .08, side: -.8 }); fr(c + .1, { t1: 2.2, lift: .18, len: .35 + fl * .45, w: .05, ts: .08, side: 1.2 }); }
  else if (f === 'Swept up') { const s = sw < 0 ? -1 : 1; spread(num(9), -.95, .95, d => flow({ phi: d + j(.06), t: 2.15 + .34 * (p.edge || 0) + Math.abs(d) * .12, dir: [d * .25 + s * .25, .95, .35], bend: [s * .55 + d * .2, .25, -.85], g: .95, len: .50 + fl * .5 + j(.12), w: .135, th: .07, root: .65, ts: .12, gap: .07, side: j(1.4) })); spread(num(8), -1.3, 1.3, d => flow({ phi: d + j(.1), t: 1.5, dir: [d * .3 + s * .3, .9, -.1], mixN: .3, bend: [s * .6, .1, -.9], g: .9, len: .5 + fl * .3 + j(.12), w: .14, th: .07, root: .7, ts: .12, gap: .05, side: j(1.4) })); fr(-s * .3, { t1: 2.2, lift: .13, len: .22 + fl * .4, w: .055, ts: .08, side: -s * 1.6 }); }

  if (p.sculpt && !p.cel && f !== 'None' && !/Slick|Swept up|Quiff/.test(f)) spread(num(10), -1.0, 1.0, phi => comb({ phi, t0: .1, t1: 2.15, lift: .045, len: .06, w: .17, th: .03, g: 1.5, ts: .3, root: .6 }));

  if (p.cel && !X && !/Buzz|Bald/.test(back)) { // broken silhouette: tufts that lift off the crown, sides and nape
    const tidy = /tail|Buns|knot|Braid/.test(back) || /Slick/.test(f), soft = back === 'Long' || back === 'Bob' || back === 'Twin tails', k = tidy ? .45 : soft ? .7 : 1, sz = .24 + mess * .22;
    if (!/Spik|Wild|wild|Curly/.test(back)) for (const [t, n, up] of [[.35, 5, .35], [1.15, 6, .16]]) around(num(n), t < 1 ? .1 : 1.9, phi => flow({ phi: phi + j(.3), t: t + j(.3), dir: [Math.sin(phi) * .75 + j(.3), up + j(.15), Math.cos(phi) * .75 - .1], mixN: .3, bend: [Math.sin(phi) * .55, -.75, Math.cos(phi) * .55 - .1], g: 1.5, len: sz * k * (1 + j(.5)) * (t > 2 ? 1.25 : 1), w: .12, th: .055, root: .5, ts: .1, gap: .05, side: j(2.4), tone: .75 }));
  }

  if (p.cel && !X && !/Buzz|Bald/.test(back)) for (const s of [1, -1]) { // sideburn lock in front of the ear
    if (openEar) for (const [ph, l, w] of [[1.17, .11, .070], [1.27, .16, .070], [1.36, .10, .055]]) comb({ phi: s * ph, t0: 2.0, t1: 4.1, lift: .035, len: l, w, th: .03, g: 2.4, ts: .1, root: .7, keep: true });
    if (/tail|Buns|knot/.test(back)) for (let i = 0; i < 4; i++) comb({ phi: s * (.86 + i * .13), t0: .5, t1: 2.5 + i * .12, lift: .05, len: .02, w: .17, th: .03, root: .5, ts: .2, keep: true, drift: s * .15 }); // closes the parting behind the fringe
  }

  if (p.cel && !X && !/Buzz|Bald/.test(back)) for (let i = 0; i < num(13); i++) { const phi = lerp(-1.75, 1.75, (i + .5) / num(13)), pulledBack = /tail|Buns|knot|Undercut/.test(back); // cap: no bare scalp between fringe and back
    if (pulledBack) arc(phi, .9 + Math.abs(phi) * .5, back === 'Twin tails' ? [Math.sign(phi) * .78, .46, -.42] : back === 'Buns' ? [Math.sign(phi) * .54, .82, -.22] : [phi * .20, .60, -.86], { w: .19, th: .04, lift: .05, keep: true, hook: 0 }); else comb({ phi, t0: .02, t1: 2.05 + Math.abs(phi) * .3, lift: .055, len: .03, w: .19, th: .04, root: .75, ts: .4, keep: true, hook: 0, tone: .5 }); }

  // ---- extras ----------------------------------------------------------------
  const sl = p.sideLocks || 0; if (sl > .03 && p.cel) for (const s of [1, -1]) for (let i = 0; i < 3; i++) comb({ phi: s * (1.20 + i * .10), t0: .5, t1: 3.5, lift: .075 - i * .012, len: sl * 1.35 * (f === 'Blunt' ? 1 - i * .015 : 1 - i * .16), w: .070, th: .04, g: 2.6, side: 0, out: .03, ts: .6, keep: true, root: .5, blunt: f === 'Blunt' }); // hangs just in front of the ear, off the cheek
  else if (sl > .03) for (const s of [1, -1]) spread(num(3), 0, 1, (u, i) => comb({ phi: s * (1.02 + u * .26), t0: .4, t1: 3.3, lift: .1 - u * .02, len: sl * 1.35 * (1 - u * .18), w: .085, g: 2.4, side: s * j(.6), out: .1, ts: .6, keep: true, blunt: f === 'Blunt' }));
  const ah = p.ahoge || 0; if (ah > .03) { const s = r.chance(.5) ? 1 : -1; for (let i = 0; i < (ah > .7 ? 2 : 1); i++) flow({ at: [0, 1.04, -.05], dir: [s * .25 * (i ? -1 : 1), 1, .1], bend: [s * (i ? -1 : 1), -.25, .5], g: 1.6, len: .2 + ah * .45, w: .042, th: .025, root: .7, ts: .25, gap: .02, N: [0, .2, 1] }); }
  if (!X && !/Bald|Buzz/.test(back) && !/tail|Buns|knot/.test(back) && !/Slick|Swept up/.test(f) && back !== 'Undercut') spread(num(7), -PI, PI * .72, phi => comb({ phi, t0: .02, t1: 1.6, lift: .1, len: .12, w: .2, out: 0, g: 1.5, root: .5, ts: .35, tone: .35 }));

  const parts = []; if (pos.length) parts.push({ name: 'Hair', mat: 'hair', idx, uv, strand, locks, pos: new Float32Array(pos) });
  if (tie.pos.length) parts.push({ name: 'HairTies', mat: 'accent', idx: tie.idx, uv: null, pos: new Float32Array(tie.pos) });
  if (petals.pos.length) parts.push({ name: 'HairFlowers', mat: 'petal', idx: petals.idx, uv: null, pos: new Float32Array(petals.pos) });
  return parts;
}
