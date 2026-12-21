// node gym/vale/frost-coast.test.js
const assert=require('node:assert/strict'),V=require('./engine'),W=require('./world'),A=require('./agent'),Q=require('./questagent');
const step=(g,input={},n=1)=>{while(n--){g.input=input;g.step();}};
const harbour='over:-2,0',reef='over:-2,1',archive='over:-1,0';
assert.ok(W.ROOMS[harbour]&&W.ROOMS[reef]);
for(const y of [4,5,6]){assert.ok(!V.create().WALK_SOLID.includes(W.ROOMS[archive].rows[y][0]));assert.ok(!V.create().WALK_SOLID.includes(W.ROOMS[harbour].rows[y][14]));}
for(const x of [6,7,8]){assert.equal(W.ROOMS[harbour].rows[9][x],'j');assert.equal(W.ROOMS[reef].rows[0][x],'j');}
const g=V.create({seed:1});
g.load({checkpoint:{room:harbour,x:6,y:4},player:{items:{sword:true,shield:true}}});
const p=g.state.player;p.face='up';step(g,{attack:true});assert.ok(p.items.tideQuest&&!p.items.frostWand);assert.match(g.state.msg.lines[0],/tide pearl/);
// The guarded chest does not exist until the reef has been cleared.
g.load({checkpoint:{room:reef,x:7,y:7},player:{items:{...p.items}},flags:{}});g.state.msg=null;
assert.ok(!g.state.ents.some(e=>e.k==='chest'));
g.state.ents=g.state.ents.filter(e=>!e.enemy);step(g);assert.ok(g.state.flags['clear:'+reef]);assert.ok(g.state.ents.some(e=>e.k==='chest'&&e.item==='tidePearl'));
Object.assign(p,{x:7*16+3,y:7*16+3,face:'down'});step(g,{attack:true});assert.equal(p.items.tidePearl,true);assert.equal(g.state.chests['tide-pearl'],true);
const saved=g.save();g.load({...saved,checkpoint:{room:harbour,x:6,y:4}});g.state.msg=null;Object.assign(p,{face:'up'});step(g);step(g,{attack:true});assert.ok(p.items.frostWand&&!p.items.tidePearl);assert.equal(p.sel,'frostWand');assert.ok(g.ownedItems().includes('frostWand'));
const healed=V.create();healed.load(g.save());assert.ok(healed.state.player.items.frostWand);assert.equal(healed.state.player.sel,'frostWand');
// Cast against a real knight. While frozen it cannot move, animate, attack or knock back.
function target(kind='knight'){
 const game=V.create({seed:4,mode:'arena'});game.state.waveT=99999;
 const p=game.state.player;Object.assign(p,{x:60,y:75,face:'right',hp:6,maxHp:6,items:{sword:true,shield:true,frostWand:true,bow:true,bombs:true,axe:true,boomerang:true},sel:'frostWand',arrows:10,bombs:3,frostCool:0});
 const en=V.ENEMY[kind],e={k:kind,enemy:true,x:100,y:75,w:en.w,h:en.h,hp:en.hp,maxHp:en.hp,dmg:en.dmg,fly:!!en.fly,face:'left',st:kind==='warden'||kind==='riftmaw'?'wake':'patrol',t:0,kx:0,ky:0,ifr:0,stun:0,cd:0,vx:0,vy:0};game.state.ents=[e];return {game,p,e};
}
let {game,e,p:hero}=target();step(game,{use:true});for(let i=0;i<30&&!e.frozen;i++)step(game);
assert.equal(e.frozen,V.FROST_TICKS);assert.ok(hero.frostCool>0);
const before=[e.x,e.y,e.t];step(game,{},239);assert.equal(e.frozen,1);assert.deepEqual([e.x,e.y,e.t],before);
step(game);assert.equal(e.frozen,0);assert.deepEqual([e.x,e.y,e.t],before);step(game);assert.notEqual(e.t,before[2]);
// A rapid second use doesn't cast; cooldown does not prevent selecting other weapons.
({game,e,p:hero}=target());step(game,{use:true});step(game);step(game,{use:true});assert.equal(game.state.ents.filter(e=>e.k==='frostBolt').length,1);
for(const kind of ['warden','riftmaw']){
 ({game,e}=target(kind));step(game,{use:true});step(game,{},25);assert.ok(!e.frozen);assert.ok(game.events.some(x=>x.type==='frost-immune'));
}
// Each ordinary damaging weapon applies exactly half damage while frozen.
function attack(which,frozen=false,kind='knight',shield=false){
 const {game,e,p}=target(kind);if(frozen)e.frozen=240;if(shield)e.st='shield';
 // Expose the knight's back to avoid its own directional shield for the control.
 e.face='right';e.x=88;e.y=75;p.x=70;p.y=75;e.hp=20;e.maxHp=20;
 if(which==='sword'||which==='spin'){p.sword={st:which==='sword'?'swing':'spin',t:1,hit:new Set(),charge:36};}
 if(which==='arrow')game.state.ents.push({k:'arrow',mine:true,x:83,y:77,w:6,h:6,vx:3.4,vy:0,t:0});
 if(which==='axe')game.state.ents.push({k:'axeFlight',owner:0,x:82,y:77,w:8,h:8,vx:3.4,vy:0,rangeLeft:30,t:0});
 if(which==='bomb')game.state.ents.push({k:'bomb',x:88,y:75,w:10,h:10,fuse:1,t:0,owner:0});
 step(game);return 20-e.hp;
}
for(const weap of ['sword','spin','arrow','axe','bomb']){const normal=attack(weap),cold=attack(weap,true);assert.ok(normal>0,weap);assert.equal(cold,normal/2,weap);assert.equal(attack(weap,false,'riftmaw',true),0,weap+' shield');}
function bossRate(hp){
 const {game,e,p}=target('riftmaw');e.hp=hp;e.maxHp=24;e.st='stalk';e.x=45;e.y=35;p.x=175;p.y=120;const orig=[e.x,e.y];step(game);const move=Math.hypot(e.x-orig[0],e.y-orig[1]);const clock=e.t;
 e.st='inhale';e.t=0;e.aimX=1;e.aimY=0;let frames=0;while(e.st==='inhale'&&frames++<100)step(game);
 e.st='breath';e.t=0;step(game);const fire=game.state.ents.find(x=>x.k==='fireball');return {move,clock,frames,speed:Math.hypot(fire.vx,fire.vy),enraged:e.enraged};
}
const normal=bossRate(8),rage=bossRate(7);assert.equal(normal.enraged,false);assert.equal(rage.enraged,true);assert.ok(Math.abs(rage.move/normal.move-1.5)<1e-9);assert.equal(rage.clock/normal.clock,1.5);assert.equal(normal.frames/rage.frames,1.5);assert.ok(Math.abs(rage.speed/normal.speed-1.5)<1e-9);
console.log('PASS coastal connection, shaman quest/reward, saved wand, 240-tick immobilisation, cooldown, immunity, exact half damage, invulnerable boss shield and 1.5× rage speed');
// The survival journey policy discovers and finishes the optional quest using
// ordinary movement, combat, dialogue and chest interactions.
for(const seed of [1,5,42]){
 const g=V.create({seed}),a=Q.create('survival'),p=g.state.player;
 g.load({checkpoint:{room:'over:0,0',x:7,y:5},player:{items:{sword:true,shield:true,bow:true},arrows:15,sel:'bow'}});
 for(let i=0;i<12000&&!p.items.frostWand;i++){g.input=a.act(g);g.step();g.events.length=0;}
 assert.ok(p.items.frostWand&&g.state.chests['tide-pearl'],JSON.stringify({seed,room:g.state.room,thought:a.thought}));
}
// A policy with the wand uses it against a live threat, not a frost-immune boss.
({game,e,p:hero}=target());const fighter=A.create('balanced');
for(let i=0;i<150&&!e.frozen;i++){game.input=fighter.act(game);game.step();}
assert.ok(e.frozen>0);
console.log('PASS three complete coastal agent quests and autonomous frost casting');
