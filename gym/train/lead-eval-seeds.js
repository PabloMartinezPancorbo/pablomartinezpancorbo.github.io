'use strict';
// Several training runs per setup, compared honestly (Agarwal et al., 2021):
//   node gym/train/lead-eval-seeds.js <out.json> fixed:a.json,b.json,c.json bold:d.json,e.json,f.json
// For each network: progress on level 5 (never seen, 10 runs), on new bold variations of
// levels 1–4 (24 runs) and on the fixed levels 1–4 (20 runs). Each run's score is the
// interquartile mean of its runs; each setup reports the IQM across its training runs with
// a bootstrap interval.
const fs = require('fs');
const G = require('../core.js'), L = require('../lead/game.js'), LV = require('../lead/variants.js'), S = require('../rl/stats.js'), Dueling = require('../rl/dueling.js');
const [outFile, ...groups] = process.argv.slice(2);
const argmax = q => { let b = 0; for (let i = 1; i < q.length; i++) if (q[i] > q[b]) b = i; return b; };
const COURSE = [0, 1, 2, 3, 4].map(s => new L.Game(1, s).arena - 3);
function play(net, stage, seed, layout = null) {
  const env = new L.LeadEnv2({random: G.seeded(seed), stage, view: 'full'});
  if (layout) env.reset(null, stage, layout);
  const f = new Float32Array(env.F);
  let o; do o = env.step(L.ACTIONS2[argmax(net.forward(env.features(f)))]); while (!o.done);
  return o.result === 'cleared' ? 100 : Math.min(100, 100 * env.distance / COURSE[stage]);
}
const unseen = [0, 1, 2, 3].map(s => [500001, 500002, 500003].map(seed => LV.make(s, seed, 2)));
const result = {};
for (const g of groups) {
  const [name, files] = g.split(':'), runs = [];
  for (const f of files.split(',')) {
    const net = Dueling.load(JSON.parse(fs.readFileSync(f)).net);
    const test = Array.from({length: 10}, (_, i) => play(net, 4, 5000 + i));
    const vars = [0, 1, 2, 3].flatMap(s => unseen[s].flatMap((lay, k) => [0, 1].map(i => play(net, s, 7000 + 10 * k + i, JSON.parse(JSON.stringify(lay))))));
    const fixed = [0, 1, 2, 3].flatMap(s => Array.from({length: 5}, (_, i) => play(net, s, 1000 * (s + 1) + i)));
    runs.push({file: f, test: S.iqm(test), variations: S.iqm(vars), fixed: S.iqm(fixed)});
  }
  result[name] = {runs, test: S.summary(runs.map(r => r.test)), variations: S.summary(runs.map(r => r.variations)), fixed: S.summary(runs.map(r => r.fixed))};
  console.log(name, JSON.stringify(result[name]));
}
fs.writeFileSync(outFile, JSON.stringify(result));
