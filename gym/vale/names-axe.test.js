// Run: node gym/vale/names-axe.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('./cast'),V=require('./engine'),R=require('./race'),W=require('./world');
assert.equal(C.HERO_NAMES.length,50);assert.equal(new Set(C.HERO_NAMES).size,50);
assert.equal(C.normalise().heroName,'Rivenor');
assert.deepEqual(C.HERO_NAMES.map((_,i)=>C.randomName('',()=>((i+.5)/50))),C.HERO_NAMES);
for(const name of C.HERO_NAMES)assert.notEqual(C.randomName(name,()=>0),name);
assert.equal(C.normalName('    '),'Rivenor');
assert.equal(C.normalName('   海竜 Éir  🐉 '),'海竜 Éir 🐉');
assert.equal(Array.from(C.normalName('🐉'.repeat(35))).length,32);
const unusual='<A&$&>{target} 海竜';
const cast=C.normalise({heroName:unusual});
const g=V.create({cast});const saved=g.save();const loaded=V.create();loaded.load(saved);
assert.equal(loaded.heroName(),unusual);
const race=R.create({cast});for(const lane of race.lanes)assert.equal(lane.game.heroName(),unusual);
const npc=g.state.ents.find(e=>e.who==='vaelric');assert.ok(npc);
Object.assign(g.state.player,{x:npc.x,y:npc.y+16,face:'up'});
g.input.attack=true;g.step();
assert.ok(g.state.msg.lines[0].startsWith('Vaelric: '+unusual+','));
g.setCast({...cast,heroName:'Caerith'});
assert.ok(g.state.msg.lines[0].startsWith('Vaelric: Caerith,'));
g.input.attack=false;g.step();
g.input.attack=true;g.step();
g.input.attack=false;g.step();
g.state.player.items.manuscript=true;g.input.attack=true;g.step();
assert.equal(g.state.player.items.bow,true);
assert.ok(g.state.msg.lines[0].includes('Vaelric: My family manuscript'));
assert.equal(W.ROOMS['over:0,0'].spawns.some(e=>e.who==='daniel'),false);
// Exercise real creator handlers with lightweight DOM and canvas doubles.
const elements=new Map(),handlers=new Map();
const element=id=>{
 if(!elements.has(id))elements.set(id,{value:'',textContent:'',style:{},dataset:{},append(){},focus(){},addEventListener(k,f){handlers.set(id+':'+k,f);},getContext(){return{clearRect(){},drawImage(){}}},width:96,height:128});
 return elements.get(id);
};
const fields=['hero.gender','hero.body','hero.skin','hero.style','hero.hair','rescue.role','rescue.gender','rescue.skin','rescue.style','rescue.hair','rescue.body','cast.warden'].map(key=>{const el=element(key);el.dataset.castField=key;return el;});
const dialog={open:false,querySelectorAll:()=>fields,querySelector:s=>element(s.slice(1)),close(){this.open=false},showModal(){this.open=true}};
const sb={ValeCast:C,ValeChars:{sprite:()=>({width:24,height:32})},ValeArt:{warden:()=>({width:64,height:64}),riftmaw:()=>({width:112,height:100})},document:{createElement:()=>({})}};
vm.createContext(sb);vm.runInContext(fs.readFileSync(require.resolve('./creator.js'),'utf8'),sb);
let applied=null;const creator=sb.ValeCreator.create(dialog,(c,fresh)=>applied={c,fresh});
creator.show({heroName:'Ashryn',hero:{skin:'green'}},false,true);assert.equal(element('cast-apply').textContent,'Start adventure');
assert.equal(element('hero-name').value,'Ashryn');
handlers.get('hero-random-name:click')();assert.ok(C.HERO_NAMES.includes(element('hero-name').value));assert.equal(element('hero.skin').value,'green');
assert.equal(element('riftmaw-title').textContent,'Ember Riftmaw');element('cast.warden').value='jade';handlers.get('cast.warden:change')();assert.equal(element('riftmaw-title').textContent,'Jade Riftmaw');
const first=element('hero-name').value;handlers.get('hero-random-name:click')();assert.notEqual(element('hero-name').value,first);
element('hero-name').value='蒼龍 Éir';handlers.get('hero-name:input')();assert.equal(element('hero-title').textContent,'蒼龍 Éir');
handlers.get('cast-apply:click')();assert.equal(applied.c.heroName,'蒼龍 Éir');assert.equal(applied.c.hero.skin,'green');assert.equal(dialog.open,false);
creator.show(applied.c);handlers.get('cast-random:click')();assert.ok(C.HERO_NAMES.includes(element('hero-name').value));handlers.get('cast-apply:click')();assert.ok(C.HERO_NAMES.includes(applied.c.heroName));
// Flight range includes the 10-pixel launch offset. Pick-up is exactly at the
// shortened endpoint, preserving retrieval and the existing throw speed.
const freshAxe=face=>{
 const game=V.create();
 game.load({checkpoint:{room:'over:-1,2',x:7,y:4},flags:{'clear:over:-1,2':true},player:{items:{sword:true,shield:true,axe:true,axeUnlocked:true},sel:'axe'}});
 game.state.ents=[];Object.assign(game.state.player,{x:115,y:75,face});
 return game;
};
const centre=e=>[e.x+e.w/2,e.y+e.h/2];
for(const face of ['left','right','up','down']){
 const game=freshAxe(face),p=game.state.player,[x,y]=centre(p),[dx,dy]=game.FACE[face];
 game.input.use=true;game.step();assert.equal(p.items.axe,false);game.input.use=false;
 for(let i=0;i<40;i++)game.step();
 const drop=game.state.ents.find(e=>e.k==='pickup'&&e.item==='axe');assert.ok(drop);
 const [xx,yy]=centre(drop),expected=(10+3.4*(dx?34:22))*2/3;
 assert.ok(Math.abs((xx-x)*dx+(yy-y)*dy-expected)<1e-7,face+' range '+[xx,yy]+' expected '+expected);
 assert.equal(game.axeRange(face),expected);
 Object.assign(p,{x:drop.x,y:drop.y});game.step();assert.equal(p.items.axe,true);
}
console.log('PASS 50 unique names, Unicode custom names, default migration, dialogue and NPC quest, creator input/random/apply, saving and races, exact two-thirds axe range in all four directions, axe retrieval');
