'use strict';
// Measures Lead for All players offline and writes the page's experiment file:
//   node gym/train/lead-eval.js <network.json> <experiment.json>
// One life each. Random button presses, a hand-written runner and the trained network,
// on stage 1 (where it trained) and stages 2 to 5 (which it never saw).
const fs = require('fs');
const G = require('../core.js'), N = require('../nn.js'), L = require('../lead/game.js');
const [netFile, outFile] = process.argv.slice(2);
const data = JSON.parse(fs.readFileSync(netFile)), net = N.MLP.fromJSON(data.net);
const T = L.T, argmax = q => { let b = 0; for (let i = 1; i < q.length; i++) if (q[i] > q[b]) b = i; return b; };
const course = s => new L.Game(1, s).arena - 3;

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
  return {d: env.distance, cleared: o.result === 'cleared'};
}
const policies = {
  'Random presses': (env) => L.ACTIONS[Math.floor(Math.random() * L.ACTIONS.length)],
  'Hand-written runner': runner,
  'Neural network': (env, f) => L.ACTIONS[argmax(net.forward(env.features(f)))],
};
const players = [];
for (const [name, policy] of Object.entries(policies)) {
  const runs = Array.from({length: 20}, (_, i) => play(0, 1000 + i, policy));
  const others = [1, 2, 3, 4].map(s => Array.from({length: 8}, (_, i) => play(s, 2000 + i, policy).d).reduce((a, b) => a + b) / 8);
  const p = {name, net: name === 'Neural network', stage1: +(runs.reduce((a, r) => a + r.d, 0) / runs.length).toFixed(1),
    clearRate: Math.round(100 * runs.filter(r => r.cleared).length / runs.length), others: +(others.reduce((a, b) => a + b) / 4).toFixed(1), perStage: others.map(v => +v.toFixed(1))};
  p.cleared = p.clearRate >= 50;
  players.push(p); console.log(JSON.stringify(p));
}
// where it looks: average |dQ(best)/d input| per screen tile, summed over the five layers
const VW = L.VIEW_W, VH = L.VIEW_H, NN_ = VW * VH, sal = new Float64Array(NN_), me = new Float64Array(NN_);
for (let i = 0; i < 12; i++) {
  const env = new L.LeadEnv({random: G.seeded(3000 + i), stage: 0}), f = new Float32Array(L.FEATURES);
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
const C = course(0), net1 = players[2];
const note = `The network reaches ${Math.round(net1.stage1)} of ${C} tiles on stage 1 on average${net1.clearRate ? ` and clears it in ${net1.clearRate}% of attempts` : ''}, against ${Math.round(players[1].stage1)} for the hand-written runner and ${Math.round(players[0].stage1)} for random presses. On the four stages it never saw it averages ${Math.round(net1.others)} tiles (runner ${Math.round(players[1].others)}): new scenery, new robots and new tricks, like the slippery ice and the lava pits.`;
fs.writeFileSync(outFile, JSON.stringify({course: C, players, curve: data.curve.map(p => ({moves: p.moves, avg: p.avg})), attention: {w: VW, h: VH, me: meK, values: Array.from(sal, v => +(v / mx).toFixed(4))}, note}));
console.log(note);
