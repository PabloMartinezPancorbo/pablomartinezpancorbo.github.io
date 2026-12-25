// The lie of the land around the Temple of Debod: a stone island a few steps up, and the pool. On its own, because the world needs it before anything is built.
export const O = [-2092.5, -523]; // the middle of it all; u runs east, v south
export const UP = .5, WATER = .3, FACE = -4; // how high the island stands, the water, and the front of the temple
const land = (u, v) => Math.min(u < FACE ? Math.min((u + 25.6) / 1.5, (14.4 - Math.abs(v)) / 1.5) : -1, 1), isle = (u, v) => u >= FACE - .2 && u < 26 && Math.abs(v) < 5.6;
export const inDebod = (x, z) => Math.abs(x - O[0]) < 43 && Math.abs(z - O[1]) < 21;
// the height of the ground for whoever walks there; null where the hill is as it was
export function pad(W, x, z) { const u = x - O[0], v = z - O[1]; if (u < -26 || u > 36 || Math.abs(v) > 15) return null; const y = W.hz(x, z), b = W.hz(...O); if (isle(u, v)) return b + UP; const l = land(u, v); if (l > 0) return y + .1 + (b + UP - y - .1) * Math.ceil(l * 3) / 3; if (u > FACE && u < 34.5 && Math.abs(v) < 13.6) return b + .06; return null }

// The Victory Arch of Moncloa stands on a stone platform with steps all around it. A: its middle; u runs north-west, out of the city; v across.
export const A = [-2264, -1825], AU = [-.8486, -.529], AV = [.529, -.8486], PW = 18.4, PD = 11.5, RISE = .17, TREAD = .36;
export const uv = (x, z) => [(x - A[0]) * AU[0] + (z - A[1]) * AU[1], (x - A[0]) * AV[0] + (z - A[1]) * AV[1]], xz = (u, v) => [A[0] + AU[0] * u + AV[0] * v, A[1] + AU[1] * u + AV[1] * v];
export const archTop = W => W.hz(...A) + 1;
export function steps(W, x, z) { const [u, v] = uv(x, z), d = Math.max(Math.abs(u) - PD, Math.abs(v) - PW); if (d > 6) return null; const y = archTop(W) - Math.max(0, Math.ceil(d / TREAD)) * RISE; return y > W.hz(x, z) + .14 ? y : null }
