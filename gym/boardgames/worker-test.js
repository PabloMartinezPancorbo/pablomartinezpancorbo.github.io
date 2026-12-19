'use strict';
const assert=require('node:assert/strict'),{Worker}=require('node:worker_threads'),path=require('node:path');
const R=require('./rules'),A=require('./agent'),B=require('./arena');
const wrapper=`
const {parentPort,workerData}=require('node:worker_threads'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ctx=vm.createContext({console,setTimeout,clearTimeout,postMessage:m=>parentPort.postMessage(m)});
ctx.importScripts=(...files)=>files.forEach(f=>vm.runInContext(fs.readFileSync(path.resolve(workerData,f.split('?')[0]),'utf8'),ctx,{filename:f}));
ctx.importScripts('arena-worker.js');parentPort.on('message',d=>ctx.onmessage({data:d}));
`;
async function test(game){
 const w=new Worker(wrapper,{eval:true,workerData:__dirname}),queue=[],waiters=[];
 let last=null;
 w.on('message',d=>{if(d.type==='progress')last=d;const i=waiters.findIndex(x=>x.pred(d));if(i>=0){waiters.splice(i,1)[0].resolve(d);}else queue.push(d);});
 const wait=pred=>{const i=queue.findIndex(pred);if(i>=0)return Promise.resolve(queue.splice(i,1)[0]);return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Timeout '+game)),30000);waiters.push({pred,resolve:d=>{clearTimeout(timer);resolve(d);}});});};
 const send=d=>w.postMessage(d);
 try{
 send({type:'init',game,seed:1});await wait(d=>d.type==='progress');
 send({type:'start',settings:{slot:'a',mode:'endgame',opponent:'co'}});await wait(d=>d.type==='progress'&&d.coRound>=3);
 send({type:'pause'});await wait(d=>d.type==='paused');assert(last.models.a.games>0&&last.models.b.games>0);assert(last.models.a.updates>0&&last.models.b.updates>0);
 const before=JSON.stringify(last.models),bBefore=JSON.stringify(last.models.b),humanBefore=last.models.a.humanGames;
 const g=new R.Game(game),trace=[],r=A.rng(9);let i=0;while(!g.result&&i<8){i++;const m=A.choose(g.moves,r);if(g.s.turn===1)trace.push(B.traceMove(g,m,i));else g.step(m);}
 // Resignation is a valid completed result; only the neural participant learns.
 send({type:'match',traces:{a:trace,b:[]},winner:1,plies:i,source:'human'});await wait(d=>d.type==='match-learned');assert(last.models.a.humanGames===humanBefore+1);assert.equal(JSON.stringify(last.models.b),bBefore);
 const fixed=JSON.stringify(last.models);send({type:'evaluate',slot:'a',count:4,seed:27,settings:{mode:'endgame',opponent:'rival'}});const e=await wait(d=>d.type==='evaluation');assert.equal(e.scores.wins+e.scores.draws+e.scores.losses,4);assert.equal(JSON.stringify(last.models),fixed);
 send({type:'start',settings:{slot:'a',mode:'endgame',opponent:'league'}});const n=last.models.a.games;await wait(d=>d.type==='progress'&&d.models.a.games>n);send({type:'pause'});await wait(d=>d.type==='paused');assert.equal(JSON.stringify(last.models.b),bBefore);
 console.log(game,'worker: co-training, human game, frozen evaluation, solo league passed');
 }finally{await w.terminate();}
}
(async()=>{for(const g of ['chess','checkers'])await test(g);})().catch(e=>{console.error(e);process.exitCode=1});
