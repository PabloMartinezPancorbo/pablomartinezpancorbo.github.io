'use strict';
// Diagnose where and why a Coin Picker network fails, without training on that level:
// replays the network greedily, optionally on an edited copy of the level (a counterfactual,
// e.g. "remove the ceiling here"), and prints its last decisions with their action values.
//
//   node gym/train/platformer-probe.js <network.json> <level 1–5> [edits] [last N decisions]
//   edits: JSON list of [x, y, tile], e.g. '[[60,7,"."],[61,7,"."]]' clears two ceiling tiles
//
// Example (Dec 2026): Level 4 froze at x = 67; removing either the ceiling above or the
// stone walkway ahead unfroze it, removing the beetle did not.
const fs = require('fs');
const P = require('../platformer/game.js'), N = require('../nn.js'), G = require('../core.js');

const [file, levelArg, editsArg = '[]', lastArg = '10'] = process.argv.slice(2);
if (!file || !levelArg) { console.log('usage: platformer-probe.js <network.json> <level 1–5> [edits] [last N]'); process.exit(1); }
const net = N.netFromJSON(JSON.parse(fs.readFileSync(file, 'utf8')).net);
const level = +levelArg - 1, edits = JSON.parse(editsArg), last = +lastArg;
const rows = P.STAGES[level].rows.map(r => r.split(''));
for (const [x, y, c] of edits) rows[y][x] = c;
const slot = P.STAGES.length;
P.STAGES[slot] = {...P.STAGES[level], rows: rows.map(r => r.join(''))};
const screen = net.spec || net.sizes[0] === P.SCREEN_FEATURES;
const env = new (screen ? P.ScreenCoinEnv : P.CoinEnv)({random: G.seeded(5)});
env.level = slot; env.reset();
const log = [];
let out, n = 0;
do {
  const q = net.forward(env.features());
  let a = 0; for (let i = 1; i < q.length; i++) if (q[i] > q[a]) a = i;
  const p = env.game.player;
  log.push(`x ${p.x.toFixed(1)} y ${p.y.toFixed(1)} vx ${p.vx.toFixed(1)} vy ${p.vy.toFixed(1)} ${p.onGround ? 'ground' : 'air   '} ${P.ACTIONS[a].padEnd(10)} ` +
    Array.from(q, (v, i) => `${P.ACTIONS[i]} ${v.toFixed(2)}`).join(' · '));
  out = env.step(P.ACTIONS[a]); n++;
} while (!out.done && n < 4000);
console.log(`${out.result} at x ${env.game.player.x.toFixed(1)} of ${env.game.pole.x}${edits.length ? ` (with ${edits.length} edited tiles)` : ''}`);
if (last) console.log(log.slice(-last).join('\n'));
