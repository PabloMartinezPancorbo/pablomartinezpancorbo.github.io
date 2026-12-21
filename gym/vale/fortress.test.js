const assert = require('node:assert/strict');
// Run locally: node gym/vale/fortress.test.js
const V = require('./engine'), Q = require('./questagent');
const room='over:2,-2', empty = {dx:0,dy:0,attack:false,shield:false,use:false,next:false};
function step(g, i={},n=1){while(n--){g.input={...empty,...i};g.step();}}
function stand(g,x,y,face='up'){Object.assign(g.state.player,{x:x*16+3,y:y*16+3,face,kx:0,ky:0,lastTile:null});}
function setup(flags={}){const g=V.create({seed:34});g.load({flags,checkpoint:{room,x:7,y:3},player:{items:{sword:true,shield:true,bow:true,axeUnlocked:true},arrows:15,sel:'bow'}});g.state.ents=g.state.ents.filter(e=>!e.enemy);stand(g,7,3);return g;}
function clear(g){while(g.state.msg){step(g);step(g,{attack:true});}step(g);}
let g=setup(); assert.equal(g.tile(7,2),'G'); step(g,{dy:-1},30);assert.equal(g.state.room,room);assert.equal(g.tile(7,2),'G');
stand(g,7,3);step(g,{attack:true});assert.match(g.state.msg.lines[0],/locked/);clear(g);
stand(g,8,4);step(g,{use:true},15);assert.equal(g.state.flags.gate,true);assert.equal(g.tile(7,2),'G');assert.equal(g.stage(),'eye');clear(g);
stand(g,7,3);step(g,{dy:-1},30);assert.equal(g.state.room,room);assert.equal(g.tile(7,2),'G');
stand(g,7,3);step(g,{attack:true});assert.equal(g.gateProgress(),0);step(g,{dy:-1},21);assert.equal(g.tile(7,2),'G');assert.equal(g.state.room,room);assert.ok(g.gateProgress()>=0.49&&g.gateProgress()<=0.51);
step(g,{dy:-1},40);assert.equal(g.state.room,'dun:0,0');assert.equal(g.stage(),'hall');assert.equal(g.gateProgress(),1);
console.log('PASS manual lock, arrow, blocked entry, interaction, animation, real entrance');
g=setup({gate:true,gateOpened:false});step(g,{attack:true});step(g,{},10);let saved=g.save();let restored=setup();restored.load(saved);assert.equal(restored.tile(7,2),'G');assert.equal(restored.gateProgress(),0);assert.equal(restored.state.flags.gate,true);assert.equal(setup({gate:true}).tile(7,2),'g');
console.log('PASS interrupted animation and legacy save migration');
for(const profile of ['balanced','survival','treasure']){
 const agent=Q.create(profile,{race:true});g=setup();stand(g,8,5,'down');
 let unlocked=0,opened=0,entered=0;
 for(let i=1;i<=1200;i++){
  g.input=agent.act(g);g.step();
  if(g.state.flags.gate&&!unlocked)unlocked=i;
  if(g.state.flags.gateOpened&&!opened)opened=i;
  if(g.state.room==='dun:0,0'){entered=i;break;}
 }
 assert.ok(unlocked&&opened>unlocked&&entered>=opened,JSON.stringify({profile,unlocked,opened,entered,thought:agent.thought,player:g.state.player}));
 console.log('PASS agent',profile,{unlocked,opened,entered});
}
const shared={rooms:new Map(),flags:{gate:true,gateOpened:false},opened:{},claimed:{},players:[]};
const one=V.create({shared,playerId:0}),two=V.create({shared,playerId:1});
// Shared games both see the same flag and logical collision anywhere in the map.
assert.equal(one.tileIn(room,7,2),'G');assert.equal(two.tileIn(room,7,2),'G');shared.flags.gateOpeningAt=0;
for(let i=0;i<42;i++){one.stepPlayer();two.stepPlayer();}
assert.equal(one.tileIn(room,7,2),'g');assert.equal(two.tileIn(room,7,2),'g');
console.log('PASS shared gate state');
