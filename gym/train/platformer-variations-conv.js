'use strict';
// Training adapter: Super Coin Picker from scratch with a convolutional network on the full
// screen, practising on random variations of the training courses.
// The first layer is 16 pattern detectors of 4 × 4 squares slid across the 20 × 15 screen
// (same weights everywhere), so a pit, a ledge or an enemy looks the same wherever it is.
// Same attempts, checkpoint choice and held-out levels as platformer-variations.js, but no
// starting network: nothing learned on levels 1–2 to unlearn.
const P = require('../platformer/game.js');
const variations = require('./platformer-variations.js');

module.exports = {
  ...variations,
  setup: undefined,
  dqn: {...variations.dqn, lr: 3e-4, epsStart: 1, epsSteps: 400000,
    conv: {channels: 4, h: P.SCREEN_H, w: P.SCREEN_W, scalars: 4, filters: 16, kernel: 4, stride: 2, pad: 1}},
};
