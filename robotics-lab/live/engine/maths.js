// Rotations, chance and packed numbers. Nothing here knows about robots.
const { PI, abs, cos, hypot, sign, sin, sqrt } = Math

export const clamp = (value, low, high) => Math.max(low, Math.min(high, value))
export const mean = (rows, column) => rows.reduce((sum, row) => sum + row[column], 0) / rows.length
export const degrees = cosine => Math.acos(clamp(cosine, -1, 1)) * 180 / PI

/** A quaternion as a rotation matrix, row by row. */
export const matrix = (w, x, y, z) => [
  1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y),
  2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x),
  2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]

/** From the world's axes into those of the matrix (its transpose times the vector). */
export const into = (M, v) => [0, 1, 2].map(i => M[i] * v[0] + M[3 + i] * v[1] + M[6 + i] * v[2])
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const product = (A, B) => [0, 1, 2].flatMap(r => [0, 1, 2].map(c => A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]))

/** The rotation by an angle around an axis. */
export function around(axis, angle) {
  const half = angle / 2, s = sin(half)
  return matrix(cos(half), axis[0] * s, axis[1] * s, axis[2] * s)
}

/** Random numbers that are the same every time for the same seed: u() is even between 0 and 1, u.n() is a bell curve. */
export function chance(seed) {
  let state = seed * 2654435761 + 7 >>> 0, spare = null
  const u = () => {
    state = state + 0x6D2B79F5 | 0
    let t = Math.imul(state ^ state >>> 15, 1 | state)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
  u.n = () => { // two at a time (Box and Muller)
    if (spare != null) { const kept = spare; spare = null; return kept }
    const radius = sqrt(-2 * Math.log(1 - u())), angle = 2 * PI * u()
    spare = radius * sin(angle)
    return radius * cos(angle)
  }
  return u
}

// ---- packed numbers ----
export function bytes(base64) {
  const text = atob(base64), out = new Uint8Array(text.length)
  for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i)
  return out.buffer
}

/** Numbers of 16 bits as numbers of 32. */
export function unpackHalf(buffer) {
  const packed = new Uint16Array(buffer), out = new Float32Array(packed.length)
  for (let i = 0; i < packed.length; i++) {
    const exponent = packed[i] >> 10 & 31, fraction = packed[i] & 1023
    const size = exponent == 0 ? fraction * 2 ** -24 : exponent == 31 ? NaN : (1 + fraction / 1024) * 2 ** (exponent - 15)
    out[i] = (packed[i] >> 15 ? -1 : 1) * size
  }
  return out
}

// ---- the main axes of a body ----
/** Eigenvalues and eigenvectors of a symmetric 3 x 3 matrix (Jacobi). */
export function eigen(symmetric) {
  const A = symmetric.map(row => row.slice()), V = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
  const turn = (M, p, q, c, s) => { for (let k = 0; k < 3; k++) { const a = M[k][p], b = M[k][q]; M[k][p] = c * a - s * b; M[k][q] = s * a + c * b } }
  for (let round = 0; round < 30; round++) for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
    if (abs(A[p][q]) < 1e-18) continue
    const h = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = (sign(h) || 1) / (abs(h) + sqrt(h * h + 1)), c = 1 / sqrt(t * t + 1), s = t * c
    turn(A, p, q, c, s)
    for (let k = 0; k < 3; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - s * b; A[q][k] = s * a + c * b }
    turn(V, p, q, c, s)
  }
  return [[A[0][0], A[1][1], A[2][2]], V]
}

/** A rotation matrix (rows) as a quaternion. A mirror image is turned into a rotation first. */
export function quaternion(V) {
  const det = V[0][0] * (V[1][1] * V[2][2] - V[1][2] * V[2][1]) - V[0][1] * (V[1][0] * V[2][2] - V[1][2] * V[2][0]) + V[0][2] * (V[1][0] * V[2][1] - V[1][1] * V[2][0])
  if (det < 0) V.forEach(row => row[0] = -row[0])
  const [a, b, c] = V, trace = a[0] + b[1] + c[2]
  let q
  if (trace > 0) { const s = 2 * sqrt(trace + 1); q = [s / 4, (c[1] - b[2]) / s, (a[2] - c[0]) / s, (b[0] - a[1]) / s] }
  else if (a[0] > b[1] && a[0] > c[2]) { const s = 2 * sqrt(1 + a[0] - b[1] - c[2]); q = [(c[1] - b[2]) / s, s / 4, (a[1] + b[0]) / s, (a[2] + c[0]) / s] }
  else if (b[1] > c[2]) { const s = 2 * sqrt(1 + b[1] - a[0] - c[2]); q = [(a[2] - c[0]) / s, (a[1] + b[0]) / s, s / 4, (b[2] + c[1]) / s] }
  else { const s = 2 * sqrt(1 + c[2] - a[0] - b[1]); q = [(b[0] - a[1]) / s, (a[2] + c[0]) / s, (b[2] + c[1]) / s, s / 4] }
  const length = hypot(...q)
  return q.map(v => v / length)
}
