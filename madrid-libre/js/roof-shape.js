// Hipped roofs are built by shrinking the outline towards its centroid. Only
// a single, convex, non-degenerate outline guarantees that this stays inside.
export function canHip(rings) {
  if (rings.length !== 1 || rings[0].length < 3) return false;
  const a = rings[0]; let sign = 0;
  for (let i = 0; i < a.length; i++) { const p = a[i], q = a[(i + 1) % a.length], r = a[(i + 2) % a.length]; const k = (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]); if (Math.abs(k) < 1e-6) continue; if (sign && Math.sign(k) !== sign) return false; sign = Math.sign(k) }
  return !!sign
}
export function slopeNormal(x1, z1, x2, z2, cx, cz, rise, scale) {
  const dx = x2 - x1, dz = z2 - z1, ix = (cx - x1) * (1 - scale), iz = (cz - z1) * (1 - scale);
  let x = -dz * rise, y = dz * ix - dx * iz, z = dx * rise; if (y < 0) { x = -x; y = -y; z = -z } const len = Math.hypot(x, y, z) || 1; return [x / len, y / len, z / len]
}
