'use strict';
// Training adapter: Super Coin Picker with full-screen view (1,204 inputs).
// Same two-course curriculum and held-out evaluation as the partial-view adapter.
const P = require('../platformer/game.js');
const base = require('./platformer.js');
module.exports = {
  ...base,
  inputs: P.SCREEN_FEATURES,
  make: random => new P.ScreenCoinEnv({random,jumpPenalty:base.dqn.jumpPenalty}),
  dqn: {...base.dqn,hidden: [128, 64]},
};
