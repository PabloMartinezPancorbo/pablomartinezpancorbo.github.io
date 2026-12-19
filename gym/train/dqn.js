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

const [game, movesArg, out, seedArg, initialCheckpoint] = process.argv.slice(2);
const adapter = require(path.join(__dirname, game + '.js'));
const MOVES = Number(movesArg) || 200000, SEED = Number(seedArg) || 7;
const rnd = G.seeded(SEED);
const options = Object.assign({random: rnd, hidden: [64, 64], epsSteps: MOVES * 0.3, gamma: 0.99, lr: 3e-4, epsEnd: 0.02, capacity: 100000, syncEvery: 2000}, adapter.dqn || {});
const Learner = adapter.trainingLevels ? require('../platformer/learning.js').Learner : N.DQNAgent;
const agent = new Learner(adapter.inputs, adapter.actions, options);
if (adapter.setup) adapter.setup(agent);   // e.g. swap in a dueling network
// Rainbow parts for any game: GYM_RAINBOW=nstep,per,noisy,dueling (any subset), see rl/rainbow.js
if (process.env.GYM_RAINBOW) require('../rl/rainbow.js').wrap(agent, process.env.GYM_RAINBOW.split(','), {betaSteps: MOVES});
const fs = require('fs');
const initial = initialCheckpoint ? JSON.parse(fs.readFileSync(initialCheckpoint,'utf8')) : null;
if(initial){
  const net=N.MLP.fromJSON(initial.net);
  if(JSON.stringify(net.sizes)!==JSON.stringify(agent.net.sizes))throw Error('Checkpoint architecture mismatch');
  agent.net.copyFrom(net);agent.target.copyFrom(net);
  agent.lr=1e-4;agent.epsStart=.2;agent.epsSteps=MOVES*.6;
}
const seeds=[17,37,61,89,123,257,521,997,2027,4093];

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
const protectedTransfer=!!initial&&!!adapter.trainingLevels&&!!env.jumpStats;
if(protectedTransfer){env.progressFirst=true;agent.protectedMode=true;}
adapter.reset(env, rnd, 0);
if(adapter.trainingLevels)agent.beginEpisode(env.game.level);
let s = adapter.features(env, new Float32Array(adapter.inputs));
const scores = [], curve = [], every = adapter.logEvery || 50, evalEvery = adapter.evalEvery || 200;
let best = -Infinity, bestNet = null, episodes = 0, bestCertification=null;
const trainMoves=Object.fromEntries((adapter.trainingLevels||[]).map(l=>[l,0]));
// Gate checkpoint selection on BOTH full-course completion rates, not on mean
// distance or a lucky attempt. This is training-course certification only.
function certify(net){
  if(!adapter.trainingLevels)return null;
  const rows=[];
  for(const level of adapter.trainingLevels){
    let cleared=0,progress=0,jumps=0,avoidableJumps=0;const runs=[];
    for(const seed of seeds){
      const e=adapter.make(G.seeded(seed));adapter.heldoutReset(e,level-1);
      let o,n=0;
      do{
        const q=net.forward(adapter.features(e,new Float32Array(adapter.inputs)));
        let a=0;for(let i=1;i<q.length;i++)if(q[i]>q[a])a=i;
        o=e.step(adapter.actions[a]);n++;
      }while(!o.done&&n<4000);
      if(o.result==='cleared')cleared++;
      jumps+=e.jumpStats?.total||0;avoidableJumps+=e.jumpStats?.avoidable||0;
      const distance=o.result==='cleared'?1:Math.min(.999,e.distance/Math.max(1,e.game.pole.x-e.startX));progress+=distance;
      runs.push({level,seed,cleared:o.result==='cleared',progress:distance,decisions:n,coins:e.game.coins||0,gameScore:e.game.score||0});
    }
    rows.push({level,episodes:seeds.length,cleared,meanProgress:progress/seeds.length,jumps,avoidableJumps,runs});
  }
  return rows;
}
const compareCourses=protectedTransfer?require('../platformer/learning.js').compareCourses:null;
let incumbentCertification=protectedTransfer?certify(agent.net):null;
function consider(){
  const ev=evaluate(agent.net);
  if(!adapter.trainingLevels){
    if(ev>best){
      best=ev;bestNet=agent.net.toJSON();
      // keep the best checkpoint on disk as training goes, so a crash or restart loses nothing
      if(out)fs.writeFileSync(out+'.partial',JSON.stringify({game,moves:agent.steps,episodes,test:+best.toFixed(3),curve,net:bestNet,partial:true}));
    }
    return {ev};
  }
  // Evaluate exactly the serialized weights that would be shipped.
  const data=agent.net.toJSON(),cert=certify(N.MLP.fromJSON(data));
  const passed=cert.every(row=>row.cleared===row.episodes);
  const exposed=adapter.trainingLevels.every(l=>trainMoves[l]>0);
  const improved=!protectedTransfer?ev>best:compareCourses(cert.flatMap(x=>x.runs),incumbentCertification.flatMap(x=>x.runs))>0;
  if(passed&&exposed&&improved){
    best=ev;bestNet=data;bestCertification=cert;if(protectedTransfer)incumbentCertification=cert;
    if(out)fs.writeFileSync(out+'.partial',JSON.stringify({game,moves:agent.steps,episodes,test:+best.toFixed(3),curve,net:bestNet,certification:cert,partial:true}));
  }
  return {ev,cert,passed:passed&&exposed};
}
const t0 = Date.now();
while (agent.steps < MOVES) {
  const a = agent.choose(s);
  const beforeAvoidable=env.jumpStats?.avoidable||0;
  const o = env.step(adapter.actions[a]);
  if(adapter.trainingLevels)trainMoves[env.game.level+1]++;
  const s2 = adapter.features(env, new Float32Array(adapter.inputs));
  agent.remember(s, a, o.reward, s2, o.done, (env.jumpStats?.avoidable||0)>beforeAvoidable);
  s = s2;
  if (o.done) {
    if(adapter.trainingLevels){const progress=Math.min(1,env.distance/Math.max(1,env.game.pole.x-env.startX));agent.finishEpisode(progress,o.result==='cleared',Math.abs(env.startX-env.game.start.x-.14)<.001);}
    scores.push(adapter.score(env, o)); episodes++; agent.episodes++;
    adapter.reset(env, rnd, episodes);
    if(adapter.trainingLevels)agent.beginEpisode(env.game.level);
    s = adapter.features(env, new Float32Array(adapter.inputs));
    if (episodes % every === 0) {
      const avg = scores.slice(-every).reduce((x, y) => x + y, 0) / every;
      curve.push({episodes, moves: agent.steps, avg: +avg.toFixed(3)});
      let line = `${game} episodes ${episodes} moves ${agent.steps} avg ${avg.toFixed(2)} explore ${agent.exploration.toFixed(2)} ${((Date.now() - t0) / 1000).toFixed(0)}s`;
      if (episodes % evalEvery === 0) {
        const report=consider();
        line += ` validation ${report.ev.toFixed(2)}`;
        if(report.cert)line += ` completion ${JSON.stringify(report.cert)}`;
      }
      console.log(line);
    }
  }
}
const final=consider();
if(adapter.trainingLevels)console.log('Final certification:',JSON.stringify(final.cert));
if(!bestNet){
  console.error('RELEASE GATE FAILED: no checkpoint cleared every full start-to-finish attempt on both training levels. Existing output left unchanged.');
  process.exit(2);
}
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
if(out)fs.writeFileSync(out,JSON.stringify({game,moves:MOVES+(initial?.moves||0),additionalMoves:MOVES,episodes,test:+best.toFixed(3),curve,net:bestNet,
  ...(adapter.trainingLevels?{trainingLevels:adapter.trainingLevels,trainingMoves:trainMoves,rewardVersion:protectedTransfer?'completion-progress-time-coins-v1':'intentional-jumps-v1',config:agent.config,validation:+best.toFixed(3),certification:bestCertification,heldout}: {})}));
