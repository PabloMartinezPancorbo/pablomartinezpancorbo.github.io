'use strict';
// Training adapter: Lead for All, second generation. Every move a human has (13 button
// combinations) and a choice of view, set with LEAD_VIEW=full or LEAD_VIEW=partial.
// Trains on levels 1 to 4; level 5 is held back as the unseen test level.
const L = require('../lead/game.js');
const VIEW = process.env.LEAD_VIEW || 'full';
const TRAIN = [0, 1, 2, 3];
const info = TRAIN.map(s => {
  const g = new L.Game(1, s), starts = [];
  for (let x = 4; x < g.arena + 6; x++) if (g.solid(x, L.GROUND) && g.tile(x, L.GROUND - 1) === '.' && g.tile(x, L.GROUND - 2) === '.') starts.push(x);
  return {starts, course: g.arena - 3};
});
module.exports = {
  inputs: L.features2(VIEW), actions: L.ACTIONS2, TRAIN, VIEW,
  make: random => new L.LeadEnv2({random, stage: 0, view: VIEW}),
  reset(env, random, episode) {
    const i = Math.floor(random() * 4), st = info[i].starts;
    env.reset(episode !== undefined && random() < .5 ? st[Math.floor(random() * st.length)] : null, TRAIN[i]);
  },
  features: (env, out) => env.features(out),
  score: env => 100 * env.distance / info[TRAIN.indexOf(env.stageIndex)].course + (env.result === 'cleared' ? 100 : 0),
  dqn: {hidden: [128, 64], gamma: 0.97},
  logEvery: 100, evalEvery: 500, evalEpisodes: 12,
};
