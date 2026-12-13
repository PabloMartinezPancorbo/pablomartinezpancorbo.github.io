'use strict';
// Training adapter: Super Coin Picker. Half the attempts start at a random safe
// spot along the course so every section gets practised; tests always start at
// the beginning. Score = tiles covered (the course is 175 tiles to the pole).
const P = require('../platformer/game.js');
const probe = new P.Game();
const starts = [];
for (let x = 2; x < probe.pole.x - 4; x++) {
  const y = probe.groundBelow(x);
  if (y >= 11 && probe.solid(x, y + 1) && !probe.solid(x, y)) starts.push(x);
}
module.exports = {
  inputs: P.FEATURES, actions: P.ACTIONS,
  make: random => new P.CoinEnv({random}),
  reset: (env, random, episode) => env.reset(episode !== undefined && random() < .5 ? starts[Math.floor(random() * starts.length)] : null),
  features: (env, out) => env.features(out),
  score: env => env.distance + (env.result === 'cleared' ? 20 : 0),
  dqn: {hidden: [96, 64], gamma: 0.97},
  logEvery: 100, evalEvery: 500, evalEpisodes: 20,
};
