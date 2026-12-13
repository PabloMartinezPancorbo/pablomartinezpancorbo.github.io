'use strict';
// Measures Lead for All players offline and writes the page's experiment file:
//   node gym/train/lead-eval.js <stage1-net.json> <levels1to4-net.json> <experiment.json>
// One life each, from the start of each stage. Stages 1 to 4 are the training levels;
// stage 5 is the test level that the networks never saw.
const fs = require('fs');
const G = require('../core.js'), N = require('../nn.js'), L = require('../lead/game.js');
const [oneFile, multiFile, outFile] = process.argv.slice(2);
const load = f => { const d = JSON.parse(fs.readFileSync(f)); return {data: d, net: N.MLP.fromJSON(d.net)}; };
const one = load(oneFile), multi = load(multiFile);
const T = L.T, argmax = q => { let b = 0; for (let i = 1; i < q.length; i++) if (q[i] > q[b]) b = i; return b; };
const COURSE = [0, 1, 2, 3, 4].map(s => new L.Game(1, s).arena - 3);

function runner(env) {
  const g = env.game, p = g.player, ahead = p.x + p.w;
  const danger = g.hostile.some(h => h.x > p.x - 4 && h.x - ahead < 28 && Math.abs(h.y - (p.y + 8)) < 14);
  const fx = Math.floor((ahead + 6) / T), feet = Math.floor((p.y + p.h + 1) / T);
  const wall = g.solid(fx, Math.floor((p.y + p.h - 2) / T)) || g.solid(fx, Math.floor((p.y + 2) / T));
  const pit = ![feet, feet + 1, feet + 2].some(r => g.solid(fx, r) || g.oneway(fx, r)) && !g.solid(fx, L.GROUND);
  const flyer = g.enemies.some(e => e.active && !e.dead && e.y + e.h < p.y && Math.abs(e.x + e.w / 2 - p.x - 4) < 26);
  if (danger || wall || pit) return 'RIGHT+JUMP';
  if (flyer) return 'RIGHT+UP';
  return 'RIGHT';
}
function play(stage, seed, policy) {
  const env = new L.LeadEnv({random: G.seeded(seed), stage}), f = new Float32Array(L.FEATURES);
  let o; do o = env.step(policy(env, f)); while (!o.done);
  return {pct: Math.min(100, 100 * env.distance / COURSE[stage]), cleared: o.result === 'cleared'};
}
const netPolicy = n => (env, f) => L.ACTIONS[argmax(n.net.forward(env.features(f)))];
const policies = [
  ['Random presses', () => L.ACTIONS[Math.floor(Math.random() * L.ACTIONS.length)], ''],
  ['Hand-written runner', runner, ''],
  ['Network, trained on level 1', netPolicy(one), 'one'],
  ['Network, trained on levels 1–4', netPolicy(multi), 'multi'],
];
const RUNS = 8, players = [];
for (const [name, policy, net] of policies) {
  const stages = [0, 1, 2, 3, 4].map(s => {
    const runs = Array.from({length: RUNS}, (_, i) => play(s, 1000 * (s + 1) + i, policy));
    return {pct: +(runs.reduce((a, r) => a + r.pct, 0) / RUNS).toFixed(1), clear: Math.round(100 * runs.filter(r => r.cleared).length / RUNS)};
  });
  const train = +(stages.slice(0, 4).reduce((a, s) => a + s.pct, 0) / 4).toFixed(1);
  const p = {name, net, stages, train, test: stages[4].pct, testClear: stages[4].clear};
  players.push(p); console.log(JSON.stringify(p));
}
// where the stages 1–4 network looks: average |dQ(best)/d input| per screen tile
const VW = L.VIEW_W, VH = L.VIEW_H, NN_ = VW * VH, sal = new Float64Array(NN_), me = new Float64Array(NN_);
for (let i = 0; i < 16; i++) {
  const env = new L.LeadEnv({random: G.seeded(5000 + i), stage: i % 5}), f = new Float32Array(L.FEATURES), net = multi.net;
  let o;
  do {
    const x = env.features(f), q = net.forward(x), acts = net.lastActs, best = argmax(q);
    let delta = new Float32Array(q.length); delta[best] = 1;
    for (let l = net.W.length - 1; l >= 0; l--) {
      const n = net.sizes[l], m = net.sizes[l + 1], W = net.W[l], prev = new Float32Array(n);
      for (let a = 0; a < n; a++) { if (l > 0 && acts[l][a] <= 0) continue; let s = 0; for (let b = 0; b < m; b++) s += W[a * m + b] * delta[b]; prev[a] = s; }
      delta = prev;
    }
    for (let k = 0; k < NN_; k++) { let s = 0; for (let c = 0; c < L.LAYERS; c++) s += Math.abs(delta[c * NN_ + k]); sal[k] += s; if (x[4 * NN_ + k]) me[k]++; }
    o = env.step(L.ACTIONS[best]);
  } while (!o.done);
}
const mx = Math.max(...sal);
let meK = 0; for (let k = 1; k < NN_; k++) if (me[k] > me[meK]) meK = k;
const [rnd, run, n1, n4] = players;
const note = `On the test level it has never seen, the network trained on four levels gets ${Math.round(n4.test)}% of the way to the boss${n4.testClear ? ` and clears it in ${n4.testClear}% of attempts` : ''}, against ${Math.round(n1.test)}% for the one trained on stage 1 alone, ${Math.round(run.test)}% for the hand-written runner and ${Math.round(rnd.test)}% for random presses. On its own training levels it averages ${Math.round(n4.train)}%.`;
const curve = d => d.curve.map(p => ({moves: p.moves, avg: p.avg}));
fs.writeFileSync(outFile, JSON.stringify({course: COURSE, players, curves: {one: curve(one.data), multi: curve(multi.data)},
  attention: {w: VW, h: VH, me: meK, values: Array.from(sal, v => +(v / mx).toFixed(4))}, note}));
console.log(note);
