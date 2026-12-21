// Run: node gym/vale/atlas.test.js
const assert=require('node:assert/strict');
const Atlas=require('./atlas'),World=require('./world'),Vale=require('./engine'),Race=require('./race');
const plans=Atlas.layout(World.ROOMS),cells=plans.flatMap(r=>r.cells);
assert.equal(cells.length,Object.keys(World.ROOMS).length);
assert.equal(new Set(cells.map(c=>c.key)).size,cells.length);
for(const p of plans){
  assert.equal(new Set(p.cells.map(c=>c.col+','+c.row)).size,p.cells.length);
  for(const c of p.cells){assert.ok(c.col>=1&&c.col<=p.cols&&c.row>=1&&c.row<=p.rows);}
}
const over=plans.find(r=>r.area==='over'),dun=plans.find(r=>r.area==='dun');
assert.equal(over.cells.filter(c=>!c.inset).length,Object.keys(World.ROOMS).filter(k=>k.startsWith('over:')).length);
assert.equal(dun.cells.filter(c=>!c.inset).length,Object.keys(World.ROOMS).filter(k=>k.startsWith('dun:')).length);
assert.ok(over.cells.some(c=>c.key==='cave:0,0'&&c.inset));
assert.ok(dun.cells.some(c=>c.key==='arena:0,0'&&c.inset));
const room=(r,k)=>r.cells.find(c=>c.key===k);
assert.equal(room(over,'over:2,-2').row+1,room(over,'over:2,-1').row);
assert.equal(room(dun,'dun:0,-1').col+1,room(dun,'dun:1,-1').col);
const links=Atlas.portals(World.ROOMS);
assert.equal(links.length,3);
for(const p of links){assert.equal(p.ends.length,2);for(const e of p.ends)assert.ok(World.ROOMS[e.room].warps[e.x+','+e.y]);}
const g=Vale.create();
for(const key of Object.keys(World.ROOMS)){
  g.load({flags:{},checkpoint:{room:key,x:7,y:5}});
  const pos=Atlas.position(g);
  assert.equal(pos.room,key);assert.equal(pos.x,50);assert.ok(Math.abs(pos.y-55)<1e-9);
}
const race=Race.create({human:true});race.lanes[1].game.load({flags:{},checkpoint:{room:'dun:0,-3',x:7,y:5}});
assert.equal(Atlas.position(race.lanes[0].game).room,'over:0,0');
assert.equal(Atlas.position(race.lanes[1].game).room,'dun:0,-3');
// A newly added room that occupies an inset coordinate must not hide that side area.
const expanded={...World.ROOMS,'over:2,1':World.ROOMS['over:1,0']};
const newCells=Atlas.layout(expanded).flatMap(r=>r.cells);
assert.equal(newCells.length,Object.keys(expanded).length);
assert.ok(newCells.some(c=>c.key==='cave:0,0'));
console.log('PASS complete map, unique coordinates, spatial adjacency, bidirectional portals, position in every room, race positions, and future expansion');
