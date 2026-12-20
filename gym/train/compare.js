'use strict';

// "Which learning algorithm?" results for any game (Node.js).
//
//   node gym/train/compare.js <game> <output.json> <episodes> <algorithm>:<run.json>...
//
// Add arms played with a different adapter as <algorithm>:<run.json>@<adapter>, e.g. pixels:run.json@pong-pixels.
//
// <game> is a training adapter in this folder. Every run (from dqn.js or pg.js) is played greedily
// (largest output wins) on the same held-out episodes, seeds 20000 onwards, never used for training
// or for choosing checkpoints, and scored by the adapter. The output keeps each run's training
// curve, so pages can draw them on a shared axis of moves. Read by gym/algorithms.js.
const fs = require('fs'), path = require('path');
const G = require('../core.js'), N = require('../nn.js'), D = require('../rl/dueling.js'), Conv = require('../conv.js');

const [game, out, episodesArg, ...runs] = process.argv.slice(2);
const adapter = require(path.join(__dirname, game + '.js'));
const EPISODES = Number(episodesArg) || 200;

function test(net, adapter) {
  const f = new Float32Array(adapter.inputs), scores = [];
  for (let e = 0; e < EPISODES; e++) {
    const random = G.seeded(20000 + e), env = adapter.make(random);
    adapter.reset(env, random, e);
    let o;
    do {
      adapter.features(env, f);
      const q = net.forward(f);
      let a = 0; for (let i = 1; i < q.length; i++) if (q[i] > q[a]) a = i;
      o = env.step(adapter.actions[a]);
    } while (!o.done);
    scores.push(adapter.score(env, o));
  }
  return scores.reduce((a, b) => a + b, 0) / scores.length;
}

const result = {game, episodes: EPISODES, generated: new Date().toISOString().slice(0, 10)};
for (const spec of runs) {
  const [arm, rest] = spec.split(':'), [file, other] = rest.split('@');
  const using = other ? require(path.join(__dirname, other + '.js')) : adapter;
  const d = JSON.parse(fs.readFileSync(file, 'utf8'));
  const seed = Number((/-(\d+)\.json$/.exec(file) || [])[1]) || null;
  const score = test(d.net.conv ? Conv.load(d.net) : D.load(d.net), using);   // plain, dueling or convolutional
  (result[arm] = result[arm] || []).push({seed, moves: d.moves, episodes: d.episodes, validation: d.test, test: +score.toFixed(4),
    curve: d.curve.map(p => ({episodes: p.episodes, moves: p.moves, avg: p.avg}))});
  console.log(arm, file, 'validation', d.test, 'test', score.toFixed(3));
}
fs.writeFileSync(out, JSON.stringify(result));
