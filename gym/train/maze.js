'use strict';
// Training adapter: maze runner on a new random maze every attempt (small and
// medium sizes, bumping walls). Score = shortest route ÷ steps taken if it
// escapes (1 = perfect route), 0 if it gives up.
const M = require('../maze/maze.js');
const sizes = [7, 10];
let current = null;
module.exports = {
  inputs: M.FEATURES, actions: M.ACTIONS,
  make: random => new M.NetMazeEnv(M.generate(7, 7, random), 'bump'),
  reset: (env, random) => {
    const n = sizes[Math.floor(random() * sizes.length)];
    const maze = M.generate(n, n, random);
    current = M.shortest(maze);
    env.setMaze(maze);
    env.best = current;
  },
  features: (env, out) => env.features(out),
  score: (env, o) => (o.result === 'escaped' ? env.best / env.steps : 0),
  dqn: {hidden: [64, 64], gamma: 0.97},
  logEvery: 100, evalEvery: 500, evalEpisodes: 60,
};
