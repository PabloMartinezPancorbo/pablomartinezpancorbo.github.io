'use strict';
// Training adapter: Lantern Maze, the original 22 route inputs plus shaped rewards (see SHAPING in
// chase/chase.js): pushed towards food, towards pale wisps when they can be eaten and away from
// dangerous ones otherwise. Weights from CHASE_SEED / CHASE_WISP. Scores never include shaping.
const C = require('../chase/chase.js'), {CLEAR_SCORE} = require('./chase-both.js');
const SHAPING = {seed: Number(process.env.CHASE_SEED ?? C.SHAPING.seed), wisp: Number(process.env.CHASE_WISP ?? C.SHAPING.wisp)};
module.exports = {
  inputs: C.FEATURES, actions: C.ACTIONS,
  make: random => new C.ChaseEnv({random, shaping: SHAPING}),
  reset: env => env.reset(),
  features: (env, out) => env.features(out),
  score: CLEAR_SCORE, SHAPING,
  dqn: {hidden: [64, 64], gamma: C.SHAPING.discount, lr: 3e-4},
  logEvery: 100, evalEvery: 500, evalEpisodes: 100,
};
