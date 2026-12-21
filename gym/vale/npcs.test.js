// Run with node gym/vale/npcs.test.js (no external dependencies).
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),W=require('./world'),V=require('./engine'),C=require('./cast');
const sb={ValeCast:C,Pix:{},console};vm.createContext(sb);vm.runInContext(fs.readFileSync(__dirname+'/chars.js','utf8'),sb);
const all=Object.entries(W.ROOMS).flatMap(([room,def])=>def.spawns.filter(e=>e.k==='npc').map(e=>({...e,room})));
assert.equal(all.length,18);
assert.equal(new Set(all.map(e=>e.who)).size,all.length);
assert.equal(new Set(all.map(e=>e.name)).size,all.length);
const looks=all.map(e=>{const l=sb.ValeChars.LOOKS[e.who];assert.ok(l,e.who);return l;});
assert.equal(new Set(looks.map(l=>JSON.stringify(l))).size,all.length);
for(const tone of ['fair','tan','brown','deep','yellow','blue','green'])assert.ok(looks.some(l=>JSON.stringify(l.skin)===JSON.stringify(C.SKINS[tone].colors)),tone);
const step=[[1,0,'left'],[-1,0,'right'],[0,1,'up'],[0,-1,'down']];
const town=['over:0,0','over:-1,0','over:0,1','over:-1,1'];
for(const room of town.concat('dun:0,0','over:-2,0')){
  const def=W.ROOMS[room],g=V.create(),solid=new Set(def.spawns.filter(e=>['npc','chest','sign','heir'].includes(e.k)).map(e=>e.x+','+e.y));
  const open=(x,y)=>x>=0&&x<15&&y>=0&&y<10&&!g.WALK_SOLID.includes(def.rows[y][x])&&!solid.has(x+','+y);
  const starts=[];for(let y=0;y<10;y++)for(let x=0;x<15;x++)if(open(x,y)&&(x===0||x===14||y===0||y===9))starts.push([x,y]);
  if(!starts.length)starts.push([7,5]);
  const queue=[starts[0]],seen=new Set([starts[0].join(',')]);
  for(let i=0;i<queue.length;i++)for(const [dx,dy] of step){const x=queue[i][0]+dx,y=queue[i][1]+dy,key=x+','+y;if(open(x,y)&&!seen.has(key)){queue.push([x,y]);seen.add(key);}}
  for(const [x,y] of starts)assert.ok(seen.has(x+','+y),room+' passage '+x+','+y);
  const residents=all.filter(e=>e.room===room);
  for(const e of residents){
    assert.ok(!g.WALK_SOLID.includes(def.rows[e.y][e.x]),e.name+' on solid terrain');
    const adj=step.find(([dx,dy])=>seen.has((e.x+dx)+','+(e.y+dy)));
    assert.ok(adj,e.name+' inaccessible');
    const [dx,dy,face]=adj;const game=V.create();
    game.load({checkpoint:{room,x:e.x+dx,y:e.y+dy},flags:{}});
    game.state.ents=game.state.ents.filter(n=>!['slime','bat','knight','archer'].includes(n.k));
    Object.assign(game.state.player,{x:(e.x+dx)*16+3,y:(e.y+dy)*16+3,face});
    game.input.attack=true;game.step();
    if(e.shop){assert.equal(game.state.shop.name,e.shop);assert.ok(game.state.shop.note.includes(e.name));assert.ok(game.shopOffers().length>0);}
    else {assert.ok(game.state.msg?.lines?.[0]?.includes(e.name),e.name+' dialogue');}
  }
}
assert.equal(all.filter(e=>town.includes(e.room)).length,12);
assert.equal(all.filter(e=>town.includes(e.room)&&e.shop).length,1);
console.log('PASS 18 individual NPC profiles, four human and three fantasy tones, all room passages connected, every NPC accessible with dialogue or shop, no duplicate town shop');
