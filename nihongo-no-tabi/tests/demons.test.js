// The demons: where they look, how they hold the club, how their teeth meet, and what a fight leaves on the ground.
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.fetch = () => new Promise(() => { }); globalThis.matchMedia ||= () => ({ matches: false });
const T = await import('../jlpt/vendor/three.module.min.js'), ver = f => import(`../jlpt/${f}`), { rig } = await ver('creatures.js');
const paint = g => [new T.Mesh(g, new T.MeshBasicMaterial())], make = k => { const R = rig(k, paint); R.root.visible = true; return R }, V = (...a) => new T.Vector3(...a);
const run = (R, s, each) => { let t = R.t9 || 0; for (let i = 0; i < s * 60; i++) { R.update(1 / 60, t += 1 / 60); each?.(i / 60) } R.t9 = t };
const yawOf = (R, b) => { R.root.updateMatrixWorld(true); const d = V(0, 0, 1).applyQuaternion(R.b[b].getWorldQuaternion(new T.Quaternion())); return Math.atan2(d.x, d.z) };
test('a demon looks at you, the neck stops at 75 degrees a side, and the eyes go on', () => {
  for (const kind of ['oni', 'aoni', 'kioni']) for (const deg of [0, 30, -60, 85, -95]) { const R = make(kind); R.s.pose9 = 'guard'; const a = deg * Math.PI / 180; R.s.see = V(Math.sin(a) * 6, 2.4, Math.cos(a) * 6); run(R, 2.5); const head = yawOf(R, 'head'), chest = yawOf(R, 'chest'); assert.ok(Math.abs(head - chest) <= 1.33, `${kind} ${deg}: neck ${((head - chest) * 57.3).toFixed(0)}`); const eye = yawOf(R, 'el'), miss = Math.abs(eye - .15 * -1 - a); assert.ok(miss < .30, `${kind} looks ${(eye * 57.3).toFixed(0)} for ${deg}`) }
});
test('behind him nobody is looked at', () => { const R = make('oni'); R.s.pose9 = 'guard'; R.s.see = V(.3, 2.4, -6); run(R, 2); assert.equal(R.s.sees, false); assert.ok(Math.abs(yawOf(R, 'head')) < 1.4) });
test('whenever the club is up, both hands are on it', () => {
  const R = make('aoni'), l = V(), c = V(), gap = () => { R.root.updateMatrixWorld(true); R.b.al3.localToWorld(l.set(.118, -.118, 0)); R.b.club.localToWorld(c.set(0, 0, R.s.lo ?? -.2)); return l.distanceTo(c) };
  for (const p of ['guard', 'squat', 'mie', 'rock', 'yoke', 'lean', 'seat']) { R.s.pose9 = p; R.s.stU = 0; run(R, 1.6); assert.ok(gap() < .06, `${p}: ${gap().toFixed(3)}`) }
  R.s.pose9 = 'guard'; for (const w of ['l', 'r', 'd', 'u']) { run(R, .6); R.act('slam', w); let bad = 0, n = 0; run(R, 1.5, () => { n++; if (gap() > .09) bad++ }); assert.ok(bad / n < .05, `slam ${w}: ${bad} of ${n}`) } R.act('roar'); run(R, 1); run(R, .8, () => assert.ok(gap() < .06))
});
test('he blinks, and the lids come down when he is angry', () => { const R = make('oni'); R.s.pose9 = 'guard'; let lo = 9, hi = -9; run(R, 1); run(R, 14, () => { const x = R.b.ul.rotation.x; lo = Math.min(lo, x); hi = Math.max(hi, x) }); assert.ok(hi > .1 && lo < -.6, `${lo} ${hi}`); const calm = lo; R.s.mad = 1; let l2 = 9; run(R, 1); run(R, 4, () => l2 = Math.min(l2, R.b.ul.rotation.x)); assert.ok(l2 > calm + .15) });
test('the feet stay where they are planted in the wide poses', () => { for (const p of ['squat', 'guard', 'yoke']) { const R = make('kioni'); R.s.pose9 = p; run(R, 2.5); const at = () => { R.root.updateMatrixWorld(true); return ['ll3', 'lr3'].map(n => R.b[n].getWorldPosition(V())) }, a = at(); let m = 0; run(R, 2, () => at().forEach((q, i) => m = Math.max(m, Math.hypot(q.x - a[i].x, q.z - a[i].z)))); assert.ok(m < .03, `${p} ${m}`) } });
test('cracks and burns stay, water dries, frost melts', async () => {
  const kept = {}; globalThis.localStorage = { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = v } }; const { scars, DRY } = await ver('scars.js'), U = { t: { value: 0 }, lamps: { value: 0 } }, mat = () => new T.MeshBasicMaterial(), mk = () => scars(new T.Scene(), { U, tone: mat }), S = mk(), kinds = () => new Set(S.list.map(m => m.kind));
  for (const w of ['fire', 'bolt', 'water', 'ice', 'wood', 'petal', 'cut', 'light', '']) S.hit(w, Math.random(), -5, 1.5); S.tick(.016); assert.deepEqual([...kinds()].sort(), ['bolt', 'burn', 'crack', 'cut', 'frost', 'melt', 'wet']); for (let i = 0; i < 300; i++) S.tick(.016); U.t.value = DRY * 4; S.tick(.016); assert.deepEqual([...kinds()].sort(), ['bolt', 'burn', 'crack', 'cut', 'melt']);
  await new Promise(r => setTimeout(r, 800)); const again = mk(); assert.ok(again.list.length >= 9 && again.list.every(m => m.kind !== 'wet')); for (let i = 0; i < 400; i++) S.hit('fire', i, 0); S.tick(.016); assert.ok(S.list.length <= 220)
});

test('the club never goes through him: in every stance it passes outside his trunk, his neck and his head', () => {
  const R = make('oni'), inv = new T.Matrix4(), a = V(), far = (n, y, r, z = 0) => { inv.copy(R.b.club.matrixWorld).invert(); R.b[n].localToWorld(a.set(0, y, z)).applyMatrix4(inv); const k = Math.max(-.3, Math.min(1.62, a.z)); return Math.hypot(a.x, a.y, a.z - k) - r - (k < .16 ? .04 : k < .5 ? .07 : k < 1 ? .11 : .15) };
  for (const p of ['guard', 'squat', 'mie', 'rock', 'yoke', 'glare', 'lean', 'carry', 'seat']) { R.s.pose9 = p; for (let i = 0; i < 240; i++) R.update(1 / 60, i / 60); R.root.updateMatrixWorld(true); for (const [n, y, r] of [['torso', .1, .16], ['chest', .15, .17], ['neck', .04, .09], ['head', .14, .13]]) assert.ok(far(n, y, r) > -.01, `${p}: ${n} ${far(n, y, r).toFixed(3)}`) }
});
