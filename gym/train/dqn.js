'use strict';

// Offline trainer for the Retro RL Gym's deep Q-networks (Node.js).
//
//   node gym/train/dqn.js <game> <moves> <output.json> [seed]
//
// <game> is an adapter in this folder (pong, snake-walls, snake-wrap, maze,
// invaders). It uses exactly the same environment and network code as the
// pages, so a network trained here behaves identically in the browser.
const path = require('path');
const G = require('../core.js'), N = require('../nn.js');

const [game, movesArg, out, seedArg] = process.argv.slice(2);
const adapter = require(path.join(__dirname, game + '.js'));
const MOVES = Number(movesArg) || 200000, SEED = Number(seedArg) || 7;
const rnd = G.seeded(SEED);
const options = Object.assign({random: rnd, hidden: [64, 64], epsSteps: MOVES * 0.3, gamma: 0.99, lr: 3e-4, epsEnd: 0.02, capacity: 100000, syncEvery: 2000}, adapter.dqn || {});
const agent = new N.DQNAgent(adapter.inputs, adapter.actions, options);

// Greedy checkpoint selection uses only training-course validation when supplied.
function evaluate(net, episodes = adapter.evalEpisodes || 50) {
  const test = G.seeded(999), env = adapter.make(test), f = new Float32Array(adapter.inputs), scores = [];
  for (let e = 0; e < episodes; e++) {
    (adapter.validationReset || adapter.reset)(env, test, e);
    let o;
    do {
      adapter.features(env, f);
      const q = net.forward(f);
      let a = 0; for (let i = 1; i < q.length; i++) if (q[i] > q[a]) a = i;
      o = env.step(adapter.actions[a]);
    } while (!o.done);
    scores.push(adapter.score(env, o));
  }
  return scores.reduce((a, b) => a + b, 0) / scores.length;
}

const env = adapter.make(rnd);
adapter.reset(env, rnd, 0);
let s = adapter.features(env, new Float32Array(adapter.inputs));
const scores = [], curve = [], every = adapter.logEvery || 50, evalEvery = adapter.evalEvery || 200;
let best = -Infinity, bestNet = null, episodes = 0;
const t0 = Date.now();
while (agent.steps < MOVES) {
  const a = agent.choose(s);
  const o = env.step(adapter.actions[a]);
  const s2 = adapter.features(env, new Float32Array(adapter.inputs));
  agent.remember(s, a, o.reward, s2, o.done);
  s = s2;
  if (o.done) {
    scores.push(adapter.score(env, o)); episodes++; agent.episodes++;
    adapter.reset(env, rnd, episodes);
    s = adapter.features(env, new Float32Array(adapter.inputs));
    if (episodes % every === 0) {
      const avg = scores.slice(-every).reduce((x, y) => x + y, 0) / every;
      curve.push({episodes, moves: agent.steps, avg: +avg.toFixed(3)});
      let line = `${game} episodes ${episodes} moves ${agent.steps} avg ${avg.toFixed(2)} explore ${agent.exploration.toFixed(2)} ${((Date.now() - t0) / 1000).toFixed(0)}s`;
      if (episodes % evalEvery === 0) {
        const ev = evaluate(agent.net);
        line += ` validation ${ev.toFixed(2)}`;
        if (ev > best) { best = ev; bestNet = agent.net.toJSON(); }
      }
      console.log(line);
    }
  }
}
const ev = evaluate(agent.net);
if (ev > best) { best = ev; bestNet = agent.net.toJSON(); }
console.log(`${game} done: best validation score ${best.toFixed(2)}`);
// Only after selecting the checkpoint, assess held-out courses. Never feed results
// back into the optimizer or use them to select the checkpoint.
const heldout=[];
if(adapter.heldoutLevels){
  const net=N.MLP.fromJSON(bestNet);
  for(const level of adapter.heldoutLevels){
    const random=G.seeded(10000+level),env=adapter.make(random),f=new Float32Array(adapter.inputs);
    let total=0,cleared=0;
    for(let e=0;e<20;e++){
      adapter.heldoutReset(env,level);let o;
      do{
        adapter.features(env,f);const q=net.forward(f);let a=0;
        for(let i=1;i<q.length;i++)if(q[i]>q[a])a=i;
        o=env.step(adapter.actions[a]);
      }while(!o.done);
      total+=Math.min(1,env.distance/Math.max(1,env.game.pole.x-env.startX));if(o.result==='cleared')cleared++;
    }
    heldout.push({level:level+1,episodes:20,completionRate:cleared/20,meanProgress:total/20});
  }
  console.log('Held-out evaluation:',JSON.stringify(heldout));
}
if(out)require('fs').writeFileSync(out,JSON.stringify({game,moves:MOVES,episodes,test:+best.toFixed(3),curve,net:bestNet,
  ...(adapter.trainingLevels?{trainingLevels:adapter.trainingLevels,validation:+best.toFixed(3),heldout}: {})}));
