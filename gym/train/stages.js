'use strict';
// Trains one agent and keeps a copy of its network at chosen moments, so a page can show the same
// network at different ages. Every copy then plays fresh games it never trained on (seeds 20000+),
// without exploration. Nothing is selected: the copies are simply the network as it was.
//   node gym/train/stages.js <game> <output without extension> [seed] [games per stage]
const path = require('path'), fs = require('fs'), G = require('../core.js'), N = require('../nn.js'), Pack = require('../rl/pack.js');
const [game, out, seedArg, gamesArg] = process.argv.slice(2), A = require(path.join(__dirname, game + '.js'));
const STAGES = (process.env.STAGES || '0,5000,10000,20000,35000,60000,100000,150000,220000,320000,450000,600000').split(',').map(Number);
const SEED = Number(seedArg) || 7, GAMES = Number(gamesArg) || 300, MOVES = STAGES[STAGES.length - 1], random = G.seeded(SEED);
// the same settings as dqn.js
const agent = new N.DQNAgent(A.inputs, A.actions, {random, hidden: [64, 64], epsSteps: MOVES * .3, gamma: .99, lr: 3e-4, epsEnd: .02, capacity: 100000, syncEvery: 2000, ...A.dqn});
const env = A.make(random), nets = [], keep = () => { const n = agent.net.blank(); n.copyFrom(agent.net); nets.push(n); };
A.reset(env, random, 0); let s = A.features(env, new Float32Array(A.inputs)), episodes = 0; const seen = [];
for (const at of STAGES) {
  while (agent.steps < at) {
    const a = agent.choose(s), o = env.step(A.actions[a]), s2 = A.features(env, new Float32Array(A.inputs));
    agent.remember(s, a, o.reward, s2, o.done); s = s2;
    if (o.done) { episodes++; A.reset(env, random, episodes); s = A.features(env, new Float32Array(A.inputs)); }
  }
  keep(); seen.push(episodes);
}
const packed = Pack.pack(nets), copies = Pack.unpack(packed.buffer, () => agent.net.blank()); // test what is shipped
const stages = copies.map((net, i) => {
  const scores = [], f = new Float32Array(A.inputs); let stuck = 0;
  for (let e = 0; e < GAMES; e++) {
    const r = G.seeded(20000 + e), v = A.make(r); A.reset(v, r, e); let o;
    do { const q = net.forward(A.features(v, f)); let a = 0; for (let k = 1; k < q.length; k++) if (q[k] > q[a]) a = k; o = v.step(A.actions[a]); } while (!o.done);
    scores.push(A.score(v, o)); if (o.result === 'starved') stuck++;
  }
  scores.sort((a, b) => a - b); const row = {moves: STAGES[i], games: seen[i], mean: +(scores.reduce((a, b) => a + b) / GAMES).toFixed(1), median: scores[GAMES >> 1], best: scores[GAMES - 1], stuck: +(stuck / GAMES).toFixed(3)};
  console.log(JSON.stringify(row)); return row;
});
fs.writeFileSync(out + '.bin', packed); fs.writeFileSync(out + '.json', JSON.stringify({game, seed: SEED, testGames: GAMES, sizes: agent.net.sizes, stages}));
