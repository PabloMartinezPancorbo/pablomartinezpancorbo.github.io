// Run with node --test gym/vale/brawl.test.js
const test=require('node:test'),assert=require('node:assert/strict'),Race=require('./race');
const setup=()=>{const r=Race.create({human:true,brawl:true,seed:7});r.lanes[1].agent.act=()=>({});return r;};
test('same room means one shared world, distinct players, and a single entity update',()=>{
 const r=setup(),[a,b]=r.lanes.map(l=>l.game);
 assert.equal(a.state.ents,b.state.ents);assert.equal(a.state.flags,b.state.flags);assert.equal(a.state.opened,b.state.opened);
 assert.notEqual(a.state.player,b.state.player);assert.notEqual(a.state.player.x,b.state.player.x);
 const drop={k:'pickup',item:'rupee',x:180,y:100,w:10,h:10,life:100,t:0};a.state.ents.push(drop);r.step({},1);
 assert.equal(drop.life,99);assert.equal(drop.t,1);
 const P=a.state.player;drop.x=P.x;drop.y=P.y;r.step({},0);
 assert.equal(P.rupees,1);assert.equal(b.state.player.rupees,0);assert(!b.state.ents.includes(drop));
});
test('push another competitor without damage; swords, arrows, bombs and boomerangs cannot harm them',()=>{
 const r=setup(),[a,b]=r.lanes.map(l=>l.game),P=a.state.player,Q=b.state.player;
 P.x=105;P.y=83;Q.x=115;Q.y=83;const hp=Q.hp;for(let i=0;i<8;i++)r.step({dx:1},0);assert(Q.x>115);assert.equal(Q.hp,hp);
 P.x=100;P.y=83;P.face='right';Q.x=112;Q.y=83;
 for(let i=0;i<20;i++)r.step({attack:i===0},0);assert.equal(Q.hp,hp);
 P.items.bow=true;P.sel='bow';P.arrows=5;P.face='right';for(let i=0;i<20;i++)r.step({use:i===0},0);assert.equal(Q.hp,hp);
 P.items.boomerang=true;P.sel='boomerang';for(let i=0;i<55;i++)r.step({use:i===0},0);assert.equal(Q.hp,hp);
 P.items.bombs=true;P.sel='bombs';P.bombs=2;P.face='right';for(let i=0;i<110;i++)r.step({use:i===0},0);assert.equal(Q.hp,hp);
});
test('equipment chest is one shared object but each competitor can claim once',()=>{
 const r=setup(),[a,b]=r.lanes.map(l=>l.game),P=a.state.player,Q=b.state.player;
 const chest={k:'chest',id:'test-bow',item:'bow',x:6*16,y:5*16,w:16,h:16,block:true,open:false};a.state.ents.push(chest);
 P.x=5*16+3;P.y=5*16+3;P.face='right';Q.x=7*16+3;Q.y=5*16+3;Q.face='left';
 r.step({attack:true},0);assert(P.items.bow);assert(chest.open);assert(!Q.items.bow);
 r.lanes[1].agent.act=()=>({attack:true});r.step({},1);assert(Q.items.bow);assert.equal(P.arrows,15);assert.equal(Q.arrows,15);
});
test('rooms separate and reunite without duplicating pickups; off-room bomb cannot harm rival',()=>{
 const r=setup(),[a,b]=r.lanes.map(l=>l.game),P=a.state.player,Q=b.state.player;
 const start=a.state.ents;const bomb={k:'bomb',owner:0,x:Q.x,y:Q.y,w:10,h:10,fuse:2,t:0};start.push(bomb);
 P.x=240;P.y=4*16+3;r.step({dx:1},0);assert.notEqual(a.state.room,b.state.room);assert.notEqual(a.state.ents,b.state.ents);
 const hp=Q.hp;r.step({},1);assert.equal(Q.hp,hp);
 P.x=-6;P.y=4*16+3;r.step({dx:-1},1);assert.equal(a.state.room,b.state.room);assert.equal(a.state.ents,start);assert.equal(b.state.ents,start);
});
test('camera switches cannot alter shared brawl outcome; both finish',()=>{
 const run=cam=>{const r=Race.create({brawl:true,profiles:['balanced','survival'],seed:7});for(let i=0;i<36000&&!r.complete;i++)r.step({},cam(i));assert(r.complete);return r.lanes.map(l=>l.finish);};
 assert.deepEqual(run(()=>0),run(i=>i%2));
});
test('six full shared-world matchups finish',()=>{
 for(const seed of [1,7,42])for(const profiles of [['balanced','survival'],['treasure','balanced']]){
   const r=Race.create({brawl:true,profiles,seed});for(let i=0;i<36000&&!r.complete;i++)r.step({},i%2);assert(r.complete,seed+' '+profiles);assert(r.lanes.every(l=>l.finish!==null));
 }
});
