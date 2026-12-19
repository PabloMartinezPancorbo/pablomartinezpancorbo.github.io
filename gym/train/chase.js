'use strict';
// Training adapter: Lantern Maze (maze chase). Score = share of the maze eaten, so 1 means cleared.
const C = require('../chase/chase.js');
module.exports = {
  inputs: C.FEATURES, actions: C.ACTIONS,
  make: random => new C.ChaseEnv({random}),
  reset: env => env.reset(),
  features: (env, out) => env.features(out),
  score: env => env.progress(),
  dqn: {hidden: [64, 64], gamma: 0.97, lr: 3e-4},
  logEvery: 100, evalEvery: 500, evalEpisodes: 100,
};
