'use strict';
// Training adapter: Super Coin Picker, full screen, practising on random variations of the
// training courses (Procgen-style; backlog idea 1) so it learns patterns, not one layout.
//
// - Starts from the released network, which has already mastered levels 1 and 2
//   (set COIN_START to another checkpoint, or to 'none' to start from scratch).
// - Each training attempt: a quarter on the original levels 1–2, three quarters on one of
//   600 random variations of level 1 or of level 2 (seeds 1–600): enemies, coins, gaps,
//   steps and brick rows moved, added or removed, plus pits crossed on floating platforms,
//   raised ground and brick walls; every variation is checked beatable.
// - Checkpoints are chosen on the original levels plus 60 different variations
//   (seeds 500,001+) it never trains on, and must still clear levels 1–2 every time.
// - Levels 3–5 stay held out: evaluated only after the checkpoint is chosen.
// - Variation seeds from 900,000 are kept for the final test of "new variations".
const path = require('path'), fs = require('fs');
const P = require('../platformer/game.js');
const CV = require('../platformer/variants.js');
const N = require('../nn.js');
const base = require('./platformer-screen.js');

// COIN_VARIATIONS=mild keeps only the original small changes (gaps, features, enemies and coins)
const BOLD = process.env.COIN_VARIATIONS !== 'mild';
const TRAIN_SEEDS = 600, VALIDATION_FIRST = 500001, VALIDATION_SEEDS = 60;
// one level slot per base course, after the five real levels
const SLOTS = [P.STAGES.length, P.STAGES.length + 1];
const cache = new Map();
function variation(baseLevel, seed) {
  const key = baseLevel + ':' + seed;
  if (!cache.has(key)) cache.set(key, CV.make(baseLevel, seed, {bold: BOLD}));
  return cache.get(key);
}
function useRows(baseLevel, rows) {
  P.STAGES[SLOTS[baseLevel]] = {...P.STAGES[baseLevel], name: `Level ${baseLevel + 1} variation`, rows};
  return SLOTS[baseLevel];
}
// safe places to start an attempt partway through a course (flat ground, nothing overhead)
function safeStarts(env) {
  const g = env.game, safe = [];
  for (let x = 2; x < g.pole.x - 4; x++) {
    const y = g.groundBelow(x);
    if (y >= 11 && g.solid(x, y + 1) && !g.solid(x, y) && g.solid(x + 1, y + 1) && !g.solid(x + 1, y)) safe.push(x);
  }
  return safe;
}
function resetAt(env, level, random = null, startChance = 0) {
  env.level = level; env.reset();
  if (random && random() < startChance) {
    const pool = safeStarts(env);
    if (pool.length) env.reset(pool[Math.floor(random() * pool.length)]);
  }
}
function playVariation(env, baseLevel, seed, random, startChance) {
  const rows = variation(baseLevel, seed);
  if (!rows) return resetAt(env, baseLevel, random, startChance);
  resetAt(env, useRows(baseLevel, rows), random, startChance);
}

const START = process.env.COIN_START || path.join(__dirname, '../platformer/network-curriculum-screen.json');

module.exports = {
  ...base,
  slots: SLOTS, variation, useRows,
  reset: (env, random) => {
    if (random() < .25) return resetAt(env, random() < .5 ? 0 : 1, random, .5);
    playVariation(env, random() < .5 ? 0 : 1, 1 + Math.floor(random() * TRAIN_SEEDS), random, .3);
  },
  // checkpoint choice: a third on the original courses, two thirds on unseen validation variations
  validationReset: (env, random, e) => {
    if (e % 3 === 0) return resetAt(env, (e / 3) % 2);
    const i = e - Math.floor(e / 3) - 1;
    playVariation(env, i % 2, VALIDATION_FIRST + (Math.floor(i / 2) % VALIDATION_SEEDS));
  },
  evalEpisodes: 90, evalEvery: 500,
  setup: agent => {
    if (START === 'none') return;
    const net = N.MLP.fromJSON(JSON.parse(fs.readFileSync(START, 'utf8')).net);
    if (JSON.stringify(net.sizes) !== JSON.stringify(agent.net.sizes)) throw Error('Start checkpoint architecture mismatch');
    agent.net.copyFrom(net); agent.target.copyFrom(net);
  },
  dqn: {...base.dqn, lr: 1e-4, epsStart: .2, epsSteps: 300000},
};
