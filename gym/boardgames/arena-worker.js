'use strict';
importScripts('../nn.js?v=1','rules.js?v=1','agent.js?v=1','arena.js?v=3');
const A=BoardAgent,B=BoardArena;
let models={},game,random,settings={},running=false,epoch=0,evaluating=false,coRound=0,queuedMatches=[];
const empty=()=>({wins:0,draws:0,losses:0,plies:0,history:[],pool:[]});
let stats={a:empty(),b:empty()},samples={a:null,b:null};
function send(type,extra={}){postMessage({type,...extra});}
function tally(id,score,plies){const s=stats[id];if(score>0)s.wins++;else if(score<0)s.losses++;else s.draws++;s.plies+=plies;s.history.push(score);if(s.history.length>80)s.history.shift();}
function report(extra={}){send('progress',{models:Object.fromEntries(B.SLOTS.map(id=>[id,models[id].snapshot()])),stats:Object.fromEntries(B.SLOTS.map(id=>{const {pool,...s}=stats[id];return [id,{...s,checkpoints:pool.length}];})),samples,coRound,...extra});}
function archive(id){const model=models[id],pool=stats[id].pool;if(model.games&&model.games%10===0&&pool.at(-1)?.games!==model.games){pool.push(model.snapshot());if(pool.length>6)pool.shift();}}
function loop(token){
 if(!running||token!==epoch)return;
 try{
  const id=settings.slot,other=id==='a'?'b':'a',pair=settings.opponent==='co',self=settings.opponent==='self',historic=settings.opponent==='league';
  const opp=pair||historic||settings.opponent==='rival'?other:self?id:settings.opponent;
  const side=(pair?coRound:models[id].backgroundGames)%2?1:-1;
  let opponentModels=null;
  if(historic&&stats[other].pool.length){const snapshot=A.choose(stats[other].pool,random);opponentModels={[other]:B.clone(other,snapshot)};}
  const white=side===1?id:opp,black=side===1?opp:id;
  const o=B.contest(game,models,{white,black,learn:pair?[id,other]:[id],mode:settings.mode,random,opponentModels});
  tally(id,o.winner*side,o.plies);if(o.samples[id])samples[id]=o.samples[id];archive(id);
  if(pair){coRound++;tally(other,-o.winner*side,o.plies);if(o.samples[other])samples[other]=o.samples[other];archive(other);}
  report({active:pair?'both':id,last:{winner:o.winner,reason:o.reason,plies:o.plies,white,black,opponent:settings.opponent}});setTimeout(()=>loop(token),0);
 }catch(err){running=false;send('error',{message:err.message});}
}
function learnMatch(d){
 const learned=[];
 for(const id of B.SLOTS){const trace=d.traces[id];if(!trace?.length)continue;trace.totalPly=d.plies;samples[id]=models[id].learn(trace,d.winner,d.source);archive(id);learned.push(id);}
 report();send('match-learned',{learned,source:d.source});
}
onmessage=({data:d})=>{
 try{
 if(d.type==='init'){
  running=false;epoch++;game=d.game;random=A.rng(d.seed);coRound=d.saved?.coRound||0;
  for(const id of B.SLOTS){models[id]=new B.Learner(id,random);const s=d.saved?.models?.[id];if(s)models[id].restore(s);
   stats[id]={...empty(),...(d.saved?.stats?.[id]||{}),pool:[]};if(models[id].games)stats[id].pool.push(models[id].snapshot());}
  report();
 }
 if(d.type==='start'){if(evaluating)return;settings=d.settings;running=true;const token=++epoch;setTimeout(()=>loop(token),0);}
 if(d.type==='pause'){running=false;epoch++;report();send('paused');}
 if(d.type==='reset'){if(evaluating||running)return;const id=d.slot;models[id]=new B.Learner(id,random);stats[id]=empty();samples[id]=null;report();}
 if(d.type==='match'){
  // Worker serialises learning with background games; evaluation never overlaps updates.
  if(evaluating){queuedMatches.push(d);send('match-queued');return;}learnMatch(d);
 }
 if(d.type==='evaluate'){
  running=false;epoch++;evaluating=true;const fixed=Object.fromEntries(B.SLOTS.map(id=>[id,B.clone(id,models[id])])),scores={wins:0,draws:0,losses:0,plies:0};
  const id=d.slot,other=id==='a'?'b':'a',opp=d.settings.opponent==='rival'?other:d.settings.opponent;
  const run=i=>{
   if(i===d.count){evaluating=false;send('evaluation',{scores,slot:id,opponent:opp,mode:d.settings.mode,seed:d.seed,count:d.count,updates:fixed[id].updates});for(const q of queuedMatches.splice(0))learnMatch(q);return;}
   try{const side=i%2?1:-1,o=B.contest(game,fixed,{white:side===1?id:opp,black:side===1?opp:id,mode:d.settings.mode,random:A.rng((d.seed+Math.imul(i+1,0x9e3779b9))>>>0),openingRandom:A.rng((d.seed+Math.imul(Math.floor(i/2)+1,0x85ebca6b))>>>0)});const score=o.winner*side;if(score>0)scores.wins++;else if(score<0)scores.losses++;else scores.draws++;scores.plies+=o.plies;send('evaluation-progress',{done:i+1,count:d.count});setTimeout(()=>run(i+1),0);}
   catch(err){evaluating=false;send('error',{message:err.message});}
  };run(0);
 }
 }catch(err){running=false;evaluating=false;send('error',{message:err.message});}
};
