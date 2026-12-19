'use strict';
const assert=require('node:assert/strict'),{Worker}=require('node:worker_threads'),R=require('./rules'),A=require('./agent'),Z=require('./alpha');
const wrapper=`
const {parentPort,workerData}=require('node:worker_threads'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ctx=vm.createContext({console,setTimeout,clearTimeout,postMessage:m=>parentPort.postMessage(m)});
ctx.importScripts=(...files)=>files.forEach(f=>vm.runInContext(fs.readFileSync(path.resolve(workerData,f.split('?')[0]),'utf8'),ctx,{filename:f}));
ctx.importScripts('alpha-worker.js');parentPort.on('message',d=>ctx.onmessage({data:d}));
`;
async function test(game){
 const w=new Worker(wrapper,{eval:true,workerData:__dirname}),queue=[],waiters=[];let latest;
 w.on('message',d=>{if(d.type==='state')latest=d;const i=waiters.findIndex(x=>x.pred(d));if(i>=0)waiters.splice(i,1)[0].resolve(d);else queue.push(d);});
 const wait=pred=>{const i=queue.findIndex(pred);if(i>=0)return Promise.resolve(queue.splice(i,1)[0]);return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Timeout '+game)),60000);waiters.push({pred,resolve:d=>{clearTimeout(timer);resolve(d);}});});};
 const send=d=>w.postMessage(d);
 try{
  send({type:'init',game,seed:11});const first=await wait(d=>d.type==='state'),champ=JSON.stringify(first.league.champion);
  send({type:'start',settings:{mode:'tactics',opponent:'self',simulations:8,autoGate:false}});
  await wait(d=>d.type==='state'&&d.league.challenger.games>=2);
  send({type:'pause'});await wait(d=>d.type==='idle');assert.equal(JSON.stringify(latest.league.champion),champ);assert(latest.league.challenger.updates>=4);
  const initialHuman=latest.league.challenger.humanGames,g=new R.Game(game),model=new Z.Model(A.rng(10)),d=Z.search(g,model,{simulations:8});
  send({type:'match',trace:[d.trace],winner:1,source:'human'});await wait(d=>d.type==='match-learned');assert.equal(latest.league.challenger.humanGames,initialHuman+1);assert.equal(JSON.stringify(latest.league.champion),champ);
  const frozen=JSON.stringify(latest.league);
  send({type:'benchmark',settings:{model:'challenger',opponent:'random',mode:'tactics',count:2,simulations:8,seed:7}});
  const b=await wait(d=>d.type==='benchmark-result');await wait(d=>d.type==='idle');assert.equal(b.result.wins+b.result.draws+b.result.losses,2);assert.equal(JSON.stringify(latest.league),frozen);
  send({type:'gate',settings:{mode:'tactics',count:2,simulations:8,seed:19}});const gate=await wait(d=>d.type==='gate-result');await wait(d=>d.type==='idle');
  assert.equal(gate.result.wins+gate.result.draws+gate.result.losses,2);assert(latest.league.results.length===1);assert.equal(latest.league.generation,gate.result.promoted?1:0);
  const stored=JSON.stringify(latest.league);send({type:'init',game,seed:13,saved:{league:latest.league,stats:latest.stats,lastGate:latest.lastGate}});
  const restored=await wait(d=>d.type==='state'&&d.league.results?.length===1);assert.equal(JSON.stringify(restored.league),stored);
  console.log(game,'worker self-play, human match updates, frozen benchmark, actual promotion tournament, persisted league passed');
 }finally{await w.terminate();}
}
(async()=>{for(const game of ['chess','checkers'])await test(game);})().catch(e=>{console.error(e);process.exitCode=1});
