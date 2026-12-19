'use strict';
// Training adapter (big-snake starts): half the training games start with a snake 10–199 cells long,
// so the network practises the hard, late part of the game; validation games start normally.
// Based on: Snake with wormhole edges and the wide view (one window showing the whole board). Score = apples eaten.
const S = require('../../snake/engine.js');
module.exports = {
  inputs: S.wideInputs(true), actions: ['UP', 'DOWN', 'LEFT', 'RIGHT'],
  make: random => new S.SnakeEnv(random, true, 'wide'),
  reset: (env, random) => env.reset(random() < .5 ? 3 : 10 + Math.floor(random() * 190)),
  validationReset: env => env.reset(),
  features: (env, out) => env.features(out),
  score: env => env.score,
  dqn: {hidden: [128, 64], gamma: 0.95, compact: true},
  logEvery: 100, evalEvery: 500, evalEpisodes: 100,
};
