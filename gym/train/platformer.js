'use strict';
// Two-course curriculum. Never use held-out levels for replay or model selection.
const P = require('../platformer/game.js');
const TRAIN=[0,1], TEST=[2,3,4];
const starts=TRAIN.map(level=>{
  const g=new P.Game({level}), safe=[];
  for(let x=2;x<g.pole.x-4;x++){
    const y=g.groundBelow(x);
    if(y>=11&&g.solid(x,y+1)&&!g.solid(x,y)&&g.solid(x+1,y+1)&&!g.solid(x+1,y))safe.push(x);
  }
  return safe;
});
function resetAt(env,level,start=null){env.level=level;env.reset(start);}
module.exports={
  inputs:P.FEATURES,actions:P.ACTIONS,
  make:random=>new P.CoinEnv({random}),
  reset:(env,random,episode)=>{
    const level=TRAIN[(episode||0)%TRAIN.length],pool=starts[level];
    resetAt(env,level,random()<.5?pool[Math.floor(random()*pool.length)]:null);
  },
  validationReset:(env,random,episode)=>resetAt(env,TRAIN[episode%TRAIN.length]),
  heldoutLevels:TEST,
  heldoutReset:(env,level)=>resetAt(env,level),
  trainingLevels:TRAIN.map(x=>x+1),
  features:(env,out)=>env.features(out),
  score:env=>Math.min(1,env.distance/Math.max(1,env.game.pole.x-env.startX))+(env.result==='cleared'?.1:0),
  dqn:{hidden:[96,64],gamma:.97},
  logEvery:100,evalEvery:500,evalEpisodes:20
};
