'use strict';
// Training adapter: Lead for All, third generation — practise on random variations of
// levels 1 to 4 (never level 5). Two arms, chosen with LEAD_ARM:
//   A  variations only (full-screen view, 13 moves, as in the second generation);
//      LEAD_STRENGTH=2 LEAD_POOL=1000 for bold variations
//   B  variations + motion (previous robot and fire layers) + dueling network + frontier starts
// Checkpoints are chosen on the original levels 1–4 plus held-out variation seeds.
const L = require('../lead/game.js'), LV = require('../lead/variants.js');
const Motion = require('../rl/motion.js'), Dueling = require('../rl/dueling.js'), {Frontier} = require('../rl/frontier.js');
const ARM = process.env.LEAD_ARM || 'A', VIEW = 'full', TRAIN = [0, 1, 2, 3];
const N = L.VIEWS2.full.w * L.VIEWS2.full.h;
const STRENGTH = Number(process.env.LEAD_STRENGTH || 1), POOL = Number(process.env.LEAD_POOL || 200);   // 2 = bold variations
const pools = TRAIN.map(s => LV.pool(s, {first: 1, size: POOL, strength: STRENGTH}));   // training variations
const held = TRAIN.map(s => LV.pool(s, {first: 100001, size: 3, strength: STRENGTH}));   // validation-only variations
const course = TRAIN.map(s => new L.Game(1, s).arena - 3);
const safeStarts = layout => { const out = []; for (let x = 4; x < layout.arena; x++) if (layout.rows[L.GROUND][x] === '#' && layout.rows[L.GROUND - 1][x] === '.' && layout.rows[L.GROUND - 2][x] === '.') out.push(x); return out; };
const frontier = new Frontier({starts: {}, share: .35, random: .2});
let current = null;
function makeEnv(random) {
  const base = new L.LeadEnv2({random, stage: 0, view: VIEW});
  return ARM === 'B' ? Motion.wrap(base, {from: N, to: 3 * N}) : base;
}
const inputs = L.features2(VIEW) + (ARM === 'B' ? 2 * N : 0);
module.exports = {
  inputs, actions: L.ACTIONS2, TRAIN, ARM,
  make: makeEnv,
  setup: ARM === 'B' ? agent => Dueling.wrap(agent) : undefined,
  reset(env, random, episode) {
    if (current && ARM === 'B') frontier.record(current.i, Math.floor(env.maxX / L.T));
    const i = Math.floor(random() * 4), layout = random() < .2 ? null : pools[i].sample(random);
    const lay = layout || L.STAGES[TRAIN[i]].build(), starts = safeStarts(lay);
    let start = null;
    if (ARM === 'B') { frontier.starts[i] = starts; start = frontier.pick(i, random); }
    else if (random() < .5) start = starts[Math.floor(random() * starts.length)];
    current = {i};
    env.reset(start, TRAIN[i], layout);
  },
  // validation: the original training levels and three held-out variations of each, from the start
  validationReset(env, random, e) {
    const i = e % 4, k = Math.floor(e / 4) % 4;
    env.reset(null, TRAIN[i], k === 0 ? null : held[i].get(k - 1));
  },
  features: (env, out) => env.features(out),
  score: env => 100 * env.distance / course[TRAIN.indexOf(env.stageIndex)] + (env.result === 'cleared' ? 100 : 0),
  dqn: {hidden: [128, 64], gamma: 0.97},
  logEvery: 100, evalEvery: 500, evalEpisodes: 16,
};
