'use strict';
// Partial view versus full screen for Lead for All's second-generation agents:
//   node gym/train/lead-eval-v2.js <partial.json> <full.json> <experiment.json>
// One life, greedy, from the start of each level. Levels 1–4 trained on, level 5 never seen.
// Intervals are over evaluation episodes of one trained network each (not training seeds).
const fs = require('fs');
const G = require('../core.js'), N = require('../nn.js'), L = require('../lead/game.js'), S = require('../rl/stats.js');
const [partialFile, fullFile, outFile] = process.argv.slice(2);
const load = f => { const d = JSON.parse(fs.readFileSync(f)); return {data: d, net: N.MLP.fromJSON(d.net)}; };
const nets = {partial: load(partialFile), full: load(fullFile)};
const T = L.T, argmax = q => { let b = 0; for (let i = 1; i < q.length; i++) if (q[i] > q[b]) b = i; return b; };
const COURSE = [0, 1, 2, 3, 4].map(s => new L.Game(1, s).arena - 3);
function runner(env) {
  const g = env.game, p = g.player, ahead = p.x + p.w;
  const danger = g.hostile.some(h => h.x > p.x - 4 && h.x - ahead < 28 && Math.abs(h.y - (p.y + 8)) < 14);
  const fx = Math.floor((ahead + 6) / T), feet = Math.floor((p.y + p.h + 1) / T);
  const wall = g.solid(fx, Math.floor((p.y + p.h - 2) / T)) || g.solid(fx, Math.floor((p.y + 2) / T));
  const pit = ![feet, feet + 1, feet + 2].some(r => g.solid(fx, r) || g.oneway(fx, r)) && !g.solid(fx, L.GROUND);
  const flyer = g.enemies.some(e => e.active && !e.dead && e.y + e.h < p.y && Math.abs(e.x + e.w / 2 - p.x - 4) < 26);
  return danger || wall || pit ? 'RIGHT+JUMP' : flyer ? 'RIGHT+UP' : 'RIGHT';
}
function play(stage, seed, view, policy) {
  const env = new L.LeadEnv2({random: G.seeded(seed), stage, view}), f = new Float32Array(env.F);
  let o; do o = env.step(policy(env, f)); while (!o.done);
  return o.result === 'cleared' ? 100 : Math.min(100, 100 * env.distance / COURSE[stage]);
}
const greedy = n => (env, f) => L.ACTIONS2[argmax(n.net.forward(env.features(f)))];
const rnd = G.seeded(77);
const players = [
  ['Random presses', 'full', () => L.ACTIONS2[Math.floor(rnd() * L.ACTIONS2.length)], ''],
  ['Hand-written runner', 'full', runner, ''],
  ['Network, partial view', 'partial', greedy(nets.partial), 'one'],
  ['Network, full screen', 'full', greedy(nets.full), 'multi'],
];
const RUNS = 10, out = [];
for (const [name, view, policy, net] of players) {
  const per = [0, 1, 2, 3, 4].map(s => Array.from({length: RUNS}, (_, i) => play(s, 1000 * (s + 1) + i, view, policy)));
  const train = per.slice(0, 4).flat(), test = per[4];
  const p = {name, net, view, stages: per.map(v => ({pct: +S.mean(v).toFixed(1), clear: Math.round(100 * v.filter(x => x >= 100).length / v.length)})),
    train: +S.mean(train).toFixed(1), test: +S.mean(test).toFixed(1), testClear: Math.round(100 * test.filter(x => x >= 100).length / test.length),
    trainCI: S.summary(train), testCI: S.summary(test)};
  out.push(p); console.log(JSON.stringify({name, train: p.trainCI, test: p.testCI, perLevel: p.stages.map(s => s.pct)}));
}
// where the full-screen network looks
const VW = L.VIEWS2.full.w, VH = L.VIEWS2.full.h, NN_ = VW * VH, sal = new Float64Array(NN_), me = new Float64Array(NN_), net = nets.full.net;
for (let i = 0; i < 15; i++) {
  const env = new L.LeadEnv2({random: G.seeded(5000 + i), stage: i % 5, view: 'full'}), f = new Float32Array(env.F);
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
    o = env.step(L.ACTIONS2[best]);
  } while (!o.done);
}
const mx = Math.max(...sal); let meK = 0; for (let k = 1; k < NN_; k++) if (me[k] > me[meK]) meK = k;
const [r, h, np, nf] = out;
const fmt = c => `${Math.round(c.iqm)}% (95% interval ${Math.round(c.lo)}–${Math.round(c.hi)})`;
const note = `Same training (levels 1–4, 2M moves) for both views; only what they see differs. On the unseen test level, interquartile mean progress: partial view ${fmt(np.testCI)}, full screen ${fmt(nf.testCI)}, hand-written runner ${fmt(h.testCI)}, random ${fmt(r.testCI)}. On the training levels: partial ${fmt(np.trainCI)}, full ${fmt(nf.trainCI)}. Intervals are over ${RUNS} evaluation runs per level of one trained network each, so they show how consistent each network is, not how much a fresh training run would vary.`;
const curve = d => d.curve.map(p => ({moves: p.moves, avg: p.avg}));
fs.writeFileSync(outFile, JSON.stringify({course: COURSE, players: out, curves: {partial: curve(nets.partial.data), multi: curve(nets.full.data)}, attention: {w: VW, h: VH, me: meK, values: Array.from(sal, v => +(v / mx).toFixed(4))}, note}));
console.log(note);
