// Snow on the ground: one sheet that never repeats. It lies in patches and drifts, thick in one place and thin in the next, is swept up along the edges of the road and trodden away in the middle.
// Where the sheet dips below the ground the ground shows, so every edge is ragged and no two are alike. It is made in lengths, only near the traveller.
import * as T from './vendor/three.module.min.js';
const fr = x => x - Math.floor(x), soft = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x) }, hash = (i, j) => fr(Math.sin(i * 127.1 + j * 311.7) * 43758.5453);
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = soft(x - i), v = soft(z - j), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v };
// how much fell here, from a dusting (0) to deep snow (1): it changes slowly along the road
export const fell = z => soft(noise(3.7, z / 47) * 1.5 - .2);
// the height of the snow above the ground, below zero where there is none. d: metres from the middle of the road, x and z: the place
export function depth(d, x, z) {
  const much = fell(z), wide = noise(x * .21 + 9, z * .17), mid = noise(x * .62 + z * .13, z * .55 + 4), fine = noise(x * 1.9, z * 1.7 + 11), side = Math.abs(d), edge = 1.75 + noise(z * .33, d < 0 ? 5 : 8) * .9;
  let h = (wide - .62 + much * .34) * .52 + (mid - .5) * .24 + (fine - .5) * .055; // drifts
  h += Math.exp(-(((side - edge) / .55) ** 2)) * (.05 + .3 * much) * noise(z * .42 + 20, d < 0 ? 1 : 3); // what was swept off the road
  return h - (1 - soft((side - .75) / .85)) * (.3 - much * .06) + (side > 6 ? soft((side - 6) / 8) * .07 : 0); // where people walk
}
// ground(x, z): its height. bare(x, z): 1 where snow can't lie, such as water. X: where the road runs
export function snowbed({ scene, material, X, ground, bare }) {
  const LONG = 24, ROWS = 64, D = []; for (let d = -15; d <= 24; d += Math.abs(d) < 5 ? .3 : Math.abs(d) < 9 ? .5 : 1.1) D.push(d); const W = D.length, got = new Map(), blue = new T.Color('#d2dcf7'), white = new T.Color('#ffffff'), c = new T.Color(), ix = []; for (let j = 0; j < ROWS; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i; ix.push(a, a + 1, a + W, a + W, a + 1, a + W + 1) }
  const make = n => { const g = new T.BufferGeometry(), q = new Float32Array(W * (ROWS + 1) * 3), k = new Float32Array(q.length), N = new Float32Array(q.length), H = new Float32Array(W * (ROWS + 3)), step = LONG / ROWS; // a row more at each end, so that lengths meet without a seam
    for (let j = -1; j <= ROWS + 1; j++) for (let i = 0; i < W; i++) { const z = -n * LONG - j * step, d = D[i], x = X(z) + d, y = depth(d, x, z) - bare(x, z) * .6, e = ground(x, z) + y + .05; H[(j + 1) * W + i] = e; if (j < 0 || j > ROWS) continue; const a = (j * W + i) * 3; q.set([x, e, z], a); c.copy(blue).lerp(white, soft(y / .16)); k.set([c.r, c.g, c.b], a) }
    for (let j = 0; j <= ROWS; j++) for (let i = 0; i < W; i++) { const r = (j + 1) * W, l = Math.max(0, i - 1), m = Math.min(W - 1, i + 1), nx = (H[r + l] - H[r + m]) / (D[m] - D[l]), nz = (H[r + W + i] - H[r - W + i]) / (2 * step), f = Math.hypot(nx, 1, nz); N.set([nx / f, 1 / f, nz / f], (j * W + i) * 3) }
    g.setAttribute('position', new T.BufferAttribute(q, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(k, 3)); g.setIndex(ix); const m = new T.Mesh(g, material); m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m };
  // z: where the traveller is. One new length for each picture, so that walking stays smooth; all: every length at once
  const over = (x, z) => depth(x - X(z), x, z) - bare(x, z) * .6 + .05; // the snow above the ground at one place
  return { over, top: (x, z) => ground(x, z) + Math.max(.072, over(x, z)), at(z, on, all) { const n0 = Math.floor((-z - 26) / LONG), n1 = n0 + 6; for (const [n, m] of got) if (n < n0 || n > n1) { scene.remove(m); m.geometry.dispose(); got.delete(n) } else m.visible = on; if (on) for (let n = n0; n <= n1; n++) if (!got.has(n)) { got.set(n, make(n)); if (!all) break } }, count: () => got.size };
}
