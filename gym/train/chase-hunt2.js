'use strict';
// Training adapter: Lantern Maze, hunting rule, with hunting inputs (31): the 22 route numbers, the
// last move, the current streak (what the next pale wisp is worth) and, per direction, whether the
// nearest dangerous wisp is heading towards the hero. Checkpoints on game points, as chase-hunt.js.
const C = require('../chase/chase.js'), base = require('./chase-hunt.js');
module.exports = {...base, inputs: C.FEATURES + 9,
  make: random => new C.ChaseEnv({random, sense: 'routesHunt', escalate: true}), setup: undefined};
