// The lie of the land around the Temple of Debod: a stone island a few steps up, and the pool. On its own, because the world needs it before anything is built.
export const O = [-2092.5, -523]; // the middle of it all; u runs east, v south
export const UP = .5, WATER = .3, FACE = -4; // how high the island stands, the water, and the front of the temple
const land = (u, v) => Math.min(u < FACE ? Math.min((u + 25.6) / 1.5, (14.4 - Math.abs(v)) / 1.5) : -1, 1), isle = (u, v) => u >= FACE - .2 && u < 26 && Math.abs(v) < 5.6;
export const inDebod = (x, z) => Math.abs(x - O[0]) < 43 && Math.abs(z - O[1]) < 21;
// the height of the ground for whoever walks there; null where the hill is as it was
export function pad(W, x, z) { const u = x - O[0], v = z - O[1]; if (u < -26 || u > 36 || Math.abs(v) > 15) return null; const y = W.hz(x, z), b = W.hz(...O); if (isle(u, v)) return b + UP; const l = land(u, v); if (l > 0) return y + .1 + (b + UP - y - .1) * Math.ceil(l * 3) / 3; if (u > FACE && u < 34.5 && Math.abs(v) < 13.6) return b + .06; return null }
