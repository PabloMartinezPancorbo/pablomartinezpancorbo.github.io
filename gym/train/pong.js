'use strict';
// Training adapter: Pong. Score = 1 if the agent wins the point, so the average is its win rate.
const P = require('../pong/pong.js');
module.exports = {
  inputs: P.FEATURES, actions: P.ACTIONS,
  make: random => new P.PongEnv({random}),
  reset: env => env.reset(),
  features: (env, out) => env.features(out),
  score: (env, o) => (o.result === 'scored' ? 1 : 0),
  dqn: {hidden: [64, 64], gamma: 0.97},
  logEvery: 100, evalEvery: 500, evalEpisodes: 300,
};
