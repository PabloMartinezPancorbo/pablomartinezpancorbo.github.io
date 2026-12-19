'use strict';
// Turn a dqn.js training run into the file the Snake page loads: plays 500 greedy test
// games from normal starts on fresh seeds (never used during training or checkpoint selection) and records
// the average, median and best, with the training curve.
//
//   node gym/train/snake-finish.js <adapter> <run.json> <output.json>
const path = require('path'), fs = require('fs');
const G = require('../core.js'), N = require('../nn.js');
const [adapterName, runFile, out] = process.argv.slice(2);
const adapter = require(path.join(__dirname, adapterName + '.js'));
const run = JSON.parse(fs.readFileSync(runFile, 'utf8'));
const net = N.MLP.fromJSON(run.net);

const random = G.seeded(20261219), env = adapter.make(random), f = new Float32Array(adapter.inputs), scores = [];
for (let e = 0; e < 500; e++) {
  (adapter.validationReset || adapter.reset)(env, random, e);
  let o;
  do {
    adapter.features(env, f);
    const q = net.forward(f);
    let a = 0; for (let i = 1; i < q.length; i++) if (q[i] > q[a]) a = i;
    o = env.step(adapter.actions[a]);
  } while (!o.done);
  scores.push(adapter.score(env));
}
const sorted = [...scores].sort((a, b) => a - b);
const result = {
  test: +(scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1),
  median: sorted[sorted.length >> 1], best: sorted[sorted.length - 1],
  moves: run.moves, episodes: run.episodes,
  curve: run.curve.map(p => [p.episodes, p.avg]),
  net: run.net,
};
fs.writeFileSync(out, JSON.stringify(result));
console.log(`${adapterName}: average ${result.test}, median ${result.median}, best ${result.best} over 500 test games`);
