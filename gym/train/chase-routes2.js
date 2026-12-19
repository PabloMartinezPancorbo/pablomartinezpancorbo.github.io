'use strict';
// Training adapter: Lantern Maze, routes second version with shaping. 30 inputs (routes on a clearer
// danger scale, whether each wisp is closing in, the last move) and shaped rewards that push towards
// food, towards pale wisps when they can be eaten and away from dangerous ones otherwise.
// Checkpoints are chosen on clears as well as share eaten. Scores never include the shaping.
const C = require('../chase/chase.js'), {CLEAR_SCORE} = require('./chase-both.js');
// Shaping weights can be set for ablations: CHASE_SHAPING=off, or CHASE_SEED=0.15 CHASE_WISP=1
const SHAPING = process.env.CHASE_SHAPING === 'off' ? false
  : {seed: Number(process.env.CHASE_SEED ?? C.SHAPING.seed), wisp: Number(process.env.CHASE_WISP ?? C.SHAPING.wisp)};
module.exports = {
  inputs: C.ROUTES2_FEATURES, actions: C.ACTIONS,
  make: random => new C.ChaseEnv({random, sense: 'routes2', shaping: SHAPING}),
  reset: env => env.reset(),
  // Ablations: CHASE_DROP=lastmove,closing,scale blanks the last-move inputs, the closing-in flags,
  // or replaces the straight 8-step danger scale with the original closeness 1 / (1 + steps).
  features: (env, out) => {
    env.features(out);
    const drop = (process.env.CHASE_DROP || '').split(',');
    for (let d = 0; d < 4; d++) {
      if (drop.includes('closing')) out[d * 6 + 5] = 0;
      if (drop.includes('lastmove')) out[26 + d] = 0;
      if (drop.includes('scale')) {
        const a = env.around()[d];
        out[d * 6 + 3] = a && a.danger >= 0 ? 1 / (1 + a.danger) : 0;
        out[d * 6 + 4] = a && a.pale >= 0 ? 1 / (1 + a.pale) : 0;
      }
    }
    return out;
  },
  score: CLEAR_SCORE,
  dqn: {hidden: [64, 64], gamma: C.SHAPING.discount, lr: 3e-4},
  logEvery: 100, evalEvery: 500, evalEpisodes: 100,
};
