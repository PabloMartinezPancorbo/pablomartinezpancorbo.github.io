// Complete Ember Vale atlas. Positions and terrain come directly from ValeWorld and
// the selected game's tileIn(), not a second hard-coded map.
(function(root){
  'use strict';
  const TILE=12,COLS=15,ROWS=10,W=COLS*TILE,H=ROWS*TILE;
  const REGION_NAMES={over:'Overworld',dun:'Shrine dungeon',cave:'Hidden grotto',arena:'Ember Trial'};
  const SHORT={'over:0,0':'Village','over:-1,0':'Town archive','over:-1,1':'Gardens','over:0,1':'Commons','over:-1,2':'Knight arena','over:1,0':'Sunlit meadow','over:1,-1':'Whisperwood','over:1,-2':'Deep Whisperwood','over:2,-2':'Warden’s fortress','over:2,-1':'Foothills','over:2,0':'Redstone cliffs','dun:0,0':'Shrine entrance','dun:0,-1':'Hall of doors','dun:-1,-1':'Crystal gallery','dun:1,-1':'Powder store','dun:0,-2':'Warden’s chamber','dun:0,-3':'Frozen sanctuary','dun:1,0':'Frozen passage'};
  const coord=key=>{const [area,xy]=key.split(':');const [x,y]=xy.split(',').map(Number);return {key,area,x,y,inset:false};};
  function layout(rooms){
    const groups=new Map();
    for(const key of Object.keys(rooms)){const cell=coord(key);if(!groups.has(cell.area))groups.set(cell.area,[]);groups.get(cell.area).push(cell);}
    // The two non-contiguous side locations are visibly separated insets,
    // connected by numbered portals rather than pretending they share an edge.
    for(const [area,parent,x,y] of [['cave','over',2,1],['arena','dun',1,-2]]){
      const cells=groups.get(area),target=groups.get(parent);
      if(cells?.length===1&&target&&!target.some(c=>c.x===x&&c.y===y)){
        target.push({...cells[0],x,y,inset:true});groups.delete(area);
      }
    }
    return [...groups].sort(([a],[b])=>(a==='over'?-2:a==='dun'?-1:0)-(b==='over'?-2:b==='dun'?-1:0)).map(([area,cells])=>{
      const xs=cells.map(c=>c.x),ys=cells.map(c=>c.y),minX=Math.min(...xs),minY=Math.min(...ys);
      return {area,name:REGION_NAMES[area]||area,cols:Math.max(...xs)-minX+1,rows:Math.max(...ys)-minY+1,
        cells:cells.map(c=>({...c,col:c.x-minX+1,row:c.y-minY+1}))};
    });
  }
  function portals(rooms){
    const pairs=new Map();
    for(const [from,room] of Object.entries(rooms))for(const [xy,to] of Object.entries(room.warps||{})){
      if(!rooms[to.room])continue;
      const key=[from,to.room].sort().join('|');
      if(!pairs.has(key))pairs.set(key,{rooms:[from,to.room],ends:[]});
      const [x,y]=xy.split(',').map(Number);pairs.get(key).ends.push({room:from,x,y});
    }
    return [...pairs.values()].map((p,i)=>({...p,id:i+1}));
  }
  function position(game){
    const p=game.state.player;
    return {room:game.state.room,x:Math.max(0,Math.min(100,(p.x+p.w/2)/240*100)),y:Math.max(0,Math.min(100,(p.y+p.h/2)/160*100))};
  }
  const color=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const noise=(x,y)=>((x*29+y*43+x*y*13)%5+5)%5;
  function drawTile(g,ch,x,y,theme,tx,ty){
    const garden=theme==='over'||theme==='forest'||theme==='coast', cave=theme==='cave', arena=theme==='arena';
    const n=noise(tx,ty),grass=theme==='forest'?['#396a3b','#3d7140','#3b6c3b','#437845','#407541']:['#71a653','#76ad55','#73a956','#7aae5b','#70a451'];
    const floor=cave?['#8e7256','#967b5d']:arena?['#ac997a','#b4a182']:['#85819e','#908ba6'];
    color(g,garden?grass[n]:floor[n%2],x,y,TILE,TILE);
    if(garden){color(g,'#96bf66',x+2+n,y+2,1,2);color(g,'#558c46',x+9,y+8-n,1,2);}
    else {color(g,cave?'#786047':arena?'#88795f':'#66617d',x,y,12,1);if(n%2)color(g,g.fillStyle,x+6,y+1,1,3);}
    if(ch==='T'||ch==='b'){
      color(g,'#284c35',x+1,y+3,10,8);color(g,ch==='T'?'#3e763e':'#568a42',x+1,y+1,10,8);
      color(g,'#70a95a',x+3,y,6,2);color(g,'#98c767',x+3,y+2,3,2);color(g,'#305d36',x+3,y+9,7,2);if(ch==='T')color(g,'#6c4b35',x+5,y+10,2,2);
    }else if(ch==='='){color(g,'#c9ac70',x,y,12,12);color(g,'#dfc58e',x+2+n,y+3,2,1);}
    else if(ch===','){color(g,'#ecdfa0',x+3,y+3,2,2);color(g,'#f6b4a1',x+8,y+8,2,2);}
    else if(ch==='j'){color(g,'#b28a59',x,y,12,12);for(let i=3;i<12;i+=4)color(g,'#795b3c',x,y+i,12,1);}
    else if(ch==='z'){color(g,'#467a71',x,y,12,12);color(g,'#92b69c',x,y,12,3);}
    else if(ch==='w'){color(g,'#3e8eb4',x,y,12,12);color(g,'#a0d2d8',x+1,y+3+n,5,1);}
    else if(ch==='s'){color(g,'#c8b899',x,y,12,12);color(g,'#9e927e',x,y,12,1);color(g,'#9e927e',x+6,y,1,12);}
    else if(ch==='h'||ch==='H'){color(g,'#9e704f',x,y,12,12);color(g,'#d0a17a',x,y,12,2);}
    else if(ch==='X'||ch==='^'||ch==='C'||ch==='V'||'LBDG'.includes(ch)){
      const wall=ch==='V'?'#8d5f38':ch==='^'?'#88765f':cave?'#65513e':'#4c485f';
      color(g,wall,x,y,12,12);color(g,ch==='V'?'#c18a51':'#827d92',x,y,12,2);color(g,'#302d40',x,y+10,12,2);color(g,'#302d40',x+5,y+2,1,8);
      if('CLBDGV'.includes(ch)){color(g,'#d99c4f',x+2,y+4,8,4);color(g,'#342638',x+5,y+4,2,4);}
    }else if(ch==='I'){color(g,'#9bd0d8',x,y,12,12);color(g,'#d7f5f2',x+2,y+2,6,1);color(g,'#70b1c7',x+1,y+10,10,1);}
    else if(ch==='p'){color(g,'#251f36',x,y,12,12);color(g,'#494159',x,y,12,2);}
    else if(ch==='o'){color(g,'#d9c9ae',x+1,y+1,10,10);color(g,'#2e8bc5',x+3,y+3,6,6);color(g,'#c1f1ef',x+4,y+4,3,1);}
    else if(ch==='i'){color(g,'#524451',x+4,y+5,4,6);color(g,'#eea346',x+4,y+2,4,5);color(g,'#ffed94',x+5,y+2,2,3);}
    else if('ugK'.includes(ch)){color(g,'#302a40',x+1,y+1,10,10);for(let k=0;k<3;k++)color(g,'#a8a0ac',x+2,y+3+k*3,8,1);}
  }
  function drawRoom(canvas,game,key,def,links){
    canvas.width=W;canvas.height=H;
    const g=canvas.getContext('2d');g.imageSmoothingEnabled=false;
    const tile=(x,y)=>game.tileIn(key,x,y);
    for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)drawTile(g,tile(x,y),x*TILE,y*TILE,def.theme,x,y);
    // Roofs and the fortress use the actual game's pixel-art sprites where available.
    const art=root.ValeArt;
    if(art){
      for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if(tile(x,y)==='h'&&(x===0||tile(x-1,y)!=='h')&&(y===0||tile(x,y-1)!=='h')){
        g.drawImage(art.house('red'),x*TILE,y*TILE-4,36,40);
      }
      if(key==='over:-1,0')g.drawImage(art.archive(),3*TILE,TILE,7*TILE,3*TILE);
      if(key==='over:2,-2'){
        g.drawImage(art.shrine(),3*TILE,0,9*TILE,3*TILE);
        g.drawImage(art.shrineGate(game.gateProgress(),!!game.state.flags.gate),7*TILE,2*TILE,TILE,TILE);
      }
    }
    for(const e of def.spawns||[]){
      if(e.k==='chest'&&!game.state.chests[e.id]){color(g,'#332a34',e.x*TILE+2,e.y*TILE+3,8,7);color(g,'#dbb05e',e.x*TILE+3,e.y*TILE+4,6,4);}
    }
    for(const link of links)for(const end of link.ends)if(end.room===key){
      const cx=end.x*TILE+TILE/2,cy=end.y*TILE+TILE/2,ch=tile(end.x,end.y);
      g.fillStyle='ugK'.includes(ch)?'#5b4f79':'#925924';g.strokeStyle='#fff1be';g.lineWidth=1.4;
      g.beginPath();g.arc(cx,cy,5.2,0,Math.PI*2);g.fill();g.stroke();g.fillStyle='#fff9dc';g.font='bold 8px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(String(link.id),cx,cy+.3);
    }
  }
  function create(dialog,rooms){
    const grid=dialog.querySelector('#atlas-regions'),locations=dialog.querySelector('#atlas-locations'),legend=dialog.querySelector('#atlas-links');
    const plans=layout(rooms),links=portals(rooms);
    const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
    const cells=new Map();
    for(const region of plans){
      const section=el('section','atlas-region atlas-'+region.area),h=el('h3','',region.name),map=el('div','atlas-grid');
      map.style.setProperty('--columns',region.cols);map.style.setProperty('--rows',region.rows);
      for(const cell of region.cells){
        const def=rooms[cell.key],room=el('div','atlas-room'+(cell.inset?' atlas-inset':''));room.dataset.room=cell.key;room.title=def.name;
        room.style.gridColumn=cell.col;room.style.gridRow=cell.row;
        const thumb=el('div','atlas-thumb'),canvas=el('canvas','atlas-tilemap');canvas.setAttribute('aria-label',def.name+' miniature map');
        const name=el('span','atlas-room-name',SHORT[cell.key]||def.name);
        thumb.append(canvas);room.append(thumb,name);map.append(room);cells.set(cell.key,{room,thumb,canvas});
      }
      section.append(h,map);grid.append(section);
    }
    for(const link of links){
      const item=el('span','atlas-link');item.append(el('b','atlas-link-num',String(link.id)),document.createTextNode(link.rooms.map(k=>SHORT[k]||rooms[k].name).join(' ↔ ')));legend.append(item);
    }
    dialog.querySelector('#atlas-room-count').textContent=Object.keys(rooms).length+' locations';
    function show(game,players){
      // Recompute live terrain (cleared bushes, opened gates, bombed walls...).
      const marked=players.map(p=>({...p,...position(p.game)}));
      locations.replaceChildren();
      for(const [key,c] of cells){
        drawRoom(c.canvas,game,key,rooms[key],links);
        c.thumb.querySelectorAll('.atlas-marker').forEach(n=>n.remove());
        const here=marked.filter(m=>m.room===key);c.room.classList.toggle('atlas-current',here.some(p=>p.active));
        for(const p of here){
          const marker=el('span','atlas-marker '+(p.active?'atlas-primary':'atlas-secondary'),p.number||'');
          marker.style.left=p.x+'%';marker.style.top=p.y+'%';marker.title=p.label+' · '+rooms[key].name;
          if(here.length>1&&here.some(m=>m!==p&&Math.hypot(p.x-m.x,p.y-m.y)<8))marker.classList.add(p.active?'atlas-marker-left':'atlas-marker-right');
          c.thumb.append(marker);
        }
      }
      for(const p of marked){
        const item=el('span','atlas-location');item.append(el('i',p.active?'atlas-primary':'atlas-secondary',p.number||''),el('span','',p.label+': '+rooms[p.room].name));locations.append(item);
      }
      dialog.querySelector('#atlas-state-note').hidden=players.length<2||!!game.state.shared;
      dialog.showModal();dialog.querySelector('#atlas-close').focus();
    }
    return {show,close:()=>dialog.close(),get open(){return dialog.open;}};
  }
  const api={layout,portals,position,create};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.ValeAtlas=api;
})(typeof self!=='undefined'?self:this);

