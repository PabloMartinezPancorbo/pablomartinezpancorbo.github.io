'use strict';

// Held-out evaluation for Lantern Maze (Node.js).
//
//   node gym/train/chase-eval.js <network.json> [routes|routesMove|window|both] [output.json]
//   node gym/train/chase-eval.js baselines
//
// Plays 200 attempts greedily (no exploring) with wisp seeds 20000–20199, which are never
// used for training or for choosing checkpoints (validation uses seed 999). With an output
// file, writes the network file back with an `evaluation` field added, for the page.
const fs = require('fs');
const G = require('../core.js'), N = require('../nn.js'), C = require('../chase/chase.js'), Motion = require('../rl/motion.js'), Modes = require('../rl/modes.js');
const SEEDS = Array.from({length: 200}, (_, i) => 20000 + i);

function makeEnv(seed, sense) {
  const env = new C.ChaseEnv({random: G.seeded(seed), sense});
  return sense.startsWith('routes') ? env : Motion.wrap(env, C.WISP_LAYER);
}
function evaluate(policy, sense = 'routes') {
  let eaten = 0, cleared = 0;
  for (const seed of SEEDS) {
    const env = makeEnv(seed, sense);
    let o;
    do o = env.step(policy(env)); while (!o.done);
    eaten += env.progress(); if (env.result === 'cleared') cleared++;
  }
  return {episodes: SEEDS.length, eaten: +(eaten / SEEDS.length).toFixed(3), cleared: +(cleared / SEEDS.length).toFixed(3)};
}
const greedy = net => env => {
  const q = net.forward(env.features(new Float32Array(env.F)));
  let a = 0; for (let i = 1; i < q.length; i++) if (q[i] > q[a]) a = i;
  return a;
};

const [file, sense = 'routes', out] = process.argv.slice(2);
if (file === 'baselines') {
  const r = G.seeded(1);
  console.log('random', evaluate(() => Math.floor(r() * 4)));
  console.log('nearest-seed chaser', evaluate(env => env.seedDirection()));
  // head for the nearest seed, but back away from any wisp within 4 steps
  console.log('seed-and-flee rule', evaluate(env => {
    let best = -1, top = -Infinity;
    env.around().forEach((c, d) => {
      if (!c) return;
      let s = -c.seed;
      if (c.danger >= 0 && c.danger < 4) s -= 100 * (4 - c.danger);
      if (c.pale >= 0) s += 5 / (1 + c.pale);
      if (s > top) { top = s; best = d; }
    });
    return best;
  }));
} else {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const evaluation = {...evaluate(greedy(Modes.load(data.net)), sense), sense,
    note: 'greedy, wisp seeds 20000-20199, never used for training or checkpoint selection'};
  console.log(file, sense, 'validation', data.test, evaluation);
  if (out) fs.writeFileSync(out, JSON.stringify({...data, evaluation}));
}
