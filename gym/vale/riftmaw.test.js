// Run: node gym/vale/riftmaw.test.js
const assert=require('node:assert/strict'),V=require('./engine'),W=require('./world'),C=require('./cast'),A=require('./agent'),Q=require('./questagent'),R=require('./race');
const profiles=['balanced','survival','treasure'];
const questFlags={gate:true,gateOpened:true,bossDead:true,crystal:true};
const items={sword:true,shield:true,bow:true,bombs:true,boomerang:true};
const step=(g,inp={})=>{g.input=inp;g.step();};
assert.equal(W.WAVES.length,5);
assert.equal(W.WAVES.slice(0,4).flat().filter(e=>e.k==='riftmaw').length,0);
assert.equal(W.WAVES[4].filter(e=>e.k==='riftmaw').length,1);
assert.ok(V.ENEMY.riftmaw.hp>V.ENEMY.warden.hp);
assert.equal(new Set(Object.keys(C.WARDENS).map(C.riftmawName)).size,4);
const setup=(mode='arena',x=7,y=5,cast={warden:'jade'})=>{
 const g=V.create({mode,seed:5,cast});
 if(mode==='quest')g.load({checkpoint:{room:'arena:0,0',x,y},flags:{...questFlags},player:{items:{...items},hp:6,maxHp:6,arrows:0,bombs:0,sel:'bow'}});
 Object.assign(g.state.player,{x:x*16+3,y:y*16+3,hp:6,maxHp:6,arrows:0,bombs:0,swordLevel:1});
 g.state.wave=4;g.state.waveT=0;step(g);return g;
};
let game=setup('quest'),boss=game.state.ents.find(e=>e.k==='riftmaw');assert.ok(boss);assert.equal(game.state.wave,5);assert.equal(game.state.flags.trial,undefined);assert.equal(game.state.won,false);assert.equal(game.riftmawName(),'Jade Riftmaw');assert.match(game.objective(),/Jade Riftmaw/);assert.match(R.milestone(game),/5\/5/);
// Telegraph and actual projectile spawn. Aim is fixed during the warning.
boss.st='stalk';boss.t=60;step(game);assert.equal(boss.st,'inhale');const aim=[boss.aimX,boss.aimY];
game.state.player.x+=22;for(let i=0;i<43;i++)step(game);assert.deepEqual([boss.aimX,boss.aimY],aim);assert.equal(boss.st,'breath');assert.ok(game.state.ents.some(e=>e.k==='fireball'));
boss.hp=12;boss.st='breath';boss.t=0;game.state.ents=game.state.ents.filter(e=>e.k!=='fireball');step(game);assert.equal(game.state.ents.filter(e=>e.k==='fireball').length,5);
// Check independent shield, damage and spin interactions with the same fire entity.
function projectile(shield,spin){
 const g=setup();const p=g.state.player;
 Object.assign(p,{x:115,y:75,face:'up',ifr:0});g.state.ents=g.state.ents.filter(e=>e.k==='riftmaw');
 if(spin)p.sword={st:'spin',t:1,charge:36,hit:new Set()};
 g.state.ents.push({k:'fireball',x:115,y:62,w:10,h:10,vx:0,vy:2.25,t:0});
 for(let i=0;i<9;i++)step(g,{shield});
 assert.equal(g.state.ents.some(e=>e.k==='fireball'),false);
 return g;
}
let g=projectile(false,false);assert.equal(g.state.player.hp,4);
g=projectile(true,false);assert.equal(g.state.player.hp,6);assert.ok(g.state.stats.blocked);
g=projectile(false,true);assert.equal(g.state.player.hp,6);assert.ok(g.state.stats.deflected);
// Verify all arena rounds with real agent actions (no direct enemy manipulation).
let allRounds=0;
for(const profile of profiles)for(const seed of [1,5,42]){
 const g=V.create({mode:'arena',seed}),a=A.create(profile);let i=0,seenFinal=false;
 for(;i<18000&&!g.state.won&&!g.state.over;i++){step(g,a.act(g));if(g.state.ents.some(e=>e.k==='riftmaw'))seenFinal=true;if(g.state.wave<5)assert.equal(g.state.won,false);}
 assert.ok(seenFinal&&g.state.won&&g.state.flags.riftmawDead,JSON.stringify({profile,seed,wave:g.state.wave,why:a.thought.why}));allRounds++;
}
// A resource-depleted hero can defeat the boss from different spawn positions.
// The quest agent must then actually converse with the rescue target, not merely
// mark a win on combat completion.
let finalFights=0;
for(const mode of ['arena','quest'])for(const profile of profiles)for(const [x,y] of [[7,5],[3,2],[11,2],[3,6],[11,6],[7,7],[7,3]]){
 const g=setup(mode,x,y),a=mode==='quest'?Q.create(profile,{race:true}):A.create(profile);
 let i=0,cleared=false;
 for(;i<4800&&!g.state.won&&!g.state.over&&!g.state.player.deaths;i++){
  step(g,a.act(g));
  if(g.state.flags.riftmawDead)cleared=true;
  if(g.state.won)assert.ok(cleared);
 }
 assert.ok(g.state.won&&cleared&&!g.state.player.deaths,JSON.stringify({mode,profile,x,y,i,why:a.thought.why}));if(mode==='quest')assert.ok(g.state.flags.trial&&g.stage()==='lyra');
 finalFights++;
}
// A completed pre-update save remains complete; fresh games get the new boss.
g=V.create();g.load({flags:{...questFlags,trial:true},checkpoint:{room:'arena:0,0',x:7,y:6},player:{items:{...items}}});assert.equal(g.state.wave,5);assert.ok(g.state.ents.some(e=>e.k==='heir'));assert.ok(!g.state.ents.some(e=>e.k==='riftmaw'));
// Shared brawls create one final boss per room, both clients observe the same
// wave and palette. Defeating it unlocks rescue for both.
const race=R.create({brawl:true,cast:{warden:'void'}}),shared=race.shared;
Object.assign(shared.flags,questFlags);
for(const [i,l] of race.lanes.entries())l.game.load({flags:shared.flags,opened:shared.opened,checkpoint:{room:'arena:0,0',x:7+i,y:5},player:{items:{...items},maxHp:12,hp:12}});
race.lanes[0].game.state.wave=4;race.lanes[0].game.state.waveT=0;
race.step();const first=race.lanes[0].game,second=race.lanes[1].game;
assert.equal(first.state.ents,second.state.ents);assert.equal(first.state.ents.filter(e=>e.k==='riftmaw').length,1);assert.equal(second.state.wave,5);assert.equal(second.riftmawName(),'Void Riftmaw');
const b=first.state.ents.find(e=>e.k==='riftmaw');b.hp=1;b.st='recover';b.t=30;
for(let i=0;i<1500&&!shared.flags.trial;i++)race.step();
assert.ok(shared.flags.riftmawDead&&shared.flags.trial);assert.equal(first.state.ents.filter(e=>e.k==='heir').length,1);
console.log('PASS final boss gating, fire attacks, shield/spin, second phase, '+allRounds+' complete arena runs, '+finalFights+' isolated final fights incl rescue, legacy save and shared brawl');
