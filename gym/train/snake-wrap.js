'use strict';
// Training adapter: Snake with wormhole edges. Score = apples eaten.
const S = require('../../snake/engine.js');
module.exports = {
  inputs: S.FEATURES, actions: ['UP', 'DOWN', 'LEFT', 'RIGHT'],
  make: random => new S.SnakeEnv(random, true),
  reset: env => env.reset(),
  features: (env, out) => env.features(out),
  score: env => env.score,
  dqn: {hidden: [64, 64], gamma: 0.95},
  logEvery: 100, evalEvery: 500, evalEpisodes: 100,
};
