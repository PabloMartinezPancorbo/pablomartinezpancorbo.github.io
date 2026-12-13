'use strict';
// Training adapter: Super Coin Picker with full-screen view (1,204 inputs).
// Same starts, rewards and score as the partial-view adapter in platformer.js.
const P = require('../platformer/game.js');
const base = require('./platformer.js');
module.exports = {
  ...base,
  inputs: P.SCREEN_FEATURES,
  make: random => new P.ScreenCoinEnv({random}),
  dqn: {hidden: [128, 64], gamma: 0.97},
};
