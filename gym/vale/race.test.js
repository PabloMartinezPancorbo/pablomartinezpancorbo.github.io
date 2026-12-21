// Run with: node --test gym/vale/race.test.js
const test=require('node:test'),assert=require('node:assert/strict'),Race=require('./race.js');
const run=(profiles,seed,camera)=>{const r=Race.create({profiles,seed});for(let i=0;i<36000&&!r.complete;i++)r.step({},camera(i));return r;};
test('both worlds advance independently while watching either one; human menus cost race time',()=>{
  const r=Race.create({human:true,seed:7}),a=r.lanes[0].game,b=r.lanes[1].game;
  assert.notEqual(a.state.player,b.state.player);assert.notEqual(a.state.flags,b.state.flags);assert.notEqual(a.state.ents,b.state.ents);
  for(let i=0;i<60;i++)r.step({dx:1},i%2);
  assert.equal(r.ticks,60);assert.equal(a.state.time,60);assert.equal(b.state.time,60);
  a.state.player.rupees=99;assert.notEqual(b.state.player.rupees,99);
  r.step({next:true},0);const t=a.state.time;
  for(let i=0;i<120;i++)r.step({},1);
  assert(a.state.itemMenu);assert.equal(a.state.time,t);assert.equal(b.state.time,181);assert.equal(r.ticks,181);
  assert.equal(a.events.length+b.events.length,0);
});
test('first finishing lane stops, second lane continues',()=>{
  const r=Race.create({human:true,seed:7});
  r.lanes[0].game.state.won=true;r.step({},1);assert.equal(r.winner,0);
  assert.equal(r.lanes[0].finish,1);for(let i=0;i<10;i++)r.step({},0);
  assert.equal(r.lanes[0].finish,1);assert.equal(r.lanes[1].game.state.time,11);
});
test('identical deterministic policies tie exactly even while switching camera',()=>{
  const r=run(['balanced','balanced'],7,i=>i%2);
  assert(r.complete);assert(r.tie);assert.equal(r.lanes[0].finish,r.lanes[1].finish);
});
test('camera choice has no impact on race outcomes',()=>{
  const a=run(['balanced','survival'],7,()=>0),b=run(['balanced','survival'],7,i=>i%2);
  assert(a.complete&&b.complete);assert.equal(a.winner,b.winner);assert.deepEqual(a.lanes.map(l=>l.finish),b.lanes.map(l=>l.finish));
});
test('all six different-policy races finish across three seeds',()=>{
  for(const seed of [1,7,42])for(const profiles of [['balanced','survival'],['treasure','balanced']]){
    const r=run(profiles,seed,i=>i%2);
    assert(r.complete);assert(r.lanes.every(l=>l.finish!==null));assert(r.winner!==null||r.tie);
  }
});
