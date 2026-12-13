'use strict';
// Training adapter: Lead for All, stage 1. Half the attempts start at a random safe
// spot along the stage so every section (and the boss) gets practised; tests start
// at the beginning. Score = tiles covered, plus 100 for clearing the stage.
const L = require('../lead/game.js');
const probe = new L.Game(1, 0), starts = [];
for (let x = 4; x < probe.arena + 6; x++) if (probe.solid(x, L.GROUND) && probe.tile(x, L.GROUND - 1) === '.' && probe.tile(x, L.GROUND - 2) === '.') starts.push(x);
module.exports = {
  inputs: L.FEATURES, actions: L.ACTIONS,
  make: random => new L.LeadEnv({random, stage: 0}),
  reset: (env, random, episode) => env.reset(episode !== undefined && random() < .5 ? starts[Math.floor(random() * starts.length)] : null),
  features: (env, out) => env.features(out),
  score: env => env.distance + (env.result === 'cleared' ? 100 : 0),
  dqn: {hidden: [128, 64], gamma: 0.97},
  logEvery: 100, evalEvery: 500, evalEpisodes: 10,
};
