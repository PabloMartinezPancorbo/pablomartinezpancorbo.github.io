'use strict';
// Lead for All: reach 100% on the training levels by learning from solutions.
//   node gym/train/lead-imitate.js <out.json> [demoSeeds=8] [rounds=12]
// 1. Go-Explore solves levels 1–4 for several game seeds (perfect example runs).
// 2. A network (full-screen view, 13 moves) learns to copy them (behavioural cloning).
// 3. DAgger rounds: the network plays; where it fails, the solver shows how to carry on from
//    there, and those corrections are added. Progress is measured on separate game seeds of
//    the same training levels. Level 5 is never used.
const fs = require('fs');
const N = require('../nn.js'), G = require('../core.js'), L = require('../lead/game.js');
const Solver = require('../lead/solver.js'), IM = require('../rl/imitation.js');
const [outFile, demoArg, roundArg] = process.argv.slice(2);
const DEMO = Number(demoArg) || 8, ROUNDS = Number(roundArg) || 12, LEVELS = [0, 1, 2, 3];
const F = L.features2('full'), A = L.ACTIONS2;
const mk = (stage, seed) => new L.LeadEnv2({random: G.seeded(seed), stage, view: 'full'});
const feats = env => env.features(new Float32Array(F));
const rnd = G.seeded(2026);
const data = new IM.Dataset(F);
const t0 = Date.now(), log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s]`, ...a);

// 1 · example runs
for (const st of LEVELS) for (let s = 1; s <= DEMO; s++) {
  const env = mk(st, s), r = Solver.solve(env, {budget: 3000000, random: G.seeded(100 * s + st)});
  if (!r.solved) { log('demo unsolved', st + 1, s); continue; }
  const e = mk(st, s);
  for (const m of r.moves) { data.add(feats(e), A.indexOf(m)); if (e.step(m).done) break; }
  log('demo', st + 1, 'seed', s, 'moves', r.moves.length, 'data', data.size);
}
// 2 · copy them
const net = new N.MLP([F, 256, 128, A.length], rnd);
log('bc accuracy', IM.train(net, data, {epochs: 4, random: rnd}).toFixed(3));

// evaluation on separate seeds of the training levels
function evaluate(n = 5) {
  const per = LEVELS.map(st => {
    let cleared = 0, prog = 0;
    for (let i = 0; i < n; i++) {
      const env = mk(st, 1001 + i); let o = {done: false}, t = 0;
      while (!o.done && t < 4000) { const q = net.forward(feats(env)); let a = 0; for (let k = 1; k < q.length; k++) if (q[k] > q[a]) a = k; o = env.step(A[a]); t++; }
      if (o.result === 'cleared') cleared++;
      prog += o.result === 'cleared' ? 1 : Math.min(1, env.distance / (env.game.arena - 3));
    }
    return {cleared, progress: Math.round(100 * prog / n)};
  });
  return {per, cleared: per.reduce((a, p) => a + p.cleared, 0), runs: n * LEVELS.length};
}
let best = {score: -1}, history = [];
for (let round = 0; round <= ROUNDS; round++) {
  const ev = evaluate();
  log('round', round, 'eval cleared', `${ev.cleared}/${ev.runs}`, JSON.stringify(ev.per), 'data', data.size);
  history.push({round, data: data.size, ...ev});
  const sc = ev.cleared * 1000 + ev.per.reduce((a, p) => a + p.progress, 0);
  if (sc > best.score) { best = {score: sc, net: net.toJSON(), round, ev}; fs.writeFileSync(outFile, JSON.stringify({game: 'lead', method: 'go-explore + behavioural cloning + DAgger', view: 'full', round, eval: ev, history, net: best.net})); }
  if (ev.cleared === ev.runs || round === ROUNDS) break;
  // 3 · DAgger: corrections where the network fails (training seeds, many of them)
  let fixed = 0;
  for (const st of LEVELS) for (let s = 1; s <= DEMO * 2; s++) {
    const r = IM.correct(net, mk(st, s + round * 37), {actions: A, features: feats, data, solveFrom: env => Solver.solve(env, {budget: 600000, random: G.seeded(s * 13 + round)})});
    if (r.added) fixed++;
  }
  log('round', round, 'corrections from', fixed, 'runs; data', data.size);
  IM.train(net, data, {epochs: 2, random: rnd});
}
log('best round', best.round, JSON.stringify(best.ev));
