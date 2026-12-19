'use strict';
// Training adapter: Lantern Maze, window view, but checkpoints chosen on clears as well as share
// eaten, the same rule as chase-both.js. Separates the effect of the selection rule from the view.
const window = require('./chase-window.js'), {CLEAR_SCORE} = require('./chase-both.js');
module.exports = {...window, score: CLEAR_SCORE};
