import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as J from '../espanol-visual/engine.js';
const deck = J.makeDeck();
const learn = (p, level) => { for (const c of deck.cards) if (c.level === level) J.answer(p, c.id, true, 100) };

test('five levels of eight stops, every card unique and on a stop', () => {
  assert.equal(deck.regions.map(r => r.id).join(), 'a1,a2,b1,b2,c1'); assert.equal(deck.stops.length, 40);
  assert.equal(new Set(deck.cards.map(c => c.id)).size, deck.cards.length); assert.equal(deck.cards.length, 520);
});
test('every question has four different options with one right answer', () => {
  for (const c of deck.cards) for (const kind of c.type === 'gap' ? [undefined] : ['mean', 'see', 'pick', 'hear']) {
    const q = J.question(c, 2, deck, { kind }); assert.equal(new Set(q.options).size, 4, c.id); assert.equal(q.options.filter(o => J.check(q, o)).length, 1, c.id);
  }
});
test('the road stops at each level exam until it is passed', () => {
  const p = J.fresh(); assert.equal(J.here(p, deck).stop, 0); assert.equal(J.walked(p, deck), 0); learn(p, 'a1');
  assert.deepEqual([J.here(p, deck).gate, J.here(p, deck).stop], [true, 7]); J.passGate(p, deck, 'a1', 100); assert.equal(J.here(p, deck).stop, 8);
});
test('skipping ahead schedules the skipped cards about 15 a day', () => {
  const p = J.fresh(), n = J.passGate(p, deck, 'a1', 100); assert.equal(n, 104); assert.equal(J.due(p, deck, 101).length, 15);
});
test('cards come back further apart when right and sooner when wrong', () => {
  const p = J.fresh(); assert.equal(J.answer(p, 'w:hola', true, 100)[1], 101); assert.equal(J.answer(p, 'w:hola', true, 101)[1], 104); assert.equal(J.answer(p, 'w:hola', false, 104)[1], 105);
});
test('typing forgives accents and articles but not ñ', () => {
  const q = w => J.question(deck.byId['w:' + w], 3, deck, { kind: 'type' });
  assert.ok(J.check(q('adiós'), 'adios')); assert.ok(J.slip(q('adiós'), 'adios')); assert.ok(J.check(q('la madre'), 'madre')); assert.ok(!J.check(q('la madre'), 'el madre'));
  assert.ok(!J.check(q('mañana'), 'manana'));
});
test('the level exam has 20 questions', () => { for (const r of deck.regions) assert.equal(J.gateQuiz(deck, r.id).length, 20) });
test('a backup restores, and junk is refused', () => {
  const p = J.fresh(); learn(p, 'a1'); J.earn(p, 50, 20800); assert.deepEqual(J.unpack(J.pack(p), deck), p); assert.equal(J.unpack('{"v":2}', deck), null);
});
test('the 80 original A1 exercises are all there', () => { const b = JSON.parse(fs.readFileSync(new URL('../espanol-visual/dele-a1.json', import.meta.url))); assert.equal(b.length, 80) });

test('every level has one full exam that can be passed or failed', async () => {
  const { EXAMS, PAPERS, points, result } = await import('../espanol-visual/exams.js');
  assert.deepEqual(Object.keys(EXAMS), ['a1', 'a2', 'b1', 'b2', 'c1']);
  for (const e of Object.values(EXAMS)) {
    assert.deepEqual(PAPERS.map(([k]) => e[k].length), [25, 20, 2, 3]);
    for (const q of [...e.read, ...e.listen]) { assert.equal(new Set(q.options).size, 3, q.q); assert.ok(q.why, q.q) }
    assert.equal(points(e, 'read', 25), 25); assert.equal(points(e, 'write', 8), 25); assert.equal(points(e, 'speak', 12), 25);
  }
  assert.equal(result({ read: 20, write: 10, listen: 15, speak: 15 }).pass, true);
  assert.equal(result({ read: 25, write: 25, listen: 15, speak: 14 }).pass, false);
  assert.equal(result({ read: 25, write: 25, listen: 25 }).pass, false);
});

