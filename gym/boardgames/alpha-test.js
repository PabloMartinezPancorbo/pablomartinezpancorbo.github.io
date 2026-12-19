'use strict';
const assert=require('node:assert/strict'),R=require('./rules'),A=require('./agent'),B=require('./arena'),Z=require('./alpha');
const sum=a=>a.reduce((x,y)=>x+y,0),equal=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b));
for(const game of ['chess','checkers']){
 const model=new Z.Model(A.rng(11)),g=new R.Game(game),before=model.snapshot();
 const d=Z.search(g,model,{simulations:32,random:A.rng(5)});
 assert(g.moves.includes(d.chosen.m));assert.equal(d.details.total,32);assert.equal(sum(d.options.map(x=>x.visits)),32);assert(Math.abs(sum(d.options.map(x=>x.prior))-1)<1e-6);assert(Math.abs(sum(d.trace.pi)-1)<1e-6);assert(d.options.every(o=>o.q>=-1&&o.q<=1));
 assert(Z.validRecord(d.trace));equal(model.snapshot(),before);
 const deterministic=Z.search(g,model,{simulations:32,random:A.rng(5)});equal(d.options.map(x=>x.visits),deterministic.options.map(x=>x.visits));
 const noise=Z.search(g,model,{simulations:16,noise:true,temperature:1,random:A.rng(2)});assert(Math.abs(sum(noise.options.map(x=>x.searchPrior))-1)<1e-6);assert(noise.options.some(x=>Math.abs(x.prior-x.searchPrior)>1e-5));
 const rec={...d.trace,z:1,pi:d.trace.pi.map((_,i)=>i===d.chosen.index?1:0)};
 const p0=model.policy(rec.actions)[d.chosen.index],v0=model.value(rec.x);
 for(let i=0;i<30;i++)model.trainBatch([rec],.001);
 assert(model.policy(rec.actions)[d.chosen.index]>p0);assert(Math.abs(1-model.value(rec.x))<Math.abs(1-v0));assert(Number.isFinite(model.policyLoss+model.valueLoss));
 const o=Z.play(game,{c:model},{mode:'tactics',simulations:8,random:A.rng(3),maxPly:24});assert(o.trace.length>0);assert(o.trace.every(Z.validRecord));const snap=model.snapshot(),sample=model.trainGame(o.trace,o.winner);assert(model.games===1&&sample.steps>=2);assert.notDeepEqual(model.snapshot().W,snap.W);equal(Z.clone(model).snapshot(),model.snapshot());
 console.log(game,'PUCT, prior/visit sums, deterministic search, root noise, policy/value gradients and self-play updates passed');
}
// Exact terminal value and sign backup: a uniform net searches a mate-in-one.
const mateBoard=new Int8Array(64);mateBoard[7]=-6;mateBoard[13]=5;mateBoard[22]=6;
const game=new R.Game('chess');game.load(R.state('chess',mateBoard,1));
const uniform=new Z.Model(A.rng(8));for(const w of uniform.net.W)w.fill(0);for(const b of uniform.net.b)b.fill(0);
const mate=Z.search(game,uniform,{simulations:128,random:A.rng(4)});
const after=R.apply(game.s,mate.chosen.m);assert.equal(R.outcome(after,R.legal(after))?.winner,1);assert.equal(mate.chosen.q,1);
const rep=new R.Game('chess'),repMove=rep.moves[0],repAfter=R.apply(rep.s,repMove);rep.history.set(R.key(repAfter),2);
const draw=Z.search(rep,uniform,{simulations:64,random:A.rng(4)}),edge=draw.root.edges.find(e=>e.m===repMove);
assert(edge.N>0&&edge.child.terminal?.winner===0&&edge.child.terminal.reason==='Threefold repetition');assert.equal(edge.W,0);
const league=new Z.League(A.rng(1)),champ=league.champion.snapshot();
league.challenger.trainBatch([{...Z.search(new R.Game('checkers'),league.challenger,{simulations:8}).trace,z:1}],.001);
equal(league.champion.snapshot(),champ);
const lose=league.promote({wins:1,draws:4,losses:1});assert(!lose.promoted);equal(league.champion.snapshot(),champ);
const win=league.promote({wins:4,draws:1,losses:1});assert(win.promoted);assert.equal(league.generation,1);equal(league.archive[0].model,champ);equal(league.champion.snapshot(),league.challenger.snapshot());
assert(!Z.promotion({wins:0,draws:6,losses:0}).promoted);
for(let i=0;i<8;i++)league.promote({wins:4,draws:2,losses:0});assert.equal(league.archive.length,6);
const stored=JSON.parse(JSON.stringify(league.snapshot())),restored=new Z.League(A.rng(4)).restore(stored);equal(restored.snapshot(),stored);
console.log('Mate backup, repetition draw, immutable champion, gate rejection/promotion, capped persistent archive passed.');
