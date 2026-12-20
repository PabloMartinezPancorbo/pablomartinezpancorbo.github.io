'use strict';

// Collects the "routes or a window?" runs for the Lantern Maze page (Node.js).
//
//   node gym/train/chase-experiment.js <output.json> <arm>:<run.json>...
//
// Arms: routes, window, both, window-clears (window view, checkpoints chosen on clears too),
// lastmove (routes + last move, one network), modes-heads and modes-experts (rl/modes.js),
// hunt-one and hunt-heads (escalating pale-wisp rewards; behaviour measured under that rule).
//
// Each run file comes from gym/train/dqn.js (chase or chase-window adapter). Every run is
// re-tested on the same 200 held-out attempts as gym/train/chase-eval.js; the curves are the
// training curves (share of the maze eaten, averaged over each 100 attempts), and each run gets the
// behaviour measures from chase-behaviour.js (jitter, time near danger, hunter and prey distances).
const fs = require('fs'), {execFileSync} = require('child_process'), path = require('path');
const {measure} = require('./chase-behaviour.js');
const [out, ...runs] = process.argv.slice(2);
const result = {generated: new Date().toISOString().slice(0, 10)};
for (const spec of runs) {
  const [arm, file] = spec.split(':');
  const tmp = file + '.eval.json';
  const sense = arm.startsWith('window') ? 'window' : arm.includes('inputs') ? 'routesHunt' : arm.startsWith('modes') || arm.startsWith('hunt') || arm === 'lastmove' ? 'routesMove' : arm;
  execFileSync('node', [path.join(__dirname, 'chase-eval.js'), file, sense, tmp], {stdio: 'ignore'});
  const d = JSON.parse(fs.readFileSync(tmp, 'utf8'));
  fs.unlinkSync(tmp);
  const seed = Number((/-(\d+)\.json$/.exec(file) || [])[1]) || null;
  (result[arm] = result[arm] || []).push({seed, moves: d.moves, episodes: d.episodes, validation: d.test, evaluation: d.evaluation,
    behaviour: measure(file, sense, arm.startsWith('hunt')), curve: d.curve.map(p => ({episodes: p.episodes, moves: p.moves, avg: p.avg}))});
  console.log(arm, file, 'validation', d.test, 'test', d.evaluation.eaten, d.evaluation.cleared);
}
fs.writeFileSync(out, JSON.stringify(result));
