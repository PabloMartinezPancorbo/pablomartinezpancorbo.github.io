'use strict';
// Training adapter: Pong from pixels. The network sees the screen, not prepared numbers: a 24 × 16
// image where paddles and ball are lit (1) and the rest is dark (0), plus the frame before it so it
// can tell which way the ball is moving (2 × 16 × 24 inputs). A small convolutional network
// (conv.js: 8 filters 4 × 4 stride 2, 16 filters 3 × 3, 64 neurons) replaces the usual MLP.
const P = require('../pong/pong.js'), Conv = require('../conv.js'), base = require('./pong.js');
const {W, H, PADDLE} = P, FRAME = W * H;
const SPEC = {input: [2, H, W], conv: [[8, 4, 2], [16, 3, 1]], dense: [64], outputs: P.ACTIONS.length};
const screen = env => env.screen();   // pong.js draws the pixels, shared with the page
module.exports = {...base,
  inputs: 2 * FRAME, SPEC, screen,
  reset: env => { env.reset(); env.prevFrame = null; },
  validationReset: env => { env.reset(); env.prevFrame = null; },
  features: (env, out = new Float32Array(2 * FRAME)) => {
    const now = screen(env);
    out.set(now, 0); out.set(env.prevFrame || now, FRAME);
    env.prevFrame = now;
    return out;
  },
  setup: agent => Conv.wrap(agent, SPEC),
};
