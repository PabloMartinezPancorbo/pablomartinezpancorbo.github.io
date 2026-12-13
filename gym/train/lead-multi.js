'use strict';
// Training adapter: Lead for All on the four training levels (stages 1 to 4). Stage 5 is
// held back as the test level: the agent never sees it while it learns. Each attempt picks
// a training level at random; half start at a random safe spot so every section, and every
// boss, gets practised. Score = percentage of the way to the boss arena, +100 for a clear.
const L = require('../lead/game.js');
const TRAIN = [0, 1, 2, 3];
const info = TRAIN.map(s => {
  const g = new L.Game(1, s), starts = [];
  for (let x = 4; x < g.arena + 6; x++) if (g.solid(x, L.GROUND) && g.tile(x, L.GROUND - 1) === '.' && g.tile(x, L.GROUND - 2) === '.') starts.push(x);
  return {starts, course: g.arena - 3};
});
module.exports = {
  inputs: L.FEATURES, actions: L.ACTIONS, TRAIN,
  make: random => new L.LeadEnv({random, stage: 0}),
  reset(env, random, episode) {
    const i = Math.floor(random() * 4);
    const st = info[i].starts, start = episode !== undefined && random() < .5 ? st[Math.floor(random() * st.length)] : null;
    env.reset(start, TRAIN[i]);
  },
  features: (env, out) => env.features(out),
  score: env => 100 * env.distance / info[TRAIN.indexOf(env.stageIndex)].course + (env.result === 'cleared' ? 100 : 0),
  dqn: {hidden: [128, 64], gamma: 0.97},
  logEvery: 100, evalEvery: 500, evalEpisodes: 12,
};
