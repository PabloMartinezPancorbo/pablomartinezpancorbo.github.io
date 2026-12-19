/* Browser-scale AlphaZero-inspired policy/value learning: legal-action scorer,
   PUCT, visit-distribution targets, terminal values, and a checkpoint league. */
(function(root){
'use strict';
const R=typeof module==='object'&&module.exports?require('./rules'):root.BoardRules;
const A=typeof module==='object'&&module.exports?require('./agent'):root.BoardAgent;
const B=typeof module==='object'&&module.exports?require('./arena'):root.BoardArena;
const NN=typeof module==='object'&&module.exports?require('../nn'):root.NN;
const SIZE=158,SIZES=[SIZE,32,16,2],CAP=1000,MAX_ARCHIVE=6;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pick=(a,r)=>a[Math.min(a.length-1,Math.floor(r()*a.length))];
function encode(s,side,history,m=null,after=null){
 const p=after||s,x=new Float32Array(SIZE);x.set(A.features(p,side));
 if(p.game==='chess'){
  const own=side===1?p.rights&3:(p.rights>>2)&3,opp=side===1?(p.rights>>2)&3:p.rights&3;
  x[146]=own&1?1:0;x[147]=own&2?1:0;x[148]=opp&1?1:0;x[149]=opp&2?1:0;
  if(p.ep>=0){x[150]=(side===1?R.col(p.ep):7-R.col(p.ep))/7;x[151]=1;}
 }
 x[152]=Math.min(3,(history?.get(R.key(p))||0)+(after?1:0))/3;
 if(m){x[153]=1;x[154]=(side===1?m.from:63-m.from)/63;x[155]=(side===1?m.to:63-m.to)/63;x[156]=(m.promo||0)/6;x[157]=Math.min(1,(m.taken?.length||((s.b[m.to]||m.ep)?1:0))/3);}
 return x;
}
function softmax(logits){const max=Math.max(...logits),exp=logits.map(v=>Math.exp(v-max)),sum=exp.reduce((a,b)=>a+b,0);return exp.map(v=>v/sum);}
function logCrossEntropy(p,q){let loss=0;for(let i=0;i<p.length;i++)if(q[i]>0)loss-=q[i]*Math.log(Math.max(1e-12,p[i]));return loss;}
function validRecord(t){return t&&t.x?.length===SIZE&&t.actions?.length>0&&t.actions.length===t.pi?.length&&t.actions.every(a=>a?.length===SIZE)&&t.pi.every(x=>Number.isFinite(x)&&x>=0)&&Math.abs(t.pi.reduce((a,b)=>a+b,0)-1)<1e-4&&[1,-1].includes(t.side);}
class Model{
 constructor(random=Math.random){this.random=random;this.net=new NN.MLP(SIZES,random);this.replay=[];this.pos=0;this.games=0;this.updates=0;this.positions=0;this.humanGames=0;this.policyLoss=0;this.valueLoss=0;}
 value(x){return Math.tanh(this.net.forward(x)[1]);}
 policy(actions){return softmax(actions.map(x=>this.net.forward(x)[0]));}
 estimate(s,moves,history){const x=encode(s,s.turn,history),value=this.value(x),actions=moves.map(m=>encode(s,s.turn,history,m,R.apply(s,m))),priors=this.policy(actions);return {x,actions,priors,value};}
 trainBatch(records,lr=.001){
  const rows=[],n=records.length;let pl=0,vl=0;
  for(const rec of records){
   const p=this.policy(rec.actions),value=this.value(rec.x),err=value-rec.z;
   pl+=logCrossEntropy(p,rec.pi);vl+=err*err;
   rows.push({x:rec.x,grad:Float32Array.of(0,2*err*(1-value*value))});
   for(let j=0;j<rec.actions.length;j++)rows.push({x:rec.actions[j],grad:Float32Array.of(p[j]-rec.pi[j],0)});
  }
  // MLP.train averages over rows. Rescale to average over board positions, not legal actions.
  const scale=rows.length/n;for(const row of rows){row.grad[0]*=scale;row.grad[1]*=scale;}
  this.net.train(rows,lr);this.updates++;this.policyLoss=pl/n;this.valueLoss=vl/n;
  return {policyLoss:this.policyLoss,valueLoss:this.valueLoss};
 }
 trainGame(trace,winner,source='self'){
  const accepted=trace.filter(validRecord).map(t=>({x:Float32Array.from(t.x),actions:t.actions.map(a=>Float32Array.from(a)),pi:Array.from(t.pi),z:clamp(winner*t.side,-1,1),side:t.side,move:t.move,board:t.board}));
  if(!accepted.length)return null;
  for(const rec of accepted){this.replay[this.pos]=rec;this.pos=(this.pos+1)%CAP;}
  this.games++;this.positions+=accepted.length;if(source==='human')this.humanGames++;
  const rec=accepted[Math.floor(accepted.length/2)],valueBefore=this.value(rec.x),policyBefore=this.policy(rec.actions),idx=rec.pi.indexOf(Math.max(...rec.pi));
  const steps=Math.min(8,Math.max(2,Math.ceil(accepted.length/12)));
  for(let i=0;i<steps;i++){const batch=Array.from({length:4},(_,j)=>i===0&&j===0?rec:pick(this.replay,this.random));this.trainBatch(batch);}
  return {source,side:rec.side,move:rec.move,board:rec.board,z:rec.z,valueBefore,valueAfter:this.value(rec.x),targetPolicy:rec.pi[idx],policyBefore:policyBefore[idx],policyAfter:this.policy(rec.actions)[idx],positions:accepted.length,replay:this.replay.length,steps};
 }
 snapshot(){return {sizes:SIZES.slice(),W:this.net.W.map(x=>Array.from(x)),b:this.net.b.map(x=>Array.from(x)),games:this.games,updates:this.updates,positions:this.positions,humanGames:this.humanGames,policyLoss:this.policyLoss,valueLoss:this.valueLoss};}
 restore(s){if(!s||JSON.stringify(s.sizes)!==JSON.stringify(SIZES)||s.W?.length!==this.net.W.length||s.b?.length!==this.net.b.length)throw Error('Invalid Alpha model');for(let i=0;i<this.net.W.length;i++){if(s.W[i].length!==this.net.W[i].length||s.b[i].length!==this.net.b[i].length||!s.W[i].every(Number.isFinite)||!s.b[i].every(Number.isFinite))throw Error('Invalid Alpha weights');this.net.W[i].set(s.W[i]);this.net.b[i].set(s.b[i]);}for(const k of ['games','updates','positions','humanGames','policyLoss','valueLoss'])this[k]=Number(s[k])||0;return this;}
}
function clone(model){return new Model(A.rng(0xa17a)).restore(model.snapshot?model.snapshot():model);}
function normal(r){let u=Math.max(1e-12,r()),v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
function gamma(shape,r){if(shape<1)return gamma(shape+1,r)*Math.pow(Math.max(1e-12,r()),1/shape);const d=shape-1/3,c=1/Math.sqrt(9*d);for(;;){const x=normal(r),t=1+c*x;if(t<=0)continue;const v=t*t*t,u=Math.max(1e-12,r());if(u<1-.0331*x*x*x*x||Math.log(u)<.5*x*x+d*(1-v+Math.log(v)))return d*v;}}
function dirichlet(n,alpha,r){const g=Array.from({length:n},()=>gamma(alpha,r)),sum=g.reduce((a,b)=>a+b,0);return sum?g.map(x=>x/sum):g.map(()=>1/n);}
function node(s,history){return {s,history,N:0,edges:null,value:0,terminal:null,estimate:null};}
function expand(n,model,moves=null){
 const legal=moves||R.legal(n.s),end=R.outcome(n.s,legal,n.history);
 if(end){n.terminal=end;n.edges=[];n.value=end.winner*n.s.turn;return n.value;}
 const est=model.estimate(n.s,legal,n.history);n.value=est.value;n.estimate=est;
 n.edges=legal.map((m,i)=>({m,P:est.priors[i],prior:est.priors[i],N:0,W:0,child:null,i}));return n.value;
}
const q=e=>e.N?e.W/e.N:0;
function select(n,cpuct){let best=null,score=-Infinity;for(const e of n.edges){const v=q(e)+cpuct*e.P*Math.sqrt(Math.max(1,n.N))/(1+e.N);if(v>score){score=v;best=e;}}return best;}
function childOf(n,e){if(!e.child){const s=R.apply(n.s,e.m),history=new Map(n.history),k=R.key(s);history.set(k,(history.get(k)||0)+1);e.child=node(s,history);}return e.child;}
function chooseVisit(edges,r,temperature){if(temperature<=0){const max=Math.max(...edges.map(e=>e.N));return pick(edges.filter(e=>e.N===max),r);}const counts=edges.map(e=>Math.pow(e.N,1/temperature)),sum=counts.reduce((a,b)=>a+b,0);if(!sum)return pick(edges,r);let x=r()*sum;for(let i=0;i<counts.length;i++){x-=counts[i];if(x<0)return edges[i];}return edges.at(-1);}
function variation(n,e,max=6){const line=[];for(let i=0;i<max&&e;i++){line.push(R.notation(n.s,e.m));n=e.child;if(!n?.edges?.length)break;const sorted=n.edges.filter(x=>x.N>0).sort((a,b)=>b.N-a.N);e=sorted[0];}return line;}
function search(g,model,{simulations=24,noise=false,temperature=0,random=Math.random,cpuct=1.5}={}){
 if(g.result||!g.moves.length)return null;simulations=clamp(Math.floor(simulations)||1,1,256);
 const root=node(g.s,new Map(g.history||[[R.key(g.s),1]]));expand(root,model,g.moves);
 if(!root.edges.length)return null;
 if(noise){const d=dirichlet(root.edges.length,g.s.game==='chess'?.3:.6,random);root.edges.forEach((e,i)=>{e.P=.75*e.prior+.25*d[i];});}
 let depth=0,nodes=1;
 for(let i=0;i<simulations;i++){
  let n=root;const path=[];
  // One expansion per simulation. Terminal values are exact and never bootstrapped.
  while(n.edges?.length){const e=select(n,cpuct);path.push([n,e]);n=childOf(n,e);if(n.edges===null)break;}
  let v=n.value;if(n.edges===null){v=expand(n,model);nodes++;}
  n.N++;depth=Math.max(depth,path.length);
  for(let j=path.length-1;j>=0;j--){v=-v;const [parent,e]=path[j];e.N++;e.W+=v;parent.N++;}
 }
 const chosen=chooseVisit(root.edges,random,temperature),total=root.edges.reduce((s,e)=>s+e.N,0);
 const options=root.edges.map(e=>({m:e.m,label:R.notation(g.s,e.m),score:e.N/total,visits:e.N,prior:e.prior,searchPrior:e.P,q:q(e),pv:variation(root,e),index:e.i})).sort((a,b)=>b.visits-a.visits||b.prior-a.prior);
 const picked=options.find(o=>o.index===chosen.i),pi=root.edges.map(e=>e.N/total);
 return {kind:'az',side:g.s.turn,ply:g.s.ply+1,units:'Visit share',chosen:picked,options,details:{simulations,total,nodes,depth,rootValue:root.value,searchValue:root.edges.reduce((n,e)=>n+e.W,0)/total,noise,temperature,updates:model.updates},trace:{x:root.estimate.x,actions:root.estimate.actions,pi,side:g.s.turn,move:picked.label,board:Array.from(g.s.b)},root,net:{x:root.estimate.x,actions:root.estimate.actions}};
}
function start(game,mode,r){return mode==='tactics'?B.tacticalStart(game,r):A.start(game,mode,r);}
const modeFor=(mode,i)=>mode==='mixed'?['tactics','endgame','openings'][Math.floor(i/2)%3]:mode;
function createEpisode(game,models,{white='c',black='c',learn=['c'],random=Math.random,openingRandom=random,mode='openings',maxPly=game==='chess'?180:140,simulations=16,training=true}={}){
 const g=start(game,mode,openingRandom),trace=[];let plies=0;
 return {g,trace,get done(){return !!g.result||plies>=maxPly;},get plies(){return plies;},step(){
  if(this.done)return null;const kind=g.s.turn===1?white:black;let m,d=null;
  if(['c','champion','league'].includes(kind)){d=search(g,models[kind],{simulations,noise:training&&learn.includes(kind),temperature:training&&learn.includes(kind)&&plies<16?1:0,random});m=d.chosen.m;if(training&&learn.includes(kind))trace.push(d.trace);}
  else if(kind==='a'||kind==='b')m=models[kind].choose(g,false,random);
  else m=A.moveFor(g,kind,null,random,false);
  g.step(m);plies++;return d?{move:d.chosen.label,visits:d.chosen.visits,prior:d.chosen.prior,q:d.chosen.q,side:d.side}:null;
 },finish(){return {...(g.result||{winner:0,reason:'Move limit draw'}),plies,trace,white,black};}};
}
function play(game,models,settings){const ep=createEpisode(game,models,settings);while(!ep.done)ep.step();return ep.finish();}
function promotion(scores,threshold=.6){const n=scores.wins+scores.draws+scores.losses,score=n?(scores.wins+.5*scores.draws)/n:0;return {score,promoted:n>0&&score>=threshold&&scores.wins>scores.losses&&scores.wins>=2};}
class League{
 constructor(random=Math.random){this.challenger=new Model(random);this.champion=clone(this.challenger);this.generation=0;this.archive=[];this.results=[];}
 promote(scores,details={},candidate=this.challenger){const p=promotion(scores);const rec={...details,...scores,...p,generation:this.generation,challengerUpdates:candidate.updates,championUpdates:this.champion.updates};if(p.promoted){this.archive.push({generation:this.generation,model:this.champion.snapshot()});if(this.archive.length>MAX_ARCHIVE)this.archive.shift();this.champion=clone(candidate);this.generation++;}this.results.push(rec);this.results=this.results.slice(-30);return rec;}
 snapshot(){return {challenger:this.challenger.snapshot(),champion:this.champion.snapshot(),generation:this.generation,archive:this.archive,results:this.results};}
 restore(s){if(!s)return this;this.challenger.restore(s.challenger);this.champion.restore(s.champion);this.generation=s.generation||0;this.archive=(s.archive||[]).slice(-MAX_ARCHIVE);this.results=(s.results||[]).slice(-30);return this;}
}
const api={Model,League,clone,encode,softmax,dirichlet,search,createEpisode,play,promotion,modeFor,validRecord,SIZE,SIZES,MAX_ARCHIVE};
if(typeof module==='object'&&module.exports)module.exports=api;else root.BoardAlpha=api;
})(typeof globalThis!=='undefined'?globalThis:this);
