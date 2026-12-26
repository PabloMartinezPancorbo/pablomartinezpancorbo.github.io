// Party walls. The survey leaves out the wall between two houses that touch, but where one of them sticks out past the other its end is in the open: a gap to look and walk through. This feels along the outside of each such wall and returns the pieces that no neighbour covers.
const inside = (R, x, z) => { let c = false; for (const r of R) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if (a[1] > z != b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c } return c }, S = 10;
export class Party {
  constructor() { this.B = new Map(); this.W = [] }
  house(R) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const v of R[0]) { a = Math.min(a, v[0]); b = Math.min(b, v[1]); c = Math.max(c, v[0]); d = Math.max(d, v[1]) } const o = [R, a, b, c, d]; for (let i = Math.floor(a / S); i <= Math.floor(c / S); i++) for (let j = Math.floor(b / S); j <= Math.floor(d / S); j++) { const k = i * 65536 + j, l = this.B.get(k); l ? l.push(o) : this.B.set(k, [o]) } }
  wall(...w) { this.W.push(w) } // x1, z1, x2, z2, and whatever the caller wants back
  taken(x, z) { for (const [R, a, b, c, d] of this.B.get(Math.floor(x / S) * 65536 + Math.floor(z / S)) || []) if (x > a && x < c && z > b && z < d && inside(R, x, z)) return true; return false }
  *gaps(put, step = .4) { // put(x1, z1, x2, z2, ...rest) for each piece in the open
    let n = 0; for (const [x1, z1, x2, z2, ...rest] of this.W) { const L = Math.hypot(x2 - x1, z2 - z1), X = (x2 - x1) / L, Z = (z2 - z1) / L, free = s => !this.taken(x1 + X * s - Z * .12, z1 + Z * s + X * .12); let a = -1; const m = Math.max(1, Math.round(L / step)), d = L / m, end = b => { if (a >= 0 && b - a > .2) put(x1 + X * a, z1 + Z * a, x1 + X * b, z1 + Z * b, ...rest); a = -1 }; for (let i = 0; i < m; i++) { const s = (i + .5) * d; if (!free(s)) end(i * d); else if (a < 0) a = i * d } end(L); if (++n % 1500 == 0) yield }
  }
}
