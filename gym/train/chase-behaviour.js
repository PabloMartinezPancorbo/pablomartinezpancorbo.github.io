'use strict';

// Behaviour measures for Lantern Maze networks (Node.js): how an agent plays, not just how well.
//
//   node gym/train/chase-behaviour.js [--escalate] <network.json> [routes|routesMove|window|both|routes2] ...
//
// Same 200 held-out attempts as chase-eval.js. For each network:
//   reversals      share of moves that undo the previous move (back-and-forth jitter)
//   near danger    share of moves that end within 3 steps of a wisp that can eat the hero
//   hunter gap     average distance to the nearest pale wisp while they are pale, minus the
//                  average distance to the nearest dangerous wisp otherwise (negative = it closes
//                  in when it can eat and keeps away when it cannot: two distinct modes)
//   seeds behind   seeds left within 2 steps of where the hero has walked, per 100 moves
const fs = require('fs');
const G = require('../core.js'), N = require('../nn.js'), C = require('../chase/chase.js'), Motion = require('../rl/motion.js'), Modes = require('../rl/modes.js');
const SEEDS = Array.from({length: 200}, (_, i) => 20000 + i);
const OPP = [1, 0, 3, 2];

function measure(file, sense, escalate = false) {
  const net = Modes.load(JSON.parse(fs.readFileSync(file, 'utf8')).net);
  let wisps = 0, points = 0, moves = 0, reversals = 0, near = 0, paleSum = 0, paleN = 0, dangerSum = 0, dangerN = 0, behind = 0, eaten = 0, cleared = 0;
  for (const seed of SEEDS) {
    const base = new C.ChaseEnv({random: G.seeded(seed), sense, escalate});
    const env = sense.startsWith('routes') ? base : Motion.wrap(base, C.WISP_LAYER);
    let last = -1, o;
    const walked = new Set();
    do {
      const q = net.forward(env.features(new Float32Array(env.F)));
      let a = 0; for (let i = 1; i < 4; i++) if (q[i] > q[a]) a = i;
      if (last >= 0 && a === OPP[last]) reversals++;
      last = a;
      o = env.step(a); moves++;
      if (o.done) break;
      base.refreshMaps();
      const h = base.hero.y * C.W + base.hero.x, d = base.maps.danger[h], p = base.maps.pale[h];
      if (d >= 0 && d <= 3) near++;
      if (base.pale > 0 && p >= 0) { paleSum += p; paleN++; } else if (d >= 0) { dangerSum += d; dangerN++; }
      walked.add(h);
    } while (!o.done);
    // seeds left behind: still uneaten, but within 2 steps of a cell the hero walked through
    for (let i = 0; i < base.food.length; i++) {
      if (!base.food[i]) continue;
      const x = i % C.W, y = (i / C.W) | 0;
      let close = false;
      for (let dy = -2; dy <= 2 && !close; dy++) for (let dx = -2; dx <= 2; dx++) if (Math.abs(dx) + Math.abs(dy) <= 2 && walked.has((y + dy) * C.W + x + dx)) { close = true; break; }
      if (close) behind++;
    }
    eaten += base.progress(); if (base.result === 'cleared') cleared++;
    wisps += base.wispsEaten; points += base.score;
  }
  const r = v => +v.toFixed(3);
  return {eaten: r(eaten / SEEDS.length), cleared: r(cleared / SEEDS.length), wispsEaten: r(wisps / SEEDS.length), points: Math.round(points / SEEDS.length), reversals: r(reversals / moves), nearDanger: r(near / moves),
    paleDistance: r(paleSum / Math.max(1, paleN)), dangerDistance: r(dangerSum / Math.max(1, dangerN)),
    hunterGap: r(paleSum / Math.max(1, paleN) - dangerSum / Math.max(1, dangerN)), seedsBehindPer100: r(100 * behind / moves)};
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const escalate = args.includes('--escalate'), rest = args.filter(a => a !== '--escalate');
  for (let i = 0; i < rest.length; i += 2) console.log(rest[i], rest[i + 1], measure(rest[i], rest[i + 1] || 'routes', escalate));
}
module.exports = {measure};