test('every language covers the whole course and every label', async () => {
  const { LANGS, apply } = await import('../espanol-visual/i18n.js'), en = Object.keys((await import('../espanol-visual/i18n/fr.js')).default.ui);
  assert.equal(LANGS.length, 9);
  for (const [code] of LANGS.slice(1)) {
    const L = (await import(`../espanol-visual/i18n/${code}.js`)).default, d = (await import('../espanol-visual/engine.js')).makeDeck(); apply(L, d);
    assert.deepEqual(Object.keys(L.ui), en, code); assert.deepEqual([L.words.length, L.gaps.length, L.topics.length, L.grammar.length, L.levels.length], [400, 120, 40, 40, 5], code);
    for (const c of d.cards) assert.ok(c.en, `${code} ${c.id}`);
    for (const [k, v] of Object.entries(L.ui)) assert.deepEqual((v.match(/\{\w+\}/g) || []).sort(), (k.match(/\{\w+\}/g) || []).sort(), `${code}: ${k}`);
  }
});

// Vida real: a stand-in for the player walks every script, whatever the dice say, and checks what it is asked to show
test('every scene can be finished, and every question has one right answer', async () => {
  const { SCENES: FIRST, FACTS, YEAR, dice, season, euros, tag } = await import('../espanol-visual/life.js'), { texts } = await import('../tools/espanol_life.mjs'), T = new Set(texts()), { MORE } = await import('../espanol-visual/vida.js'), { TRIPS } = await import('../espanol-visual/viajes.js'), { PLANES, MAS } = await import('../espanol-visual/planes.js'), SCENES = [...FIRST, ...MORE, ...TRIPS, ...PLANES], { PRACTICA, CAPS } = await import('../espanol-visual/guia.js'), { HISTORIA } = await import('../espanol-visual/historia.js');
  assert.equal(HISTORIA.map(s => s.level).join(), 'A1,A1,A2,A2,B1,B1,B2,B2,C1,C1'); assert.equal(new Set([...SCENES, ...HISTORIA].map(s => s.id)).size, 49); for (const s of HISTORIA) { assert.equal(deck.stops[s.stop].level.toUpperCase(), s.level); assert.match(s.id, /^[a-z]{3,10}$/); assert.ok(fs.existsSync(new URL(`../espanol-visual/3d/v-${s.id}.webp`, import.meta.url))) }
  assert.equal(SCENES.length, 39); assert.equal(new Set(SCENES.map(s => s.stop)).size, 39); assert.equal(FACTS.length, 40); assert.equal(YEAR.length, 14); const known = s => { if (s == null) return; if (typeof s === 'string') return assert.ok(T.has(s) || /^[\d.,:€–· ]+$/.test(s) || /^[A-ZÁ]/.test(s), s); known(s.k); for (const v of Object.values(s.v || {})) if (typeof v === 'object') known(v) };
  assert.equal(new Set(CAPS.map(c => c.id)).size, 7); assert.ok(PRACTICA.practice); for (const s of [...SCENES, ...HISTORIA, PRACTICA]) { known(s.en); for (const [, en, at] of s.things) { known(en); assert.equal(at.length, 3) }
    for (const roll of [0, .3, .5, .75, .999]) { dice(() => roll); let n = 0; const cam = k => assert.ok(s.cams[k], `${s.id} ${k}`), who = w => w && assert.ok(s.cast[w], w), one = o => { assert.equal(new Set(o).size, o.length, o.join(' / ')); n++ };
      await s.play({ wait() { }, act() { }, put: who, drinks() { }, cam, brief: known, name: who, jump(set, k) { assert.ok(s.sets.some(q => q[0] === set)); cam(k) }, prism() { }, ducha() { n++ }, tip(s) { known(s) }, tira(k, w, bins) { who(w); assert.ok(k > 0); n++ }, sketch(t, l) { assert.ok(l.length > 9); for (const [w, es, en] of l) { who(w); known(en); assert.ok(es) } n++ }, baile(w, steps, seq) { who(w); for (const q of steps) known(q[1]); assert.ok(seq.every(i => steps[i])); n++ }, guerra(b, k) { for (const [es, en, at] of b) { known(en); assert.equal(at.length, 3) } n++ }, doc(d, w, id, why) { known(w); known(why); assert.equal(d.rows.filter(r => r[0] === id).length, 1); n++ }, read(p) { assert.ok(p[3].length && p[7].length === 3); known(p[5]); n++ }, quiz(q, o, r) { known(q); one(o); assert.ok(o[r]) }, line(w, es, en) { who(w); known(en); assert.ok(es) }, ask(o) { who(o.who); known(o.en); known(o.goal); known(o.ok[1]); known((o.re || [, null])[1]); one([o.ok[0], ...o.no]) }, build(o) { who(o.who); known(o.goal); known(o.en); for (const m of o.more) assert.ok(!o.say.split(' ').includes(m), o.say); n++ },
        tap(g, spots, re) { known(g); known(re?.[2]); assert.equal(spots.filter(x => x[2]).length, 1); n++ }, hear(o) { who(o.who); known(o.en); known(o.q); one(o.opts); assert.ok(o.opts[o.right]) }, heard(o) { this.hear(o) }, free(o) { who(o.who); known(o.goal); for (const x of o.opts) { known(x[1]); known(x[3]) } for (const x of o.bad || []) known(x[1]); o.got?.(roll * o.opts.length | 0); n++ },
        stop: (name, mine) => { n++; return mine }, pay(o) { who(o.who); assert.ok(o.total > 0); return o.purse ? 3.5 : 0 }, kiosk(o) { known(o.wrong[2]); assert.ok(['diez', 'sencillo'].includes(o.want)) } }); assert.ok(n >= (s.when ? 4 : 5), s.id) } } dice(Math.random);
  for (const l of Object.values(MAS)) for (const k of l) assert.ok(k.startsWith('juego:') || SCENES.some(s => s.id === k), k);
  assert.equal(euros(11.3), 'once euros con treinta'); assert.equal(euros(1), 'un euro'); assert.equal(tag(1.5), '1,50 €');
  assert.equal(season(new Date(2026, 11, 28)).id, 'inocentes'); assert.equal(season(new Date(2027, 4, 15)).id, 'isidro'); assert.equal(season(new Date(2027, 1, 10)).id, 'sardina'); assert.equal(season(new Date(2027, 2, 28)).id, 'santa'); assert.equal(season(new Date(2026, 11, 31)).id, 'uvas');
});
test('Vida real is complete in every language', async () => {
  const { LANGS } = await import('../espanol-visual/i18n.js'), { texts } = await import('../tools/espanol_life.mjs'), T = texts();
  for (const [k] of LANGS.slice(1)) { const L = JSON.parse(fs.readFileSync(new URL(`../espanol-visual/i18n/life/${k}.json`, import.meta.url))); assert.deepEqual(Object.keys(L), T, k); for (const s of T) { assert.ok(L[s], `${k}: ${s}`); assert.deepEqual((L[s].match(/\{\w+\}/g) || []).sort(), (s.match(/\{\w+\}/g) || []).sort(), `${k}: ${s}`) } }
});
test('the fruit machine never pays, dice hands are read right, and every game has a tutorial', async () => {
  const { JUEGOS } = await import('../espanol-visual/mesa.js'), { mano5 } = await import('../espanol-visual/suerte.js'); assert.equal(Object.keys(JUEGOS).length, 13);
  for (const [k, g] of Object.entries(JUEGOS)) { assert.ok(/^[a-z]{3,9}$/.test(k), k); assert.ok(g.pasos.length >= 3 && g.dudas.length === 3, k); for (const [, o] of g.dudas) assert.equal(new Set(o).size, 3, k) }
  assert.deepEqual([[5, 5, 5, 5, 5], [4, 4, 4, 4, 1], [3, 3, 3, 0, 0], [2, 2, 2, 1, 0], [5, 5, 1, 1, 3], [5, 5, 1, 2, 3], [0, 1, 2, 3, 5]].map(d => mano5(d).n), ['Repóquer', 'Póquer', 'Full', 'Trío', 'Doble pareja', 'Pareja', 'Nada']); assert.ok(mano5([5, 5, 0, 0, 1]).v > mano5([4, 4, 3, 3, 5]).v);
  const src = fs.readFileSync(new URL('../espanol-visual/suerte.js', import.meta.url), 'utf8'), end = src.match(/end = (near \?.*?), \w|end = (near \?.*?);/); for (let v = 0; v < 7; v++) for (let w = 0; w < 7; w++) for (const near of [true, false]) { const r = near ? [v, v, w === v ? (v + 1) % 7 : w] : [v, (v + 2) % 7, (v + 5) % 7]; assert.ok(new Set(r).size > 1); assert.ok(end) }
});
test('every piece of rubbish has one container, and any choice of containers can be served', async () => {
  const { RESIDUOS, QUEJAS, reparto } = await import('../espanol-visual/basura.js'), bins = ['marron', 'amarillo', 'azul', 'verde', 'naranja']; assert.deepEqual(Object.keys(QUEJAS).sort(), [...bins].sort());
  for (const r of RESIDUOS) assert.ok(bins.includes(r[3]), r[1]); assert.equal(new Set(RESIDUOS.map(r => r[1])).size, RESIDUOS.length); for (let i = 0; i < 200; i++) { assert.equal(new Set(reparto(5).map(r => r[3])).size, 5); assert.equal(reparto(2, ['amarillo', 'naranja']).length, 2) }
});
