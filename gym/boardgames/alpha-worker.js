'use strict';
importScripts('../nn.js?v=1','rules.js?v=1','agent.js?v=1','arena.js?v=3','alpha.js?v=1');
const A=BoardAgent,B=BoardArena,Z=BoardAlpha;
let game,league,rng,stats={games:0,wins:0,draws:0,losses:0},lastGate=0,sample=null,busy=false,token=0,settings=null,queue=[];
const send=(type,d={})=>postMessage({type,...d});
const yieldThread=()=>new Promise(resolve=>setTimeout(resolve,0));
function report(){send('state',{league:league.snapshot(),stats,lastGate,sample});}
function legacy(s){const models={};for(const id of ['a','b'])if(s?.[id])models[id]=B.clone(id,s[id]);return models;}
function learnMatch(d){const x=league.challenger.trainGame(d.trace,d.winner,d.source);if(x){sample=x;report();send('match-learned',{source:d.source,positions:x.positions});}}
function flush(){for(const d of queue.splice(0))learnMatch(d);}
function tally(s,w){if(w>0)s.wins++;else if(w<0)s.losses++;else s.draws++;}
async function episode(models,opts,id,phase,index,total){
 const ep=Z.createEpisode(game,models,opts);let last=null;
 while(!ep.done){
  for(let j=0;j<3&&!ep.done;j++){const d=ep.step();if(d)last=d;}
  if(id!==token)return null;
  if(ep.plies%9===0||ep.done)send('live',{phase,index,total,plies:ep.plies,last});
  await yieldThread();if(id!==token)return null;
 }
 return ep.finish();
}
async function tournament(s,id,promote){
 const candidate=Z.clone(league.challenger),champion=Z.clone(league.champion),model=s.model==='champion'?champion:candidate,models={...legacy(s.legacy),c:model,champion};const opp=promote?'champion':s.opponent;
 const scores={wins:0,draws:0,losses:0},count=Number(s.count)||6,base=((s.seed??0x7b2d29)+(promote?Math.imul(league.results.length+1,0x27d4eb2d):0))>>>0,phase=promote?'promotion':'benchmark';
 send('phase',{phase,count,opponent:opp});
 for(let i=0;i<count;i++){
  const side=i%2?1:-1,mode=Z.modeFor(s.mode,i),o=await episode(models,{white:side===1?'c':opp,black:side===1?opp:'c',learn:[],training:false,simulations:s.simulations,random:A.rng((base+Math.imul(i+1,0x9e3779b9))>>>0),openingRandom:A.rng((base+Math.imul(Math.floor(i/2)+1,0x85ebca6b))>>>0),mode},id,phase,i+1,count);
  if(!o||id!==token)return null;tally(scores,o.winner*side);send('tournament-progress',{phase,scores,done:i+1,count});
 }
 const details={count,mode:s.mode,simulations:s.simulations,seed:base,opponent:opp,model:s.model||'challenger',modelUpdates:model.updates,championGeneration:league.generation};
 if(promote){const rec=league.promote(scores,details,candidate);lastGate=league.challenger.games;send('gate-result',{result:rec,generation:league.generation});report();}
 else send('benchmark-result',{result:{...details,...scores,score:(scores.wins+.5*scores.draws)/count}});
 return scores;
}
async function train(s,id){
 send('phase',{phase:'training'});
 while(id===token){
  const n=stats.games,side=n%2?1:-1,mode=Z.modeFor(s.mode,n),models={...legacy(s.legacy),c:league.challenger,champion:league.champion};let opp=s.opponent,learn=['c'];
  if(opp==='self')opp='c';
  else if(opp==='league'){
   // Always include current champion; sample archived champions on alternate games.
   if(league.archive.length&&n%2===1){const e=A.choose(league.archive,rng);models.league=Z.clone(e.model);}
   else models.league=league.champion;
  }
  const o=await episode(models,{white:side===1?'c':opp,black:side===1?opp:'c',learn,training:true,simulations:s.simulations,random:rng,mode},id,'training',n+1,0);
  if(!o||id!==token)return;
  const update=league.challenger.trainGame(o.trace,o.winner,opp==='c'?'self-play':'league/opponent');if(update)sample=update;
  stats.games++;tally(stats,o.winner*side);report();flush();
  if(s.autoGate&&league.challenger.games-lastGate>=s.interval){
   const result=await tournament({mode:s.gateMode,count:s.gateCount,simulations:s.simulations,seed:0x7b2d29,model:'challenger'},id,true);
   if(!result||id!==token)return;flush();send('phase',{phase:'training'});
  }
  await yieldThread();
 }
}
function launch(task){if(busy)return;busy=true;const id=++token;Promise.resolve().then(()=>task(id)).then(()=>{if(id===token){busy=false;flush();send('idle');}},err=>{if(id===token){busy=false;send('error',{message:err.message});flush();}});}
onmessage=({data:d})=>{
 try{
  if(d.type==='init'){token++;busy=false;game=d.game;rng=A.rng(d.seed);league=new Z.League(rng);if(d.saved){league.restore(d.saved.league);stats={...stats,...d.saved.stats};lastGate=d.saved.lastGate||0;}report();return;}
  if(!league)return;
  if(d.type==='start'){settings=d.settings;launch(id=>train(settings,id));}
  else if(d.type==='pause'){token++;busy=false;flush();send('idle',{cancelled:true});}
  else if(d.type==='gate'){launch(id=>tournament(d.settings,id,true));}
  else if(d.type==='benchmark'){launch(id=>tournament(d.settings,id,false));}
  else if(d.type==='match'){if(busy){queue.push(d);send('match-queued');}else learnMatch(d);}
  else if(d.type==='reset'&&!busy){league=new Z.League(rng);stats={games:0,wins:0,draws:0,losses:0};lastGate=0;sample=null;report();}
 }catch(err){busy=false;send('error',{message:err.message});}
};
