'use strict';
// Training adapter: Lantern Maze, window view. The network sees a 9 × 9 window of the maze in five
// layers plus where the wisps were a move ago (GymMotion), instead of measured routes.
const C = require('../chase/chase.js'), Motion = require('../rl/motion.js');
const make = random => Motion.wrap(new C.ChaseEnv({random, sense: 'window'}), C.WISP_LAYER);
module.exports = {
  inputs: C.WINDOW_FEATURES + C.WIN * C.WIN, actions: C.ACTIONS,
  make,
  reset: env => env.reset(),
  features: (env, out) => env.features(out),
  score: env => env.progress(),
  dqn: {hidden: [128, 64], gamma: 0.97, lr: 3e-4},
  logEvery: 100, evalEvery: 500, evalEpisodes: 100,
};
