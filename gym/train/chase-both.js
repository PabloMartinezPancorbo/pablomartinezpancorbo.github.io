'use strict';
// Training adapter: Lantern Maze, routes + window. The network sees the 9 × 9 window (five layers),
// the 22 route numbers, and where the wisps were a move ago (GymMotion).
// Checkpoints are chosen on clears as well as share eaten (see CLEAR_SCORE), because share eaten
// alone ranked a network that never cleared a maze first.
const C = require('../chase/chase.js'), Motion = require('../rl/motion.js');
const CLEAR_SCORE = env => 0.5 * env.progress() + 0.5 * (env.result === 'cleared' ? 1 : 0);
module.exports = {
  inputs: C.WINDOW_FEATURES + C.FEATURES + C.WIN * C.WIN, actions: C.ACTIONS,
  make: random => Motion.wrap(new C.ChaseEnv({random, sense: 'both'}), C.WISP_LAYER),
  reset: env => env.reset(),
  features: (env, out) => env.features(out),
  score: CLEAR_SCORE, CLEAR_SCORE,
  dqn: {hidden: [128, 64], gamma: 0.97, lr: 3e-4},
  logEvery: 100, evalEvery: 500, evalEpisodes: 100,
};
