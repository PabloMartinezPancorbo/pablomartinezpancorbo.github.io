'use strict';
const assert=require('node:assert/strict'),R=require('./rules'),A=require('./agent');
function fen(f){const [board,turn,rights,ep]=f.split(' ');const b=[];for(const c of board){if(c==='/')continue;if(/[1-8]/.test(c))b.push(...Array(Number(c)).fill(0));else b.push(' pnbrqk'.indexOf(c.toLowerCase())*(c===c.toUpperCase()?1:-1));}
 return R.state('chess',b,turn==='w'?1:-1,{rights:['K','Q','k','q'].reduce((v,c,i)=>v+(rights.includes(c)?1<<i:0),0),ep:ep==='-'?-1:(8-Number(ep[1]))*8+'abcdefgh'.indexOf(ep[0])});}
function perft(s,d){return d?R.legal(s).reduce((n,m)=>n+perft(R.apply(s,m),d-1),0):1;}
assert.deepEqual([1,2,3].map(d=>perft(R.initial('chess'),d)),[20,400,8902]);
assert.deepEqual([1,2,3].map(d=>perft(fen('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -'),d)),[48,2039,97862]);
let s=fen('4k3/8/8/3pP3/8/8/8/4K3 w - d6');let m=R.legal(s).find(m=>m.ep);assert(m);assert.equal(R.apply(s,m).b[27],0);
s=fen('k3r3/8/8/3pP3/8/8/8/4K3 w - d6');assert(!R.legal(s).some(m=>m.ep));
s=fen('4k3/P7/8/8/8/8/8/4K3 w - -');assert.deepEqual(R.legal(s).filter(m=>m.promo).map(m=>m.promo),[5,4,3,2]);
s=fen('4kr2/8/8/8/8/8/8/4K2R w K -');assert(!R.legal(s).some(m=>m.castle));
s=fen('7k/6Q1/6K1/8/8/8/8/8 b - -');assert.equal(R.outcome(s).winner,1);
s=fen('7k/5Q2/6K1/8/8/8/8/8 b - -');assert.equal(R.outcome(s).reason,'Stalemate');
let g=new R.Game('chess');for(let i=0;i<2;i++)for(const [from,to] of [[62,45],[6,21],[45,62],[21,6]])g.step(g.moves.find(m=>m.from===from&&m.to===to));assert.equal(g.result.reason,'Threefold repetition');
assert.equal(R.legal(R.initial('checkers')).length,7);
let b=new Int8Array(64);b[42]=1;b[35]=-1;b[21]=-1;b[56]=1;s=R.state('checkers',b);m=R.legal(s)[0];assert.deepEqual(m.path,[28,14]);assert.equal(R.legal(s).length,1);assert.equal(R.apply(s,m).b[14],1);
b=new Int8Array(64);b[17]=1;b[10]=-1;b[12]=-1;s=R.state('checkers',b);m=R.legal(s)[0];assert.equal(m.to,3);assert.equal(m.taken.length,1);assert.equal(R.apply(s,m).b[3],2);
for(const game of ['chess','checkers']){
 const a=new A.Agent(A.rng(71)),r=A.rng(9),before=JSON.stringify(a.snapshot().W);
 for(let i=0;i<12;i++)A.episode(game,a,{random:r,mode:'endgame',side:i%2?1:-1});
 assert.equal(a.games,12);assert(a.updates>0);assert.notEqual(JSON.stringify(a.snapshot().W),before);assert(Number.isFinite(a.loss));
 const snap=JSON.stringify(a.snapshot()),o1=A.episode(game,a,{random:A.rng(17),training:false,mode:'openings'}),o2=A.episode(game,a,{random:A.rng(17),training:false,mode:'openings'});assert.deepEqual(o1,o2);assert.equal(JSON.stringify(a.snapshot()),snap);
 for(let i=0;i<15;i++){const g=A.start(game,'endgame',r);assert(g.moves.length&&!g.result);if(game==='chess')assert(!R.inCheck(g.s,-g.s.turn));}
 const b=new A.Agent(A.rng(4));b.restore(a.snapshot());assert.deepEqual(b.snapshot(),a.snapshot());
 console.log(game,'learning:',a.games,'games,',a.updates,'updates, frozen evaluation:',o1);
}
console.log('All board-game tests passed.');


// Adversarial lab: independent MC and TD networks, frozen evaluation, actual decision traces.
const B=require('./arena');
for(const game of ['chess','checkers']){
 const r=A.rng(340),models={a:new B.Learner('a',A.rng(11)),b:new B.Learner('b',A.rng(12))};
 const a0=JSON.stringify(models.a.snapshot()),b0=JSON.stringify(models.b.snapshot());
 const g=new R.Game(game);
 for(const kind of ['a','b','random','minimax','minimax3']){
  const d=B.inspect(g,kind,models[kind],A.rng(4));assert(g.moves.includes(d.chosen.m));assert.equal(d.options.length,g.moves.length);
  if(B.isModel(kind)){assert.deepEqual(d.network.activations.map(a=>a.length),[146,32,16,1]);assert(Math.abs(Math.tanh(d.network.activations[3][0])-d.chosen.score)<1e-6);}
  else if(kind==='random')assert(Math.abs(d.options.reduce((s,o)=>s+o.score,0)-1)<1e-9);
  else assert(d.details.nodes>0&&d.chosen.pv.length>0);
 }
 for(let i=0;i<6;i++)B.contest(game,models,{white:i%2?'a':'b',black:i%2?'b':'a',learn:['a','b'],mode:'endgame',random:r});
 assert(models.a.games>0&&models.b.games>0);assert.notEqual(JSON.stringify(models.a.snapshot()),a0);assert.notEqual(JSON.stringify(models.b.snapshot()),b0);
 assert.equal(models.a.last.bootstrap,false);assert(models.b.replay.some(rec=>rec.next));
 const snapshots=JSON.stringify([models.a.snapshot(),models.b.snapshot()]);
 const ev=B.contest(game,models,{white:'a',black:'b',mode:'endgame',random:A.rng(19)});assert.equal(JSON.stringify([models.a.snapshot(),models.b.snapshot()]),snapshots);
 // Only Model A receives a trace from a real completed human-versus-agent game.
 const h=A.start(game,'endgame',r),trace=[];let n=0;while(!h.result&&n<180){n++;const m=A.choose(h.moves,r);if(h.s.turn===1)trace.push(B.traceMove(h,m,n));else h.step(m);}
 trace.totalPly=n;const untouched=JSON.stringify(models.b.snapshot());
 if(trace.length){models.a.learn(trace,h.result?.winner||0,'human');assert.equal(models.a.humanGames,1);assert.equal(JSON.stringify(models.b.snapshot()),untouched);}
 const bbefore=JSON.stringify(models.b.snapshot());const league=B.clone('b',models.b);
 B.contest(game,models,{white:'a',black:'b',mode:'endgame',learn:['a'],random:r,opponentModels:{b:league}});assert.equal(JSON.stringify(models.b.snapshot()),bbefore);
 console.log(game,'competitive updates:',models.a.updates,models.b.updates,'frozen evaluation:',ev.reason);
}
console.log('Competitive arena tests passed.');
for(const game of ['chess','checkers']){const r=A.rng(82);for(let i=0;i<12;i++){const g=B.tacticalStart(game,r);assert(!g.result&&g.moves.length);assert(g.moves.some(m=>{const s=R.apply(g.s,m);return R.outcome(s,R.legal(s))?.winner===g.s.turn;}));if(game==='chess')assert(!R.inCheck(g.s,-g.s.turn));}}
console.log('Tactical curriculum legality and immediate-win tests passed.');
