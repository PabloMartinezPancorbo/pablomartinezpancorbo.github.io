import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import * as T from '../jlpt/vendor/three.module.min.js'; import { wardrobe } from '../jlpt/cloth.js';
test('the scarf never passes through the cape, and the cape hangs instead of floating', () => {
  const g = () => new T.Group(), root = g(), torso = g(), k1 = g(), k2 = g(), knot = g(); root.scale.setScalar(1.12); root.add(torso, k1, k2); torso.position.y = .9; torso.add(knot); knot.position.set(.05, .67, .34); k1.position.set(-.115, .44, 0); k2.position.set(.115, .44, 0); const L = .98, R = .43, geometry = new T.CylinderGeometry(.2, R, L, 34, 22, true, -Math.PI * .62, Math.PI * 1.24).toNonIndexed(); geometry.translate(0, .6 - L / 2, .02);
  const w = wardrobe({ root, torso, knees: [k1, k2], cape: { geometry, L, R }, knot }); let t = 0, low = 1, hem = 0, n = 0; const d = new T.Vector3();
  for (let i = 0; i < 900; i++) { const walk = i > 300 && i < 600; t += 1 / 60; if (walk) root.position.z -= .1; root.rotation.y = i > 600 ? Math.min(3, (i - 600) * .06) : 0; w.update(1 / 60, t, { walk: +walk, wind: 0, rise: 0 }, false); for (const s of w.tails) s.forEach((x, j) => { if (j < 2) return; let best = 9, k = 0; w.net.forEach((y, q) => { const e = x.p.distanceToSquared(y.p); if (e < best) { best = e; k = q } }); if (best < .09) low = Math.min(low, d.copy(x.p).sub(w.net[k].p).dot(w.norm[k])) }); if (i < 300) { hem += w.net.at(-7).p.y; n++ } }
  assert.ok(low > .05, 'closest ' + low); assert.ok(hem / n < .8, 'hem ' + hem / n); assert.ok(geometry.attributes.position.array.every(Number.isFinite));
});
test('what is sewn on a cloak stands on the cloth, never inside it', () => {
  const g = () => new T.Group(), root = g(), torso = g(), k1 = g(), k2 = g(), knot = g(); root.add(torso, k1, k2); torso.position.y = .9; torso.add(knot); knot.position.set(.05, .67, .34); k1.position.set(-.115, .44, 0); k2.position.set(.115, .44, 0);
  const L = .98, R = .43, P = [], at = (a, y, up) => { const r = .2 + (R - .2) * (.6 - y) / L + up; P.push(Math.sin(a) * r * 1.1, y, .02 + Math.cos(a) * r) }; for (const up of [0, .03]) for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) at(-1.2 + i * .3, .5 - j * .1, up);
  const geometry = new T.BufferGeometry(); geometry.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geometry.setAttribute('normal', new T.Float32BufferAttribute(P, 3)); const w = wardrobe({ root, torso, knees: [k1, k2], cape: { geometry, L, R }, knot }), p = geometry.attributes.position, a = new T.Vector3(), b = new T.Vector3(); for (let i = 0; i < 60; i++) w.update(1 / 60, i / 60, { walk: 0, wind: 0, rise: 0 }, false);
  for (let i = 0; i < 81; i++) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 81); assert.ok(a.distanceTo(b) > .015, `${i}: ${a.distanceTo(b)}`); assert.ok(Math.hypot(b.x, b.z) > Math.hypot(a.x, a.z), 'outwards') } });

test('fire wings stay clear of the widest hat brim and of the cape, however they beat', async () => {
  const at = f => readFileSync(new URL('../jlpt/ronin.js', import.meta.url), 'utf8').match(new RegExp(`\\./${f}\\.js\\?v=\\d+`))[0].slice(1), { kit } = await import('../jlpt' + at('landmarks')), { BAG } = await import('../jlpt' + at('gear')), T = await import('../jlpt/vendor/three.module.min.js');
  const v = new T.Vector3(), cap = new T.Matrix4().makeRotationX(.27).setPosition(0, .95, .03).invert(); let brim = 9, cape = 9;
  for (const s of [-1, 1]) { const k = kit(5); BAG.hoo(k, s); for (const turn of [0, .2, .5]) for (const g of k.parts.slice(1)) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyAxisAngle(new T.Vector3(0, 1, 0), -s * turn); v.y += .3; v.z += .4; cape = Math.min(cape, v.z); v.applyMatrix4(cap); if (v.y > -.1 && v.y < .32) brim = Math.min(brim, Math.hypot(v.x, v.z) - .62 * (1 - Math.max(0, v.y) / .32)) } } }
  assert.ok(brim > 0, 'brim ' + brim); assert.ok(cape > .58, 'cape ' + cape);
});
