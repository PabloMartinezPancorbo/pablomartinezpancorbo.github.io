// Nobody walks through a wall. A map of everything solid beside the road, and the way round it.
// d is the distance from the middle of the road (right is positive), z runs along it as in the world.
const C = .4, W = 60, key = (i, j) => j * 128 + i, col = d => Math.round(d / C) + W, row = z => Math.round(-z / C) + 400;
export function solids(roadX) {
  const S = new Set(), put = (d, z) => { const i = col(d); if (i >= 0 && i < 128) S.add(key(i, row(z))) }, M = {
    size: () => S.size,
    // a box w wide and l long, turned like an object in the world
    box(x, z, w, l, turn = 0) { const c = Math.cos(turn), s = Math.sin(turn), n = Math.ceil(w / C) + 1, m = Math.ceil(l / C) + 1; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = (i / n - .5) * w, b = (j / m - .5) * l, zz = z - a * s + b * c; put(x + a * c + b * s - roadX(zz), zz) } },
    disc(x, z, r) { for (let a = -r; a <= r + 1e-6; a += C) for (let b = -r; b <= r + 1e-6; b += C) if (a * a + b * b <= r * r + .01) put(x + a - roadX(z + b), z + b); put(x - roadX(z), z) },
    band(z0, z1, d0 = -24, d1 = 26) { for (let z = z0; z <= z1; z += C) for (let d = d0; d <= d1; d += C) put(d, z) },
    // whatever part of a shape stands between knee and head height. e: the sixteen numbers that place it
    mesh(p, e, lo = .25, hi = 2.3) {
      const P = i => [e[0] * p[i] + e[4] * p[i + 1] + e[8] * p[i + 2] + e[12], e[1] * p[i] + e[5] * p[i + 1] + e[9] * p[i + 2] + e[13], e[2] * p[i] + e[6] * p[i + 1] + e[10] * p[i + 2] + e[14]];
      for (let i = 0; i < p.length; i += 9) { const a = P(i), b = P(i + 3), c = P(i + 6), y0 = Math.min(a[1], b[1], c[1]), y1 = Math.max(a[1], b[1], c[1]); if (y0 > hi || y1 < lo) continue; const L = Math.max(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]), Math.hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2])), n = Math.min(60, Math.ceil(L / C)); for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) { const s = u / n, t = v / n, r = 1 - s - t, y = a[1] * r + b[1] * s + c[1] * t; if (y < lo || y > hi) continue; const z = a[2] * r + b[2] * s + c[2] * t; put(a[0] * r + b[0] * s + c[0] * t - roadX(z), z) } }
    },
    free(d, z, r = .4) { const i1 = col(d + r), j1 = row(z - r); for (let i = col(d - r); i <= i1; i++) for (let j = row(z + r); j <= j1; j++) { const a = Math.max(0, Math.abs(d - (i - W) * C) - C / 2), b = Math.max(0, Math.abs(z + (j - 400) * C) - C / 2); if (a * a + b * b <= r * r && (i < 0 || i > 127 || S.has(key(i, j)))) return false } return true },
    // the longest clear way between two places on the road, as near as possible to the line he would like to keep
    lane({ from, to, want, r = .45, min = 1.3, max = 6, not }) {
      const H = .5, D = .25, n = Math.floor((from - to) / H), K = Math.floor((max - min) / D) + 1; let run = [], best = null, cost = null;
      const close = () => { if (!run.length) return; let i = 0; cost.forEach((c, k) => { if (c < cost[i]) i = k }); const d = []; for (let j = run.length - 1; j >= 0; j--) { d.push(min + i * D); i = run[j].from[i] } d.reverse(); if (!best || d.length > best.d.length) best = { z: run[0].z, d }; run = []; cost = null };
      for (let j = 0; j <= n; j++) { const z = from - j * H, next = Array(K).fill(1e9), via = Array(K).fill(0); let any = false; for (let i = 0; i < K; i++) { const d = min + i * D; if (!M.free(d, z, r) || not && !not.free(d, z, r)) continue; let c = 0; if (cost) { c = 1e9; for (const q of [0, -1, 1]) { const k = cost[i + q]; if (k !== undefined && k + Math.abs(q) * .6 < c) { c = k + Math.abs(q) * .6; via[i] = i + q } } } if (c < 1e8) { next[i] = c + Math.abs(d - want) * .3; any = true } } if (!any) { const had = run.length; close(); if (had) j--; continue } run.push({ z, from: via }); cost = next }
      close(); if (!best) return null; const d = best.d; for (let q = 0; q < 3; q++) { const o = d.slice(); for (let i = 1; i < d.length - 1; i++) { const m = (o[i - 1] + o[i] * 2 + o[i + 1]) / 4; if (M.free(m, best.z - i * H, r) && (!not || not.free(m, best.z - i * H, r))) d[i] = m } }
      const len = (d.length - 1) * H; return { z0: best.z, z1: best.z - len, len, at(q) { const u = Math.max(0, Math.min(d.length - 1.0001, q / H)), i = Math.floor(u); return d[i] + ((d[i + 1] ?? d[i]) - d[i]) * (u - i) } };
    },
    // the nearest open place to stand, r all round. Returns [d, z] or null
    spot(d, z, r, { min = 1.5, max = 14, reach = 14, ok } = {}) { let best = null, far = 1e9; for (let a = 0; a <= reach; a += .5) for (const s of a ? [-1, 1] : [1]) for (let q = Math.max(min + r, d - 6); q <= max; q += .5) { const e = Math.abs(q - d) * 1.3 + a; if (e < far && M.free(q, z + a * s, r) && (!ok || ok(q, z + a * s))) { far = e; best = [q, z + a * s] } } return best }
  }; return M;
}
// Somebody or something on its way along a lane. ahead(d, z, me): true when the next step isn't free just now
export function mover(P, { v, loop = 0, dir = 1, q = 0, gap = 1.7 }) {
  return { P, v, dir, q: q % P.len, now: loop ? 1 : 0, yaw: null, idle: 0, side: 0, loop, gap, hold: 0,
    step(dt, roadX, busy) {
      const z = P.z0 - this.q, d = P.at(this.q), stop = busy(d, z, this); if (stop) { this.idle += dt; this.now = Math.max(0, this.now - dt * 7) } else { this.idle = 0; this.now = Math.min(1, this.now + dt * 1.6) }
      if (!loop && this.idle > 1.6) { this.dir = -this.dir; this.idle = 0 }
      if (this.hold > 0) this.hold -= dt; else this.q += this.dir * this.v * this.now * dt;
      if (loop) { if (this.q < 0) this.q += P.len; if (this.q > P.len) this.q -= P.len } else if (this.q <= 0 && this.dir < 0 || this.q >= P.len && this.dir > 0) { this.q = Math.max(0, Math.min(P.len, this.q)); this.dir = -this.dir; this.hold = .55; this.now = 0 }
      const z2 = P.z0 - this.q, x = roadX(z2) + P.at(this.q), z3 = z2 - this.dir * .6, x3 = roadX(z3) + P.at(this.q + this.dir * .6), want = Math.atan2(x3 - x, z3 - z2); if (this.yaw === null) this.yaw = want; let t = want - this.yaw; t = Math.atan2(Math.sin(t), Math.cos(t)); this.yaw += loop ? t : t * (1 - Math.exp(-dt * 7)); this.x = x; this.z = z2; this.d = P.at(this.q); this.edge = loop ? Math.min(1, Math.min(this.q, P.len - this.q) / 2.4) : 1; return this;
    } };
}
