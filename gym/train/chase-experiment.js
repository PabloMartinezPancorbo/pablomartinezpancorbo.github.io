'use strict';

// Collects the "routes or a window?" runs for the Lantern Maze page (Node.js).
//
//   node gym/train/chase-experiment.js <output.json> routes:<run.json>... window:<run.json>...
//
// Each run file comes from gym/train/dqn.js (chase or chase-window adapter). Every run is
// re-tested on the same 200 held-out attempts as gym/train/chase-eval.js; the curves are the
// training curves (share of the maze eaten, averaged over each 100 attempts).
const fs = require('fs'), {execFileSync} = require('child_process'), path = require('path');
const [out, ...runs] = process.argv.slice(2);
const result = {routes: [], window: [], generated: new Date().toISOString().slice(0, 10)};
for (const spec of runs) {
  const [arm, file] = spec.split(':');
  const tmp = file + '.eval.json';
  execFileSync('node', [path.join(__dirname, 'chase-eval.js'), file, arm, tmp], {stdio: 'ignore'});
  const d = JSON.parse(fs.readFileSync(tmp, 'utf8'));
  fs.unlinkSync(tmp);
  const seed = Number((/-(\d+)\.json$/.exec(file) || [])[1]) || null;
  result[arm].push({seed, moves: d.moves, episodes: d.episodes, validation: d.test, evaluation: d.evaluation,
    curve: d.curve.map(p => ({episodes: p.episodes, avg: p.avg}))});
  console.log(arm, file, 'validation', d.test, 'test', d.evaluation.eaten, d.evaluation.cleared);
}
fs.writeFileSync(out, JSON.stringify(result));
