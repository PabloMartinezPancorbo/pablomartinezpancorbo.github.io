'use strict';
// Training adapter: Super Coin Picker from scratch with a convolutional network on the full
// screen, practising on random variations of the training courses.
// The first layer is 16 pattern detectors of 4 × 4 squares slid across the 20 × 15 screen
// (same weights everywhere), so a pit, a ledge or an enemy looks the same wherever it is.
// Same attempts, checkpoint choice and held-out levels as platformer-variations.js, but no
// starting network: nothing learned on levels 1–2 to unlearn.
const P = require('../platformer/game.js');
const fs = require('fs');
const N = require('../nn.js');
const variations = require('./platformer-variations.js');
// COIN_CONV_START=<checkpoint.json> continues training a saved convolutional network
// (less exploration, smaller steps) instead of starting from scratch.
const START = process.env.COIN_CONV_START;

module.exports = {
  ...variations,
  setup: START ? agent => {
    const net = N.netFromJSON(JSON.parse(fs.readFileSync(START, 'utf8')).net);
    if (JSON.stringify(net.sizes) !== JSON.stringify(agent.net.sizes)) throw Error('Start checkpoint architecture mismatch');
    agent.net.copyFrom(net); agent.target.copyFrom(net);
  } : undefined,
  dqn: {...variations.dqn, lr: START ? 2e-4 : 3e-4, epsStart: START ? .2 : 1, epsSteps: START ? 200000 : 400000,
    conv: {channels: 4, h: P.SCREEN_H, w: P.SCREEN_W, scalars: 4, filters: 16, kernel: 4, stride: 2, pad: 1}},
};
