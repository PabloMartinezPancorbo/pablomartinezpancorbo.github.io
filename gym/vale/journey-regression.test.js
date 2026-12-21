// Run with node gym/vale/journey-regression.test.js.
// Reproduces the observed unlocked-gate / Deep Whisperwood backtracking loop,
// with the same sword upgrade, bow ammunition, rupees and health.
const assert=require('node:assert/strict'),V=require('./engine'),Q=require('./questagent'),W=require('./world');
const fort='over:2,-2',deep='over:1,-2';
const village=W.ROOMS['over:0,0'],shop=village.spawns.find(e=>e.shop),mage=village.spawns.find(e=>e.who==='elder');
assert.deepEqual([shop.x,shop.y],[12,3]);assert.deepEqual([mage.x,mage.y],[4,6]);
assert.equal(village.rows[2].slice(7,10),'hhh'); // blue house shifted left, not removed
assert.equal(village.rows[2].slice(2,5),'hhh');
assert.ok(W.MERCHANTS.some(m=>m.room==='over:0,0'&&m.x===shop.x&&m.y===shop.y));
// Exercise all six entry positions with both health levels, real respawning
// enemies, loot, purchasing and collision. No enemy removal or teleport.
let maxTransitions=0;
for(const [room,x,y] of [[fort,0,5],[fort,1,4],[fort,6,9],[fort,8,3],[deep,14,5],[fort,12,5]])for(const hp of [3,5]){
 const g=V.create({seed:1});
 g.load({flags:{gate:true,gateOpened:false,'clear:over:-1,2':true},checkpoint:{room,x,y},
   player:{items:{sword:true,shield:true,bow:true,axeUnlocked:true,axe:false},arrows:14,sel:'bow',swordLevel:2,rupees:33}});
 g.state.player.hp=hp;
 const a=Q.create('balanced');let last=g.state.room,transitions=0,entered=false;
 for(let t=0;t<12000;t++){
   g.input=a.act(g);g.step();g.events.length=0;
   if(g.state.room!==last){transitions++;last=g.state.room;}
   if(g.state.room==='dun:0,0'){entered=true;break;}
 }
 maxTransitions=Math.max(maxTransitions,transitions);
 assert.ok(entered&&g.state.flags.gateOpened&&transitions<=12,JSON.stringify({room,x,y,hp,transitions,thought:a.thought,health:g.state.player.hp}));
}
console.log('PASS all 12 live-enemy gate regressions; maximum room transitions:',maxTransitions);
// Full adventure: exact seed previously stuck at the gate for >45,000 steps.
const g=V.create({seed:1}),a=Q.create('balanced');
let t=0;for(;t<45000&&!g.state.won;t++){g.input=a.act(g);g.step();g.events.length=0;}
assert.ok(g.state.won&&g.state.flags.gateOpened&&g.state.flags.trial&&g.state.player.items.axeUnlocked,JSON.stringify({t,stage:g.stage(),thought:a.thought}));
console.log('PASS full journey including the knight reward, fortress gate and final boss:',t,'steps,',g.state.player.deaths,'deaths');
