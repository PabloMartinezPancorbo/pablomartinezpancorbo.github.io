// Rune Arena page: choose a team, walk the road with it, and win five turn-based battles.
(function () {
  'use strict';
  const A = Arena, SP = ArenaSprites, $ = id => document.getElementById(id);
  let agentRun = null;    // an agent playing the journey: {id, agent, userSave, stats, t0}
  const speedF = () => (agentRun ? +document.getElementById('run-speed').value || 1 : 1);
  const sleep = ms => new Promise(r => setTimeout(r, ms / speedF()));
  const SAVE = 'rune-arena-v1';
  const EL_COLOUR = {flame: '#ffb36b', frost: '#bfe8fb', storm: '#fff1a0', tide: '#8cc8ff', stone: '#d8c4a4', leaf: '#a6dc7a'};

  // ---- agents: built in, trained (loaded on first use) and LLMs (the user's own key, kept in this browser) ----
  const AG = ArenaAgents;
  const AGENT_LIST = [
    ['tactics', 'Tactics (built-in opponent)'], ['random', 'Random'], ['uct', 'MCTS, decoupled UCT'], ['rm', 'MCTS, regret matching'],
    ['ddqn', 'DDQN'], ['ppo', 'PPO'], ['bc', 'Behaviour cloning of tactics'], ['bcppo', 'PPO from cloned tactics'], ['jepa', 'JEPA world model'], ['dt', 'Return-conditioned (decision-transformer style)'],
    ['llm', 'LLM (your key)'], ['llm-search', 'LLM + search (your key)'],
  ];
  const agentCache = {};
  const LLM_KEY = 'rune-arena-llm';
  function llmSettings() { try { return JSON.parse(localStorage.getItem(LLM_KEY)) || {}; } catch { return {}; } }
  async function askLLM(prompt) {
    const c = llmSettings();
    if (!c.key) throw new Error('No API key set: add one under LLM settings.');
    if ((c.provider || 'anthropic') === 'anthropic') {
      const r = await fetch('https://api.anthropic.com/v1/messages', {method: 'POST', headers: {'content-type': 'application/json', 'x-api-key': c.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true'},
        body: JSON.stringify({model: c.model || 'claude-haiku-5-5', max_tokens: 400, messages: [{role: 'user', content: prompt}]})});
      const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || 'HTTP ' + r.status);
      return j.content.map(x => x.text || '').join('');
    }
    const r = await fetch((c.base || 'https://api.openai.com/v1').replace(/\/$/, '') + '/chat/completions', {method: 'POST', headers: {'content-type': 'application/json', authorization: 'Bearer ' + c.key},
      body: JSON.stringify({model: c.model || 'gpt-4o-mini', messages: [{role: 'user', content: prompt}]})});
    const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || 'HTTP ' + r.status);
    return j.choices[0].message.content;
  }
  async function getAgent(id) {
    if (agentCache[id]) return agentCache[id];
    let a;
    if (id === 'tactics') a = AG.tactics;
    else if (id === 'random') a = AG.random;
    else if (id === 'uct' || id === 'rm') a = AG.makeSearch(id, {iterations: 200});
    else if (id === 'llm' || id === 'llm-search') a = AG.llmAgent(askLLM, {mode: id});
    else { const r = await fetch(`${id}.json?v=1`); a = AG.load(id, await r.json()); }
    return (agentCache[id] = a);
  }
  const agentName = id => (AGENT_LIST.find(x => x[0] === id) || [id, id])[1];

  // ---- theme ----------------------------------------------------------------------------------------
  const setThemeLabel = () => { $('mode-toggle').textContent = document.documentElement.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode'; };
  $('mode-toggle').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('portfolio-theme', next); } catch {}
    setThemeLabel();
  });
  setThemeLabel();

  // ---- sprites ----------------------------------------------------------------------------------------
  const spriteCache = {}, walkCache = {};
  // Original art atlases. Fixed grid cells keep the assets compact and pixel-sharp.
  const fighterAtlas = new Image(), sceneryAtlas = new Image();
  fighterAtlas.onload = () => {
    // Upgrade existing icons in place, preserving the current selections and journey.
    for(const id of rosterArt){delete spriteCache[id+'>'];delete spriteCache[id+'<'];}
    for(const key of Object.keys(walkCache))delete walkCache[key];
    for(const c of document.querySelectorAll('canvas[data-fighter]')){
      const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.imageSmoothingEnabled=false;
      g.drawImage(fighterSprite(c.dataset.fighter,c.dataset.flipped==='true'),0,0,c.width,c.height);
    }
  };
  fighterAtlas.src='fighters.webp?v=1'; sceneryAtlas.src='battle-scenes.webp?v=1';
  const rosterArt = ['emberkit','brazen','glaciara','rimeback','voltwing','thundra','marelle','krakling','boulderon','quarra','thornling','sylvaine'];
  function atlasFighter(id) {
    const i=rosterArt.indexOf(id);
    if(i<0||!fighterAtlas.complete||!fighterAtlas.naturalWidth) return null;
    const cw=fighterAtlas.naturalWidth/4,ch=fighterAtlas.naturalHeight/3;
    const crop=document.createElement('canvas');crop.width=Math.floor(cw)-4;crop.height=Math.floor(ch)-4;
    const cg=crop.getContext('2d',{willReadFrequently:true});cg.drawImage(fighterAtlas,(i%4)*cw+2,Math.floor(i/4)*ch+2,crop.width,crop.height,0,0,crop.width,crop.height);
    const pix=cg.getImageData(0,0,crop.width,crop.height).data;
    let x0=crop.width,y0=crop.height,x1=-1,y1=-1;
    for(let y=0;y<crop.height;y++)for(let x=0;x<crop.width;x++) if(pix[(y*crop.width+x)*4+3]>96){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
    if(x1<x0||y1<y0)return null;
    const sw=x1-x0+1,sh=y1-y0+1, s=Math.min(94/sw,94/sh);
    const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
    const w=Math.round(sw*s),h=Math.round(sh*s);g.drawImage(crop,x0,y0,sw,sh,Math.round((96-w)/2),95-h,w,h);
    return c;
  }
  const sceneArt={};
  function backdrop(n) {
    if(sceneArt[n])return sceneArt[n];
    if(!sceneryAtlas.complete||!sceneryAtlas.naturalWidth)return null;
    const c=document.createElement('canvas');c.width=480;c.height=270;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
    const sw=sceneryAtlas.naturalWidth/2,sh=sceneryAtlas.naturalHeight/3, sx=(n%2)*sw+2, sy=Math.floor(n/2)*sh+2;
    const w=sw-4,h=sh-4, visible=Math.min(w,h*16/9), left=sx+(w-visible)/2, split=Math.round(h*.55);
    // Compress the distant horizon slightly to create a larger battle floor.
    g.drawImage(sceneryAtlas,left,sy,visible,split,0,0,480,113);
    g.drawImage(sceneryAtlas,left,sy+split,visible,h-split,0,113,480,157);
    sceneArt[n]=c;return c;
  }
  function paint(rows, colours) {
    const c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length;
    const g = c.getContext('2d');
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') { g.fillStyle = colours[ch]; g.fillRect(x, y, 1, 1); } }));
    return c;
  }
  function flip(src) {
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    const g = c.getContext('2d'); g.translate(src.width, 0); g.scale(-1, 1); g.drawImage(src, 0, 0); return c;
  }
  function fighterSprite(id, flipped = false) {
    const key = id + (flipped ? '<' : '>');
    if (!spriteCache[key]) {
      const f = A.BY_ID[id], base = atlasFighter(id) || paint(SP.BODIES[f.body], {...SP.COMMON, ...SP.PALETTES[f.element]});
      spriteCache[id + '>'] = base; spriteCache[id + '<'] = flip(base);
    }
    return spriteCache[key];
  }
  // Three overworld poses: standing, right stride, left stride. The body
  // stays anchored while articulated paws, feet, hems or wings move.
  const stridePose = (distance, moving) => moving ? [1,0,2,0][Math.floor(Math.max(0,distance)*2)%4] : 0;
  function walkingFighter(id, flipped, pose) {
    if(!pose)return fighterSprite(id,flipped);
    const key=id+':'+pose+(flipped?'<':'>');
    if(walkCache[key])return walkCache[key];
    const base=fighterSprite(id,false), c=document.createElement('canvas');c.width=c.height=96;
    const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;
    g.drawImage(base,0,0,96,96);
    const src=g.getImageData(0,0,96,96),dst=g.createImageData(96,96);
    const body=A.BY_ID[id].body,phase=pose===1?1:-1;
    const clamp01=v=>Math.max(0,Math.min(1,v));
    const smooth=v=>{v=clamp01(v);return v*v*(3-2*v);};
    // Inverse pixel deformation creates discrete sprite frames once, not per render.
    // Each body type uses its own gait: four paws, two feet, robe, wings, or tendrils.
    for(let y=0;y<96;y++)for(let x=0;x<96;x++){
      let dx=0,dy=0;
      const lower=smooth((y-53)/42),pair=Math.tanh((x-48)/8)*phase;
      if(body==='beast'||body==='shell'){
        const paw=Math.sin((x-8)*Math.PI/22)*phase,foot=smooth((y-(body==='shell'?66:58))/(body==='shell'?29:37));
        dx=paw*foot*(body==='shell'?4:7);dy=-Math.max(0,paw)*foot*(body==='shell'?7:10);
      }else if(body==='knight'){
        dx=pair*lower*8;dy=-Math.max(0,pair)*lower*10;
        const arms=smooth((Math.abs(x-48)-16)/26)*Math.max(0,1-Math.abs(y-49)/24);
        dx-=pair*arms*3;dy+=pair*arms*3;
      }else if(body==='mage'){
        dx=pair*lower*5;dy=-Math.max(0,pair)*lower*7;
        dx+=Math.sin(y*.09)*phase*smooth((Math.abs(x-48)-18)/29)*2;
      }else if(body==='bird'){
        const wing=smooth((Math.abs(x-50)-9)/37)*smooth((76-y)/60);
        dy=phase*wing*13;dx=-phase*wing*3;
        dx+=pair*lower*3;dy-=Math.max(0,pair)*lower*4;
      }else{
        const tendril=Math.sin((x-4)*Math.PI/24)*phase;
        dx=tendril*lower*7;dy=-Math.max(0,tendril)*lower*10;
      }
      const sx=Math.round(x-dx),sy=Math.round(y-dy);
      if(sx<0||sx>=96||sy<0||sy>=96)continue;
      const from=(sy*96+sx)*4,to=(y*96+x)*4;
      for(let k=0;k<4;k++)dst.data[to+k]=src.data[from+k];
    }
    g.putImageData(dst,0,0);
    walkCache[id+':'+pose+'>']=c;walkCache[id+':'+pose+'<']=flip(c);
    return walkCache[key];
  }
  function shade(hex, f) {
    const n = parseInt(hex.slice(1),16);
    return '#' + [n>>16,n>>8&255,n&255].map(v => Math.round(f>=1 ? v+(255-v)*(f-1) : v*f).toString(16).padStart(2,'0')).join('');
  }
  // Original 32px adventurer: asymmetric silver clasp, layered cloak, leather boots,
  // shoulder scarf, swept hair and separate front/side/back poses.
  function heroSprite(dir, coat = '#3b6fb6', hair = '#5a3a2a', pose = 0) {
    const key = `hero-${dir}-${coat}-${hair}-${pose}`;
    if (!spriteCache[key]) {
      const c = document.createElement('canvas'); c.width=c.height=32;
      const g=c.getContext('2d'), px=(col,x,y,w=1,h=1)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
      const poly=(col,points)=>{g.fillStyle=col;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();};
      const o='#292232', skin='#efba87', skinShadow='#b97a58', light=shade(coat,1.35), dark=shade(coat,.57), gold='#e9be74';
      const side=dir==='left'||dir==='right', back=dir==='up';
      // Two separate articulated legs. Alternating stride/raised foot frames
      // work for front, back and side views without shifting the whole character.
      const sign=pose===1?1:pose===2?-1:0;
      const leg=(hip,step,near)=>{
        const lift=step>0?3:0, swing=side?step*4:step;
        const x=hip+swing, y=28-lift, trouser=near?'#534052':'#3a3046';
        poly(o,[[hip-3,22],[hip+3,22],[x+4,y],[x+5,y+2],[x+4,y+3],[x-4,y+3],[x-5,y+2],[x-4,y]]);
        poly(trouser,[[hip-2,23],[hip+2,23],[x+3,y],[x-3,y]]);
        px(near?'#a47a60':'#73503c',x-3,y,7,2);
        px(near?'#dec098':'#ad8060',x-3,y,3,1);
      };
      leg(side?16:21,-sign,false);leg(side?14:11,sign,true);
      // cloak and structured tunic
      poly(o,[[10,13],[22,13],[27,17],[28,24],[23,28],[9,28],[4,24],[5,17]]);
      poly(dark,[[10,14],[22,14],[26,18],[26,24],[21,26],[10,26],[6,23],[7,17]]);
      poly(coat,[[11,14],[21,14],[24,17],[23,24],[18,26],[10,24],[9,17]]);
      poly(light,[[9,15],[13,14],[11,19],[10,23],[7,23],[7,18]]);
      px('#332a3a',10,23,13,2);px(gold,15,23,3,2);
      if (back) {poly(light,[[10,15],[17,16],[22,15],[21,24],[17,26],[13,25]]);px(dark,16,17,1,7);}
      else {poly('#ead9ba',[[12,14],[20,14],[17,18],[15,20]]);px(gold,19,16,2,3);px('#fff5d3',19,16,1,1);}
      if(side){const ax=24-sign*3,ay=20+(sign===-1?1:0);px(skinShadow,ax,ay,3,4);px(skin,ax+1,ay,2,3);}
      else{const l=21+(sign>0?-2:0),r=21+(sign<0?-2:0);px(skinShadow,5,l,3,4);px(skin,6,l,2,3);px(skinShadow,24,r,3,4);px(skin,24,r,2,3);}
      // hair outline, faceted fringe, ears and face
      poly(o,[[10,2],[18,1],[23,4],[26,8],[25,13],[21,16],[10,16],[6,12],[6,7]]);
      poly(shade(hair,.65),[[10,3],[18,2],[22,5],[24,8],[23,13],[20,15],[11,15],[8,12],[7,8]]);
      poly(hair,[[10,3],[17,3],[21,5],[22,8],[18,11],[10,10],[8,8]]);
      poly(shade(hair,1.3),[[11,3],[16,3],[19,5],[15,5],[12,8],[9,7]]);
      if(!back) {
        poly(skinShadow,side?[[15,8],[23,8],[24,12],[20,15],[14,13]]:[[10,8],[22,8],[23,12],[20,15],[12,15],[9,12]]);
        poly(skin,side?[[16,9],[23,9],[23,12],[20,14],[16,12]]:[[11,9],[21,9],[21,13],[19,14],[12,13]]);
        px('#fff3d1',side?20:12,10,2,1);px(o,side?21:13,11,1,2);if(!side){px('#fff3d1',19,10,2,1);px(o,19,11,1,2);}
        px('#bb755a',side?22:15,13,2,1);
        poly(shade(hair,.8),[[8,6],[13,5],[19,6],[22,8],[18,9],[15,7],[12,11],[9,11]]);
      } else {px(shade(hair,1.25),10,10,8,1);px(shade(hair,.65),20,6,2,7);}
      spriteCache[key] = dir === 'left' ? flip(c) : c;
    }
    return spriteCache[key];
  }
  function iconCanvas(id, size, flipped) {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    c.dataset.fighter=id;c.dataset.flipped=String(!!flipped);
    const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(fighterSprite(id, flipped),0,0,96,96);
    c.style.width = c.style.height = size + 'px';
    return c;
  }
  const elChip = el => `<span class="el" style="background:${EL_COLOUR[el]}">${A.ELEMENT_NAMES[el]}</span>`;
  const wheelHtml = () => A.ELEMENTS.map(e => `<span>${elChip(e)} beats ${A.BEATS[e].map(b => A.ELEMENT_NAMES[b]).join(' and ')}</span>`).join('');

  // ---- saved journey ------------------------------------------------------------------------------------
  let save = null;
  function load() { try { save = JSON.parse(localStorage.getItem(SAVE)); } catch { save = null; } if (save && (!save.party || save.party.length !== 6)) save = null; }
  function store() { if (agentRun) return; try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch {} }

  let activeScreen = null;
  function show(id) {
    for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
    activeScreen = id; held.clear(); clearControlChoice();
    const mount = $('controls-' + id.slice(2)), pad = $('controller');
    pad.hidden = !mount;
    if (mount) mount.appendChild(pad);
  }

  // ---- 1. choose the team ---------------------------------------------------------------------------------
  let chosen = [];
  function fighterCard(f, extra = '') {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'card';
    b.innerHTML = `<span class="num"></span><h3>${f.name}</h3><small>${elChip(f.element)} ${f.role}</small>${extra}`;
    b.insertBefore(iconCanvas(f.id, 60), b.querySelector('h3'));
    return b;
  }
  function statLine(id, level) {
    const s = A.stats(id, level);
    return `<small>HP ${s.hp} · Atk ${s.atk} · Def ${s.def} · Spd ${s.spd}</small><small>${A.BY_ID[id].moves.map(m => A.MOVES[m].name).join(', ')}</small>`;
  }
  function openPicker() {
    show('s-pick'); chosen = [];
    $('wheel').innerHTML = wheelHtml();
    const box = $('picker'); box.innerHTML = '';
    for (const f of A.ROSTER) {
      const card = fighterCard(f, statLine(f.id, 1));
      card.dataset.id = f.id;
      card.addEventListener('click', () => {
        const i = chosen.indexOf(f.id);
        if (i >= 0) chosen.splice(i, 1); else if (chosen.length < 6) chosen.push(f.id);
        refreshPicker();
      });
      box.appendChild(card);
    }
    refreshPicker();
  }
  function refreshPicker() {
    for (const card of $('picker').children) {
      const i = chosen.indexOf(card.dataset.id);
      card.classList.toggle('on', i >= 0); card.querySelector('.num').textContent = i >= 0 ? i + 1 : '';
    }
    $('pick-hint').textContent = `${chosen.length} of 6 chosen`;
    $('pick-go').disabled = chosen.length !== 6;
  }
  $('pick-random').addEventListener('click', () => { chosen = A.randomTeam(6); refreshPicker(); });
  $('pick-go').addEventListener('click', () => {
    save = {party: chosen.map(id => ({id, level: 1, xp: 0})), beaten: 0, pos: {...START}, done: false};
    store(); openMap(true);
  });

  // ---- 2. the road -------------------------------------------------------------------------------------------
  const T = 20, S = 3, VW = 15, VH = 9;              // tiles are 20 px, drawn 3× bigger; the view is 15 × 9 tiles
  const W = 50, H = 13;
  const START = {x: 3, y: 6};
  const GATES = [{x: 12, y: 4}, {x: 21, y: 7}, {x: 27, y: 7}, {x: 36, y: 5}, {x: 43, y: 6}];
  const ALTAR = {x: 47, y: 6};
  const COATS = [['#6b9a3a', '#c4842e'], ['#3a7a5a', '#2a2a2a'], ['#8a3a9a', '#e8d070'], ['#c4402e', '#1c1424'], ['#e8e0c8', '#9a9a9a']];
  // buildings span several tiles: x, y is the top-left tile
  const BUILDINGS = [
    {x: 1, y: 1, w: 3, h: 3, kind: 'house', roof: '#c4402e'},
    {x: 5, y: 1, w: 3, h: 3, kind: 'house', roof: '#3b6fb6'},
    {x: 1, y: 8, w: 3, h: 3, kind: 'house', roof: '#5fae4e'},
    {x: 5, y: 8, w: 4, h: 3, kind: 'house', roof: '#8a5a32'},
    {x: 46, y: 3, w: 3, h: 3, kind: 'shrine'},
  ];
  const grid = buildMap();

  function buildMap() {
    const g = Array.from({length: H}, () => Array(W).fill('.'));
    const r = Gym.seeded(7);
    const pathY = x => x < 8 ? 6 : x < 16 ? 4 : x < 31 ? 7 : x < 40 ? 5 : 6;
    for (let x = 2; x < W - 1; x++) {
      const y = pathY(x), yPrev = pathY(x - 1);
      for (let yy = Math.min(y, yPrev); yy <= Math.max(y, yPrev); yy++) g[yy][x] = '=';
      g[y][x] = '=';
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (y === 0 || y === H - 1 || x === 0 || x === W - 1) g[y][x] = 'T';
    // walls with one gap where each opponent stands; the tile above the gap is where they step aside
    const wall = (x, kind, gap) => { for (let y = 1; y < H - 1; y++) if (y !== gap.y && y !== gap.y - 1) g[y][x] = kind; g[gap.y - 1][x] = '.'; };
    wall(12, 'T', GATES[0]); wall(21, 'T', GATES[1]);
    for (let y = 1; y < H - 1; y++) for (const x of [26, 27, 28]) g[y][x] = '~';
    for (const x of [26, 27, 28]) g[7][x] = 'B';
    g[6][27] = 'B';
    wall(36, 'R', GATES[3]); wall(43, 'P', GATES[4]);
    for (let y = 1; y < H - 1; y++) for (let x = 44; x < W - 1; x++) g[y][x] = '#';
    g[ALTAR.y][ALTAR.x] = 'A';
    for (const b of BUILDINGS) for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) g[y][x] = b.kind === 'shrine' ? 'Q' : 'H';
    // scatter trees, rocks and flowers on grass, never on or beside the road
    const nearRoad = (x, y) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy] && g[y + dy][x + dx] === '=');
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      if (g[y][x] !== '.' || nearRoad(x, y)) { if (g[y][x] === '.' && r() < 0.18) g[y][x] = 'f'; continue; }
      if (GATES.some(q => q.x === x && q.y - 1 === y)) continue;
      const v = r();
      if (x > 29 && x < 36 ? v < 0.12 : v < 0.16) g[y][x] = x > 29 && x < 36 && r() < 0.5 ? 'R' : 't';
      else if (v < 0.3) g[y][x] = 'f';
    }
    return g;
  }

  // draw each kind of tile once at 20 × 20, then scale it up
  const tiles = {};
  function tile(kind, frame = 0, variant = 0) {
    const key = kind + frame + ':' + variant;
    if (tiles[key]) return tiles[key];
    const c = document.createElement('canvas'); c.width = c.height = T;
    c.width=c.height=T*2;
    const g = c.getContext('2d'); g.scale(2,2);
    const px = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    let seed=(variant+1)*1021+kind.charCodeAt(0)*431;
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const grass = () => {
      px(['#7aa85a','#81ae60','#79a45a','#83ad5d'][variant],0,0,T,T);
      for(let i=0;i<30;i++){const x=Math.floor(rand()*38)/2,y=Math.floor(rand()*38)/2;px(i%3===0?'#a7c77a':i%3===1?'#63934b':'#91b96d',x,y,1+rand()*1.5,.5);}
      for(let i=0;i<5;i++){const x=1+Math.floor(rand()*16),y=2+Math.floor(rand()*15);px('#4b8045',x,y,0.5,2);px('#c5d891',x+.5,y-.5,.5,1.2);px('#5e944e',x-1,y+.5,1,1);}
    };
    if (kind === '.') grass();
    else if (kind === 'f') { grass(); for (const [x, y, col] of [[5, 6, '#f07aa8'], [13, 12, '#ffd34d'], [8, 15, '#ffffff']]) { px(col, x, y, 2, 2); px('#3b7a33', x, y + 2, 1, 2); } }
    else if (kind === '=') { px('#cbb080',0,0,T,T); for(let i=0;i<35;i++){const x=Math.floor(rand()*38)/2,y=Math.floor(rand()*38)/2;px(i%3===0?'#e3cda0':i%3===1?'#b7976c':'#d8bc8c',x,y,.5+Math.floor(rand()*4)/2,.5);} for(let i=0;i<3;i++){const x=2+Math.floor(rand()*15),y=2+Math.floor(rand()*15);px('#a38a64',x,y,2,1.5);px('#e4d0a5',x,y,1.5,.5);} }
    else if (kind === 't' || kind === 'T') {
      grass(); px('#1c1424', 8, 13, 4, 6); px('#7a4e2e', 9, 13, 2, 6);
      g.fillStyle = '#1c1424'; g.beginPath(); g.arc(10, 8, 8, 0, 7); g.fill();
      g.fillStyle = '#3b7a33'; g.beginPath(); g.arc(10, 8, 7, 0, 7); g.fill();
      g.fillStyle = '#5fae4e'; g.beginPath(); g.arc(8, 6, 4, 0, 7); g.fill();
      // layered leaf clusters, reflected light and shadow under the crown.
      g.fillStyle='#406e46';g.beginPath();g.ellipse(11,17,8,2,0,0,7);g.fill();
      px('#594536',8.5,12,3,6);px('#9d7950',9,13,.5,4.5);
      for(const [x,y,r,col] of [[5,9,3.8,'#407849'],[13,10,4.8,'#397149'],[7,5,4,'#72a95a'],[12,5,4.2,'#60994d'],[9,9,4.5,'#538c47'],[5,5,2.2,'#9ec56b'],[11,3,2.2,'#90ba64'],[15,7,2.5,'#77a852']]){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,7);g.fill();}
      for(let i=0;i<12;i++){const x=4+rand()*11,y=3+rand()*9;px(i%2?'#a9cc78':'#629849',Math.floor(x*2)/2,Math.floor(y*2)/2,1.5,.5);}
      px('#c2d68b',6,3,1.5,.5);
    }
    else if (kind === '~') { px('#367f9e',0,0,T,T);const o=frame?3:0;for(let i=0;i<15;i++){const x=(Math.floor(rand()*20)+o)%20,y=Math.floor(rand()*39)/2;px(i%3===0?'#6ebac0':i%3===1?'#2e6b91':'#4e9eaf',x,y,2+Math.floor(rand()*4),.5);}for(let i=0;i<3;i++){const x=(2+6*i+o)%16,y=4+5*i;px('#8dd3ce',x,y,3,.5);px('#569faf',x+1,y+.5,5,.5);} }
    else if (kind === 'B') { px('#3f8fd8', 0, 0, T, T); px('#8a5a32', 0, 2, T, 16); for (let x = 0; x < T; x += 5) px('#6b4426', x, 2, 1, 16); px('#1c1424', 0, 2, T, 1); px('#1c1424', 0, 17, T, 1); }
    else if (kind === 'R') {
      grass();
      const poly=(col,points)=>{g.fillStyle=col;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();};
      // Four irregular angular silhouettes, with a cool slate shadow, warm
      // mineral highlights, tiny cracks and moss. Same 20px collision tile.
      const forms=[
        [[2,13],[3,7],[7,3],[13,4],[17,7],[19,13],[16,17],[8,18],[3,16]],
        [[1,12],[4,6],[9,4],[14,3],[18,8],[19,14],[15,18],[6,17]],
        [[2,14],[4,8],[6,5],[12,3],[17,6],[18,11],[16,16],[10,18],[5,17]],
        [[1,13],[4,8],[8,6],[12,3],[16,5],[18,9],[19,14],[14,17],[7,18],[3,16]]
      ];
      const rock=forms[variant], tint=variant%2===0;
      g.fillStyle='rgba(37,54,40,.35)';g.beginPath();g.ellipse(10.5,16.3,9.1,2.9,0,0,7);g.fill();
      poly('#4b514d',rock);
      g.save();g.beginPath();rock.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.clip();
      poly(tint?'#a59b84':'#a4a79a',[[1,11],[4,6],[9,3],[15,4],[17,7],[12,9],[7,12]]);
      poly(tint?'#c4b9a0':'#c5c9b8',[[4,6],[9,3],[14,4],[12,7],[7,9],[3,10]]);
      poly(tint?'#8e8b7e':'#87948b',[[1,10],[7,12],[12,9],[14,14],[8,18],[3,16]]);
      poly(tint?'#686c64':'#687971',[[12,9],[17,6],[19,13],[15,17],[8,18],[14,14]]);
      poly(tint?'#d5c9ae':'#d6d9c8',[[5,6],[9,4],[12,4],[10,5.5],[7,7]]);
      poly('#515f58',[[12,8],[13,10],[12,12],[13,14],[12,14],[11,12],[12,10]]);
      for(let j=0;j<12;j++){const x=Math.floor(rand()*38)/2,y=Math.floor(rand()*35)/2;px(j%3===0?'#c4bda7':j%3===1?'#7a8274':'#95a691',x,y,1,.5);}
      if(variant!==1){poly('#58784a',[[2,12],[4,11],[6,13],[5,15],[9,16],[8,18],[3,16]]);poly('#88a766',[[3,11],[5,12],[4,13],[6,14],[5,15],[3,14]]);px('#b5c68b',4,12.5,1,.5);}
      g.restore();
    }
    else if (kind === 'P') { px('#cfc6b0', 0, 0, T, T); px('#1c1424', 4, 0, 12, T); px('#e8e0c8', 5, 0, 10, T); px('#b8ae96', 12, 0, 3, T); px('#8a3a9a', 4, 2, 12, 2); }
    else if (kind === '#') { px('#cfc6b0', 0, 0, T, T); px('#b8ae96', 0, 9, T, 1); px('#b8ae96', 9, 0, 1, 9); px('#b8ae96', 3, 10, 1, 10); px('#b8ae96', 15, 10, 1, 10); }
    else if (kind === 'A') { px('#cfc6b0', 0, 0, T, T); px('#1c1424', 3, 6, 14, 12); px('#8a3a9a', 4, 7, 12, 10); px('#ffd34d', 8, 2 + frame, 4, 4); px('#fff1a0', 9, 3 + frame, 2, 2); }
    else if (kind === 'Q') { px('#cfc6b0', 0, 0, T, T); }
    else if (kind === 'H') { grass(); }
    else if (kind === 'H_old') { grass(); px('#1c1424', 2, 8, 16, 11); px('#e8d8b8', 3, 9, 14, 9); px('#8a5a32', 8, 12, 4, 6); g.fillStyle = '#1c1424'; g.beginPath(); g.moveTo(0, 9); g.lineTo(10, 1); g.lineTo(20, 9); g.fill(); g.fillStyle = '#c4402e'; g.beginPath(); g.moveTo(2, 8); g.lineTo(10, 2.5); g.lineTo(18, 8); g.fill(); }
    tiles[key] = c; return c;
  }
  // a whole building drawn once, at 20 px per tile
  const buildingArt = {};
  function building(b) {
    const key = b.kind + b.w + (b.roof || '');
    if (buildingArt[key]) return buildingArt[key];
    const c = document.createElement('canvas'); c.width = b.w * T*2; c.height = b.h * T*2;
    const g = c.getContext('2d');g.scale(2,2);
    const px = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const W2 = b.w*T, H2 = b.h*T, O = '#332a37';
    g.fillStyle='rgba(38,52,42,.27)';g.beginPath();g.ellipse(W2/2,H2-3,W2/2,H2*.12,0,0,7);g.fill();
    if (b.kind === 'house') {
      const roofH = 26, wallTop = roofH - 2;
      // chimney
      px(O, W2 - 18, 2, 8, 14); px('#8a6a5a', W2 - 17, 3, 6, 12);
      // walls
      px(O, 3, wallTop, W2 - 6, H2 - wallTop - 2); px('#efe2c4', 4, wallTop + 1, W2 - 8, H2 - wallTop - 4);
      px('#d8c8a4', 4, H2 - 10, W2 - 8, 7);
      for (let x = 4; x < W2 - 4; x += 8) px('#d8c8a4', x, wallTop + 1, 1, H2 - wallTop - 11);
      // roof: a wide gable with tile rows
      g.fillStyle = O; g.beginPath(); g.moveTo(0, roofH + 1); g.lineTo(W2 / 2, 0); g.lineTo(W2, roofH + 1); g.fill();
      g.fillStyle = b.roof; g.beginPath(); g.moveTo(3, roofH - 1); g.lineTo(W2 / 2, 3); g.lineTo(W2 - 3, roofH - 1); g.fill();
      g.save(); g.beginPath(); g.moveTo(3, roofH - 1); g.lineTo(W2 / 2, 3); g.lineTo(W2 - 3, roofH - 1); g.clip();
      g.fillStyle = 'rgba(0,0,0,.24)'; for(let y=6;y<roofH;y+=4){g.fillRect(0,y,W2,.8);for(let x=(y%8===2?2:5);x<W2;x+=6)g.fillRect(x,y-3,.5,3);}
      g.fillStyle='rgba(255,238,207,.28)';for(let y=5;y<roofH;y+=4)for(let x=(y%8===1?2:5);x<W2;x+=6)g.fillRect(x,y,3,.5);
      g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(0, 0, W2 / 2, roofH); g.restore();
      px('#6a4b43',4,roofH-1,W2-8,1.5);px('#d2b080',5,roofH+1,W2-10,.5);
      // door and windows
      const dx = Math.round(W2 / 2 - 5);
      px(O, dx - 1, H2 - 20, 12, 18); px('#8a5a32', dx, H2 - 19, 10, 17); px('#ffd34d', dx + 7, H2 - 11, 2, 2);
      for (const wx of [8, W2 - 20]) { px(O, wx - 1, wallTop + 7, 14, 12); px('#8cc8ff', wx, wallTop + 8, 12, 10); px('#d2f1ff', wx + 1, wallTop + 9, 4, 3); px(O, wx + 5, wallTop + 8, 1, 10); px(O, wx, wallTop + 12, 12, 1); px('#5fae4e', wx - 1, wallTop + 19, 14, 3); }
      px('#a08a6e', dx - 2, H2 - 3, 14, 3);
      px('#624c41',5,H2-6,W2-10,1);for(let x=6;x<W2-6;x+=7){px('#b49b81',x,H2-5,4.5,.5);px('#91816e',x+4,H2-4,.5,2);}
      for(const x of [5,W2-7]){px('#775842',x,wallTop+3,2,H2-wallTop-9);px('#b99063',x,wallTop+3,.5,H2-wallTop-9);}
      for(const wx of [8,W2-20]){px('#efcf98',wx+1,wallTop+9,3,1);px('#e3c79d',wx-1,wallTop+21,14,.5);}
    } else {
      // shrine: stone steps, four columns, a purple roof with a gold rune
      px(O, 1, H2 - 10, W2 - 2, 10); px('#e8e0c8', 2, H2 - 9, W2 - 4, 3); px('#cfc6b0', 2, H2 - 6, W2 - 4, 3); px('#b8ae96', 2, H2 - 3, W2 - 4, 2);
      px(O, 4, 18, W2 - 8, H2 - 28); px('#5a4a7a', 5, 19, W2 - 10, H2 - 30);
      for (let k = 0; k < 4; k++) { const cx = 6 + k * Math.round((W2 - 18) / 3); px(O, cx - 1, 18, 8, H2 - 28); px('#f4efe0', cx, 18, 6, H2 - 28); px('#cfc6b0', cx + 4, 18, 2, H2 - 28); }
      g.fillStyle = O; g.beginPath(); g.moveTo(0, 20); g.lineTo(W2 / 2, 1); g.lineTo(W2, 20); g.fill();
      g.fillStyle = '#8a3a9a'; g.beginPath(); g.moveTo(3, 18); g.lineTo(W2 / 2, 4); g.lineTo(W2 - 3, 18); g.fill();
      px(O, 0, 18, W2, 4); px('#ffd34d', 1, 19, W2 - 2, 2);
      px('#ffd34d', W2 / 2 - 3, 9, 6, 6); px('#fff1a0', W2 / 2 - 1, 11, 2, 2);
    }
    buildingArt[key] = c; return c;
  }
  // the tile above each gap is where the opponent steps aside once beaten; until then a barricade shuts it
  const barricaded = (x, y) => !!save && GATES.some((gq, i) => i >= save.beaten && gq.x === x && gq.y - 1 === y);
  const blocked = (x, y) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return true;
    const k = grid[y][x];
    return 'tTR~PHQ'.includes(k) || barricaded(x, y);
  };
  let fenceArt = null;
  function fence() {
    if (fenceArt) return fenceArt;
    const c = document.createElement('canvas'); c.width = c.height = T;
    const g = c.getContext('2d'), px = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    for (const x of [1, 15]) { px('#1c1424', x, 3, 4, 16); px('#8a5a32', x + 1, 4, 2, 14); }
    for (const y of [6, 12]) { px('#1c1424', 0, y, 20, 4); px('#c4945a', 1, y + 1, 18, 2); }
    g.strokeStyle = '#1c1424'; g.lineWidth = 3; g.beginPath(); g.moveTo(4, 8); g.lineTo(16, 14); g.moveTo(16, 8); g.lineTo(4, 14); g.stroke();
    g.strokeStyle = '#e8b878'; g.lineWidth = 1; g.beginPath(); g.moveTo(4, 8); g.lineTo(16, 14); g.moveTo(16, 8); g.lineTo(4, 14); g.stroke();
    px('#c4402e', 8, 1, 4, 4); px('#1c1424', 9, 5, 2, 2);
    return (fenceArt = c);
  }

  const mapCanvas = $('map'), mg = mapCanvas.getContext('2d');
  mg.imageSmoothingEnabled = false;
  let walker = null;     // {pos, from, t, dir, trail, prevTrail, step}
  let busy = false;      // a dialogue or battle is open
  // when an opponent is challenged, his fighters run in from all sides and line up beside him
  let rally = null;      // {i, start, leaving, members: [{id, from, to, delay}]}
  const RALLY_SPOTS = [[1, 0], [1, -1], [1, 1], [2, 0], [2, -1], [2, 1]];
  const RALLY_FROM = [[0, -6], [0, 6], [8, 0], [7, -5], [7, 5], [3, -7]];
  const RUN_MS = 650, GAP_MS = 140;
  function callRally(i, then) {
    const gq = GATES[i];
    rally = {i, start: performance.now(), leaving: false, members: A.OPPONENTS[i].team.map((id, k) => ({
      id, delay: k * GAP_MS,
      to: {x: gq.x + RALLY_SPOTS[k][0], y: gq.y + RALLY_SPOTS[k][1]},
      from: {x: gq.x + RALLY_FROM[k][0], y: gq.y + RALLY_FROM[k][1]},
    }))};
    setTimeout(then, RUN_MS + GAP_MS * (rally.members.length - 1) + 250);
  }
  function dismissRally() {
    if (!rally) return;
    rally.leaving = true; rally.start = performance.now();
    const r = rally; setTimeout(() => { if (rally === r) rally = null; }, RUN_MS + GAP_MS * r.members.length);
  }

  function trainerAt(x, y) {
    for (let i = 0; i < GATES.length; i++) {
      const gq = GATES[i], beaten = i < save.beaten, p = beaten ? {x: gq.x, y: gq.y - 1} : gq;
      if (p.x === x && p.y === y) return {i, beaten};
    }
    return null;
  }
  function openMap(fresh, steppingGate = null) {
    show('s-map'); busy = false; rally = null; $('talk').hidden = true;
    const p = save.pos || START;
    const saved = save.trail && save.trail.length === 7 && save.trail.every(q => !(q.x === p.x && q.y === p.y)) ? save.trail : layoutTrail(p);
    walker = {pos: {...p}, from: {...p}, t: 1, dir: 'right', trail: saved.map(q => ({...q})), step: 0, formation: null, followFacing: Array(6).fill(false), gateStep: steppingGate===null?null:{i:steppingGate,start:performance.now()}};
    walker.prevTrail = walker.trail.map(q => ({...q}));
    refreshHud();
    if (fresh) say('Your team', `Six fighters at your side. Five opponents stand between you and the shrine to the east. Walk into someone to talk.`, [['Off we go', closeTalk]]);
  }
  // a chain of seven free tiles behind the hero, each next to the one before, preferring the road and the west
  function layoutTrail(p) {
    const used = new Set([p.x + ',' + p.y]), out = [];
    const free = (x, y) => !blocked(x, y) && !trainerAt(x, y) && grid[y][x] !== 'A' && !used.has(x + ',' + y);
    let cur = p;
    while (out.length < 7) {
      const opts = [[-1, 0], [0, -1], [0, 1], [1, 0]].map(([dx, dy]) => ({x: cur.x + dx, y: cur.y + dy, w: (dx < 0 ? 2 : 0) + (dx > 0 ? -2 : 0)}))
        .filter(q => free(q.x, q.y)).map(q => ({...q, w: q.w + (grid[q.y][q.x] === '=' ? 3 : 0)})).sort((a, b) => b.w - a.w);
      let next = opts[0];
      if (!next) {   // dead end: take the nearest free tile anywhere
        let best = null;
        for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (free(x, y)) { const d = Math.abs(x - p.x) + Math.abs(y - p.y); if (!best || d < best.d) best = {x, y, d}; }
        next = best || {...p};
      }
      used.add(next.x + ',' + next.y); out.push({x: next.x, y: next.y}); cur = next;
    }
    return out;
  }
  // when challenging someone, the party steps into a formation behind the hero, like the opponent's
  function formUp(leaving = false) {
    const [dx, dy] = DIRS[walker.dir], px = -dy, py = dx;
    const spots = [[1, 0], [1, -1], [1, 1], [2, 0], [2, -1], [2, 1]].map(([a, b]) => ({x: walker.pos.x - dx * a + px * b, y: walker.pos.y - dy * a + py * b}));
    walker.formation = {start: performance.now(), spots, leaving};
  }
  function refreshHud() {
    const box = $('party'); box.innerHTML = '';
    for (const m of save.party) {
      const s = document.createElement('span'); s.appendChild(iconCanvas(m.id, 24)); s.append(` Lv ${m.level}`); box.appendChild(s);
    }
    $('progress').textContent = save.done ? 'Journey complete' : `${save.beaten} of 5 battles won`;
  }
  function say(name, text, buttons) {
    busy = true; $('talk').hidden = false; $('talk-name').textContent = name; $('talk-text').textContent = text;
    const row = $('talk-row'); row.innerHTML = '';
    buttons.forEach(([label, fn], k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'rbtn' + (k ? ' alt' : ''); b.textContent = label; b.addEventListener('click', fn); row.appendChild(b); });
    clearControlChoice();
    if (row.firstElementChild) markControlChoice(row.firstElementChild);
    row.querySelector('button')?.focus({preventScroll: true});
    if (agentRun && buttons.length) { const first = row.querySelector('button'); setTimeout(() => { if (first.isConnected && agentRun) first.click(); }, 900 / speedF()); }
  }
  function closeTalk() { $('talk').hidden = true; busy = false; held.clear(); clearControlChoice(); }

  const held = new Set();
  const KEYS = {ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right'};
  const DIRS = {up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0]};
  let controlChoice = null;
  function clearControlChoice() {
    controlChoice?.classList.remove('controller-choice'); controlChoice = null;
  }
  function markControlChoice(el) {
    clearControlChoice(); controlChoice = el; el?.classList.add('controller-choice');
  }
  function menuControls(buttons, key, cancel) {
    const list = [...buttons].filter(b => !b.disabled && !b.hidden && b.getClientRects().length);
    if (!list.length) return false;
    const cur = list.includes(controlChoice) ? controlChoice : null;
    if (key === 'b') { if (cancel) cancel(); return true; }
    if (key === 'a') { (cur || list[0]).click(); return true; }
    if (!DIRS[key]) return false;
    if (!cur) { markControlChoice(list[0]); return true; }
    const [dx,dy] = DIRS[key], r = cur.getBoundingClientRect(), x = r.x+r.width/2, y = r.y+r.height/2;
    const candidates = list.filter(b => b !== cur).map(b => {
      const p = b.getBoundingClientRect(), vx = p.x+p.width/2-x, vy = p.y+p.height/2-y;
      return {b, along: vx*dx+vy*dy, across: Math.abs(vx*dy-vy*dx)};
    }).filter(p => p.along > 2).sort((a,b) => (a.along+2*a.across)-(b.along+2*b.across));
    if (candidates.length) markControlChoice(candidates[0].b);
    return true;
  }
  function interactAhead() {
    if (!walker || walker.t < 1 || busy) return;
    const [dx,dy] = DIRS[walker.dir], x = walker.pos.x+dx, y = walker.pos.y+dy;
    const tr = trainerAt(x,y);
    if (tr) { held.clear(); talkTo(tr); }
    else if (grid[y]?.[x] === 'A') { held.clear(); reachAltar(); }
  }
  function controlInput(key, hold = false) {
    if (activeScreen === 's-map') {
      if (agentRun) return false;
      if (busy) {
        const buttons = [...$('talk-row').querySelectorAll('button')];
        return menuControls(buttons,key,() => buttons.at(-1)?.click());
      }
      if (key === 'a') { interactAhead(); return true; }
      if (DIRS[key]) {
        if (hold) { held.clear(); held.add(key); }
        if (walker && walker.t >= 1) tryStep(key);
        return true;
      }
      return false;
    }
    if (activeScreen === 's-battle') {
      if (!$('result').hidden) {
        const buttons = $('battle-actions').querySelectorAll('button');
        return menuControls(buttons,key,() => buttons[buttons.length-1]?.click());
      }
      return battleControl(key);
    }
    if (activeScreen === 's-pick' || activeScreen === 's-lineup') {
      if (agentRun) return false;
      const picker = activeScreen === 's-pick' ? $('picker') : $('lu-pick');
      const section = $(activeScreen);
      return menuControls(section.querySelectorAll('.picker button,.bactions button'),key,() => {
        if (activeScreen === 's-lineup') $('lu-back').click();
        else [...picker.children].filter(b => b.classList.contains('on')).at(-1)?.click();
      });
    }
    return false;
  }
  const gameKey = e => KEYS[e.key] || (['z','Z','Enter',' '].includes(e.key) ? 'a' : ['x','X','Escape','Backspace'].includes(e.key) ? 'b' : null);
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,select,textarea,[contenteditable]')) return;
    if (['Enter',' '].includes(e.key) && e.target.closest?.('button') &&
      (e.target.closest('#controller') || !e.target.closest('#'+activeScreen))) return;
    const key = gameKey(e); if (!key) return;
    if (e.repeat && (!DIRS[key] || activeScreen === 's-map' && busy)) { if (activeScreen !== 's-intro') e.preventDefault(); return; }
    if (controlInput(key,!!DIRS[key])) e.preventDefault();
  });
  addEventListener('keyup', e => { const key = KEYS[e.key]; if (key) held.delete(key); });
  addEventListener('blur', () => held.clear());
  document.addEventListener('click', e => {
    const b = e.target.closest?.('.picker button,.dialog .row button,#battle-actions button,#s-pick .bactions button,#s-lineup .bactions button');
    if (b && !b.disabled) markControlChoice(b);
  }, true);
  for (const b of $('controller').querySelectorAll('button')) {
    const key = b.dataset.control;
    if (DIRS[key]) {
      b.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('pressed');
        controlInput(key,true);
      });
      const release = () => { held.delete(key); b.classList.remove('pressed'); };
      for (const ev of ['pointerup','pointercancel','lostpointercapture']) b.addEventListener(ev,release);
      b.addEventListener('click', e => { if (e.detail === 0) controlInput(key); });
    } else b.addEventListener('click', () => controlInput(key));
  }
  // Touch the adjacent tile (including a person) as an alternative to the D-pad.
  mapCanvas.addEventListener('click', e => {
    if (activeScreen !== 's-map' || agentRun || busy || !walker || walker.t < 1) return;
    const r = mapCanvas.getBoundingClientRect(), p = T*S;
    const cx = Math.max(0,Math.min(W-VW,walker.pos.x-(VW-1)/2)), cy = Math.max(0,Math.min(H-VH,walker.pos.y-(VH-1)/2));
    const x = Math.floor(cx+(e.clientX-r.left)*mapCanvas.width/r.width/p);
    const y = Math.floor(cy+(e.clientY-r.top)*mapCanvas.height/r.height/p);
    const dir = Object.keys(DIRS).find(k => walker.pos.x+DIRS[k][0] === x && walker.pos.y+DIRS[k][1] === y);
    if (dir) tryStep(dir);
  });

  function tryStep(dir) {
    const [dx, dy] = DIRS[dir], nx = walker.pos.x + dx, ny = walker.pos.y + dy;
    walker.dir = dir;
    const tr = trainerAt(nx, ny);
    if (tr) { held.clear(); return talkTo(tr); }
    if (grid[ny]?.[nx] === 'A') { held.clear(); return reachAltar(); }
    if (blocked(nx, ny)) return;
    walker.prevTrail = walker.trail.map(q => ({...q}));
    walker.trail.unshift({...walker.pos}); walker.trail.length = 7; walker.formation = null;
    walker.from = {...walker.pos}; walker.pos = {x: nx, y: ny}; walker.t = 0; walker.step++;
    save.pos = {...walker.pos}; save.trail = walker.trail; store();
  }
  function talkTo({i, beaten}) {
    const o = A.OPPONENTS[i];
    if (beaten) return say(o.name, i === 4 ? 'The shrine is yours. Go on.' : 'Good battle. The road is open.', [['Thanks', closeTalk]]);
    if (i > save.beaten) return say(o.name, 'Not yet. Beat the others first.', [['OK', closeTalk]]);
    busy = true;
    say(o.name, 'Hey! You there!', []); formUp();
    callRally(i, () => say(o.name, `${o.line} (${o.format} on ${o.format}, level ${o.level})`,
      [['Battle!', () => { closeTalk(); rally = null; openLineup(i); }], ['Not now', () => { closeTalk(); dismissRally(); formUp(true); }]]));
  }
  function reachAltar() {
    if (agentRun && save.beaten >= 5) { save.done = true; refreshHud(); return finishRun(); }
    if (save.beaten < 5) return say('The shrine', 'The altar is sealed. Five opponents still guard the road.', [['OK', closeTalk]]);
    save.done = true; store(); refreshHud();
    say('The shrine', 'The runes glow. Your team made it all the way: journey complete! Start a new journey to try another team.', [['New journey', restart], ['Stay a while', closeTalk]]);
  }
  function restart() { save = null; try { localStorage.removeItem(SAVE); } catch {} openPicker(); }
  $('restart').addEventListener('click', () => {
    if (busy) return;
    say('New journey', 'Start over with a new team? This journey and its levels will be lost.', [['Start over', restart], ['Keep going', closeTalk]]);
  });

  let lastTime = 0, waterFrame = 0;
  function mapLoop(now) {
    requestAnimationFrame(mapLoop);
    if ($('s-map').hidden || !walker || !save) return;
    const dt = Math.min(50, now - lastTime); lastTime = now;
    waterFrame = Math.floor(now / 500) % 2;
    if (walker.t < 1) walker.t = Math.min(1, walker.t + dt * speedF() / 150);
    if (walker.t >= 1 && !busy) {
      if (agentRun) agentStep();
      else { const d = ['up', 'down', 'left', 'right'].find(k => held.has(k)); if (d) tryStep(d); }
    }
    drawMap();
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  function mapShadow(x,y,r){
    mg.fillStyle='rgba(32,39,35,.19)';mg.beginPath();mg.ellipse(x,y,r,3,0,0,7);mg.fill();
  }
  function drawMap() {
    const t = walker.t, hx = lerp(walker.from.x, walker.pos.x, t), hy = lerp(walker.from.y, walker.pos.y, t);
    const cx = Math.max(0, Math.min(W - VW, hx - (VW - 1) / 2)), cy = Math.max(0, Math.min(H - VH, hy - (VH - 1) / 2));
    const P = T * S;
    mg.fillStyle = '#1c1424'; mg.fillRect(0, 0, mapCanvas.width, mapCanvas.height);
    for (let y = Math.floor(cy); y < Math.min(H, cy + VH + 1); y++) for (let x = Math.floor(cx); x < Math.min(W, cx + VW + 1); x++) {
      const k = grid[y][x], frame = k === '~' || k === 'B' ? waterFrame : k === 'A' ? waterFrame : 0;
      const xx=Math.round((x-cx)*P), yy=Math.round((y-cy)*P);
      mg.drawImage(tile(k,frame,(x*13+y*7)%4),xx,yy,P,P);
      // Irregular road shoulders and pale water edges without changing collision geometry.
      if(k==='='||k==='~'){
        const dirt=k==='=', edge=dirt?'#a48e64':'#83c6c1', accent=dirt?'#9bb473':'#b0d6bc';
        for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]){
          const other=grid[y+dy]?.[x+dx]; if(!other||other===k||other==='B')continue;
          mg.fillStyle=edge; const s=3;
          if(dx){const ex=xx+(dx<0?0:P-s);mg.fillRect(ex,yy,s,P);mg.fillStyle=accent;for(let q=0;q<5;q++)mg.fillRect(ex+(dx<0?s:-s),yy+q*12+((x+y+q)%3)*2,s,5);}
          else{const ey=yy+(dy<0?0:P-s);mg.fillRect(xx,ey,P,s);mg.fillStyle=accent;for(let q=0;q<5;q++)mg.fillRect(xx+q*12+((x+y+q)%3)*2,ey+(dy<0?s:-s),5,s);}
        }
      }
    }
    GATES.forEach((gq, i) => { if (i >= save.beaten) mg.drawImage(fence(), Math.round((gq.x - cx) * P), Math.round((gq.y - 1 - cy) * P), P, P); });
    for (const b of BUILDINGS) if (b.x < cx + VW + 1 && b.x + b.w > cx && b.y < cy + VH + 1 && b.y + b.h > cy)
      mg.drawImage(building(b), Math.round((b.x - cx) * P), Math.round((b.y - cy) * P), b.w * P, b.h * P);
    // people and fighters, back to front
    const things = [];
    const party = save.party;
    for (let k = party.length - 1; k >= 0; k--) {
      const a = walker.prevTrail[k], b = walker.trail[k];
      let x = lerp(a.x, b.x, t), y = lerp(a.y, b.y, t);
      if(b.x!==a.x)walker.followFacing[k]=b.x<a.x;
      let facesLeft=walker.followFacing[k],moving=t<1&&(a.x!==b.x||a.y!==b.y),distance=walker.step-1+t+k*.5+2;
      const fm = walker.formation;
      if (fm) {
        let u = Math.max(0, Math.min(1, (performance.now() - fm.start - k * 60) / 400));
        if (fm.leaving) u = 1 - u;
        const e = 1 - (1 - u) * (1 - u), spot = fm.spots[k];
        x = lerp(b.x, spot.x, e); y = lerp(b.y, spot.y, e);
        const dx=spot.x-b.x,dy=spot.y-b.y;
        if(dx!==0)facesLeft=fm.leaving?dx>0:dx<0;
        else if(dy!==0)facesLeft=walker.followFacing[k];
        moving=u>0&&u<1&&(dx!==0||dy!==0);
        distance=Math.max(0,(performance.now()-fm.start-k*60))/150+k*.5;
        if (fm.leaving && u === 0 && k === party.length - 1) walker.formation = null;
      }
      const pose=stridePose(distance,moving);
      things.push({y, draw: () => {
        const sx=Math.round((x-cx)*P),sy=Math.round((y-cy)*P);
        mapShadow(sx+P/2,sy+P-3,P*.28);
        mg.drawImage(walkingFighter(party[k].id,facesLeft,pose),sx,sy,P,P);
      }});
    }
    GATES.forEach((gq, i) => {
      const beaten = i < save.beaten;let p=beaten?{x:gq.x,y:gq.y-1}:gq,dir=beaten?'down':'left',pose=0;
      const move=walker.gateStep;
      if(move?.i===i&&beaten){
        const u=Math.min(1,(performance.now()-move.start)/320);
        if(u<1){p={x:gq.x,y:gq.y-u};dir='up';pose=stridePose(u*2,true);}
        else walker.gateStep=null;
      }
      things.push({y: p.y, draw: () => {
        const img = heroSprite(dir, COATS[i][0], COATS[i][1],pose);
        const xx=Math.round((p.x-cx)*P+2*S),yy=Math.round((p.y-cy)*P+3*S);
        mapShadow(xx+8*S,yy+16*S,7*S);
        mg.drawImage(img,xx,yy,16*S,16*S);
        if (!beaten && i === save.beaten) { mg.fillStyle = '#ffd34d'; mg.font = `bold ${8 * S}px monospace`; mg.textAlign = 'center'; mg.fillText('!', (p.x - cx + 0.5) * P, (p.y - cy) * P + 2 * S); }
      }});
    });
    if (rally) {
      const now = performance.now(), n = rally.members.length;
      rally.members.forEach((m, k) => {
        // arriving: run from off to the side to the spot; leaving: the same path backwards, last in first out
        const delay = rally.leaving ? (n - 1 - k) * GAP_MS : m.delay;
        let u = Math.max(0, Math.min(1, (now - rally.start - delay) / RUN_MS));
        if (rally.leaving) u = 1 - u;
        if (!rally.leaving && u <= 0) return;
        const e = 1 - (1 - u) * (1 - u), x = lerp(m.from.x, m.to.x, e), y = lerp(m.from.y, m.to.y, e);
        const running = u > 0 && u < 1, faceLeft = running ? (rally.leaving ? m.from.x < m.to.x : m.to.x < m.from.x) || m.to.x === m.from.x : true;
        things.push({y, draw: () => {
          const pose=stridePose(Math.max(0,now-rally.start-delay)/105+k*.5,running);
          mg.globalAlpha = rally.leaving ? Math.min(1, u * 3) : Math.min(1, u * 4);
          const xx=Math.round((x-cx)*P),yy=Math.round((y-cy)*P);
          mapShadow(xx+P/2,yy+P-3,P*.28);
          mg.drawImage(walkingFighter(m.id,faceLeft,pose),xx,yy,P,P);
          mg.globalAlpha = 1;
          if (running) { mg.fillStyle = 'rgba(255,255,255,.55)'; mg.fillRect(Math.round((x - cx) * P + P * 0.3), Math.round((y - cy + 0.95) * P), 3 * S, 2 * S); }
        }});
      });
    }
    things.push({y: hy + 0.01, draw: () => {
      const pose=stridePose(walker.step-1+t,t<1);
      const xx=Math.round((hx-cx)*P+2*S),yy=Math.round((hy-cy)*P+3*S);
      mapShadow(xx+8*S,yy+16*S,7*S);
      mg.drawImage(heroSprite(walker.dir,'#3b6fb6','#5a3a2a',pose),xx,yy,16*S,16*S);
    }});
    things.sort((a, b) => a.y - b.y).forEach(o => o.draw());
  }
  requestAnimationFrame(mapLoop);

  // ---- 3. choose who fights ----------------------------------------------------------------------------------
  let lineupFor = 0, lineup = [];
  function openLineup(i) {
    if (agentRun) setTimeout(() => { if (!agentRun) return; $('lu-suggest').click(); setTimeout(() => agentRun && $('lu-go').click(), 600 / speedF()); }, 500 / speedF());
    lineupFor = i; lineup = [];
    const o = A.OPPONENTS[i], n = 2 * o.format;
    show('s-lineup');
    $('lu-title').textContent = `${o.name} · ${o.format} on ${o.format}`;
    $('lu-text').textContent = `Pick ${n} fighters. The first ${o.format === 1 ? 'one starts' : o.format + ' start'} on the field; the rest wait in reserve. Their team, all level ${o.level}:`;
    const row = $('lu-enemy'); row.innerHTML = '';
    for (const id of o.team) { const d = document.createElement('div'); d.appendChild(iconCanvas(id, 60)); d.insertAdjacentHTML('beforeend', `${A.BY_ID[id].name}<br>${elChip(A.BY_ID[id].element)}`); row.appendChild(d); }
    $('wheel2').innerHTML = wheelHtml();
    const box = $('lu-pick'); box.innerHTML = '';
    save.party.forEach((m, k) => {
      const nextXp = m.level >= A.MAX_LEVEL ? 'max level' : `${m.xp} / ${A.xpToNext(m.level)} xp`;
      const card = fighterCard(A.BY_ID[m.id], `<small>Level ${m.level} · ${nextXp}</small>${statLine(m.id, m.level)}`);
      card.dataset.k = k;
      card.addEventListener('click', () => {
        const j = lineup.indexOf(k);
        if (j >= 0) lineup.splice(j, 1); else if (lineup.length < n) lineup.push(k);
        refreshLineup();
      });
      box.appendChild(card);
    });
    refreshLineup();
  }
  function refreshLineup() {
    const o = A.OPPONENTS[lineupFor], n = 2 * o.format;
    for (const card of $('lu-pick').children) {
      const j = lineup.indexOf(+card.dataset.k);
      card.classList.toggle('on', j >= 0);
      card.querySelector('.num').textContent = j < 0 ? '' : j < o.format ? `start ${j + 1}` : 'reserve';
    }
    $('lu-hint').textContent = `${lineup.length} of ${n} chosen`;
    $('lu-go').disabled = lineup.length !== n;
  }
  // counter-pick: favour fighters whose element beats the opponent's and isn't beaten by it, then level
  $('lu-suggest').addEventListener('click', () => {
    const o = A.OPPONENTS[lineupFor];
    const score = m => o.team.reduce((s, e) => s + Math.log2(A.multiplier(A.BY_ID[m.id].element, A.BY_ID[e].element)) - Math.log2(A.multiplier(A.BY_ID[e].element, A.BY_ID[m.id].element)), 0) + m.level * 1.5;
    lineup = save.party.map((m, k) => k).sort((a, b) => score(save.party[b]) - score(save.party[a])).slice(0, 2 * o.format);
    refreshLineup();
  });
  $('lu-back').addEventListener('click', () => openMap(false));
  $('lu-go').addEventListener('click', () => startBattle(lineupFor, lineup.slice()));

  // ---- 4. the battle ----------------------------------------------------------------------------------------
  const bc = $('battle'), bg = bc.getContext('2d');
  const FX = ArenaFX.create();
  let lastFrame = performance.now();
  let battle = null, fought = [], orders = [], openKey = null, view = {}, floats = [], bursts = [], playing = false, scene = 0;
  const SCENES = [
    {sky: ['#bfe6ff', '#eef8ff'], hill: '#9ccf7a', ground: '#7cc86a', pad: '#5fae4e'},
    {sky: ['#ffd9a8', '#fff3dc'], hill: '#c4b46a', ground: '#a6c46a', pad: '#86a44e'},
    {sky: ['#a8d8ff', '#e8f6ff'], hill: '#3f8fd8', ground: '#8a5a32', pad: '#6b4426'},
    {sky: ['#c8c0e8', '#efeaff'], hill: '#8a7a6a', ground: '#b8a888', pad: '#a08a6e'},
    {sky: ['#3a2a5a', '#8a5a9a'], hill: '#5a4a7a', ground: '#cfc6b0', pad: '#a89e86'},
    {sky: ['#132443','#395e8c'], hill:'#29465d', ground:'#477f82', pad:'#315f73'},
  ];

  let spectate = null;     // {ids: [a, b], agents: [a, b], back} when watching two agents
  let opponentAgent = AG.tactics;
  const enemyBrainId = () => (agentRun ? $('run-enemy').value : $('enemy-brain').value);
  async function startBattle(i, picks) {
    const o = A.OPPONENTS[i];
    opponentAgent = await getAgent(enemyBrainId());
    scene = i; fought = picks.map(k => save.party[k]); spectate = null;
    battle = new A.Battle({format: o.format, teams: [fought.map(m => ({id: m.id, level: m.level})), o.team.map(id => ({id, level: o.level}))]});
    setupBattleView();
    resetAnalysis([agentRun ? agentName(agentRun.id) : 'You', `${o.name} · ${agentName(enemyBrainId())}`]);
    if (agentRun) $('plan').hidden = true;
    $('log').innerHTML = `<p>${o.name} wants to battle!</p>`;
    newRound();
  }
  async function startSpectate(ids, format) {
    const agents = await Promise.all(ids.map(getAgent));
    const pool = A.randomTeam(4 * format);
    const back = 's-intro';
    spectate = {ids, agents, back: spectate ? spectate.back : back, format, token: Math.random()};
    scene = Math.floor(Math.random() * SCENES.length); fought = [];
    battle = new A.Battle({format, teams: [pool.slice(0, 2 * format), pool.slice(2 * format)].map(t => t.map(id => ({id, level: 3})))});
    setupBattleView();
    resetAnalysis([`Left · ${agentName(ids[0])}`, `Right · ${agentName(ids[1])}`]);
    $('plan').hidden = true;
    $('log').innerHTML = `<p>${agentName(ids[0])} (left) against ${agentName(ids[1])} (right).</p>`;
    $('s-battle').scrollIntoView({behavior: 'smooth', block: 'start'});
    spectateLoop();
  }
  async function spectateLoop() {
    const token = spectate.token;
    while (battle && spectate && spectate.token === token && battle.winner == null && battle.round < 60) { await playRound(); await sleep(500); }
  }
  function setupBattleView() {
    view = {};
    for (const side of battle.sides) for (const f of side.fighters) view[f.key] = {hp: f.hp, alpha: 1, dx: 0, flash: 0, guard: false};
    floats = []; bursts = []; playing = false; helperPending = null; openKey = null; orders = []; FX.clear();
    cbox.show(true); boxText('Preparing battle…'); boxMenu([]);
    $('battle-actions').replaceChildren();
    show('s-battle'); $('result').hidden = true; $('plan').hidden = false;
  }
  const battleSpriteSize = () => battle.format === 1 ? 168 : battle.format === 2 ? 140 : 120;
  function slotPositions(n, side) {
    const sets = {1: [[260, 320]], 2: [[230, 270], [340, 350]], 3: [[190, 235], [330, 300], [190, 368]]};
    return sets[n].map(([x, y]) => side === 0 ? [x, y] : [960 - x, y - 40]);
  }
  function placeOf(f) {
    const s = battle.sides[f.side], at = s.active.indexOf(s.fighters.indexOf(f));
    return at < 0 ? null : slotPositions(battle.format, f.side)[at];
  }

  function battleLoop() {
    requestAnimationFrame(battleLoop);
    if ($('s-battle').hidden || !battle) return;
    drawBattle();
  }
  function drawBattle() {
    const sc = SCENES[scene], g = bg, now = performance.now(), dt = now - lastFrame; lastFrame = now;
    g.imageSmoothingEnabled = false;
    const [sx, sy] = FX.offset();
    g.save(); g.translate(sx, sy);
    const bgArt=backdrop(scene);
    if(bgArt)g.drawImage(bgArt,0,0,960,540);
    else{
      const sky = g.createLinearGradient(0, 0, 0, 260); sky.addColorStop(0, sc.sky[0]); sky.addColorStop(1, sc.sky[1]);
      g.fillStyle=sky;g.fillRect(0,0,960,540);g.fillStyle=sc.hill;g.beginPath();g.moveTo(0,230);
      for(let x=0;x<=960;x+=60)g.lineTo(x,200+Math.sin(x/110+scene)*26);g.lineTo(960,270);g.lineTo(0,270);g.fill();
      g.fillStyle=sc.ground;g.fillRect(0,250,960,290);
    }
    // Subtle drifting fireflies/dust add motion without distracting from decisions.
    for(let i=0;i<15;i++){const x=((i*173+now*.014)%960)|0,y=(40+(i*41)%175+Math.sin(now*.001+i)*11)|0;g.globalAlpha=.12+.13*(1+Math.sin(now*.003+i));g.fillStyle=scene===4?'#92e9ef':'#fff4c4';g.fillRect(x,y,2+(i%2)*2,2+(i%2)*2);}
    g.globalAlpha=1;
    for(const side of [0,1])for(const [x,y] of slotPositions(battle.format,side)){
      g.fillStyle='rgba(16,18,29,.17)';g.beginPath();g.ellipse(x,y+4,65,15,0,0,7);g.fill();
      g.fillStyle='rgba(16,18,29,.23)';g.beginPath();g.ellipse(x,y+3,48,9,0,0,7);g.fill();
    }
    // fighters: on the field, and any that just left (fading)
    for (const side of [1, 0]) for (const f of battle.sides[side].fighters) {
      const v = view[f.key], pos = placeOf(f) || v.last;
      if (!pos || v.alpha <= 0.01) continue;
      if (placeOf(f)) v.last = pos;
      const [x, y] = pos, img = fighterSprite(f.id, side === 1), size = battleSpriteSize();
      g.globalAlpha = v.alpha;
      g.drawImage(img, Math.round(x - size / 2 + v.dx), Math.round(y - size + 6 + (1 - v.alpha) * 20), size, size);
      if (v.flash > 0) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = v.flash * 0.7; g.globalCompositeOperation = 'source-over'; v.flash = Math.max(0, v.flash - 0.08); if (Math.floor(v.flash * 10) % 2) { g.globalAlpha = 0.5; g.fillStyle = '#ffffff'; g.fillRect(x - size / 2 + v.dx, y - size + 6, size, size); } }
      g.globalAlpha = 1;
      if (v.guard) { g.strokeStyle = '#8cc8ff'; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y - size/2 + 5, size*.6, size*.58, 0, 0, 7); g.stroke(); }
      // name plate
      if (placeOf(f)) {
        const pw = 150, px0 = x - pw / 2, py0 = y - size - 34;
        g.fillStyle = 'rgba(28,20,36,.82)'; g.fillRect(px0, py0, pw, 30);
        g.fillStyle = '#fbf6e6'; g.font = '600 13px monospace'; g.textAlign = 'left'; g.fillText(f.name, px0 + 6, py0 + 13);
        g.textAlign = 'right'; g.fillText('Lv' + f.level, px0 + pw - 6, py0 + 13);
        const frac = Math.max(0, v.hp / f.max);
        g.fillStyle = '#3a3040'; g.fillRect(px0 + 6, py0 + 19, pw - 12, 6);
        g.fillStyle = frac > 0.5 ? '#6fd06a' : frac > 0.2 ? '#f2c94a' : '#e8603b'; g.fillRect(px0 + 6, py0 + 19, (pw - 12) * frac, 6);
        if (openKey === f.key || pendingTarget(f)) { g.strokeStyle = '#ffd34d'; g.lineWidth = 3; g.strokeRect(px0 - 2, py0 - 2, pw + 4, 34); }
      }
      // ease the health bar towards the real value
      v.hp += (Math.max(0, f.hp) - v.hp) * 0.15;
    }
    FX.draw(g, dt);
    for (const fl of floats) {
      fl.t += 0.02;
      g.globalAlpha = Math.max(0, 1 - fl.t * 0.8); g.textAlign = 'center';
      g.font = `bold ${fl.big ? 34 : 24}px monospace`; g.lineWidth = 5; g.strokeStyle = '#1c1424'; g.strokeText(fl.text, fl.x, fl.y - fl.t * 50);
      g.fillStyle = fl.colour; g.fillText(fl.text, fl.x, fl.y - fl.t * 50);
      g.globalAlpha = 1;
    }
    floats = floats.filter(f => f.t < 1.2);
    g.restore();
    g.fillStyle = 'rgba(28,20,36,.7)'; g.fillRect(0, 0, 130, 30); g.fillStyle = '#fbf6e6'; g.font = '600 14px monospace'; g.textAlign = 'left'; g.fillText('Round ' + (battle.round + (resolved ? 0 : 1)), 10, 20);
  }
  requestAnimationFrame(battleLoop);

  // ---- planning a round ----
  const pendingTarget = f => cmd.interactive && !playing && cmd.cells.some(c => c.target === f.key && !c.disabled);
  function newRound() {
    orders = battle.activeFighters(0).map(f => ({key: f.key, action: null}));
    openKey = orders[0]?.key || null;
    renderOrders();
    if (agentRun) agentChooses(); else if (orders[0]) chooseFor(orders[0]);
  }
  function describe(action) {
    if (!action) return 'Choose an action';
    if (action.type === 'guard') return 'Guard';
    if (action.type === 'swap') return `Swap for ${battle.find(action.with).name}`;
    const m = A.MOVES[action.move], t = action.target && battle.find(action.target);
    return m.name + (t ? ` → ${t.name}` : m.kind === 'sweep' ? ' → all foes' : '');
  }
  function speedSlots() {
    const all = [0, 1].flatMap(side => battle.activeFighters(side).map(f => ({side, spd: f.spd}))).sort((a, b) => b.spd - a.spd);
    return all.map((s, k) => ({...s, place: k + 1})).filter(s => s.side === 0);
  }
  const ordinal = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
  function renderOrders() {
    const box = $('orders'); box.innerHTML = '';
    const slots = speedSlots(), total = battle.activeFighters(0).length + battle.activeFighters(1).length;
    orders.forEach((o, k) => {
      const f = battle.find(o.key), row = document.createElement('div');
      row.className = 'order' + (openKey === o.key ? ' open' : '');
      row.appendChild(iconCanvas(f.id, 40));
      const mid = document.createElement('div');
      mid.innerHTML = `<div class="who">${f.name} <span class="slot">acts ${ordinal(slots[k]?.place ?? k + 1)} of ${total}</span></div><div class="what">${elChip(f.element)} HP ${Math.max(0, f.hp)}/${f.max} · ${describe(o.action)}</div>`;
      mid.style.cursor = 'pointer';
      mid.addEventListener('click', () => { if (!playing && !spectate) chooseFor(o); });
      row.appendChild(mid);
      const mv = document.createElement('div'); mv.className = 'move';
      if (orders.length > 1) {
        for (const [label, d] of [['▲', -1], ['▼', 1]]) {
          const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.setAttribute('aria-label', d < 0 ? 'Act earlier' : 'Act later');
          b.disabled = k + d < 0 || k + d >= orders.length;
          b.addEventListener('click', () => { const j = k + d; [orders[k], orders[j]] = [orders[j], orders[k]]; renderOrders(); });
          mv.appendChild(b);
        }
      }
      row.appendChild(mv);
      box.appendChild(row);
    });
    $('slots').textContent = orders.length > 1
      ? 'Everyone acts by speed. Your turns go to your fighters from the top of this list down: use ▲▼ to choose who takes your fastest turn.'
      : 'Everyone acts by speed, fastest first.';
    $('fight').disabled = playing || orders.some(o => !o.action);
    $('auto').disabled = playing;
  }
  const multWord = mult => (mult >= 2 ? ' · strong' : mult <= 0.5 ? ' · weak' : '');

  // ---- the command box, Game Boy style: a text panel and a 2 × 2 menu with a ▶ cursor ----
  const SPEED = 130;
  // the command box is the gym's shared Game Boy box (../ui/gbbox.js)
  const cbox = GBBox.create($('cbox'));
  const cmd = cbox.state;
  const boxText = html => cbox.text(html);
  const boxMenu = (cells, opts) => cbox.menu(cells, opts);
  const setCursor = i => cbox.setCursor(i);
  const press = i => cbox.press(i);
  let helperPending = null;
  function manualBattleWaiting() {
    return activeScreen === 's-battle' && battle && !spectate && !agentRun && !playing && !helperPending && battle.winner == null && $('result').hidden;
  }
  function hasCommandMenu() {
    const menu = $('cb-menu');
    return cmd.interactive && cmd.cells.length > 0 && !$('cbox').hidden && menu && !menu.hidden && menu.children.length === cmd.cells.length;
  }
  // Restore the current player's orders if a stale menu or interrupted UI update
  // left the screen without commands. Never interrupt a resolving round or AI.
  function restoreManualMenu() {
    if (!manualBattleWaiting()) return false;
    cbox.show(true);
    const active = battle.activeFighters(0);
    if (!active.length) return false;
    const keys = new Set(active.map(f => f.key)), previous = new Set(orders.map(o => o.key));
    orders = orders.filter(o => keys.has(o.key)).concat(active.filter(f => !previous.has(f.key)).map(f => ({key:f.key,action:null})));
    const next = orders.find(o => o.key === openKey && !o.action) || orders.find(o => !o.action);
    if (next) chooseFor(next); else ready();
    return hasCommandMenu();
  }
  function battleControl(key) {
    if (!manualBattleWaiting()) return false;
    if (!hasCommandMenu()) return restoreManualMenu();
    const n = cmd.cells.length; let c = cmd.cursor;
    if (key === 'left' && c % 2) c--; else if (key === 'right' && c % 2 === 0 && c + 1 < n) c++;
    else if (key === 'up' && c >= 2) c -= 2; else if (key === 'down' && c + 2 < n) c += 2;
    else if (key === 'a') { if (!cmd.cells[c].disabled) press(c); return true; }
    else if (key === 'b') {
      const k = cmd.cells.findIndex(x => x.back);
      if (k >= 0) press(k); else cmd.onBack?.();
      return true;
    } else if (!DIRS[key]) return false;
    setCursor(c); return true;
  }

  // Tap a highlighted fighter or its HP plate directly to choose the target.
  bc.addEventListener('click', e => {
    if (!manualBattleWaiting()) return;
    if (!hasCommandMenu()) { restoreManualMenu(); return; }
    const r = bc.getBoundingClientRect(), x = (e.clientX-r.left)*bc.width/r.width, y = (e.clientY-r.top)*bc.height/r.height;
    const targets = cmd.cells.map((c,i) => ({c,i})).filter(({c}) => c.target && !c.disabled);
    const hit = (f) => { const pos = placeOf(f); if (!pos) return false; const [px,py] = pos; return Math.abs(x-px)<=Math.max(75,battleSpriteSize()/2) && y>=py-battleSpriteSize()-34 && y<=py+6; };
    // Prefer the lower (frontmost) fighter where two target rectangles overlap.
    const available = targets.map(t => ({...t,f:battle.find(t.c.target)})).filter(t => t.f && hit(t.f)).sort((a,b) => placeOf(b.f)[1]-placeOf(a.f)[1]);
    if (available.length) { setCursor(available[0].i); press(available[0].i); return; }
    if (targets.length || !cmd.cells.some(c => c.go === 'fight')) return;
    const own = orders.map(o => ({o,f:battle.find(o.key)})).filter(t => t.f && hit(t.f)).sort((a,b) => placeOf(b.f)[1]-placeOf(a.f)[1]);
    if (own.length) chooseFor(own[0].o);
  });

  // what each menu holds for fighter f
  const moveInfo = m => `TYPE/${m.element ? A.ELEMENT_NAMES[m.element].toUpperCase() : 'PLAIN'}${m.power ? ' · POWER ' + m.power : ''} · ${{hit: 'one foe', drain: 'one foe, heals half', sweep: 'all foes', heal: 'heals 35%', focus: 'next hit +60%'}[m.kind]}`;
  function mainCells(f, human) {
    return [
      {label: 'FIGHT', go: 'fight', info: 'Use one of its moves.'},
      {label: 'SWAP', go: 'swap', disabled: !battle.bench(f.side).length, info: 'Bring in a fighter from reserve. Uses this turn.'},
      {label: 'GUARD', go: 'guard', info: 'Take half damage this round.'},
      {label: 'AUTO', go: 'auto', disabled: !human, info: human ? `Let ${agentName($('helper').value)} choose for everyone.` : ''},
    ];
  }
  const moveCells = f => [...f.moves.map(id => { const m = A.MOVES[id]; return {label: m.name, sub: m.element ? A.ELEMENT_NAMES[m.element] : 'Plain', move: id, info: moveInfo(m)}; }), {label: 'BACK', back: true}];
  function targetCells(f, id) {
    const m = A.MOVES[id], list = m.kind === 'heal' ? battle.activeFighters(f.side) : battle.activeFighters(1 - f.side);
    return [...list.map(t => ({label: t.key === f.key ? 'ITSELF' : t.name, target: t.key,
      sub: m.kind === 'heal' ? `HP ${t.hp}/${t.max}` : `~${Math.round(battle.estimate(f, id, t))} dmg${multWord(A.multiplier(m.element, t.element))}`})), {label: 'BACK', back: true}];
  }
  const swapCells = (f, taken) => [...battle.bench(f.side).filter(r => !taken.includes(r.key)).map(r => ({label: r.name, with: r.key, sub: `${A.ELEMENT_NAMES[r.element]} · HP ${r.hp}/${r.max}`})), {label: 'BACK', back: true}];

  // you choose with the box
  function chooseFor(o) {
    if (playing || spectate || agentRun || helperPending || !battle || !o) return;
    const f = battle.find(o.key);
    cbox.show(true);
    openKey = o.key; renderOrders();
    boxText(`What will <b>${f.name}</b> do?`);
    const taken = () => orders.filter(q => q !== o && q.action && q.action.type === 'swap').map(q => q.action.with);
    const done = action => { o.action = action; const next = orders.find(q => !q.action); if (next) chooseFor(next); else ready(); };
    const main = () => boxMenu(mainCells(f, true), {interactive: true, onBack: () => { const i = orders.indexOf(o); if (i > 0) chooseFor(orders[i-1]); }, onPick: c => {
      if (c.go === 'fight') fight(); else if (c.go === 'swap') swap(); else if (c.go === 'guard') done({type: 'guard'}); else autoChoose();
    }});
    const fight = () => boxMenu(moveCells(f), {interactive: true, onPick: c => {
      if (c.back) return main();
      const m = A.MOVES[c.move];
      if (m.kind === 'sweep' || m.kind === 'focus') return done({type: 'move', move: c.move, target: null});
      boxMenu(targetCells(f, c.move), {interactive: true, onPick: t => (t.back ? fight() : done({type: 'move', move: c.move, target: t.target}))});
    }});
    const swap = () => boxMenu(swapCells(f, taken()), {interactive: true, onPick: c => (c.back ? main() : done({type: 'swap', with: c.with}))});
    main();
  }
  function ready() {
    cbox.show(true);
    openKey = null; renderOrders();
    boxText('Everyone is ready.');
    boxMenu([{label: 'GO', go: 'go', info: 'Play the round.'}, {label: 'REDO', go: 'redo', info: 'Choose again from the first fighter.'}],
      {interactive: true, onBack: () => chooseFor(orders[orders.length-1]), onPick: c => { if (c.go === 'go') playRound(); else { orders.forEach(q => { q.action = null; }); chooseFor(orders[0]); } }});
  }

  // an agent chooses: the cursor walks to each option and presses it, so you see what it picked
  async function walkCursor(to, valid) {
    let c=cmd.cursor;
    while(c!==to && valid()){
      if(c%2!==to%2)c+=to%2>c%2?1:-1;else c+=to>c?2:-2;
      setCursor(c);await sleep(SPEED);
    }
  }
  async function showChoices(side, list, who) {
    const current=battle, run=agentRun, watching=spectate, helper=helperPending;
    const valid=()=>battle===current&&activeScreen==='s-battle'&&agentRun===run&&spectate===watching&&helperPending===helper;
    const taken = [];
    for (const o of list) {
      if(!valid())return;
      const f = current.find(o.key), a = o.action;
      if (!f || !a) continue;
      boxText(`${who}<br>What will <b>${f.name}</b> do?`);
      const steps = [], main = mainCells(f, false);
      if (a.type === 'guard') steps.push([main, 2]);
      else if (a.type === 'swap') { steps.push([main, 1]); const sc = swapCells(f, taken); steps.push([sc, Math.max(0, sc.findIndex(c => c.with === a.with))]); taken.push(a.with); }
      else {
        steps.push([main, 0]);
        const mc = moveCells(f); steps.push([mc, Math.max(0, mc.findIndex(c => c.move === a.move))]);
        const m = A.MOVES[a.move];
        if (a.target && m.kind !== 'sweep' && m.kind !== 'focus') { const tc = targetCells(f, a.move); steps.push([tc, Math.max(0, tc.findIndex(c => c.target === a.target))]); }
      }
      for (const [cells, idx] of steps) {
        if(!valid())return;boxMenu(cells);await sleep(SPEED*1.5);
        if(!valid())return;await walkCursor(idx,valid);await sleep(SPEED);
        if(!valid())return;press(idx);await sleep(SPEED*2);
      }
    }
  }
  async function agentChooses() {
    const run = agentRun; if (!run) return;
    cmd.interactive = false; boxText(`${agentName(run.id)} is thinking…`); boxMenu([]); thinking(0);
    await sleep(200);
    const mine = await run.agent.plan(battle, 0);
    if (agentRun !== run || !battle) return;
    showAnalysis(0, run.agent, mine);
    await showChoices(0, mine, agentName(run.id));
    if (agentRun !== run || !battle) return;
    orders = mine.map(q => ({key: q.key, action: q.action}));
    playRound();
  }
  async function autoChoose() {
    if (!manualBattleWaiting()) return;
    const id = $('helper').value, current = battle, ticket = {};
    helperPending = ticket;
    const valid = () => battle === current && helperPending === ticket && activeScreen === 's-battle';
    cmd.interactive = false; boxText(`${agentName(id)} is thinking…`); boxMenu([]);
    try {
      const helper = await getAgent(id); if (!valid()) return;
      const mine = await helper.plan(current, 0); if (!valid()) return;
      showAnalysis(0, helper, mine, `You · helper ${agentName(id)}`);
      await showChoices(0, mine, agentName(id)); if (!valid()) return;
      const byKey = Object.fromEntries(mine.map(q => [q.key, q.action]));
      orders = mine.map(q => ({key: q.key, action: q.action})).concat(orders.filter(o => !byKey[o.key]).map(o => ({key: o.key, action: {type: 'guard'}})));
      helperPending = null; ready();
    } catch (e) {
      if (valid()) { helperPending = null; log('The helper failed: ' + e.message); restoreManualMenu(); }
    } finally { if (helperPending === ticket) helperPending = null; }
  }
  $('auto').addEventListener('click', () => { if (!playing && !spectate) autoChoose(); });
  $('fight').addEventListener('click', playRound);

  // ---- playing a round ----
  function log(text) {
    const p = document.createElement('p'); p.innerHTML = text; $('log').prepend(p); while ($('log').children.length > 5) $('log').lastChild.remove();
    if (playing || (battle && battle.winner != null)) { boxText(text); boxMenu([]); }
  }
  const nameOf = key => { const f = battle.find(key); return spectate ? `${f.name} (${f.side ? 'right' : 'left'})` : `${f.side ? 'Their' : 'Your'} ${f.name}`; };
  let resolved = false;   // the engine has played this round and the page is replaying it
  async function playRound() {
    playing = true; openKey = null; resolved = false;
    if (!spectate) renderOrders();
    if (spectate) thinking(0);
    const ours = spectate ? await spectate.agents[0].plan(battle, 0) : orders.map(o => ({key: o.key, action: o.action}));
    if (!battle) return;
    if (spectate) showAnalysis(0, spectate.agents[0], ours);
    else if (!agentRun && !analysisFromHelper) showAnalysis(0, null, ours);
    analysisFromHelper = false;
    thinking(1);
    const enemy = spectate ? spectate.agents[1] : opponentAgent;
    const theirs = await enemy.plan(battle, 1);
    if (!battle) return;
    showAnalysis(1, enemy, theirs);
    addMoves(battle.round + 1, ours, theirs);
    if (spectate) { const sp = spectate; cmd.interactive = false; await showChoices(0, ours, `Left · ${agentName(sp.ids[0])}`); if (spectate !== sp || !battle) return; await showChoices(1, theirs, `Right · ${agentName(sp.ids[1])}`); if (spectate !== sp || !battle) return; }
    cmd.interactive = false; boxMenu([]);
    const before = {}, activeBefore = battle.sides.map(x => x.active.slice());
    for (const side of battle.sides) for (const f of side.fighters) before[f.key] = f.hp;
    // the engine resolves the whole round at once; we rewind health and the field, then replay its events
    const events = battle.playRound([ours, theirs]); resolved = true;
    const after = {}, activeAfter = battle.sides.map(x => x.active.slice());
    for (const side of battle.sides) for (const f of side.fighters) { after[f.key] = f.hp; f.hp = before[f.key]; }
    battle.sides.forEach((x, k) => { x.active = activeBefore[k].slice(); });
    const mid = f => { const p = placeOf(f) || view[f.key].last || [480, 300]; return [p[0], p[1] - battleSpriteSize()/2]; };
    for (const [idx, e] of events.entries()) {
      if (!battle) return;   // the battle was closed (mode switch) while replaying
      if (e.type === 'guard') { view[e.actor].guard = true; log(`${nameOf(e.actor)} guards.`); await sleep(350); continue; }
      if (e.type === 'focus') { const f = battle.find(e.actor), p = placeOf(f); FX.focus(mid(f)); floats.push({text: 'Focus', x: p[0], y: p[1] - 140, colour: '#ffd34d', t: 0}); log(`${nameOf(e.actor)} focuses.`); await sleep(650); continue; }
      if (e.type === 'swap') {
        const f = battle.find(e.actor), into = battle.find(e.into), s = battle.sides[f.side];
        view[f.key].alpha = 1; FX.puff(mid(f));
        for (let a = 1; a >= 0; a -= 0.1) { view[f.key].alpha = a; await sleep(25); }
        const at = s.active.indexOf(s.fighters.indexOf(f)); s.active[at] = s.fighters.indexOf(into);
        view[into.key].alpha = 0; for (let a = 0; a <= 1; a += 0.1) { view[into.key].alpha = a; await sleep(25); } view[into.key].alpha = 1; view[f.key].alpha = 1;
        log(`${nameOf(f.key)} swaps out for ${into.name}.`); await sleep(300); continue;
      }
      if (e.type === 'enter') {
        const f = battle.find(e.actor), gone = battle.find(e.replacing), s = battle.sides[f.side];
        const at = s.active.indexOf(s.fighters.indexOf(gone)); if (at >= 0) s.active[at] = s.fighters.indexOf(f);
        FX.puff(mid(f)); view[f.key].alpha = 0; for (let a = 0; a <= 1; a += 0.1) { view[f.key].alpha = a; await sleep(25); } view[f.key].alpha = 1;
        log(`${nameOf(f.key)} steps in.`); await sleep(300); continue;
      }
      const actor = battle.find(e.actor), m = A.MOVES[e.move], dir = actor.side === 0 ? 1 : -1;
      // a sweep makes one hit event per foe: the wind-up only plays once
      const prev = events[idx - 1], sweepCont = m.kind === 'sweep' && prev && prev.actor === e.actor && prev.move === e.move;
      if (!sweepCont) for (let k = 0; k <= 6; k++) { view[actor.key].dx = dir * 40 * Math.sin(k / 6 * Math.PI); await sleep(22); }
      if (e.type === 'heal') {
        const t = battle.find(e.target), p = placeOf(t);
        t.hp = Math.min(t.max, t.hp + e.amount);
        FX.heal(mid(t));
        floats.push({text: '+' + e.amount, x: p[0], y: p[1] - 70, colour: '#8cf0a0', t: 0});
        log(`${nameOf(actor.key)} uses ${m.name} on ${t.key === actor.key ? 'itself' : t.name}: +${e.amount} HP.`);
        await sleep(650); continue;
      }
      // a hit
      const t = battle.find(e.target), p = placeOf(t), kind = m.element || 'plain';
      await FX.cast(kind, mid(actor), mid(t), sweepCont ? 160 : 300);
      FX.impact(kind, mid(t), e.mult >= 2);
      t.hp = Math.max(0, t.hp - e.damage);
      if (e.drained) { actor.hp = Math.min(actor.max, actor.hp + e.drained); FX.drain(mid(t), mid(actor)); }
      view[t.key].flash = 1;
      floats.push({text: String(e.damage), x: p[0], y: p[1] - 70, colour: '#ffffff', t: 0, big: e.mult >= 2});
      if (e.mult !== 1) floats.push({text: e.mult >= 2 ? 'Strong!' : 'Weak', x: p[0], y: p[1] - 105, colour: e.mult >= 2 ? '#ffd34d' : '#bfbfbf', t: 0});
      let line = `${nameOf(actor.key)} uses ${m.name} on ${t.name}: ${e.damage} damage`;
      if (e.mult >= 2) line += ', strong hit'; else if (e.mult <= 0.5) line += ', weak hit';
      if (e.guarded) line += ' (guarded)';
      if (e.drained) line += `, drains ${e.drained}`;
      log(line + '.');
      await sleep(sweepCont || (events[idx + 1] && events[idx + 1].actor === e.actor && events[idx + 1].move === e.move && m.kind === 'sweep') ? 260 : 600);
      if (e.ko) { FX.ko(mid(t)); for (let a = 1; a >= 0; a -= 0.1) { view[t.key].alpha = a; await sleep(30); } log(`${nameOf(t.key)} is knocked out!`); await sleep(250); }
      if (e.target && events.indexOf(e) === events.length - 1) await sleep(100);
    }
    if (!battle) return;
    // settle on the engine's final state
    for (const side of battle.sides) for (const f of side.fighters) { f.hp = after[f.key]; view[f.key].guard = false; if (f.hp > 0) view[f.key].alpha = 1; }
    battle.sides.forEach((s, k) => { s.active = activeAfter[k]; });
    playing = false; resolved = false;
    if (spectate) { if (battle.winner != null || battle.round >= 60) finishSpectate(); return; }
    if (battle.winner != null) return finish(battle.winner === 0);
    newRound();
  }

  function finishSpectate() {
    const w = battle.winner, r = $('result'); r.hidden = false;
    const label = w === 0 ? `${agentName(spectate.ids[0])} wins` : w === 1 ? `${agentName(spectate.ids[1])} wins` : 'A draw';
    const llmNote = spectate.agents.filter(a => a.stats).map(a => `${a.name}: ${a.stats.calls} calls${a.stats.repaired ? `, ${a.stats.repaired} unusable answers replaced by Guard` : ''}${a.stats.error ? ` (last error: ${a.stats.error})` : ''}`).join('; ');
    r.innerHTML = `<h2 class="sc">${label}</h2><p class="note2">${battle.round} rounds.${llmNote ? ' ' + llmNote + '.' : ''}</p>`;
    $('battle-actions').innerHTML = `<div class="bactions"><button class="rbtn" id="sp-again" type="button">Watch again, new teams</button><button class="rbtn alt" id="sp-back" type="button">Back</button></div>`;
    const {ids, format, back} = spectate;
    $('sp-again').addEventListener('click', () => startSpectate(ids, format));
    $('sp-back').addEventListener('click', () => { spectate = null; battle = null; intro(versusIntro); });
  }

  // ---- after a battle: experience and levels ----
  function finish(won) {
    const o = A.OPPONENTS[scene];
    $('plan').hidden = true;
    const rows = save.party.map(m => {
      const took = fought.includes(m), xp = m.level >= A.MAX_LEVEL ? 0 : A.battleXp(won, o.level, took), from = m.level;
      const gained = A.addXp(m, xp);
      return {m, took, xp, from, gained};
    });
    if (won) save.beaten = Math.max(save.beaten, scene + 1);
    store();
    const r = $('result'); r.hidden = false;
    r.innerHTML = `<h2 class="sc">${won ? 'Victory!' : 'Beaten…'}</h2><p class="note2">${won
      ? (scene === 4 ? 'The Keeper steps aside. Walk on to the altar at the shrine.' : `${o.name} steps aside. The road east is open.`)
      : 'Your team rests and is healed. They keep what they learned; talk to the opponent again when you are ready.'}</p>`;
    for (const x of rows) {
      const d = document.createElement('div'); d.className = 'xp';
      d.appendChild(iconCanvas(x.m.id, 44));
      const frac = x.m.level >= A.MAX_LEVEL ? 1 : x.m.xp / A.xpToNext(x.m.level);
      d.insertAdjacentHTML('beforeend', `<div><b>${A.BY_ID[x.m.id].name}</b> · Lv ${x.m.level}${x.gained ? ` <em>level up! ${x.from} → ${x.m.level}</em>` : ''}${x.m.level >= A.MAX_LEVEL && !x.gained ? ' (max)' : ''}<br>${x.xp ? `+${x.xp} xp${x.took ? '' : ' (watched)'}` : 'no xp'}<div class="bar"><i style="width:${Math.round(frac * 100)}%"></i></div></div>`);
      r.appendChild(d);
    }
    const b = document.createElement('button'); b.type = 'button'; b.className = 'rbtn'; b.textContent = 'Back to the road';
    b.addEventListener('click', () => { row.remove(); battle = null; openMap(false,won?scene:null); });
    const row = document.createElement('div'); row.className = 'bactions'; row.appendChild(b); $('battle-actions').appendChild(row);
    log(won ? `You beat ${o.name}!` : `${o.name} wins this time.`);
    if (agentRun) {
      agentRun.stats.battles++; if (!won) agentRun.stats.losses++;
      runStatus();
      if (agentRun.stats.losses >= 30) return finishRun(true);
      setTimeout(() => { if (agentRun && b.isConnected) b.click(); }, 1800 / speedF());
    }
  }

  // ---- an agent plays the whole journey ----
  async function startRun() {
    if (agentRun) return;
    const id = $('run-agent').value, agent = await getAgent(id);
    agentRun = {id, agent, userSave: save, stats: {battles: 0, losses: 0}, t0: Date.now()};
    save = {party: A.randomTeam(6).map(x => ({id: x, level: 1, xp: 0})), beaten: 0, pos: {...START}, done: false};
    $('run-start').hidden = true; $('run-stop').hidden = false;
    for (const id2 of ['run-agent', 'run-enemy']) $(id2).disabled = true;
    runStatus(); openMap(false);
  }
  function runStatus() {
    if (!agentRun) return;
    const st = agentRun.stats;
    $('run-status').textContent = `${agentName(agentRun.id)} vs ${agentName($('run-enemy').value)} enemies · ${save.beaten} of 5 won · ${st.battles} battles fought, ${st.losses} lost`;
  }
  // walk one step along the shortest path to the next opponent (or the altar)
  function agentStep() {
    const goal = save.beaten < 5 ? GATES[save.beaten] : ALTAR, start = walker.pos;
    const key = (x, y) => x + ',' + y, prev = new Map([[key(start.x, start.y), null]]), q = [start];
    while (q.length) {
      const p = q.shift();
      if (p.x === goal.x && p.y === goal.y) break;
      for (const [dx, dy] of [[1, 0], [0, -1], [0, 1], [-1, 0]]) {
        const x = p.x + dx, y = p.y + dy, k = key(x, y);
        if (prev.has(k)) continue;
        const isGoal = x === goal.x && y === goal.y;
        if (!isGoal && (blocked(x, y) || trainerAt(x, y) || grid[y][x] === 'A')) continue;
        prev.set(k, p); q.push({x, y});
      }
    }
    let node = goal, before = prev.get(key(goal.x, goal.y));
    if (before === undefined) return finishRun(true);
    while (before && !(before.x === start.x && before.y === start.y)) { node = before; before = prev.get(key(node.x, node.y)); }
    const dir = node.x > start.x ? 'right' : node.x < start.x ? 'left' : node.y > start.y ? 'down' : 'up';
    tryStep(dir);
  }
  function finishRun(gaveUp = false) {
    if (!agentRun) return;
    const r = agentRun, st = r.stats, levels = save.party.map(m => `${A.BY_ID[m.id].name} Lv ${m.level}`).join(', ');
    const msg = gaveUp
      ? `<b>${agentName(r.id)}</b> stopped after ${st.battles} battles (${st.losses} lost), having beaten ${save.beaten} of 5 opponents.`
      : `<b>${agentName(r.id)}</b> finished the journey against ${agentName($('run-enemy').value)} enemies: ${st.battles} battles, ${st.losses} lost, in ${Math.round((Date.now() - r.t0) / 1000)} s.<br>Team: ${levels}.`;
    stopRun(msg);
  }
  function stopRun(msg) {
    if (!agentRun) return;
    save = agentRun.userSave; agentRun = null; battle = null; busy = false; rally = null;
    $('run-start').hidden = false; $('run-stop').hidden = true;
    for (const id2 of ['run-agent', 'run-enemy']) $(id2).disabled = false;
    $('run-status').textContent = 'The agent picks a random team, walks the road and fights all five battles. Your own journey is kept safe.';
    intro(msg || 'Stopped. Pick an agent and press Start to run it again.');
  }

  // ---- the analysis panel: what each side is thinking, and the moves so far (like a chess engine view) ----
  let analysisFromHelper = false;
  const esc = t => String(t).replace(/[&<>]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'}[c]));
  let anLabels = ['You', 'Enemy'];
  function resetAnalysis(labels) {
    anLabels = labels;
    const history = $('moves'); history.replaceChildren(); history.scrollTop = 0;
    setEval(0, '');
    for (const side of [0, 1]) $('an-' + side).innerHTML = `<div class="who"><b>${esc(labels[side])}</b><span>${side ? 'right' : 'left'}</span></div><div class="note3">Waiting for the first round.</div>`;
  }
  function thinking(side) { const el = $('an-' + side); el.classList.add('thinking'); const n = el.querySelector('.note3'); if (n) n.textContent = 'Thinking…'; }
  function setEval(v, label) {
    // the bar shows the left side's share: an even battle is half and half
    const pct = Math.round(50 + 50 * Math.max(-1, Math.min(1, v)));
    const fill = $('eval-fill'), narrow = matchMedia('(max-width: 980px)').matches;
    fill.style.height = narrow ? '100%' : pct + '%'; fill.style.width = narrow ? pct + '%' : '';
    $('eval-num').textContent = v ? (v > 0 ? '+' : '') + v.toFixed(1) : '';
    $('evalbar').title = label ? `Left side ${pct}% by ${label}` : 'Even';
  }
  function showAnalysis(side, agent, orders, label) {
    const el = $('an-' + side); el.classList.remove('thinking');
    if (label) analysisFromHelper = true;
    const L = agent && agent.last;
    let html = `<div class="who"><b>${esc(label || anLabels[side])}</b><span>${side ? 'right' : 'left'}</span></div>`;
    if (!L) html += orders.map(o => `<div class="line best"><span>${esc(AG.actionText(battle, o))}</span><span>chosen</span></div>`).join('');
    else {
      html += L.lines.slice(0, 9).map(l => `<div class="line${l.best ? ' best' : ''}"><span>${esc(l.text)}</span><span>${esc(l.score)}</span></div>`).join('');
      if (L.eval != null) html += `<div class="note3">Thinks it stands ${L.eval >= 0 ? '+' : ''}${L.eval.toFixed(2)} (${esc(L.evalLabel)})</div>`;
      if (L.note) html += `<div class="note3">${esc(L.note)}</div>`;
      if (L.eval != null) setEval(side === 0 ? L.eval : -L.eval, `${agent.name}, ${L.evalLabel}`);
    }
    el.innerHTML = html;
  }
  function addMoves(round, ours, theirs) {
    const li = document.createElement('li');
    li.innerHTML = `<em>${esc(AG.planText(battle, ours))}</em><br>${esc(AG.planText(battle, theirs))}`;
    const history = $('moves');
    // Follow the latest move inside the history's own scroll container, never
    // scroll the document (especially important for stacked mobile layouts).
    const follow = history.scrollHeight - history.clientHeight - history.scrollTop <= 4;
    li.value = round; history.appendChild(li);
    if (follow) history.scrollTop = history.scrollHeight;
    // A viewer who intentionally scrolled back to read older moves stays there.
  }

  // ---- modes ----
  const versusIntro = 'Choose two agents and a format above, then press <b>Watch</b>. The panel beside the battle shows what each one is thinking.';
  function intro(html) { $('intro').innerHTML = html; show('s-intro'); }
  let mode = 'play';
  const modeGroup=m=>m==='play'?'play':'watch';
  const rememberedMode={play:'play',watch:'agent'};
  function showMode(m){
    const group=modeGroup(m);rememberedMode[group]=m;
    for(const key of ['play','watch']){
      const active=key===group,b=$('tab-'+key);b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;
      $(key+'-modes').hidden=!active;
    }
    for(const b of document.querySelectorAll('#modes button')){
      const active=b.dataset.mode===m;b.classList.toggle('on',active);b.setAttribute('aria-pressed',String(active));
    }
  }
  function chooseGroup(group){if(modeGroup(mode)!==group)setMode(rememberedMode[group]);}
  for(const group of ['play','watch']){
    const tab=$('tab-'+group);
    tab.addEventListener('click',()=>chooseGroup(group));
    tab.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();e.stopPropagation();
      const next=e.key==='Home'?'play':e.key==='End'?'watch':group==='play'?'watch':'play';
      chooseGroup(next);$('tab-'+next).focus();
    });
  }
  function setMode(m) {
    if (agentRun && m !== 'agent') stopRun();
    if (spectate && m !== 'versus') { spectate = null; battle = null; }
    mode = m;
    showMode(m);
    for (const k of ['play', 'agent', 'versus']) $('bar-' + k).hidden = k !== m;
    if (m === 'play') { battle = null; if (save) openMap(false); else openPicker(); }
    if (m === 'agent' && !agentRun) intro('Pick an agent and the brain of the enemies above, then press <b>Start</b>. It plays the whole journey: walking, choosing who fights, and every order in every battle.');
    if (m === 'versus') intro(versusIntro);
  }
  for (const b of document.querySelectorAll('#modes button')) b.addEventListener('click', () => {if(b.dataset.mode!==mode)setMode(b.dataset.mode);});
  $('run-start').addEventListener('click', () => startRun().catch(e => alert(e.message)));
  $('run-stop').addEventListener('click', () => stopRun());

  // ---- agents section ----
  for (const sel of ['helper', 'ag-a', 'ag-b', 'enemy-brain', 'run-agent', 'run-enemy']) {
    const el = $(sel);
    for (const [id, label] of AGENT_LIST) { const o = document.createElement('option'); o.value = id; o.textContent = label; el.appendChild(o); }
  }
  $('helper').value = 'tactics'; $('ag-a').value = 'uct'; $('ag-b').value = 'tactics'; $('enemy-brain').value = 'tactics'; $('run-agent').value = 'uct'; $('run-enemy').value = 'tactics';
  $('ag-watch').addEventListener('click', () => startSpectate([$('ag-a').value, $('ag-b').value], +$('ag-format').value).catch(e => alert(e.message)));
  (function llmForm() {
    const c = llmSettings();
    $('llm-provider').value = c.provider || 'anthropic'; $('llm-key').value = c.key || ''; $('llm-model').value = c.model || ''; $('llm-base').value = c.base || '';
    const saveIt = () => { try { localStorage.setItem(LLM_KEY, JSON.stringify({provider: $('llm-provider').value, key: $('llm-key').value.trim(), model: $('llm-model').value.trim(), base: $('llm-base').value.trim()})); } catch {} $('llm-status').textContent = 'Saved in this browser only.'; };
    for (const id of ['llm-provider', 'llm-key', 'llm-model', 'llm-base']) $(id).addEventListener('change', saveIt);
    $('llm-forget').addEventListener('click', () => { try { localStorage.removeItem(LLM_KEY); } catch {} $('llm-key').value = ''; $('llm-status').textContent = 'Key removed.'; });
  })();
  fetch('results.json?v=1').then(r => (r.ok ? r.json() : null)).then(res => {
    if (!res) return;
    const order = res.names.map((n, i) => i).sort((x, y) => res.elo[y] - res.elo[x]);
    const head = `<tr><th>Agent</th><th>Elo</th><th>vs Tactics</th></tr>`;
    const t = res.names.indexOf('tactics');
    $('tourney').innerHTML = head + order.map(i => `<tr><td>${agentName(res.names[i])}</td><td><b>${res.elo[i]}</b></td><td>${i === t ? '–' : Math.round(100 * res.table[i][t]) + '%'}</td></tr>`).join('');
    $('tourney-note').textContent = res.note || '';
  }).catch(() => {});

  // ---- start ----
  load();
  if (save) openMap(false); else openPicker();
})();
