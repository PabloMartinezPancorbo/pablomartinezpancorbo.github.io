import test from 'node:test'; import assert from 'node:assert/strict';
import * as T from '../jlpt/vendor/three.module.min.js'; import { wardrobe } from '../jlpt/cloth.js';
test('the scarf never passes through the cape, and the cape hangs instead of floating', () => {
  const g = () => new T.Group(), root = g(), torso = g(), k1 = g(), k2 = g(), knot = g(); root.scale.setScalar(1.12); root.add(torso, k1, k2); torso.position.y = .9; torso.add(knot); knot.position.set(.05, .67, .34); k1.position.set(-.115, .44, 0); k2.position.set(.115, .44, 0); const L = .98, R = .43, geometry = new T.CylinderGeometry(.2, R, L, 34, 22, true, -Math.PI * .62, Math.PI * 1.24).toNonIndexed(); geometry.translate(0, .6 - L / 2, .02);
  const w = wardrobe({ root, torso, knees: [k1, k2], cape: { geometry, L, R }, knot }); let t = 0, low = 1, hem = 0, n = 0; const d = new T.Vector3();
  for (let i = 0; i < 900; i++) { const walk = i > 300 && i < 600; t += 1 / 60; if (walk) root.position.z -= .1; root.rotation.y = i > 600 ? Math.min(3, (i - 600) * .06) : 0; w.update(1 / 60, t, { walk: +walk, wind: 0, rise: 0 }, false); for (const s of w.tails) s.forEach((x, j) => { if (j < 2) return; let best = 9, k = 0; w.net.forEach((y, q) => { const e = x.p.distanceToSquared(y.p); if (e < best) { best = e; k = q } }); if (best < .09) low = Math.min(low, d.copy(x.p).sub(w.net[k].p).dot(w.norm[k])) }); if (i < 300) { hem += w.net.at(-7).p.y; n++ } }
  assert.ok(low > .05, 'closest ' + low); assert.ok(hem / n < .8, 'hem ' + hem / n); assert.ok(geometry.attributes.position.array.every(Number.isFinite));
});
