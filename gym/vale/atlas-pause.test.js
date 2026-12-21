// Run: node gym/vale/atlas-pause.test.js
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const Cast=require('./cast');
const V=require('./engine'),World=require('./world'),Agent=require('./agent'),Quest=require('./questagent'),Race=require('./race');
let time=0;const elements=new Map(),events={};
const el=id=>{
 if(elements.has(id))return elements.get(id);
 const classes=new Set(),handlers={};
 const e={id,value:id==='race-agent-1'?'survival':'balanced',style:{},classList:{toggle(c,on){if(on)classes.add(c);else classes.delete(c);},remove(c){classes.delete(c);},add(c){classes.add(c);}},dataset:{},hidden:false,
 addEventListener(k,fn){handlers[k]=fn;},dispatch(k,ev={}){handlers[k]?.(ev);},setAttribute(){},focus(){},getContext(){return{};},querySelectorAll(){return[];}};
 elements.set(id,e);return e;
};
const document={getElementById:el,documentElement:{dataset:{}},querySelectorAll(){return[];},createElement(tag){return el('mock'+tag+Math.random());},activeElement:{tagName:'BODY'}};
const atlas={open:false,show(){this.open=true;},close(){this.open=false;el('world-atlas').dispatch('close');}};
const creator={open:false,show(){this.open=true;},close(){this.open=false;el('cast-dialog').dispatch('close');}};
const sandbox={ValeCast:Cast,ValeCreator:{create:()=>creator},Vale:V,ValeWorld:World,ValeArt:{},ValeAgent:Agent,ValeQuestAgent:Quest,ValeRace:Race,ValeAtlas:{create:()=>atlas},document,console,
 ArenaFX:{create:()=>({clear(){}})},GBBox:{create:()=>({show(){}})},performance:{now:()=>time},localStorage:{getItem:k=>k==='ember-vale-cast-v1'?JSON.stringify(Cast.normalise()):null,setItem(){}},
 addEventListener(k,fn){events[k]=fn;},requestAnimationFrame(){},confirm(){return true;}};
vm.createContext(sandbox);
let source=fs.readFileSync(require('node:path').join(__dirname,'app.js'),'utf8');
// Replace only visual rendering functions. Exercise the real app's start, input,
// atlas event handlers, game/race state and fixed-timestep simulation loop.
source=source.replace("  start('quest');\n  if(!hasCast||needsName)openCreator(false,true);\n  requestAnimationFrame(loop);",`  render=()=>{};renderShop=()=>{};renderItemMenu=()=>{};agentPanel=()=>{};renderRace=()=>{};handle=()=>{};
  start('quest');globalThis.testHooks={loop,start,openAtlas,openCreator,applyCast,get game(){return g},get race(){return race},runRace(){raceRunning=true}};`);
vm.runInContext(source,sandbox);const h=sandbox.testHooks;
function ticks(n){for(let i=0;i<n;i++){time+=1000/60;h.loop(time);}}
ticks(10);let before=h.game.state.time;assert.ok(before>0);h.openCreator();ticks(120);assert.equal(h.game.state.time,before);creator.close();
el('see-map').dispatch('click');assert.ok(atlas.open);ticks(300);assert.equal(h.game.state.time,before);
el('atlas-close').dispatch('click');ticks(10);assert.ok(h.game.state.time>before);
h.start('journey');ticks(20);before=h.game.state.time;h.openAtlas();ticks(120);assert.equal(h.game.state.time,before);atlas.close();
for(const mode of ['race-human','race-agents','brawl-human','brawl-agents-aggressive']){
 h.start(mode);h.runRace();ticks(10);const t=h.race.ticks,playerTimes=h.race.lanes.map(l=>l.game.state.time);h.openAtlas();ticks(300);
 assert.equal(h.race.ticks,t);assert.deepEqual(h.race.lanes.map(l=>l.game.state.time),playerTimes);
 atlas.close();ticks(10);assert.ok(h.race.ticks>t);
}
console.log('PASS actual app fixed-step loop: quest, journey, both race and both brawl modes fully pause and resume without accumulating elapsed time');

