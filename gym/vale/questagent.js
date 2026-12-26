// Ember Vale journey agent: plays the whole adventure, from the village to the Ember Trial.
// Two layers, so each can be reused or replaced on its own:
//   - a planner: reads the quest stage (g.stage()) and picks the next goal (open the bow chest, shoot the eye, bomb the wall...)
//   - a navigator: breadth-first search over every room's tiles, through doors, stairs and screen edges
// Fights are handed to the arena agent (ValeAgent), which chooses weapons. a.thought says what it is doing and why.
//   const a = ValeQuestAgent.create();  g.input = a.act(g);
(function (root) {
  const isNode = typeof module === 'object' && module.exports;
  const Fight = isNode ? require('./agent.js') : root.ValeAgent;
  const World = isNode ? require('./world.js') : root.ValeWorld;
  const T = 16, COLS = 15, ROWS = 10;
  const cx = e => e.x + e.w / 2, cy = e => e.y + e.h / 2;
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const FACE_OF = {'1,0': 'right', '-1,0': 'left', '0,1': 'down', '0,-1': 'up'};
  const BLOCKERS = ['chest', 'npc', 'sign', 'heir', 'eye', 'crystal'];
  const MUST_CLEAR = (g, r) => r === 'arena:0,0' || r === 'dun:0,-2' || (!!World.ROOMS[r].onClear && !g.state.flags['clear:' + r]);

  function create(profileId='balanced',{race=false}={}) {
    const profile=Fight.PROFILES[profileId]||Fight.PROFILES.balanced;
    let fight = Fight.create(profileId);
    let behind=false;
    const roomMemory=new Map(), recovered=new Set();let lastRoom=null, recovery=null;
    const a = {thought: {state: 'plan', weapon: 'none', target: null, why: ''}, goal: null, held: {}, stuck: 0, last: null, bombWait: 0, cut: 0};
    const press = (k, inp) => { if (!a.held[k]) inp[k] = true; a.held[k] = !!inp[k]; };
    const think = (state, why, weapon = 'none', target = null) => { a.thought = {state, weapon, target, why, goal: a.goal && a.goal.label}; };

    // ---- the map, as the agent knows it: room layouts plus doors opened so far ----
    function blocked(g, room, x, y) {
      const st = g.state;
      if(room===st.room&&st.shared&&g.peerPositions().some(p=>Math.floor(cx(p)/T)===x&&Math.floor(cy(p)/T)===y))return true;
      if (room === st.room) return st.ents.some(e => BLOCKERS.includes(e.k) && Math.floor((e.x + 1) / T) === x && Math.floor((e.y + 1) / T) === y);
      return (World.ROOMS[room].spawns || []).some(s => BLOCKERS.includes(s.k) && s.x === x && s.y === y);
    }
    function walkable(g, room, x, y) {
      const ch = g.tileIn(room, x, y);
      if (ch === 'b') return true;                    // bushes: cut through them
      if (g.WALK_SOLID.includes(ch) || ch === 'p') return false;
      return !blocked(g, room, x, y);
    }
    // neighbours of a tile: walk, cross a screen edge, or get carried by stairs and doorways
    function* next(g, room, x, y) {
      for (const [dx, dy] of DIRS) {
        let nx = x + dx, ny = y + dy, nr = room;
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) {
          const [ar, xy] = room.split(':'), [rx, ry] = xy.split(',').map(Number);
          const k = `${ar}:${rx + (nx < 0 ? -1 : nx >= COLS ? 1 : 0)},${ry + (ny < 0 ? -1 : ny >= ROWS ? 1 : 0)}`;
          if (!World.ROOMS[k]) continue;
          nr = k; nx = (nx + COLS) % COLS; ny = (ny + ROWS) % ROWS;
        }
        if (!walkable(g, nr, nx, ny)) continue;
        if(g.tileIn(nr,nx,ny)==='I'){
          let lx=nx,ly=ny;
          while(g.tileIn(nr,lx,ly)==='I'){
            const ax=lx+dx,ay=ly+dy;
            if(ax<0||ay<0||ax>=COLS||ay>=ROWS||!walkable(g,nr,ax,ay))break;
            lx=ax;ly=ay;
          }
          yield {room:nr,x:nx,y:ny,to:[nr,lx,ly]};continue;
        }
        const ch = g.tileIn(nr, nx, ny), w = World.ROOMS[nr].warps && World.ROOMS[nr].warps[nx + ',' + ny];
        if (w && 'uKg'.includes(ch)) yield {room: nr, x: nx, y: ny, to: [w.room, w.x, w.y]};
        else yield {room: nr, x: nx, y: ny};
      }
    }
    // shortest route from where I stand to any goal tile; returns the first step
    function route(g, goals) {
      const st = g.state, P = st.player, sx = Math.floor(cx(P) / T), sy = Math.floor(cy(P) / T);
      const want = new Set(goals.map(([r, x, y]) => `${r}|${x}|${y}`)), start = `${st.room}|${sx}|${sy}`;
      if (want.has(start)) return {here: true};
      const prev = new Map([[start, null]]), q = [[st.room, sx, sy]];
      while (q.length) {
        const [r, x, y] = q.shift();
        for (const n of next(g, r, x, y)) {
          const land = n.to ? n.to : [n.room, n.x, n.y], k = `${land[0]}|${land[1]}|${land[2]}`;
          if (prev.has(k)) continue;
          prev.set(k, {from: `${r}|${x}|${y}`, step: n});
          if (want.has(k) || (n.to && g.tileIn(n.room,n.x,n.y)!=='I' && want.has(`${n.room}|${n.x}|${n.y}`))) {
            let cur = k; while (prev.get(cur).from !== start) cur = prev.get(cur).from;
            return {step: prev.get(cur).step, length: [...prev.keys()].length};
          }
          q.push(land);
        }
      }
      return null;
    }

    // can I walk up to this foe within the room?
    function reachable(g, e) {
      const st = g.state, P = st.player, room = st.room, sx = Math.floor(cx(P) / T), sy = Math.floor(cy(P) / T);
      const ex = Math.floor(cx(e) / T), ey = Math.floor(cy(e) / T), seen = new Set([sx + ',' + sy]), q = [[sx, sy]];
      while (q.length) {
        const [x, y] = q.shift();
        if (Math.abs(x - ex) + Math.abs(y - ey) <= 1) return true;
        for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || seen.has(k) || !walkable(g, room, nx, ny)) continue; seen.add(k); q.push([nx, ny]); }
      }
      return false;
    }
    // first step of the shortest path inside this room to a tile next to (ex, ey)
    function localStep(g, ex, ey) {
      const st = g.state, P = st.player, room = st.room, sx = Math.floor(cx(P) / T), sy = Math.floor(cy(P) / T);
      const prev = new Map([[sx + ',' + sy, null]]), q = [[sx, sy]];
      while (q.length) {
        const [x, y] = q.shift();
        if (Math.abs(x - ex) + Math.abs(y - ey) <= 1 && (x !== sx || y !== sy)) {
          let k = x + ',' + y; while (prev.get(k) !== sx + ',' + sy && prev.get(k) !== null) k = prev.get(k);
          return k.split(',').map(Number);
        }
        for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || prev.has(k) || !walkable(g, room, nx, ny)) continue; if ((nx === 0 || ny === 0 || nx === COLS - 1 || ny === ROWS - 1) && !(nx === ex && ny === ey)) continue; /* never detour through a doorway mid-fight */ prev.set(k, x + ',' + y); q.push([nx, ny]); }
      }
      return null;
    }
    // ---- the planner: the next goal for each quest stage ----
    const ent = (g, k, f = () => true) => g.state.ents.find(e => e.k === k && f(e));
    const tilesOf = (room, ch) => { const out = []; World.ROOMS[room].rows.forEach((row, y) => [...row].forEach((c, x) => { if (c === ch) out.push([x, y]); })); return out; };
    // stand next to (x, y) and face it
    const beside = (room, x, y, act, label) => ({label, act, target: [x, y], room, stand: DIRS.map(([dx, dy]) => [room, x - dx, y - dy, FACE_OF[`${dx},${dy}`]])});
    function purchase(g, urgent=false){
      const P=g.state.player, offers=g.shopOffers(), has=id=>offers.some(o=>o.id===id&&o.enabled);
      if(has('axe')&&P.items.axeUnlocked&&!P.items.axe)return 'axe';
      if(has('emergency-arrow'))return 'emergency-arrow';
      if(has('emergency-bomb'))return 'emergency-bomb';
      if(has('arrows')&&P.arrows<=(urgent?0:5))return 'arrows';
      if(has('bombs')&&P.bombs<=(urgent?0:2))return 'bombs';
      if(!urgent&&g.state.room!=='over:0,0'&&has('heal')&&P.hp/P.maxHp<=profile.healAt)return 'heal';
      if(!urgent&&has('blade'))return 'blade';
      return null;
    }
    function plan(g) {
      const st = g.state, P = st.player, stage = g.stage(), here = st.room;
      if(!P.items.axeUnlocked&&(st.flags['clear:over:-1,2']||(here==='over:-1,2'&&ent(g,'chest',e=>e.item==='axe'&&!e.open))))return beside('over:-1,2',7,5,'talk','claim earned throwing axe before any healing detour');
      if(recovery)return recovery.goal;
      const urgent=(stage==='eye'&&!st.flags.gate&&P.arrows===0)||(stage==='wall'&&P.bombs===0);
      for(const m of World.MERCHANTS){
        if((m.room===here&&purchase(g))||(urgent&&purchase(g,true)&&m.room===(stage==='eye'?'over:0,0':'dun:0,0'))){
          const goal=beside(m.room,m.x,m.y,'talk','visit '+m.name+' for supplies');
          if(route(g,goal.stand))return goal;
        }
      }
      const openChest = (room, id, x, y, label) => beside(room, x, y, 'talk', label);
      // Equipment-oriented profiles know about the optional coastal quest.
      // In races only treasure seekers take the detour; other racers stay focused.
      // Its slot is after the bow and before the fortress: never turn back for it from the gate, the dungeon or the finale.
      const coast=stage==='eye'&&(P.items.tideQuest||P.items.tidePearl||(!st.flags.gate&&here!=='over:2,-2'));
      if(coast&&P.items.bow&&!P.items.frostWand&&(!race||profileId==='treasure')){
        if(P.items.tidePearl)return beside('over:-2,0',6,3,'talk','return the tide pearl to Oshara for the Frost Wand');
        if(!P.items.tideQuest)return beside('over:-2,0',6,3,'talk','learn the ice quest from Shaman Oshara');
        if(st.flags['clear:over:-2,1'])return openChest('over:-2,1','tide-pearl',7,8,'claim the earned tide pearl');
        return {label:'defeat the pearl reef guardians',act:'arrive',room:'over:-2,1',stand:[['over:-2,1',7,5]]};
      }
      if(P.items.bow&&!race&&!P.items.axeUnlocked){
        const arena='over:-1,2';
        if(here===arena&&ent(g,'chest',e=>e.item==='axe'&&!e.open))return openChest(arena,'knight-axe',7,5,'claim the knight arena throwing axe');
        return {label:'defeat the village knight to earn the axe',act:'arrive',room:arena,stand:[[arena,7,6]]};
      }
      if(P.items.bow&&!race&&profileId==='survival'&&!P.items.recipeDone){return P.items.recipe?beside('over:0,1',9,6,'talk','return Mira’s recipe'):openChest('over:1,-2','mira-recipe',11,8,'recover Mira’s recipe');}
      if(P.items.bow&&!race&&profileId==='survival'&&!P.items.oreDone){return P.items.ore?beside('over:-1,0',9,5,'talk','return redstone ore to Rowan'):openChest('over:2,0','rowan-ore',10,1,'recover redstone ore');}
      switch (stage) {
        case 'bow': return P.items.manuscript ? beside('over:0,0',11,6,'talk','return the manuscript to Vaelric for the bow') : openChest('over:1,-1','bow',8,5,'recover Vaelric’s manuscript in Whisperwood');
        case 'eye': {
          if (st.flags.gate) return {label: st.flags.gateOpeningAt != null ? 'wait for the fortress gate to rise' : 'raise the unlocked fortress gate', act: st.flags.gateOpeningAt != null ? 'arrive' : 'talk', room: 'over:2,-2', stand: [['over:2,-2', 7, 3, 'up']]};
          const stand = [3, 4, 5, 6].map(y => ['over:2,-2', 8, y, 'up']);
          return {label: 'shoot an arrow into the stone eye beside the fortress gate', act: 'shoot', item: 'bow', room: 'over:2,-2', stand};
        }
        case 'hall': {
          const chest = here === 'dun:0,-1' && ent(g, 'chest', e => e.item === 'key' && (!e.open||(st.shared&&!st.chests[e.id])));
          if (chest) return openChest('dun:0,-1', 'hall-key', 7, 4, 'open the chest that appeared: a small key');
          return {label: 'clear the Hall of doors to win the key', act: 'arrive', room: 'dun:0,-1', stand: [['dun:0,-1', 7, 6]]};
        }
        case 'lock': {
          const locks = tilesOf('dun:0,-1', 'L').filter(([x, y]) => g.tileIn('dun:0,-1', x, y) === 'L');
          if (locks.length && P.keys) { const [x, y] = locks[Math.floor(locks.length / 2)]; return beside('dun:0,-1', x, y, 'talk', 'unlock the east door with the key'); }
          return openChest('dun:1,-1', 'bombs', 12, 4, 'open the chest in the powder store: bombs');
        }
        case 'wall': {
          const cracks = tilesOf('dun:0,-1', 'C').filter(([x, y]) => g.tileIn('dun:0,-1', x, y) === 'C');
          if (cracks.length) { const [x, y] = cracks[Math.floor(cracks.length / 2)]; return {...beside('dun:0,-1', x, y, 'bomb', 'bomb the hollow west wall'), item: 'bombs'}; }
          return openChest('dun:-1,-1', 'boomerang', 7, 2, 'open the chest in the crystal gallery: the boomerang');
        }
        case 'crystal': {
          // any floor tile in a straight or diagonal line with the crystal, with nothing solid but pits between
          const room = 'dun:-1,-1', [kx, ky] = [3, 7], stand = [];
          for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
            const dx = kx - x, dy = ky - y, n = Math.max(Math.abs(dx), Math.abs(dy));
            if (!n || n > 7 || !(dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy))) continue;
            if (!walkable(g, room, x, y)) continue;
            let clear = true; for (let i = 1; i < n; i++) { const c = g.tileIn(room, x + Math.sign(dx) * i, y + Math.sign(dy) * i); if ('TXhHCLBDG'.includes(c)) clear = false; }
            if (clear) stand.push([room, x, y, [Math.sign(dx), Math.sign(dy)]]);
          }
          return {label: 'throw the boomerang across the pit at the crystal', act: 'throw', item: 'boomerang', room, stand};
        }
        case 'warden': {
          // first, the optional heart in the cliffs' cave: one more heart makes the Warden much safer
          if (!st.chests['grotto-heart'] && P.bombs > 2 && (!race || (!behind && (profileId==='survival'||P.hp<=P.maxHp/2)))) {
            if (g.tileIn('over:2,0', 12, 1) === 'C') return {...beside('over:2,0', 12, 1, 'bomb', 'bomb the cracked rock on the cliffs: a hidden cave'), item: 'bombs'};
            return beside('cave:0,0', 7, 3, 'talk', 'open the chest in the grotto: a heart container');
          }
          return {label: 'face the Warden', act: 'arrive', room: 'dun:0,-2', stand: [['dun:0,-2', 7, 6]]};
        }
        case 'trial': return {label: 'take the stairs down to the Ember Trial', act: 'arrive', room: 'arena:0,0', stand: [['arena:0,0', 7, 6], ['arena:0,0', 7, 5]]};
        case 'lyra': {
          const ly = ent(g, 'heir',e=>e.win);
          if (ly) return beside(here, Math.floor(ly.x / T), Math.floor(ly.y / T), 'talk', 'talk to '+g.rescueName());
          return {label: 'find '+g.rescueName(), act: 'arrive', room: 'arena:0,0', stand: [['arena:0,0', 7, 5]]};
        }
      }
      return null;
    }

    // Recovery is a goal, not a per-frame reaction. A pickup or new room must not
    // cancel a trip halfway. Remember which obstacle forced a retreat so a second
    // attempt fights through it instead of repeatedly respawning the same foes.
    const progressKey=g=>[g.stage(),!!g.state.flags.gate,!!g.state.player.items.manuscript,
      !!g.state.player.items.axeUnlocked,!!g.state.player.items.tideQuest,!!g.state.player.items.tidePearl,!!g.state.player.items.frostWand,!!g.state.player.items.recipe,!!g.state.player.items.recipeDone,
      !!g.state.player.items.ore,!!g.state.player.items.oreDone].join('|');
    function updateRecovery(g){
      const st=g.state,P=st.player,here=st.room;
      if(recovery&&here==='over:0,0'&&P.hp===P.maxHp){recovered.add(recovery.key);recovery=null;}
      if(recovery)return;
      if(P.hp===P.maxHp||!here.startsWith('over:'))return;
      // Once the lock is released, the refuge/checkpoint inside the fortress
      // is much closer than town. Do not turn around with usable health.
      if(here==='over:2,-2'&&st.flags.gate)return;
      // Claim a just-earned key item before making a healing detour.
      if(!P.items.axeUnlocked&&st.flags['clear:over:-1,2']||P.items.tideQuest&&!P.items.tidePearl&&!P.items.frostWand&&st.flags['clear:over:-2,1'])return;
      const key=progressKey(g), retry=recovered.has(key);
      if(here!=='over:0,0'&&(P.hp/P.maxHp>profile.healAt||retry))return;
      const goal=beside('over:0,0',7,6,'talk','restore full health at the free village fountain');
      if(route(g,goal.stand))recovery={goal,key};
    }
    // Combat movement never intentionally crosses a room boundary. Only the
    // navigator chooses an exit, so dodge/loot/obstacle detours cannot reset fights.
    function stayInRoom(g,inp){
      const P=g.state.player,x=cx(P),y=cy(P),pad=18;
      // Commit to clearing the doorway after an outward combat movement.
      // The commitment is held until well inside, not toggled at the boundary.
      if(x<pad&&inp.dx<0||x>COLS*T-pad&&inp.dx>0||y<pad&&inp.dy<0||y>ROWS*T-pad&&inp.dy>0){
        // A mandatory fight must finish its spin rather than break the charge
        // when its retreat reaches a wall. Only ordinary transit needs a reset.
        const locked=MUST_CLEAR(g,g.state.room)||g.state.room==='over:-1,2'||P.sword.st!=='idle';
        if(locked){
          if(x<pad&&inp.dx<0||x>COLS*T-pad&&inp.dx>0)inp.dx=0;
          if(y<pad&&inp.dy<0||y>ROWS*T-pad&&inp.dy>0)inp.dy=0;
        }else{
          a.entryClear=true;
          inp.dx=x<pad?1:x>COLS*T-pad?-1:0;
          inp.dy=y<pad?1:y>ROWS*T-pad?-1:0;
        }
      }
      return inp;
    }

    // ---- acting ----
    function steer(g, inp, tx, ty) {
      const P = g.state.player, ddx = tx - cx(P), ddy = ty - cy(P);
      inp.dx = Math.abs(ddx) > 1.2 ? Math.sign(ddx) : 0; inp.dy = Math.abs(ddy) > 1.2 ? Math.sign(ddy) : 0;
    }
    function face(g, inp, dir) {
      const P = g.state.player; if (P.face === dir) return true;
      const v = {up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0]}[dir]; inp.dx = v[0] * 0.3; inp.dy = v[1] * 0.3; return false;
    }
    function select(g, inp, item) {
      const P = g.state.player; if (P.sel === item) { a.held.next = false; return true; }
      press('next', inp); return false;
    }

    a.act = function (g, rival=null) {
      behind=!!(race&&rival&&(rival.opponentFinished||rival.opponentProgress>rival.ownProgress));
      const st = g.state, P = st.player, inp = {dx: 0, dy: 0, attack: false, shield: false, use: false, next: false};
      const live=st.ents.filter(e=>e.enemy&&!e.dead), hpSum=live.reduce((n,e)=>n+e.hp,0);
      let memory=roomMemory.get(st.room);
      if(!memory){memory={visits:0,respawns:0,remaining:hpSum,initial:hpSum};roomMemory.set(st.room,memory);}
      if(lastRoom!==st.room){if(memory.visits&&hpSum>memory.remaining)memory.respawns++;memory.visits++;memory.initial=hpSum;lastRoom=st.room;
        fight=Fight.create(profileId);a.entryClear=!MUST_CLEAR(g,st.room)&&st.room!=='over:-1,2';a.trail=[];a.wp=null;a.unstick=0;a.stuck=0;a.last=null;a.held={};
      }
      memory.remaining=hpSum;a.roomMemory=roomMemory;
      if(st.shop){
        const id=purchase(g);
        if(!id){press('use',inp);think('shop','supplies ready; leave the shop');return inp;}
        const offers=g.shopOffers(),i=offers.findIndex(o=>o.id===id);
        if(st.shop.cursor!==i){press('next',inp);think('shop','select '+offers[i].label);return inp;}
        press('attack',inp);think('shop','buy '+offers[i].label);return inp;
      }
      if (st.msg) { press('attack', inp); think('read', 'reading what they say'); return inp; }
      if (st.won) { think('done', 'quest complete'); return inp; }
      if(P.slide){think('slide','forced ice movement: wait until landing');return inp;}
      updateRecovery(g);
      // fights first: foes close by, shots in the air, or a room that only opens when cleared
      const foes = st.ents.filter(e => e.enemy && !e.dead), px = cx(P), py = cy(P);
      if(a.entryClear&&P.sword.st==='idle'){
        // Walk far enough into the new screen for combat to turn and dodge safely.
        const x=px<30?1:px>COLS*T-30?-1:0,y=py<30?1:py>ROWS*T-30?-1:0;
        if(x||y){
          const tx=Math.floor(px/T),ty=Math.floor(py/T);
          const mx=x&&walkable(g,st.room,tx+x,ty)?x:0,my=y&&walkable(g,st.room,tx,ty+y)?y:0;
          if(mx||my){
            inp.dx=mx;inp.dy=my;think('travel','step clear of the room entrance before choosing the next action');return inp;
          }
        }
        a.entryClear=false;
      }

      if(rival?.aggressive&&!foes.some(e=>Math.hypot(cx(e)-px,cy(e)-py)<45)&&P.hp>P.maxHp*.4){
        const target=g.peerPositions().find(p=>Math.hypot(cx(p)-px,cy(p)-py)<70);
        if(target){const dx=cx(target)-px,dy=cy(target)-py,d=Math.hypot(dx,dy),dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');
          if(d<20){if(face(g,inp,dir))press('attack',inp);think('pvp','rival within sword reach','sword');return inp;}
          if(rival.opponentProgress>=rival.ownProgress&&Math.min(Math.abs(dx),Math.abs(dy))<7){const weapon=P.items.axe&&d<=Math.min(65,g.axeRange(dir))?'axe':P.items.bow&&P.arrows>0?'bow':null;if(weapon&&g.lineClear(P,target)){if(select(g,inp,weapon)&&face(g,inp,dir))press('use',inp);think('pvp','clear shot at competing rival',weapon);return inp;}}
        }
      }
      // only fight what I can reach on foot (or what flies to me): archers on a ledge are passed by behind the shield
      // out on the road, don't get bogged down: shielded knights and far archers are walked past, not fought
      const gateThreat=st.room==='over:2,-2'&&!recovery;
      const must = MUST_CLEAR(g, st.room) || (st.room==='over:-1,2'&&!P.items.axeUnlocked&&foes.some(e=>e.k==='knight'));
      const worth = e => must || gateThreat || !((e.k === 'knight' && !e.stun && !P.items.boomerang) || (e.k === 'archer' && Math.hypot(cx(e) - px, cy(e) - py) > 34));
      const near = foes.filter(e => Math.hypot(cx(e) - px, cy(e) - py) < (recovery?27:gateThreat&&st.flags.gate?34:62) && (e.fly || reachable(g, e)) && (worth(e)||e.k==='knight'&&Math.hypot(cx(e)-px,cy(e)-py)<30));
      const shot = st.ents.find(e => ((e.k === 'arrow' && !e.mine) || e.k === 'rock'||e.k==='fireball') && Math.hypot(cx(e) - px, cy(e) - py) < 50);
      if (shot && !near.length && !MUST_CLEAR(g, st.room) && P.sword.st === 'idle') {
        const ddx = cx(shot) - px, ddy = cy(shot) - py, dir = Math.abs(ddx) > Math.abs(ddy) ? (ddx > 0 ? 'right' : 'left') : (ddy > 0 ? 'down' : 'up');
        if (face(g, inp, dir)) inp.shield = true;
        think('block', 'an arrow from out of reach: shield up and keep going', 'shield'); return inp;
      }
      const shots = !!shot;
      const sword = P.sword.st;
      if (a.bombWait > 0) {   // a bomb is lit: back away from it
        a.bombWait--; const b = ent(g, 'bomb');
        if (b) { inp.dx = -Math.sign(cx(b) - px) || 1; inp.dy = 0; }
        think('bomb', 'backing off from the fuse', 'bombs'); return inp;
      }
      // in the boss's doorway: step all the way in first (the door shuts behind you)
      if (st.room === 'dun:0,-2' && foes.length && py > (ROWS - 2) * T - 4) { inp.dy = -1; inp.dx = Math.sign(7 * T + 8 - px) * 0.5; think('travel', 'into the Warden\'s chamber'); return inp; }
      if(!recovery&&!gateThreat&&!foes.some(e=>e.k==='riftmaw')&&!(st.room==='over:-1,2'&&!P.items.axeUnlocked)&&sword==='idle'&&!shot&&!st.ents.some(e=>e.k==='bomb'&&Math.hypot(cx(e)-px,cy(e)-py)<45)){
        const loot=Fight.pickup(g,race&&behind?{...profile,radius:Math.min(profile.radius,80),gem:Math.max(18,profile.gem-12)}:profile);
        if(loot){inp.dx=loot.dx;inp.dy=loot.dy;think('collect',loot.why,'none',loot.entity.item);return inp;}
      }
      // an optional fight where nobody has lost health for six seconds is going nowhere: walk on for a while
      const tally = st.room + '|' + foes.length + '|' + hpSum + '|' + P.hp;
      if (a.tally !== tally || !near.length && !a.leave) { a.tally = tally; a.idleFight = 0; } else a.idleFight++;
      if (a.leave > 0) a.leave--;
      if (a.idleFight > 360 && !must && sword === 'idle') { a.leave = 150; a.idleFight = 0; }
      if ((near.length && !(a.leave > 0)) || (shots && must) || (foes.length && must) || sword === 'charge' || sword === 'spin') {
        const out = fight.act(g); a.thought = {...fight.thought, goal: 'fight', why: fight.thought.why}; a.held = {};
        // the fighter steers in straight lines; when walls stand between us, follow the room's paths instead
        const tgt = (near.length ? near : foes).slice().sort((x, y) => Math.hypot(cx(x) - px, cy(x) - py) - Math.hypot(cx(y) - px, cy(y) - py))[0];
        // stuck in a fight: wanting to move for a second but staying within a few pixels
        a.trail = (a.trail || []).concat([[P.x, P.y, !!(out.dx || out.dy)]]).slice(-60);
        const [ox, oy] = a.trail[0], wanting = a.trail.filter(p => p[2]).length > 40;
        if (a.trail.length === 60 && wanting && Math.hypot(P.x - ox, P.y - oy) < 6) a.unstick = 90;
        if (a.unstick > 0) a.unstick--;
        const moving = (out.dx || out.dy) && !out.attack && !out.use && (fight.thought.state!=='collect'&&(['strike', 'flank'].includes(fight.thought.state) || a.unstick > 0));
        if (tgt && moving && !tgt.fly && tgt.k !== 'warden' && tgt.k!=='riftmaw' && fight.thought.state !== 'flank' && Math.hypot(cx(tgt) - px, cy(tgt) - py) > 22) {
          // keep one waypoint until I reach it, so the route can't flicker between two equal paths
          const w = a.wp;
          if (!w || w.room !== st.room || w.age++ > 50 || (Math.abs(w.x * T + 8 - px) < 2.5 && Math.abs(w.y * T + 8 - py) < 2.5)) {
            const stp = localStep(g, Math.floor(cx(tgt) / T), Math.floor(cy(tgt) / T));
            a.wp = stp ? {room: st.room, x: stp[0], y: stp[1], age: 0} : null;
          }
          if (a.wp) {
            const bx = a.wp.x * T + 8 - px, by = a.wp.y * T + 8 - py;
            steer(g, out, a.wp.x * T + 8, a.wp.y * T + 8); a.thought.why += ' (taking the path round)';
            // the path round may lead through a bush: cut it, as on the road
            if (g.tileIn(st.room, a.wp.x, a.wp.y) === 'b' && Math.hypot(bx, by) < 19) {
              out.shield = false; out.dx = out.dy = 0;
              if (face(g, out, Math.abs(bx) > Math.abs(by) ? (bx > 0 ? 'right' : 'left') : (by > 0 ? 'down' : 'up'))) { a.cutTick = !a.cutTick; out.attack = a.cutTick; }
              a.thought = {...a.thought, state: 'cut', weapon: 'sword', why: 'a bush is in the way: cutting it'};
            }
          }
        }
        return stayInRoom(g,out);
      }
      // Reachable axes are handled by the same path-aware pickup policy as
      // other loot. An axe lodged beyond a cliff must not monopolise the journey.
      a.goal = plan(g);
      if (!a.goal) { think('plan', 'nothing left to do'); return inp; }
      const G = a.goal, goals = G.stand.map(s => [s[0], s[1], s[2]]), r = route(g, goals);
      if (!r) { think('stuck', `no path to: ${G.label}`); return inp; }
      if (!r.here) {
        const s = r.step, landNow = s.room === st.room;
        // aim at the next tile's centre (or straight off the screen edge into the next room)
        let tx = s.x * T + 8, ty = s.y * T + 8;
        if (!landNow) { const [, xy] = st.room.split(':'), [, nxy] = s.room.split(':'); const [ax, ay] = xy.split(',').map(Number), [bx, by] = nxy.split(',').map(Number); tx = px + (bx - ax) * 40; ty = py + (by - ay) * 40; }
        steer(g, inp, tx, ty);
        // a bush in the way: cut it
        if (landNow && g.tileIn(st.room, s.x, s.y) === 'b') {
          const dir = FACE_OF[`${Math.sign(s.x * T + 8 - px)},${0}`] && Math.abs(s.x * T + 8 - px) > Math.abs(s.y * T + 8 - py) ? FACE_OF[`${Math.sign(s.x * T + 8 - px)},0`] : FACE_OF[`0,${Math.sign(s.y * T + 8 - py)}`];
          if (Math.hypot(s.x * T + 8 - px, s.y * T + 8 - py) < 17) { if (face(g, inp, dir)) press('attack', inp); think('cut', 'a bush is in the way: cutting it', 'sword'); return inp; }
        }
        // stuck against a corner: nudge sideways
        const moved = a.last ? Math.hypot(P.x - a.last.x, P.y - a.last.y) : 1; a.last = {x: P.x, y: P.y};
        a.stuck = moved < 0.05 ? a.stuck + 1 : 0;
        if (a.stuck > 8) { if (inp.dx) inp.dy = (a.stuck >> 3) % 2 ? 1 : -1; else inp.dx = (a.stuck >> 3) % 2 ? 1 : -1; }
        // two agents nose to nose: the one further left (or up) steps back and lets the other through
        const peer = g.peerPositions ? g.peerPositions().find(p => Math.hypot(cx(p) - px, cy(p) - py) < 16) : null;
        // (counted as time spent pushing in one spot; the corner nudge above keeps resetting a.stuck)
        if (!peer || !a.pushAt || Math.hypot(px - a.pushAt[0], py - a.pushAt[1]) > 4) { a.pushAt = [px, py]; a.pushT = 0; } else a.pushT++;
        if (peer && a.pushT > 40 && !(a.yield && a.yield.t > 0) && (cx(peer) - px || cy(peer) - py) > 0) a.yield = {t: 45, dx: -Math.sign(Math.round((cx(peer) - px) / 6)), dy: -Math.sign(Math.round((cy(peer) - py) / 6))};
        if (a.yield && a.yield.t-- > 0) { inp.dx = a.yield.dx; inp.dy = a.yield.dy; think('yield', 'letting the other hero past'); return inp; }
        think('travel', `heading off to ${G.label}`); return inp;
      }
      // at the goal: line up on the tile, then act
      const stand = G.stand.find(s => s[0] === st.room && s[1] === Math.floor(px / T) && s[2] === Math.floor(py / T)) || G.stand[0];
      const ccx = stand[1] * T + 8, ccy = stand[2] * T + 8;
      if (Math.abs(ccx - px) > 2.5 || Math.abs(ccy - py) > 2.5) { steer(g, inp, ccx, ccy); think('travel', `lining up to ${G.label}`); return inp; }
      if (G.item && !select(g, inp, G.item)) { think('switch', `switching to the ${G.item}`, G.item); return inp; }
      if (G.act === 'talk') { if (face(g, inp, stand[3])) press('attack', inp); think('act', G.label); return inp; }
      if (G.act === 'shoot') { if (face(g, inp, stand[3])) press('use', inp); think('act', G.label, 'bow'); return inp; }
      if (G.act === 'bomb') { if (face(g, inp, stand[3]) && P.cool === 0 && !ent(g, 'bomb')) { press('use', inp); a.bombWait = 70; } think('act', G.label, 'bombs'); return inp; }
      if (G.act === 'throw') { const [ddx, ddy] = stand[3]; if (!ent(g, 'boomerang')) { inp.dx = ddx; inp.dy = ddy; press('use', inp); } think('act', G.label, 'boomerang'); return inp; }
      think('wait', `here: ${G.label}`); return inp;
    };
    return a;
  }
  const api = {create};
  if (isNode) module.exports = api; else root.ValeQuestAgent = api;
})(typeof self !== 'undefined' ? self : this);


