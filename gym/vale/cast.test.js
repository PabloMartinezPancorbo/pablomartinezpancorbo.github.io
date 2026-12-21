// Run with node gym/vale/cast.test.js
const assert=require('node:assert/strict'),Cast=require('./cast'),V=require('./engine'),R=require('./race'),W=require('./world');
const def=Cast.normalise();
assert.equal(Object.keys(Cast.SKINS).length,8);assert.equal(Object.keys(Cast.STYLES).length,8);
for(const role of Object.keys(Cast.ROLES)){
 const tones=new Set();
 for(const gender of Object.keys(Cast.GENDERS)){
  const p=Cast.rescuePreset(gender,role);tones.add(p.skin);
  const cast=Cast.normalise({hero:{gender,skin:'blue',hair:'pink',style:'tendrils'},rescue:p,warden:'frost'}),g=V.create({cast});
  assert.deepEqual(g.state.cast,cast);assert.equal(g.state.player.w,10);assert.equal(g.state.player.maxHp,6);
  const saved=g.save(),loaded=V.create();loaded.load(saved);assert.deepEqual(loaded.state.cast,cast);
  g.load({...saved,flags:{gate:true,gateOpened:true,bossDead:true,crystal:true,trial:true},player:{...saved.player,items:{...saved.player.items,bow:true,bombs:true,boomerang:true}},checkpoint:{room:'arena:0,0',x:7,y:6}});
  const target=Cast.target(cast),heir=g.state.ents.find(e=>e.k==='heir');assert.ok(heir&&heir.win);assert.equal(g.stage(),'lyra');assert.ok(g.objective().includes(target));
  Object.assign(g.state.player,{x:heir.x+3,y:heir.y+19,face:'up',lastTile:null});g.input.attack=true;g.step();assert.ok(g.state.won);assert.ok(g.state.msg.lines[0].includes(target));
  const race=R.create({cast});for(const lane of race.lanes)assert.deepEqual(lane.game.state.cast,cast);
 }
 assert.equal(tones.size,3);
}
const all=Array.from({length:250},()=>Cast.randomise());assert.equal(new Set(all.map(c=>c.hero.skin)).size,8);assert.equal(new Set(all.map(c=>c.rescue.role)).size,4);assert.equal(new Set(all.map(c=>c.warden)).size,4);
const g=V.create();assert.equal(g.rescueName(),'Princess Lyra');g.setCast({rescue:Cast.rescuePreset('male','sovereign')});assert.equal(g.rescueName(),'King Darius');
const archive=W.ROOMS['over:-1,0'];assert.equal(archive.spawns.filter(e=>e.shop).length,0);assert.ok(archive.spawns.some(e=>e.who==='smith'&&e.x===9&&e.y===5));assert.ok(g.WALK_SOLID.includes('H'));assert.equal(archive.rows[1][3],'H');
g.load({checkpoint:{room:'over:-1,0',x:7,y:4},player:{items:{sword:true,shield:true,ore:true}},flags:{}});Object.assign(g.state.player,{x:9*16+3,y:6*16+3,face:'up'});g.input.attack=true;g.step();assert.ok(g.state.player.items.oreDone);assert.equal(g.state.player.swordLevel,2);
console.log('PASS all 12 role/gender combinations, diverse presets, random cast, save/load, ending, race fairness, archive collision and Rowan quest');
