'use strict';
importScripts('../nn.js?v=1','rules.js?v=1','agent.js?v=1');
let agent,game,random,settings={},running=false,epoch=0,stats={wins:0,draws:0,losses:0,plies:0},history=[];
function send(type,extra={}){postMessage({type,...extra});}
function tally(s,o){if(o.score>0)s.wins++;else if(o.score<0)s.losses++;else s.draws++;s.plies+=o.plies;}
function report(){send('progress',{model:agent.snapshot(),stats,history:history.slice(-80),epsilon:agent.epsilon});}
function loop(token){
 if(!running||token!==epoch)return;
 try{
  const o=BoardAgent.episode(game,agent,{...settings,random,side:agent.games%2?1:-1,training:true});
  tally(stats,o);history.push(o.score);if(history.length>80)history.shift();
  report();setTimeout(()=>loop(token),0);
 }catch(err){running=false;send('error',{message:err.message});}
}
onmessage=({data:d})=>{
 try{
 if(d.type==='init'){running=false;epoch++;game=d.game;random=BoardAgent.rng(d.seed);agent=new BoardAgent.Agent(random);if(d.model)agent.restore(d.model);if(d.stats)stats=d.stats;if(d.history)history=d.history;report();}
 if(d.type==='start'){settings=d.settings;running=true;const token=++epoch;setTimeout(()=>loop(token),0);}
 if(d.type==='pause'){running=false;epoch++;report();send('paused');}
 if(d.type==='evaluate'){
  running=false;epoch++;const local=BoardAgent.rng(d.seed),scores={wins:0,draws:0,losses:0,plies:0};
  const run=i=>{
   if(i===d.count){send('evaluation',{scores,mode:d.settings.mode,opponent:d.settings.opponent,seed:d.seed,count:d.count});return;}
   try{const o=BoardAgent.episode(game,agent,{...d.settings,random:local,training:false,side:i%2?1:-1});tally(scores,o);send('evaluation-progress',{done:i+1,count:d.count});setTimeout(()=>run(i+1),0);}
   catch(err){send('error',{message:err.message});}
  };run(0);
 }
 }catch(err){running=false;send('error',{message:err.message});}
};
