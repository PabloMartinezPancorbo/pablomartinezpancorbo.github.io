'use strict';

// Offline trainer for the policy-gradient learners in rl/policy.js (Node.js).
//
//   node gym/train/pg.js <game> <reinforce|a2c|ppo> <moves> <output.json> [seed]
//
// <game> is any DQN adapter in this folder (inputs, actions, make, reset, features, score; an
// adapter's `pg` object can override the learner's options). Checkpoints are chosen exactly as
// in dqn.js: greedy play (the most likely move) on validation attempts with seed 999, scored by
// the adapter. Output: {game, algorithm, moves, episodes, test, curve, net, value}, where net is
// the policy network, so pages and evaluation scripts play it like a DQN (largest output wins).
const fs = require('fs'), path = require('path');
const G = require('../core.js'), P = require('../rl/policy.js');

const [game, algorithm, movesArg, out, seedArg] = process.argv.slice(2);
const adapter = require(path.join(__dirname, game + '.js'));
const MOVES = Number(movesArg) || 200000, SEED = Number(seedArg) || 7;
const rnd = G.seeded(SEED);
const options = Object.assign({random: rnd, hidden: (adapter.dqn && adapter.dqn.hidden) || [64, 64], gamma: (adapter.dqn && adapter.dqn.gamma) || 0.99}, adapter.pg || {}, (adapter.pgBy || {})[algorithm] || {});
const agent = P.make(algorithm, adapter.inputs, adapter.actions.length, options);

function evaluate(net, episodes = adapter.evalEpisodes || 50) {
  const test = G.seeded(999), env = adapter.make(test), f = new Float32Array(adapter.inputs), scores = [];
  for (let e = 0; e < episodes; e++) {
    (adapter.validationReset || adapter.reset)(env, test, e);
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

const env = adapter.make(rnd);
adapter.reset(env, rnd, 0);
let s = adapter.features(env, new Float32Array(adapter.inputs));
const scores = [], curve = [], every = adapter.logEvery || 50, evalEvery = adapter.evalEvery || 200, t0 = Date.now();
let best = -Infinity, bestNet = null, bestValue = null, episodes = 0;
while (agent.steps < MOVES) {
  const a = agent.act(s);
  const o = env.step(adapter.actions[a]);
  const s2 = adapter.features(env, new Float32Array(adapter.inputs));
  agent.observe(o.reward, s2, o.done);
  s = s2;
  if (o.done) {
    scores.push(adapter.score(env, o)); episodes++;
    if (episodes % every === 0) {
      const avg = scores.slice(-every).reduce((x, y) => x + y, 0) / every;
      curve.push({episodes, moves: agent.steps, avg: +avg.toFixed(3)});
      let line = `${game} ${algorithm} episodes ${episodes} moves ${agent.steps} avg ${avg.toFixed(2)} ${((Date.now() - t0) / 1000).toFixed(0)}s`;
      if (episodes % evalEvery === 0) {
        const v = evaluate(agent.policy);
        if (v > best) { best = v; bestNet = agent.policy.toJSON(); bestValue = agent.value.toJSON(); }
        line += ` validation ${v.toFixed(2)}`;
      }
      console.log(line);
    }
    adapter.reset(env, rnd, episodes);
    s = adapter.features(env, new Float32Array(adapter.inputs));
  }
}
const final = evaluate(agent.policy);
if (final > best) { best = final; bestNet = agent.policy.toJSON(); bestValue = agent.value.toJSON(); }
console.log(`${game} ${algorithm} done: best validation score ${best.toFixed(2)}`);
const {random, ...saved} = options;
if (out) fs.writeFileSync(out, JSON.stringify({game, algorithm, moves: agent.steps, episodes, test: +best.toFixed(3), options: saved, curve, net: bestNet, value: bestValue}));
