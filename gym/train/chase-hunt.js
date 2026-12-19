'use strict';
// Training adapter: Lantern Maze with escalating pale-wisp rewards (10, 20, 40, 80 within one
// lantern), so hunting pays. Inputs: the 22 route numbers plus the last move. CHASE_MODES=none
// (one network) or heads (hunter and prey heads, rl/modes.js). Checkpoints are chosen on game
// points (seeds 10, lanterns 50, pale wisps 200, 400, 800, 1600), which is what the rule rewards.
const C = require('../chase/chase.js'), Modes = require('../rl/modes.js');
const KIND = process.env.CHASE_MODES || 'none', GATE = {feature: 20, above: 0};
module.exports = {
  inputs: C.FEATURES + 4, actions: C.ACTIONS,
  make: random => new C.ChaseEnv({random, sense: 'routesMove', escalate: true}),
  reset: env => env.reset(),
  features: (env, out) => env.features(out),
  score: env => env.score / 5000,
  setup: agent => { if (KIND !== 'none') Modes.wrap(agent, {kind: KIND, gate: GATE}); },
  dqn: {hidden: [64, 64], gamma: 0.97, lr: 3e-4},
  logEvery: 100, evalEvery: 500, evalEpisodes: 100,
};
