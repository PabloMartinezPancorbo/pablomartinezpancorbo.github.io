'use strict';
// Super Coin Picker: learn from a planning teacher (behavioural cloning + DAgger).
//   node gym/train/platformer-teacher.js <out.json> [demo variations=300] [rounds=8] [seed=1]
//
// 1. The teacher (look-ahead planner with a Go-Explore fallback, platformer/solver.js) clears
//    levels 1–2 and random variations of them; the network copies the planner's choice at
//    every situation on the way (the search only gets past spots the planner cannot see through).
// 2. DAgger rounds: the network plays fresh variations; the teacher labels the best move at
//    every situation the network actually reached (its mistakes included), and those labels
//    are added. Where the network fails, the teacher also shows how to carry on.
// 3. Checkpoints are chosen on separate validation variations (seeds 500,001+) and must clear
//    levels 1–2. Levels 3–5 are never used for training or checkpoint choice; they are
//    evaluated once at the end.
// Network: the convolutional network (16 pattern detectors 4 × 4 over the full screen).
const fs = require('fs');
const P = require('../platformer/game.js'), N = require('../nn.js'), G = require('../core.js');
const S = require('../platformer/solver.js'), IM = require('../rl/imitation.js');
const V = require('./platformer-variations.js');
const [outFile, demoArg, roundArg, seedArg] = process.argv.slice(2);
const DEMOS = Number(demoArg) || 300, ROUNDS = Number(roundArg) || 8, SEED = Number(seedArg) || 1;
const A = P.ACTIONS, F = P.SCREEN_FEATURES, rnd = G.seeded(SEED * 7919);
const t0 = Date.now(), log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s]`, ...a);
const make = level => { const e = new P.ScreenCoinEnv({random: G.seeded(3)}); e.level = level; e.reset(); return e; };
const variationEnv = (base, seed) => { const rows = V.variation(base, seed); return rows ? make(V.useRows(base, rows)) : null; };
const feats = env => env.features(new Float32Array(F));
const argmax = q => { let a = 0; for (let i = 1; i < q.length; i++) if (q[i] > q[a]) a = i; return a; };
const data = new IM.Dataset(F);

// Labels always come from the look-ahead planner's choice at that exact situation (consistent,
// easy to copy). Where the planner sees no safe future, the Go-Explore search is used only to
// get past (its moves are random, so they are followed but never used as labels).
function label(env) {
  const s = env.snapshot(), r = S.plan(env); env.restore(s);
  if (r.value >= 0) { data.add(feats(env), A.indexOf(r.action)); return 1; }
  return 0;
}
// teacher run from the env's current state, labelling every situation along it
function demonstrate(env, seed) {
  const start = env.snapshot(), moves = S.teach(env, {random: G.seeded(seed)});
  if (!moves) return 0;
  env.restore(start);
  let n = 0;
  for (const m of moves) { n += label(env); if (env.step(m).done) break; }
  return n;
}
// 1 · demonstrations
let demoMoves = 0, solved = 0, tried = 0;
for (const lv of [0, 1]) for (let k = 0; k < 3; k++) { demoMoves += demonstrate(make(lv), 11 + k); }
let nextTrainSeed = 1 + (SEED - 1) * 5000;
while (tried < DEMOS) {
  const base = tried % 2, env = variationEnv(base, nextTrainSeed++);
  if (!env) continue;
  tried++;
  const n = demonstrate(env, nextTrainSeed); if (n) { solved++; demoMoves += n; }
  if (tried % 50 === 0) log('demonstrations', `${solved}/${tried} variations solved`, 'data', data.size);
}
// 2 · copy them
const net = new N.ConvNet({channels: 4, h: P.SCREEN_H, w: P.SCREEN_W, scalars: 4, filters: 16, kernel: 4, stride: 2, pad: 1, hidden: [128, 64], outputs: A.length}, rnd);
log('cloning accuracy', IM.train(net, data, {epochs: 6, lr: 5e-4, random: rnd}).toFixed(3), 'data', data.size);

function play(env, limit = 3000) {
  let o = {done: false}, t = 0;
  while (!o.done && t < limit) { o = env.step(A[argmax(net.forward(feats(env)))]); t++; }
  return {o, progress: o.result === 'cleared' ? 1 : Math.min(1, env.distance / Math.max(1, env.game.pole.x - env.startX))};
}
// validation: levels 1–2 (must clear) and 40 unseen variations
function validate() {
  const base = [0, 1].map(lv => play(make(lv)).o.result === 'cleared');
  let cleared = 0, progress = 0, n = 0;
  for (let i = 0; i < 40; i++) {
    const env = variationEnv(i % 2, 500001 + i); if (!env) continue;
    const r = play(env); n++; progress += r.progress; if (r.o.result === 'cleared') cleared++;
  }
  return {base, cleared, n, progress: progress / n, score: (base.every(Boolean) ? 1000 : 0) + cleared * 10 + progress / n};
}
const heldout = () => [2, 3, 4].map(lv => { const r = play(make(lv)); return {level: lv + 1, result: r.o.result, progress: Math.round(100 * r.progress)}; });

let best = null;
for (let round = 0; round <= ROUNDS; round++) {
  const v = validate();
  log('round', round, 'L1–2', v.base.map(b => b ? 'clear' : 'fail').join('/'), `validation ${v.cleared}/${v.n} cleared, ${Math.round(100 * v.progress)}% progress`, 'data', data.size);
  if (!best || v.score > best.score) {
    best = {score: v.score, round, validation: v, net: net.toJSON()};
    fs.writeFileSync(outFile + '.partial', JSON.stringify({game: 'platformer', method: 'planning teacher + behavioural cloning + DAgger', round, validation: v, net: best.net}));
  }
  if (round === ROUNDS) break;
  // 3 · DAgger on fresh variations: teacher labels every situation the network reaches
  let labelled = 0, rescued = 0;
  for (let k = 0; k < 100; k++) {
    const env = variationEnv(k % 2, nextTrainSeed++); if (!env) continue;
    const snaps = [];
    let o = {done: false}, t = 0;
    while (!o.done && t < 2500) {
      const s = env.snapshot(); snaps.push(s);
      const teacher = S.plan(env); env.restore(s);
      if (teacher.value >= 0) { data.add(feats(env), A.indexOf(teacher.action)); labelled++; }
      // mostly follow the network (so it learns from its own situations), sometimes the teacher
      const a = rnd() < .2 && teacher.value >= 0 ? teacher.action : A[argmax(net.forward(feats(env)))];
      o = env.step(a); t++;
    }
    if (o.result !== 'cleared' && snaps.length) {
      env.restore(snaps[Math.max(0, snaps.length - 25)]);
      if (demonstrate(env, nextTrainSeed)) rescued++;
    }
  }
  // also keep levels 1–2 in the mix
  for (const lv of [0, 1]) demonstrate(make(lv), 100 + round);
  log('  dagger', 'labelled', labelled, 'rescues', rescued);
  log('  accuracy', IM.train(net, data, {epochs: 3, lr: 3e-4, random: rnd}).toFixed(3));
}
// final: the chosen checkpoint on held-out levels (evaluated once)
const chosen = N.netFromJSON(best.net); net.copyFrom(chosen);
const ho = heldout();
log('chosen round', best.round, 'held-out', JSON.stringify(ho));
fs.writeFileSync(outFile, JSON.stringify({game: 'platformer', method: 'planning teacher + behavioural cloning + DAgger', trainingLevels: [1, 2], round: best.round, validation: best.validation, heldout: ho, data: data.size, net: best.net}));
