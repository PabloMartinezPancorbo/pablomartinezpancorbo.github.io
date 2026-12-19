/* Independent neural policies, adversarial training and faithful decision traces. */
(function(root){
'use strict';
const R=typeof module==='object'&&module.exports?require('./rules'):root.BoardRules;
const A=typeof module==='object'&&module.exports?require('./agent'):root.BoardAgent;
const NN=typeof module==='object'&&module.exports?require('../nn'):root.NN;
const GAMMA=.995, SLOTS=['a','b'], method=id=>id==='a'?'Monte Carlo':'TD(0)';
const isModel=id=>SLOTS.includes(id);
class Learner extends A.Agent{
 constructor(id,random=Math.random){super(random);this.id=id;this.target=new NN.MLP(this.net.sizes,random);this.target.copyFrom(this.net);this.samples=0;this.humanGames=0;this.arenaGames=0;this.backgroundGames=0;this.last=null;}
 restore(o){super.restore(o);this.target.copyFrom(this.net);this.samples=o.samples||0;this.humanGames=o.humanGames||0;this.arenaGames=o.arenaGames||0;this.backgroundGames=o.backgroundGames??o.games??0;}
 snapshot(){return {...super.snapshot(),samples:this.samples,humanGames:this.humanGames,arenaGames:this.arenaGames,backgroundGames:this.backgroundGames};}
 targetValue(rec){return this.id==='b'&&rec.next?rec.discount*Math.tanh(this.target.forward(rec.next)[0]):rec.y;}
 learn(trace,winner,source='background'){
  if(!trace.length)return null;
  const records=[];
  for(const side of [1,-1]){
   const own=trace.filter(t=>t.side===side).sort((a,b)=>a.ply-b.ply);
   own.forEach((t,i)=>{const next=own[i+1],rec={x:Float32Array.from(t.x),y:winner*side*Math.pow(GAMMA,trace.totalPly-t.ply),next:next?Float32Array.from(next.x):null,discount:next?Math.pow(GAMMA,next.ply-t.ply):0};records.push({rec,t});this.replay[this.pos]=rec;this.pos=(this.pos+1)%8192;});
  }
  this.games++;this.samples+=records.length;
  if(source==='human')this.humanGames++;else if(source==='arena')this.arenaGames++;else this.backgroundGames++;
  const sample=records[Math.floor(records.length/2)],before=this.value(sample.rec.x),target=this.targetValue(sample.rec);
  const batches=Math.min(12,Math.max(2,Math.ceil(records.length/12)));
  for(let k=0;k<batches;k++){
   let loss=0;
   const batch=Array.from({length:32},(_,i)=>{const rec=k===0&&i===0?sample.rec:A.choose(this.replay,this.random),y=this.targetValue(rec),v=this.value(rec.x),err=v-y;loss+=err*err;return {x:rec.x,grad:Float32Array.of(err*(1-v*v))};});
   this.net.train(batch,.001);this.updates++;this.loss=.95*this.loss+.05*loss/32;
   if(this.updates%40===0)this.target.copyFrom(this.net);
  }
  this.last={source,move:sample.t.move||'Recorded move',side:sample.t.side,ply:sample.t.ply,totalPly:trace.totalPly,board:sample.t.board||null,x:Array.from(sample.rec.x),before,target,after:this.value(sample.rec.x),reward:winner*sample.t.side,bootstrap:!!(this.id==='b'&&sample.rec.next),updates:batches,replay:this.replay.length};
  return this.last;
 }
}
const clone=(id,model)=>{const a=new Learner(id,A.rng(0x3ab78));a.restore(model.snapshot?model.snapshot():model);return a;};
function traceMove(g,m,ply){const t=g.s.turn,move=R.notation(g.s,m);g.step(m);return {x:A.features(g.s,t),side:t,ply,board:Array.from(g.s.b),move};}
function metric(s,moves,depth,alpha,beta,counters){
 counters.nodes++;
 const end=R.outcome(s,moves);
 if(end)return {score:end.winner===0?0:end.winner===s.turn?1000+depth:-1000-depth,pv:[]};
 if(!depth)return {score:A.heuristic(s,s.turn),pv:[]};
 let best=-Infinity,pv=[];
 for(const m of moves){const ns=R.apply(s,m),r=metric(ns,R.legal(ns),depth-1,-beta,-alpha,counters),score=-r.score;if(score>best){best=score;pv=[R.notation(s,m),...r.pv];}alpha=Math.max(alpha,score);if(alpha>=beta){counters.cutoffs++;break;}}
 return {score:best,pv};
}
function inspect(g,kind,model,random=Math.random,depth=2){
 if(g.result||!g.moves.length)return null;
 let options,chosen,units,details={},network=null;
 if(kind==='random'){
  units='Probability';options=g.moves.map(m=>({m,score:1/g.moves.length,label:R.notation(g.s,m)}));chosen=A.choose(options,random);details={legal:g.moves.length};
 }else if(kind==='minimax'||kind==='minimax3'){
  depth=kind==='minimax3'?3:depth;units='Search score';const c={nodes:0,cutoffs:0};
  options=g.moves.map(m=>{const ns=R.apply(g.s,m),r=metric(ns,R.legal(ns),depth-1,-Infinity,Infinity,c);return {m,score:-r.score,label:R.notation(g.s,m),pv:[R.notation(g.s,m),...r.pv]};}).sort((a,b)=>b.score-a.score);
  chosen=A.choose(options.filter(o=>Math.abs(o.score-options[0].score)<1e-8),random);details={...c,depth,pv:chosen.pv};
 }else if(isModel(kind)){
  units='Predicted return';options=model.ranked(g).map(o=>({m:o.m,score:o.value,label:R.notation(g.s,o.m)}));chosen=A.choose(options.filter(o=>Math.abs(o.score-options[0].score)<1e-7),random);
  const x=A.features(R.apply(g.s,chosen.m),g.s.turn);model.value(x);network={activations:model.net.lastActs.map(a=>Array.from(a)),weights:model.net.W.map(a=>Array.from(a)),sizes:model.net.sizes.slice(),value:chosen.score,board:Array.from(R.apply(g.s,chosen.m).b),side:g.s.turn};
  details={method:method(kind),updates:model.updates,legal:g.moves.length};
 }else return null;
 return {kind,side:g.s.turn,ply:g.s.ply+1,units,options,chosen,network,details};
}
function opponentMove(g,kind,models,random,explore=false){
 if(isModel(kind))return models[kind].choose(g,explore,random);
 if(kind==='minimax3')return A.minimax(g,random,3);
 return A.moveFor(g,kind,null,random,false);
}
// Tactical curriculum generates positions (not action labels). The policy still chooses
// among every legal move, and receives rewards only when a game ends.
function tacticalStart(game,random){
 const g=new R.Game(game);
 const winning=(s,moves)=>moves.some(m=>{const n=R.apply(s,m);return R.outcome(n,R.legal(n))?.winner===s.turn;});
 for(let attempt=0;attempt<160;attempt++){
  let s;
  if(game==='chess'){s=A.start(game,'endgame',random).s;}
  else{
   const b=new Int8Array(64),cells=Array.from({length:64},(_,i)=>i).filter(i=>(R.row(i)+R.col(i))%2),turn=random()<.5?1:-1;
   for(const t of [turn,-turn])for(let j=0,n=t===turn?1+Math.floor(random()*3):1;j<n;j++){
    const i=cells.splice(Math.floor(random()*cells.length),1)[0];b[i]=t*(R.row(i)===(t===1?0:7)||random()<.65?2:1);
   }
   s=R.state(game,b,turn);
  }
  const moves=R.legal(s);if(!R.outcome(s,moves)&&moves.length>=2&&winning(s,moves)){g.load(s);return g;}
 }
 // Verified fallback positions keep the distribution well-defined instead of silently
 // returning a position without a winning move. Apply a symmetry and colour swap.
 const b=new Int8Array(64),t=random()<.5?1:-1;
 if(game==='chess'){
  const flip=random()<.5,transform=i=>{let r=R.row(i),c=R.col(i);if(flip)c=7-c;if(t===-1)r=7-r;return 8*r+c;};
  b[transform(7)]=-t*6;b[transform(13)]=t*5;b[transform(22)]=t*6;
 }else{
  // One capture branch wins immediately; another movable king is masked by mandatory capture.
  // A fallback with a choice of two capture paths is not necessary for checkers; forced wins teach the terminal value.
  const transform=i=>t===1?i:63-i;b[transform(42)]=t*2;b[transform(35)]=-t*1;
 }
 const s=R.state(game,b,t);if(R.outcome(s,R.legal(s))||!winning(s,R.legal(s)))throw Error('Invalid tactical fallback');g.load(s);return g;
}
function contest(game,models,{white='a',black='b',learn=[],random=Math.random,mode='openings',maxPly=game==='chess'?180:140,source='background',explore=learn.length>0,opponentModels=null,openingRandom=random}={}){
 const g=mode==='tactics'?tacticalStart(game,openingRandom):A.start(game,mode,openingRandom),traces={a:[],b:[]};let plies=0;
 // Both networks remain fixed throughout an episode. Learning occurs after the outcome.
 while(!g.result&&plies<maxPly){
  const kind=g.s.turn===1?white:black,training=learn.includes(kind);
  const playing=opponentModels&&!training&&opponentModels[kind]?{...models,[kind]:opponentModels[kind]}:models;
  const m=opponentMove(g,kind,playing,random,explore&&training);
  plies++;
  if(training)traces[kind].push(traceMove(g,m,plies));else g.step(m);
 }
 const result=g.result||{winner:0,reason:'Move limit draw'},samples={};
 for(const id of learn){traces[id].totalPly=plies;samples[id]=models[id].learn(traces[id],result.winner,source);}
 return {...result,plies,samples,white,black};
}
const api={Learner,clone,method,isModel,SLOTS,traceMove,inspect,contest,tacticalStart,GAMMA};
if(typeof module==='object'&&module.exports)module.exports=api;else root.BoardArena=api;
})(typeof globalThis!=='undefined'?globalThis:this);
