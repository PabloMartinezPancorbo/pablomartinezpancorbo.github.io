'use strict';
// Does practising on random variations help on a level never seen?
//   node gym/train/lead-eval-v3.js <v2-full.json> <v3a.json> <v3b.json> <out.json>
// Compares the full-screen network trained on the four fixed levels with arm A (variations)
// and arm B (variations + motion + dueling + frontier starts). One life, greedy, from the start.
const fs = require('fs');
const G = require('../core.js'), L = require('../lead/game.js'), LV = require('../lead/variants.js'), S = require('../rl/stats.js');
const Motion = require('../rl/motion.js'), Dueling = require('../rl/dueling.js');
const [v2File, aFile, bFile, outFile] = process.argv.slice(2);
const N = L.VIEWS2.full.w * L.VIEWS2.full.h;
const load = (f, motion) => { const d = JSON.parse(fs.readFileSync(f)); return {data: d, net: Dueling.load(d.net), motion}; };
const agents = [['Fixed levels 1–4 (second generation)', load(v2File, false)], ['Arm A: variations', load(aFile, false)], ['Arm B: variations + motion + dueling + frontier starts', load(bFile, true)]];
const argmax = q => { let b = 0; for (let i = 1; i < q.length; i++) if (q[i] > q[b]) b = i; return b; };
const COURSE = [0, 1, 2, 3, 4].map(s => new L.Game(1, s).arena - 3);
function play(agent, stage, seed, layout = null) {
  let env = new L.LeadEnv2({random: G.seeded(seed), stage, view: 'full'});
  if (layout) env.reset(null, stage, layout);
  if (agent.motion) env = Motion.wrap(env, {from: N, to: 3 * N});
  const f = new Float32Array(env.F);
  let o; do o = env.step(L.ACTIONS2[argmax(agent.net.forward(env.features(f)))]); while (!o.done);
  return o.result === 'cleared' ? 100 : Math.min(100, 100 * env.distance / COURSE[stage]);
}
// unseen variations of the training levels: seeds far from both training (1–200) and validation (100001–100003)
const unseen = [0, 1, 2, 3].map(s => [500001, 500002, 500003].map(seed => LV.make(s, seed)));
const out = [];
for (const [name, agent] of agents) {
  const test = Array.from({length: 10}, (_, i) => play(agent, 4, 5000 + i));
  const fixed = [0, 1, 2, 3].flatMap(s => Array.from({length: 5}, (_, i) => play(agent, s, 1000 * (s + 1) + i)));
  const vars = [0, 1, 2, 3].flatMap(s => unseen[s].flatMap((lay, k) => Array.from({length: 2}, (_, i) => play(agent, s, 7000 + 10 * k + i, JSON.parse(JSON.stringify(lay))))));
  const p = {name, test: S.summary(test), fixed: S.summary(fixed), variations: S.summary(vars), testClear: test.filter(x => x >= 100).length};
  out.push(p); console.log(JSON.stringify(p));
}
fs.writeFileSync(outFile, JSON.stringify({players: out}));
