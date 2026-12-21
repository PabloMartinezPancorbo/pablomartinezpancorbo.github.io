'use strict';
const assert=require('node:assert/strict'), C=require('./chase'), A=require('./advanced'), NN=require('../nn.js'), models=require('./advanced-network.json');
assert.equal(C.LEVELS.length,5);
assert.equal(new Set(C.LEVELS.map(l=>l.map.join(''))).size,5);
for(let n=1;n<=5;n++){
 const e=new C.ChaseEnv({level:n,lives:3,random:A.random(20000)});
 const start=e.hero.y*C.W+e.hero.x,dist=e.distances([start]);
 for(let i=0;i<e.food.length;i++)if(e.food[i])assert.ok(dist[i]>=0,'unreachable food '+n+':'+i);
 for(const model of [models.bc,models.dagger]){
  const agent=A.create(NN.MLP.fromJSON(model),'neural');
  for(let t=0;t<30&&!e.result;t++){
   const d=agent.act(e);assert.equal(d.features.length,54);
   assert.ok(e.links[e.hero.y*C.W+e.hero.x][d.action]>=0);
   e.step(d.action);
  }
 }
 const guided=A.create(NN.MLP.fromJSON(models.dagger));
 e.reset();
 for(let t=0;t<50&&!e.result;t++){const d=guided.act(e);assert.ok(Number.isInteger(d.action));e.step(d.action);}
 assert.equal(models.evaluation.guided[n-1].episodes,models.protocol.episodesPerLevel);
}
console.log('Five connected maps, both neural models, legal actions, guided policy and benchmark metadata passed.');
