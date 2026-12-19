'use strict';
// Training adapter: Lantern Maze, the 22 route numbers plus the last move, with one behaviour per
// mode (rl/modes.js): CHASE_MODES=heads (shared body, a hunter head and a prey head), experts
// (two separate networks) or none (one ordinary network, the control). The gate is the pale timer
// (input 20): above zero the wisps can be eaten. Checkpoints are chosen on clears and share eaten.
const C = require('../chase/chase.js'), Modes = require('../rl/modes.js'), {CLEAR_SCORE} = require('./chase-both.js');
const KIND = process.env.CHASE_MODES || 'heads';
const GATE = {feature: 20, above: 0};
module.exports = {
  inputs: C.FEATURES + 4, actions: C.ACTIONS,
  make: random => new C.ChaseEnv({random, sense: 'routesMove'}),
  reset: env => env.reset(),
  features: (env, out) => env.features(out),
  score: CLEAR_SCORE, GATE, KIND,
  setup: agent => { if (KIND !== 'none') Modes.wrap(agent, {kind: KIND, gate: GATE}); },
  dqn: {hidden: [64, 64], gamma: 0.97, lr: 3e-4},
  logEvery: 100, evalEvery: 500, evalEpisodes: 100,
};
