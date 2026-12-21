// Offline data collection and held-out benchmarking. Run from gym/chase.
// node train-advanced.js collect; python train-advanced.py bc;
// node train-advanced.js dagger; python train-advanced.py dagger; node train-advanced.js evaluate
const fs=require('node:fs'),C=require('./chase'),A=require('./advanced'),NN=require('../nn.js');
const command=process.argv[2]||'collect';
const modelFile='advanced-network.json',datasetFile='advanced-samples.json';
const policy=net=>NN.MLP.fromJSON(net);
function collect(dagger=false){
 const data=dagger?JSON.parse(fs.readFileSync(datasetFile)):[],model=dagger?policy(JSON.parse(fs.readFileSync(modelFile)).bc):null;
 const before=data.length;let episodes=0;const rng=A.random(67231);
 for(let level=1;level<=5;level++)for(let seed=1;seed<=(dagger?4:9);seed++){
   const e=new C.ChaseEnv({level,lives:3,random:A.random((dagger?5000:1000)+level*100+seed)}),expert=A.create();
   while(!e.result){const x=expert.act(e);data.push([Array.from(x.features),x.action]);let action=x.action;
     if(model&&rng()<.72){const y=model.forward(x.features);action=A.argmax(Float32Array.from(y,(v,i)=>x.features[i*12]?-1000:v));}
     e.step(action);
   }episodes++;
 }
 fs.writeFileSync(datasetFile,JSON.stringify(data));console.log(command,episodes,'episodes',data.length-before,'labelled states');
}
function evaluate(){
 const result=JSON.parse(fs.readFileSync(modelFile)),baseline=NN.MLP.fromJSON(JSON.parse(fs.readFileSync('network.json')).net);
 const modes=['baseline','bc','dagger','guided'],out={};
 for(const mode of modes){
  out[mode]=[];
  for(let level=1;level<=5;level++){
   const net=mode==='baseline'?baseline:policy(mode==='bc'?result.bc:result.dagger);let won=0,food=0,steps=0,score=0,oneWon=0,oneFood=0;
   for(const lives of [1,3])for(let seed=20000;seed<20010;seed++){
    const e=new C.ChaseEnv({level,lives,sense:'routesMove',random:A.random(seed)}),a=mode==='baseline'?null:A.create(net,mode==='guided'?'guided':'neural');
    while(!e.result){const move=a?a.act(e).action:A.argmax(net.forward(e.features()));e.step(move);}
    if(lives===1){oneWon+=e.result==='cleared';oneFood+=e.progress();}else{won+=e.result==='cleared';food+=e.progress();steps+=e.steps;score+=e.score;}
   }
   out[mode].push({level,episodes:10,cleared:won,eaten:food/10,meanSteps:steps/10,meanScore:score/10,oneLifeCleared:oneWon,oneLifeEaten:oneFood/10});
   console.log(mode,level,won+'/10',food/10,'one life',oneWon+'/10');
  }
 }
 result.evaluation=out;result.protocol={seeds:[20000,20009],episodesPerLevel:10,limit:1500,lives:[1,3],note:'Greedy policies; same seeded environments. Guided combines neural logits with explicit route safety and short-horizon model-based planning.'};
 fs.writeFileSync(modelFile,JSON.stringify(result));
}
if(command==='collect')collect();else if(command==='dagger')collect(true);else if(command==='evaluate')evaluate();else throw Error('Unknown command');
