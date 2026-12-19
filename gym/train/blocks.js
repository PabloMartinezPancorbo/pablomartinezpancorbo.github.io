'use strict';

// Offline trainer for Brick Fall's afterstate network (Node.js).
//
//   node gym/train/blocks.js <bricks> <output.json> [seed]
//
// Uses exactly the same environment (blocks/blocks.js) and learner (rl/afterstate.js)
// as the page. Checkpoints are chosen on validation games with their own brick
// sequences; the test games, with different sequences again, are played once at the end.
const fs = require('fs');
const G = require('../core.js'), B = require('../blocks/blocks.js'), A = require('../rl/afterstate.js');

const [bricksArg, out, seedArg] = process.argv.slice(2);
const BRICKS = Number(bricksArg) || 100000, SEED = Number(seedArg) || 7;
const OPTIONS = {hidden: [32, 32], discount: 0.95, lr: 1e-3, batch: 64, warmup: 500, syncEvery: 500, epsSteps: 10000, epsEnd: 0.001, capacity: 20000};
const agent = new A.NetAgent(B.FEATURES, {...OPTIONS, random: G.seeded(SEED)});
const env = new B.BlocksEnv({random: G.seeded(SEED * 31 + 1)});

// Greedy play (no exploring) on fixed brick sequences.
function play(net, seeds) {
  const judge = new A.NetAgent(B.FEATURES, {hidden: OPTIONS.hidden, discount: OPTIONS.discount});
  judge.net = net;
  const lines = [];
  for (const s of seeds) {
    const e = new B.BlocksEnv({random: G.seeded(s)});
    A.runEpisode(e, judge, false);
    lines.push(e.lines);
  }
  return lines;
}
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const VALIDATION = Array.from({length: 10}, (_, i) => 1000 + i), TEST = Array.from({length: 20}, (_, i) => 5000 + i);

const curve = [], t0 = Date.now();
let games = 0, best = -1, bestNet = null, recent = [];
while (agent.steps < BRICKS) {
  A.runEpisode(env, agent, true);
  games++; recent.push(env.lines);
  if (games % 25 === 0) {
    const avg = mean(recent); recent = [];
    curve.push([games, agent.steps, +avg.toFixed(2)]);
    const v = mean(play(agent.net, VALIDATION));
    if (v > best) { best = v; bestNet = agent.net.toJSON(); }
    console.log(`blocks games ${games} bricks ${agent.steps} avg lines ${avg.toFixed(1)} validation ${v.toFixed(1)} explore ${agent.exploration.toFixed(3)} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
}
const N = require('../nn.js');
const test = play(N.MLP.fromJSON(bestNet), TEST);
console.log(`blocks done: best validation ${best.toFixed(1)} lines, test ${mean(test).toFixed(1)} lines (${test.join(' ')})`);
if (out) fs.writeFileSync(out, JSON.stringify({game: 'blocks', bricks: agent.steps, games, validation: +best.toFixed(2),
  test: +mean(test).toFixed(2), testGames: test, limit: env.limit, options: OPTIONS, curve, net: bestNet}));
