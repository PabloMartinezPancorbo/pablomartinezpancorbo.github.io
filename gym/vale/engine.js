// Ember Vale engine: everything that happens in the game, with no drawing, so it runs in a page, in Node
// for tests, and as a reinforcement-learning environment. Fixed step of 1/60 s; units are pixels.
//   const g = Vale.create({mode: 'quest' | 'arena', seed});
//   g.input = {dx, dy, attack, shield, use, next};   // attack: hold to charge a spin
//   g.step();  g.state  g.events (drained by the renderer)
(function (root) {
  const isNode = typeof module === 'object' && module.exports;
  const WORLD = isNode ? require('./world.js') : root.ValeWorld;
  const Cast = isNode ? require('./cast.js') : root.ValeCast;
  const T = 16, COLS = 15, ROWS = 10, W = COLS * T, H = ROWS * T;
  const TRIAL = 'arena:0,0', GATE_TIME = 42, FROST_TICKS=240, FROST_COOLDOWN=300, FROST_RANGE=86;
  const AXE_SPEED=3.4,AXE_LAUNCH=10;
  // Range measured from the player's centre, including the launch offset.
  const axeRange=face=>(AXE_LAUNCH + AXE_SPEED * (face==='left'||face==='right'?34:22))*2/3;
  const WALK_SOLID = 'ThHoXiCLBDGwb^Vz';          // blocks walking
  const SHOT_SOLID = 'ThHoXCLBDGbVz';             // blocks arrows (they fly over water, pits and ledges)
  const FACE = {up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0]};
  const ENEMY = {
    slime: {w: 12, h: 10, hp: 2, dmg: 1},
    bat: {w: 12, h: 8, hp: 1, dmg: 1, fly: true},
    archer: {w: 10, h: 12, hp: 2, dmg: 1},
    knight: {w: 12, h: 12, hp: 4, dmg: 2},
    warden: {w: 28, h: 26, hp: 16, dmg: 2},
    riftmaw:{w:34,h:30,hp:24,dmg:2,fly:true},
  };
  const ITEMS = ['bow', 'bombs', 'boomerang', 'axe', 'frostWand'];
  const ITEM_TEXT = {
    axe: 'You earned the throwing AXE! Retrieve it after every throw.',
    bow: 'You found the BOW and 15 arrows! Choose it with the item button, then fire in the direction you face.',
    bombs: 'You found BOMBS! Place one, step back: the blast breaks cracked walls and armour alike.',
    boomerang: 'You found the BOOMERANG! It flies out and returns, stunning foes and striking far-off switches.',
    key: 'You found a small KEY. It opens one locked door.',
    heart: 'A HEART CONTAINER! Your health grows by one heart.',
    relic: 'The EMBER RELIC! The Warden falls, and your health grows by one heart. The final trial awaits below.',
  };

  function seeded(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }
  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const cx = e => e.x + e.w / 2, cy = e => e.y + e.h / 2;
  const dist = (a, b) => Math.hypot(cx(a) - cx(b), cy(a) - cy(b));

  function create({mode = 'quest', seed = 1, manualItems = false, shared = null, playerId = 0, cast = null} = {}) {
    const rnd = seeded(seed);
    const g = {input: {dx: 0, dy: 0, attack: false, shield: false, use: false, next: false}, prev: {}, events: [], mode};
    const st = g.state = {
      mode, cast: Cast.normalise(cast), time: 0, room: null, entry: null, ents: [], flags: {}, opened: {}, chests: {}, msg: null, shop: null, itemMenu: null, checkpoint: {...WORLD.START}, wave: 0, waveT: 0, won: false, over: false,
      player: {x: 0, y: 0, w: 10, h: 10, face: 'down', kx: 0, ky: 0, hp: 6, maxHp: 6, items: {sword: true, shield: true}, arrows: 0, bombs: 0, keys: 0, rupees: 0, swordLevel: 1, sel: null,
        sword: {st: 'idle', t: 0, charge: 0, hit: null}, ifr: 0, shieldUp: false, cool: 0, frostCool:0, deaths: 0, walk: 0},
      stats: {kills: 0, hurt: 0, blocked: 0, deflected: 0},
    };
    const P = st.player;
    const droppedAxes = new Map();
    // A shared session owns room entities, doors and quest switches; each player owns
    // their health, loadout, chest claims, checkpoint and menu.
    if(shared){
      st.flags=shared.flags;st.opened=shared.opened;st.shared=true;
      Object.defineProperties(st,{
        wave:{get:()=>shared.rooms.get(st.room)?.wave||0,set:v=>{const room=shared.rooms.get(st.room);if(room)room.wave=v;}},
        waveT:{get:()=>shared.rooms.get(st.room)?.waveT||0,set:v=>{const room=shared.rooms.get(st.room);if(room)room.waveT=v;}}
      });
      g.playerId=playerId;shared.players[playerId]=g;
    }
    const peers=()=>shared?shared.players.filter(o=>o&&o!==g&&o.state.room===st.room&&!o.state.over&&!o.state.won):[];
    const emit = e => g.events.push(e);

    // ---- tiles ----
    const def = () => WORLD.ROOMS[st.room];
    const tile = (tx, ty) => tileIn(st.room, tx, ty);
    function tileIn(room, tx, ty) {
      if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return 'X';
      const o = st.opened[room]; const k = tx + ',' + ty;
      if (o && o[k]) return o[k];
      const ch = WORLD.ROOMS[room].rows[ty][tx];
      if (ch === 'u' && WORLD.ROOMS[room].trial && !st.flags.bossDead) return '.';
      if (ch === 'u' && room === TRIAL && st.mode !== 'quest') return '.';
      if (ch === 'G' && st.flags.gateOpened) return 'g';
      if (ch === 'B' && st.flags.crystal) return '.';
      if (ch === 'h' || ch === 'o') return ch;
      return ch;
    }
    const setTile = (tx, ty, ch) => { (st.opened[st.room] = st.opened[st.room] || {})[tx + ',' + ty] = ch; };
    // the boss door slams shut behind you until the Warden falls
    const bossShut = (tx, ty) => def().boss && !st.flags.bossDead && ty === ROWS - 1 && P.y < (ROWS - 2) * T;
    function solidAt(px, py, kind) {
      const tx = Math.floor(px / T), ty = Math.floor(py / T);
      if (px < 0 || py < 0 || px >= W || py >= H) return kind === 'player' ? neighbourMissing(px, py) : true;
      const ch = tile(tx, ty);
      if (bossShut(tx, ty)) return true;
      if (kind === 'shot') return SHOT_SOLID.includes(ch);
      if (kind === 'fly') return 'TXhHCLBDGz'.includes(ch);
      if (kind === 'ground') return WALK_SOLID.includes(ch) || ch === 'p';
      return WALK_SOLID.includes(ch);
    }
    function neighbourMissing(px, py) {
      const [a, xy] = st.room.split(':'), [rx, ry] = xy.split(',').map(Number);
      const nx = rx + (px < 0 ? -1 : px >= W ? 1 : 0), ny = ry + (py < 0 ? -1 : py >= H ? 1 : 0);
      return !WORLD.ROOMS[`${a}:${nx},${ny}`];
    }
    function boxFree(e, x, y, kind) {
      for (const [px, py] of [[x, y], [x + e.w - 0.01, y], [x, y + e.h - 0.01], [x + e.w - 0.01, y + e.h - 0.01], [x + e.w / 2, y], [x + e.w / 2, y + e.h - 0.01]]) if (solidAt(px, py, kind)) return false;
      // chests, signs, NPCs and the like are solid too
      // (anything I already overlap, like someone who just appeared on top of me, doesn't trap me)
      if (kind === 'player' || kind === 'ground') for (const o of st.ents) if (o.block && o !== e && overlap({x, y, w: e.w, h: e.h}, o) && !overlap(e, o)) return false;
      return true;
    }
    // Player-on-player contact is purely positional. Push only into safe floor;
    // no health change, recoil damage, or forced room/warp transition.
    function pushFree(x,y){
      if(x<0||y<0||x+P.w>W||y+P.h>H||!boxFree(P,x,y,'player'))return false;
      for(const [px,py] of [[x,y],[x+P.w-.01,y],[x,y+P.h-.01],[x+P.w-.01,y+P.h-.01]]){
        const ch=tile(Math.floor(px/T),Math.floor(py/T));if('pugK'.includes(ch))return false;
      }
      return true;
    }
    g.peerPositions=()=>peers().map(o=>o.state.player);
    g.tryPush=(dx,dy)=>{if(!pushFree(P.x+dx,P.y+dy))return false;P.x+=dx;P.y+=dy;return true;};
    function peerFree(e,x,y){
      if(!shared||e!==P)return true;
      const proposed={x,y,w:e.w,h:e.h};
      for(const other of peers()){
        const o=other.state.player;
        if(!overlap(proposed,o))continue;
        const dx=x-e.x,dy=y-e.y;
        // Allow separation of players who arrived on the same tile.
        if(overlap(e,o)&&dist(proposed,o)>dist(e,o))continue;
        if(!boxFree(e,x,y,'player')||!other.tryPush(dx,dy))return false;
        if(overlap(proposed,o))return false;
      }
      return true;
    }
    // move with sliding along walls and a small nudge around corners, like the handheld classics
    function move(e, dx, dy, kind) {
      let hitX = false, hitY = false;
      if (dx) { if (boxFree(e, e.x + dx, e.y, kind)&&peerFree(e,e.x+dx,e.y)) e.x += dx; else { hitX = true; if (!dy) for (const n of [1, -1, 2, -2, 3, -3]) if (boxFree(e, e.x + dx, e.y + n, kind)&&peerFree(e,e.x,e.y+Math.sign(n)*.75)) { e.y += Math.sign(n) * 0.75; break; } } }
      if (dy) { if (boxFree(e, e.x, e.y + dy, kind)&&peerFree(e,e.x,e.y+dy)) e.y += dy; else { hitY = true; if (!dx) for (const n of [1, -1, 2, -2, 3, -3]) if (boxFree(e, e.x + n, e.y + dy, kind)&&peerFree(e,e.x+Math.sign(n)*.75,e.y)) { e.x += Math.sign(n) * 0.75; break; } } }
      return hitX || hitY;
    }
    function lineClear(a, b) {
      const x0 = cx(a), y0 = cy(a), x1 = cx(b), y1 = cy(b), n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6);
      for (let i = 1; i < n; i++) if (solidAt(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 'shot')) return false;
      return true;
    }

    // ---- rooms ----
    function spawn(s) {
      const e = {k: s.k, x: s.x * T + 2, y: s.y * T + 2, w: 12, h: 12, vx: 0, vy: 0, kx: 0, ky: 0, t: 0, st: 'idle', face: 'down', ifr: 0, stun: 0, cd: 0, ...s};
      e.x = s.x * T + 2; e.y = s.y * T + 2;
      const en = ENEMY[s.k];
      if (en) { Object.assign(e, {enemy: true, hp: en.hp, maxHp: en.hp, dmg: en.dmg, w: en.w, h: en.h, fly: !!en.fly}); e.x = s.x * T + (16 - en.w) / 2; e.y = s.y * T + (16 - en.h) / 2; e.t = Math.floor(rnd() * 40); e.st = s.k === 'warden' || s.k === 'riftmaw' ? 'wake' : s.k === 'archer' ? 'keep' : s.k === 'bat' ? 'flutter' : s.k === 'knight' ? 'patrol' : 'idle'; }
      if (['chest', 'npc', 'sign', 'heir'].includes(s.k)) { e.block = true; e.x = s.x * T; e.y = s.y * T; e.w = 16; e.h = 16; }
      if (s.k === 'chest') { e.open = !!(shared?shared.claimed[s.id]:st.chests[s.id]); if (s.item === 'key' && st.chests[s.id]) e.open = true; }
      if (s.k === 'eye' || s.k === 'crystal') { e.x = s.x * T; e.y = s.y * T; e.w = 16; e.h = 16; }
      if (s.k === 'pickup') { e.w = 10; e.h = 10; e.x = s.x * T + 3; e.y = s.y * T + 3; e.life = Infinity; }
      st.ents.push(e); return e;
    }
    function enterRoom(key, px, py, how = 'warp') {
      const from = st.room;
      st.room = key; st.shop = null; P.slide=null;
      const existing=shared&&shared.rooms.get(key);
      if(shared&&!existing)shared.rooms.set(key,{ents:[],wave:0,waveT:90});
      st.ents=shared?shared.rooms.get(key).ents:[];
      const d = def();
      if(!shared && droppedAxes.has(key)) st.ents.push(droppedAxes.get(key));
      if (d.checkpoint) st.checkpoint = {room: key, ...d.checkpoint};
      if(!existing){
      for (const s of d.spawns) {
        if (s.k === 'warden' && st.flags.bossDead) continue;
        if(key==='over:-1,2'&&s.k==='knight'&&st.flags['clear:'+key])continue;
        if (s.k === 'chest' && s.item === 'key') continue;
        const lootId=s.k==='pickup'?key+':'+s.x+','+s.y+':'+s.item:null;
        if(lootId&&st.flags['loot:'+lootId])continue;
        spawn(lootId?{...s,lootId}:s);
      }
      if (d.onClear && st.flags['clear:' + key]) spawn({k: 'chest', ...d.onClear.chest});
      if (d.boss && st.flags.bossDead) afterBoss(false);
      if (key === TRIAL) {
        st.wave = st.flags.trial ? WORLD.WAVES.length : 0; st.waveT = 90;
        if (st.mode === 'quest') { st.checkpoint = {room: 'dun:0,-2', x: 11, y: 4}; if (st.flags.trial) spawnRescuedPerson(); }
      }
      }
      if(shared&&key===TRIAL&&st.mode==='quest')st.checkpoint={room:'dun:0,-2',x:11,y:4};
      P.x = px; P.y = py;
      if(shared&&peers().some(o=>overlap(P,o.state.player))){
        for(const [dx,dy] of [[12,0],[-12,0],[0,12],[0,-12],[12,12],[-12,-12]]){
          if(pushFree(px+dx,py+dy)&&!peers().some(o=>overlap({...P,x:px+dx,y:py+dy},o.state.player))){P.x=px+dx;P.y=py+dy;break;}
        }
      }
      st.entry = {x: P.x, y: P.y};
      P.sword = {st: 'idle', t: 0, charge: 0, hit: null};
      emit({type: 'room', from, to: key, how});
    }
    function checkExit() {
      const [a, xy] = st.room.split(':'), [rx, ry] = xy.split(',').map(Number);
      let nx = rx, ny = ry, px = P.x, py = P.y;
      if (cx(P) < 0) { nx--; px = W - P.w - 2; } else if (cx(P) > W) { nx++; px = 2; }
      else if (cy(P) < 0) { ny--; py = H - P.h - 2; } else if (cy(P) > H) { ny++; py = 2; }
      else return;
      const key = `${a}:${nx},${ny}`;
      if (WORLD.ROOMS[key]) enterRoom(key, px, py, nx > rx ? 'right' : nx < rx ? 'left' : ny > ry ? 'down' : 'up');
      else { P.x = Math.max(0, Math.min(W - P.w, P.x)); P.y = Math.max(0, Math.min(H - P.h, P.y)); }
    }

    // ---- damage ----
    function hurtEnemy(e, dmg, src, kind) {
      if (e.dead || e.ifr > 0) return false;
      if(e.k==='riftmaw'&&e.st==='shield'){emit({type:'clank',x:cx(e),y:cy(e)});return false;}
      const ang = Math.atan2(cy(e) - src.y, cx(e) - src.x);
      if (kind === 'boomerang') {
        if (e.k === 'warden'||e.k==='riftmaw') { emit({type: 'clank', x: cx(e), y: cy(e)}); return false; }
        if (e.k !== 'bat') { e.stun = 150; emit({type: 'stun', x: cx(e), y: cy(e)}); return true; }
      }
      // the knight's shield faces where it walks: hit it from the side or behind, or with bombs
      if (e.k === 'knight' && (kind === 'sword' || kind === 'arrow') && !e.stun && !e.frozen) {
        const [fx, fy] = FACE[e.face]; const tx = src.x - cx(e), ty = src.y - cy(e), n = Math.hypot(tx, ty) || 1;
        if ((fx * tx + fy * ty) / n > 0.45) { emit({type: 'clank', x: cx(e) + fx * 6, y: cy(e) + fy * 6}); if (kind === 'sword') { P.kx = -fx * 2.5; P.ky = -fy * 2.5; } e.kx = Math.cos(ang) * 1.5; e.ky = Math.sin(ang) * 1.5; return false; }
      }
      // the Warden is stone: only bombs hurt it, unless it is stunned and its core shows
      if (e.k === 'warden' && kind !== 'bomb' && e.st !== 'stunned') { emit({type: 'clank', x: cx(e), y: cy(e)}); return false; }
      // Riftmaw's scales can be chipped by any damaging weapon. The chest
      // opens after each breath: close-range attacks deal bonus damage then.
      if(e.k==='riftmaw'&&e.st==='recover'&&(kind==='sword'||kind==='spin'))dmg++;
      if (kind === 'arrow') e.embeddedArrows = (e.embeddedArrows || 0) + 1;
      if(e.frozen>0)dmg*=0.5;
      e.hp -= dmg; e.ifr = 18; e.kx = Math.cos(ang) * 3; e.ky = Math.sin(ang) * 3;
      if(e.frozen>0)e.kx=e.ky=0;
      if (e.k === 'warden'||e.k==='riftmaw') { e.kx = e.ky = 0; }
      emit({type: 'hit', x: cx(e), y: cy(e), kind});
      if (e.hp <= 0) killEnemy(e);
      return true;
    }
    function killEnemy(e) {
      e.dead = true; st.stats.kills++;
      emit({type: 'die', x: cx(e), y: cy(e), k: e.k});
      if (e.embeddedArrows > 0) {
        let count = 0;
        for (let i = 0; i < e.embeddedArrows; i++) if (rnd() < .75) count++;
        st.ents.push({k:'pickup', item:'arrows', count:Math.max(1,count), x:cx(e)-5, y:cy(e)-5, w:10,h:10,life:Infinity,t:0});
      }
      if (e.k === 'warden') { st.flags.bossDead = true; afterBoss(true); return; }
      if(e.k==='riftmaw'){st.flags.riftmawDead=true;st.waveT=0;for(const o of st.ents)if(o.k==='fireball')o.dead=true;emit({type:'riftmaw-defeated',x:cx(e),y:cy(e)});return;}
      const r = rnd();
      // Reliable economy, with extra heart drops when injured.
      const heartChance = P.hp <= P.maxHp/2 ? .37 : .24;
      const item = r < heartChance ? 'heart' : r < heartChance+.37 ? (rnd()<.14?'rupee5':'rupee') : r < heartChance+.58 && P.items.bombs ? 'bombsP' : null;
      if (item) st.ents.push({k: 'pickup', item, x: cx(e) - 5, y: cy(e) - 5, w: 10, h: 10, life: 540, t: 0});
    }
    function afterBoss(fresh) {
      if (!st.chests.relic) spawn({k: 'chest', x: 7, y: 4, item: 'relic', id: 'relic'});
      if (!st.flags.trial) spawn({k: 'heir', x: 7, y: 1, say: ['{target}: You beat the Warden! But it was only the guard.', 'Riftmaw, the source of the curse, waits below. Survive the five trials and defeat it. I\'ll wait here.']});
      if (fresh) { emit({type: 'boss'}); emit({type: 'stairs', x: 11 * T + 8, y: 5 * T + 8}); }
    }
    function spawnRescuedPerson() {
      const ly = Math.abs(cx(P) - 7.5 * T) < 20 && cy(P) < 4 * T ? 5 : 2;
      spawn({k: 'heir', x: 7, y: ly, say: ['{target}: The curse is broken, and Emberford is safe again!', 'Thank you, {hero}. Let\'s go home.'], win: true});
    }
    function hurtPlayer(dmg, src, kind) {
      if (P.ifr > 0 || st.over) return 'none';
      if (kind === 'shot' && P.sword.st === 'spin') { st.stats.deflected++; emit({type: 'deflect', x: src.x, y: src.y}); return 'deflect'; }
      if (P.shieldUp && kind !== 'blast') {
        const [fx, fy] = FACE[P.face], tx = src.x - cx(P), ty = src.y - cy(P), n = Math.hypot(tx, ty) || 1;
        if ((fx * tx + fy * ty) / n > 0.35) { st.stats.blocked++; emit({type: 'block', x: cx(P) + fx * 8, y: cy(P) + fy * 8}); P.kx = -fx * 1.2; P.ky = -fy * 1.2; return 'block'; }
      }
      P.hp -= dmg; P.ifr = 60; st.stats.hurt += dmg;
      const ang = Math.atan2(cy(P) - src.y, cx(P) - src.x); P.kx = Math.cos(ang) * 3; P.ky = Math.sin(ang) * 3;
      P.sword = {st: 'idle', t: 0, charge: 0, hit: null};
      emit({type: 'hurt', x: cx(P), y: cy(P)});
      if (P.hp <= 0) die();
      return 'hurt';
    }
    function die() {
      P.deaths++;
      emit({type: 'dead'});
      if (st.mode === 'arena') { st.over = true; P.hp = 0; return; }
      // back to the last checkpoint with full health; items, keys and opened doors are kept
      P.hp = P.maxHp; P.ifr = 90;
      const c = shared&&shared.aggressive?WORLD.START:st.checkpoint; enterRoom(c.room, c.x * T + 3, c.y * T + 3, 'warp');
      if(!(shared&&shared.aggressive))say(['You wake up at ' + def().name + '. You keep everything you found.']);
    }
    const dialogueLine=line=>line.replace(/\{(target|hero)\}/g,(_,key)=>key==='hero'?st.cast.heroName:Cast.target(st.cast));
    const say = lines => { st.msg = {templates:lines.slice(),lines:lines.map(dialogueLine),i:0}; emit({type:'msg'}); };

    // ---- the player ----
    const edge = k => g.input[k] && !g.prev[k];
    function facingBox(range = 12) {
      const [fx, fy] = FACE[P.face];
      return {x: cx(P) + fx * range - 6, y: cy(P) + fy * range - 6, w: 12, h: 12};
    }
    // In shared races both players see the same gate and opening animation.
    const gateClock = () => shared ? (shared.time ?? Math.max(...shared.players.filter(Boolean).map(p => p.state.time))) : st.time;
    const gateProgress = () => st.flags.gateOpened ? 1 : st.flags.gateOpeningAt == null ? 0 : Math.min(1, Math.max(0, (gateClock() - st.flags.gateOpeningAt) / GATE_TIME));
    // ---- what to do next: every accomplishment points at the next step ----
    function stage() {
      if (st.mode !== 'quest') return 'arena';
      if (!P.items.bow) return 'bow';
      if (!st.flags.gateOpened) return 'eye';
      if (!st.chests['hall-key'] && !P.keys && !P.items.bombs) return 'hall';
      if (!P.items.bombs) return 'lock';
      if (!P.items.boomerang) return 'wall';
      if (!st.flags.crystal) return 'crystal';
      if (!st.flags.bossDead) return 'warden';
      if (!st.flags.trial) return 'trial';
      return 'lyra';
    }
    const OBJECTIVE = {
      arena: 'Survive all five waves and defeat Riftmaw.',
      bow: 'Find the bow in Whisperwood, north of the meadow.',
      eye: 'Go to the shrine road (north of the cliffs) and shoot the stone eye to unlock the fortress gate.',
      hall: 'Inside the shrine, defeat every enemy in the Hall of doors to win a small key.',
      lock: 'Open the locked east door in the Hall of doors and find the bombs.',
      wall: 'Bomb the hollow west wall of the Hall of doors.',
      crystal: 'Throw the boomerang across the pit to strike the crystal.',
      warden: 'Face the Warden through the north door. Bombs always hurt it; when it slumps, strike its core.',
      trial: 'Take the stairs in the Warden\'s chamber down to the Ember Trial and defeat Riftmaw in wave five.',
      lyra: 'Talk to {target}.',
    };
    const TALK = {
      elder: {
        bow: P => P.talked ? ['Elder Maren: Tessa saw a bow hidden in Whisperwood, north of the meadow. Start there.'] : null,
        eye: () => ['Elder Maren: A bow! Good. The shrine road is north of the cliffs, east of the meadow.', 'Shoot the stone eye to release the gate lock, then approach the gate and press A to raise it.'],
        hall: () => ['Elder Maren: The shrine is open! Its hall guards a small key. Clear the room and the key will appear.'],
        lock: () => ['Elder Maren: Use your key on the locked east door in the hall. Bombs were stored behind it.'],
        wall: () => ['Elder Maren: Bombs! The hall\'s west wall sounds hollow. Blast it. Cracked rocks by the cliffs hide a cave too.'],
        crystal: () => ['Elder Maren: That boomerang flies out and comes back. Throw it over the pit at the crystal.'],
        warden: () => ['Elder Maren: The Warden\'s door is open. Its stone shrugs off swords, but bombs crack it.', 'When it crashes into a wall and slumps, its core shows. Strike then!'],
        trial: () => ['Elder Maren: The Warden fell, yet the sky still glows red. The curse must burn on below the shrine.', 'Look for the stairs in the Warden\'s chamber.'],
        lyra: () => ['Elder Maren: The Ember Trial is won! {target} is waiting for you.'],
      },
      girl: {
        bow: () => ['Tessa: Someone hid a bow in the forest, north of the meadow. Bats hate arrows!'],
        eye: () => ['Tessa: You found the bow! Now shoot the stone eye beside the fortress gate, then walk up and press A. The shrine road is north of the cliffs.'],
        hall: () => ['Tessa: Knights block arrows with their shields. Hit them from the side or behind!'],
        lock: () => ['Tessa: A key! Locked doors open when you walk up and press A.'],
        wall: () => ['Tessa: Bombs! Press the item button to set one down, then step back.'],
        crystal: () => ['Tessa: Throw the boomerang diagonally by holding two directions!'],
        warden: () => ['Tessa: Dodge the Warden\'s charge and let it hit a wall. That\'s your chance.'],
        trial: () => ['Tessa: Five waves! Face or dodge Riftmaw’s fire, then strike its exposed chest while it recovers.'],
        lyra: () => ['Tessa: You did it! Bring {target} home!'],
      },
    };
    // Merchant transactions are enforced in the engine, not just the UI.
    function shopOffers() {
      const offers=[
        {id:'axe',label:'Replacement throwing axe',price:8,available:!!P.items.axeUnlocked&&!P.items.axe,why:'Win the knight arena first or retrieve your axe'}, 
        {id:'arrows',label:'Arrows × 10',price:2,available:!!P.items.bow && P.arrows<40,why:!P.items.bow?'Find the bow first':P.arrows>=40?'Quiver stocked':''},
        {id:'bombs',label:'Bombs × 4',price:3,available:!!P.items.bombs && P.bombs<14,why:!P.items.bombs?'Find the bomb satchel first':P.bombs>=14?'Satchel stocked':''},
        {id:'heal',label:'Restore hearts',price:2,available:P.hp<P.maxHp,why:P.hp===P.maxHp?'Full health':''},
        {id:'blade',label:'Tempered blade',price:8,available:P.swordLevel<2,why:P.swordLevel>=2?'Already upgraded':''},
      ];
      if(P.items.bow&&P.arrows===0&&!st.flags.gate&&P.rupees<2)offers.push({id:'emergency-arrow',label:'Emergency arrow × 1',price:0,available:true,why:''});
      if(P.items.bombs&&P.bombs===0&&stage()==='wall'&&P.rupees<3)offers.push({id:'emergency-bomb',label:'Emergency bomb × 1',price:0,available:true,why:''});
      return offers.map(o=>({...o,enabled:o.available&&P.rupees>=o.price})).concat({id:'leave',label:'Leave shop',price:0,enabled:true,available:true});
    }
    function closeShop(){st.shop=null;emit({type:'shop-close'});}
    function buy(id) {
      if(!st.shop)return false;
      const o=shopOffers().find(x=>x.id===id);
      if(!o)return false;
      if(id==='leave'){closeShop();return true;}
      if(!o.enabled){st.shop.note=o.why||'Not enough diamonds';return false;}
      P.rupees-=o.price;
      if(id==='arrows')P.arrows=Math.min(40,P.arrows+10);
      else if(id==='bombs')P.bombs=Math.min(14,P.bombs+4);
      else if(id==='heal')P.hp=P.maxHp;
      else if(id==='blade')P.swordLevel=2;
      else if(id==='axe'){P.items.axe=true;P.sel='axe';for(const a of droppedAxes.values())a.dead=true;droppedAxes.clear();}
      else if(id==='emergency-arrow')P.arrows=1;
      else if(id==='emergency-bomb')P.bombs=1;
      st.shop.note='Purchased: '+o.label;emit({type:'purchase',item:id,price:o.price});return true;
    }
    function shopInput() {
      const sh=st.shop, offers=shopOffers(), inp=g.input;
      sh.cursor=Math.min(sh.cursor,offers.length-1);
      if(edge('use')){closeShop();return;}
      const dx=Math.sign(inp.dx||0),dy=Math.sign(inp.dy||0),oldx=Math.sign(g.prev.dx||0),oldy=Math.sign(g.prev.dy||0);
      if(edge('next')||((dx>0&&oldx<=0)||(dy>0&&oldy<=0)))sh.cursor=(sh.cursor+1)%offers.length;
      else if((dx<0&&oldx>=0)||(dy<0&&oldy>=0))sh.cursor=(sh.cursor+offers.length-1)%offers.length;
      if(edge('attack'))buy(offers[sh.cursor].id);
    }
    function talkTo(e) {
      if(e.who==='shaman'){
        if(P.items.frostWand){say(['Oshara: The Frost Wand freezes a normal enemy for four seconds. Ice halves weapon damage; the Warden and Riftmaw are immune.']);return;}
        if(P.items.tidePearl){P.items.tidePearl=false;P.items.frostWand=true;P.sel='frostWand';P.frostCool=0;emit({type:'chest',item:'frostWand',x:cx(e),y:e.y});say(['Oshara: You returned our sacred tide pearl! Take the Frost Wand and learn the ice spell.','Select the wand and press B to cast. Foes stay frozen for four seconds; weapons deal half damage until the ice melts.','The stone Warden and Riftmaw resist frost. The wand recharges in five seconds.']);return;}
        P.items.tideQuest=true;say(['Oshara: Our tide pearl was lost to the guardians on the reef. Follow the boardwalk south, recover it and return to me.','In return, I will teach you the ice spell and give you a Frost Wand.']);return;
      }
      if(e.who==='cook'){
        if(P.items.recipeDone){say(['Mira: Thank you for bringing back our family recipe!']);return;}
        if(P.items.recipe){P.items.recipe=false;P.items.recipeDone=true;P.maxHp+=2;P.hp=P.maxHp;P.rupees+=5;say(['Mira: Our recipe is saved! Take a heart container and five rupees.']);return;}
        say(['Mira: My family recipe was lost in Deep Whisperwood. Please bring it home.']);return;
      }
      if(e.who==='smith'){
        if(P.items.oreDone){say(['Rowan: May your tempered blade serve you well.']);return;}
        if(P.items.ore){P.items.ore=false;P.items.oreDone=true;P.swordLevel=Math.max(2,P.swordLevel);say(['Rowan: Excellent redstone ore! I have tempered your sword.']);return;}
        say(['Rowan: Bring me redstone ore from the cliffs and I will temper your blade.']);return;
      }
      if(e.who==='vaelric'){
        if(P.items.bow){say(['Vaelric: Thank you for returning my family manuscript!']);return;}
        if(P.items.manuscript){P.items.manuscript=false;P.items.bow=true;P.arrows+=15;P.sel='bow';emit({type:'chest',item:'bow',x:cx(e),y:e.y});say(['Vaelric: My family manuscript! Take this bow and 15 arrows as your reward.']);return;}
        say(['Vaelric: {hero}, please recover my family manuscript from Whisperwood, north of the meadow. I will reward you with a bow.']);return;
      }
      if(e.shop){st.shop={name:e.shop,cursor:0,note:(e.name?e.name+': ':'')+'Choose supplies or upgrade your sword.'};emit({type:'shop'});return;}
      const by = e.who && TALK[e.who], f = by && by[stage()], lines = f && f(P);
      say(lines || e.say);
      if (e.who === 'elder') P.talked = true;
    }
    function interact() {
      const box = facingBox(11);
      for (const e of st.ents) {
        if (!overlap(box, e)) continue;
        if (e.k === 'npc') { talkTo(e); return true; }
        if (e.k === 'sign') { say(e.say); return true; }
        if (e.k === 'heir') { say(e.say); if (e.win && !st.won) { st.won = true; emit({type: 'win'}); } return true; }
        if (e.k === 'chest' && (!e.open||(shared&&!st.chests[e.id]))) { openChest(e); return true; }
      }
      const tx = Math.floor((box.x + 6) / T), ty = Math.floor((box.y + 6) / T), ch = tile(tx, ty);
      if (ch === 'o') { P.hp = P.maxHp; say(['You drink from the well. Health restored!']); emit({type: 'heal'}); return true; }
      if (ch === 'G') {
        if (!st.flags.gate) say(['The fortress gate is locked. An arrow into the stone eye will release the lock.']);
        else if (st.flags.gateOpeningAt == null) {
          st.flags.gateOpeningAt = gateClock();
          emit({type: 'gate', x: tx * T + 8, y: ty * T + 8});
        }
        return true;
      }
      if (ch === 'L') {
        if (P.keys > 0) { P.keys--; for (let y = 0; y < ROWS; y++) if (tile(tx, y) === 'L') setTile(tx, y, '.'); emit({type: 'unlock', x: tx * T + 8, y: ty * T + 8}); say(['The lock clicks open.']); }
        else say(['Locked. You need a small key.']);
        return true;
      }
      return false;
    }
    function openChest(e) {
      e.open = true; st.chests[e.id] = true; if(shared)shared.claimed[e.id]=true;
      const it = e.item;
      if(it==='tidePearl'){P.items.tidePearl=true;emit({type:'chest',item:it,x:cx(e),y:e.y});say(['You recovered the tide pearl. Return it to Shaman Oshara in Tideglass harbour.']);return;}
      if(it==='recipe'||it==='ore'){P.items[it]=true;emit({type:'chest',item:it,x:cx(e),y:e.y});say([it==='recipe'?'You found Mira’s family recipe. Return to the commons.':'You found redstone ore. Return to Rowan at the town archive.']);return;}
      if(it==='manuscript'){P.items.manuscript=true;emit({type:'chest',item:it,x:cx(e),y:e.y});say(['You found Vaelric’s family manuscript. Return it to Vaelric in Emberford.']);return;}
      if(it==='axe'){P.items.axe=true;P.items.axeUnlocked=true;P.sel='axe';}
      if (it === 'bow') { P.items.bow = true; P.arrows += 15; P.sel = 'bow'; }
      if (it === 'bombs') { P.items.bombs = true; P.bombs += 8; P.sel = 'bombs'; }
      if (it === 'boomerang') { P.items.boomerang = true; P.sel = 'boomerang'; }
      if (it === 'key') P.keys++;
      if (it === 'heart' || it === 'relic') { P.maxHp += 2; P.hp = P.maxHp; }
      emit({type: 'chest', item: it, x: cx(e), y: e.y});
      say([ITEM_TEXT[it]]);
    }
    function useItem() {
      if (!P.sel || P.cool > 0) return;
      const [fx, fy] = FACE[P.face];
      if(P.sel==='frostWand'){
        if(!P.items.frostWand||P.frostCool>0){emit({type:'empty'});return;}
        P.frostCool=FROST_COOLDOWN;P.cool=12;
        st.ents.push({k:'frostBolt',owner:playerId,x:cx(P)-4+fx*7,y:cy(P)-4+fy*7,w:8,h:8,vx:fx*3.2,vy:fy*3.2,rangeLeft:FROST_RANGE-7,t:0});
        emit({type:'frost-cast',x:cx(P),y:cy(P)});return;
      }
      if(P.sel==='axe'){
        if(!P.items.axe){emit({type:'empty'});return;}
        P.items.axe=false;P.cool=20;
        st.ents.push({k:'axeFlight',owner:playerId,x:cx(P)-4+fx*AXE_LAUNCH,y:cy(P)-4+fy*AXE_LAUNCH,w:8,h:8,vx:fx*AXE_SPEED,vy:fy*AXE_SPEED,rangeLeft:axeRange(P.face)-AXE_LAUNCH,t:0});return;
      }
      if (P.sel === 'bow') {
        if (P.arrows <= 0) { emit({type: 'empty'}); return; }
        P.arrows--; P.cool = 16;
        st.ents.push({k: 'arrow', owner:playerId, mine: true, x: cx(P) - 3 + fx * 6, y: cy(P) - 3 + fy * 6, w: 6, h: 6, vx: fx * 3.4, vy: fy * 3.4, face: P.face, t: 0});
        emit({type: 'shoot'});
      }
      if (P.sel === 'bombs') {
        if (P.bombs <= 0 || st.ents.filter(e => e.k === 'bomb'&&(!shared||e.owner===playerId)).length >= 2) { emit({type: 'empty'}); return; }
        P.bombs--; P.cool = 20;
        st.ents.push({k: 'bomb', owner:playerId, x: cx(P) - 5 + fx * 12, y: cy(P) - 5 + fy * 12, w: 10, h: 10, fuse: 100, t: 0});
      }
      if (P.sel === 'boomerang') {
        if (st.ents.some(e => e.k === 'boomerang'&&(!shared||e.owner===playerId))) return;
        P.cool = 10;
        // the boomerang flies the way you steer (eight directions), or the way you face if you stand still
        let bx = g.input.dx || 0, by = g.input.dy || 0; const bl = Math.hypot(bx, by);
        if (bl > 0.2) { bx /= bl; by /= bl; } else { bx = fx; by = fy; }
        st.ents.push({k: 'boomerang', owner:playerId, x: cx(P) - 4, y: cy(P) - 4, w: 8, h: 8, vx: bx * 3.2, vy: by * 3.2, t: 0, back: false, hits: new Set(), got: []});
      }
    }
    function swordBox() {
      const s = P.sword;
      if (s.st === 'spin') return {x: cx(P) - 21, y: cy(P) - 21, w: 42, h: 42, spin: true};
      if (s.st !== 'swing') return null;
      const [fx, fy] = FACE[P.face];
      return fx ? {x: fx > 0 ? cx(P) + 2 : cx(P) - 18, y: cy(P) - 11, w: 16, h: 22} : {x: cx(P) - 11, y: fy > 0 ? cy(P) + 2 : cy(P) - 18, w: 22, h: 16};
    }
    // Human inventory is a modal: browsing never equips or fires an item.
    // Agents retain the original next-button cycling action for their policies.
    function ownedItems(){return ITEMS.filter(i=>P.items[i]);}
    function openItemMenu(){
      const own=ownedItems();st.itemMenu={cursor:Math.max(0,own.indexOf(P.sel))};
    }
    function closeItemMenu(){st.itemMenu=null;}
    function chooseItem(item){
      if(!st.itemMenu||!ownedItems().includes(item))return false;
      P.sel=item;closeItemMenu();emit({type:'select',item});return true;
    }
    function itemMenuInput(){
      const menu=st.itemMenu,own=ownedItems(),inp=g.input,n=own.length;
      if(edge('use')){closeItemMenu();return;}
      const dx=Math.sign(inp.dx||0),dy=Math.sign(inp.dy||0),ox=Math.sign(g.prev.dx||0),oy=Math.sign(g.prev.dy||0);
      if(n){
        if(edge('next')||(dx>0&&ox<=0)||(dy>0&&oy<=0))menu.cursor=(menu.cursor+1)%n;
        else if((dx<0&&ox>=0)||(dy<0&&oy>=0))menu.cursor=(menu.cursor+n-1)%n;
        if(edge('attack'))chooseItem(own[menu.cursor]);
      }else if(edge('attack'))closeItemMenu();
    }
    function updatePlayer() {
      const inp = g.input, s = P.sword;
      if (P.ifr > 0) P.ifr--; if (P.cool > 0) P.cool--; if(P.frostCool>0)P.frostCool--;
      // pick the next item you own
      if (!manualItems && edge('next')) { const own = ITEMS.filter(i => P.items[i]); if (own.length) { P.sel = own[(own.indexOf(P.sel) + 1) % own.length]; emit({type: 'select'}); } }
      P.shieldUp = !!inp.shield && P.items.shield && (s.st === 'idle' || s.st === 'charge');
      // the sword: wind-up, a swing with a hitbox, then recovery; keep holding to charge the spin
      if (edge('attack') && s.st === 'idle' && !interact()) { s.st = 'windup'; s.t = 0; s.hit = new Set(); emit({type: 'swing'}); }
      s.t++;
      if (s.st === 'windup' && s.t >= 4) { s.st = 'swing'; s.t = 0; }
      else if (s.st === 'swing' && s.t >= 9) { if (inp.attack) { s.st = 'charge'; s.charge = 0; } else { s.st = 'recover'; s.t = 0; } }
      else if (s.st === 'charge') { if (!inp.attack) { if (s.charge >= 36) { s.st = 'spin'; s.t = 0; s.hit = new Set(); emit({type: 'spin'}); } else { s.st = 'idle'; } } else { s.charge++; if (s.charge === 36) emit({type: 'charged'}); } }
      else if (s.st === 'spin' && s.t >= 30) { s.st = 'recover'; s.t = 0; }
      else if (s.st === 'recover' && s.t >= 6) s.st = 'idle';
      if (edge('use') && (s.st === 'idle' || s.st === 'charge')) useItem();
      // movement: eight directions; facing follows the stick unless the shield, a charge or a swing locks it
      let dx = inp.dx || 0, dy = inp.dy || 0; const len = Math.hypot(dx, dy);
      if (len > 1) { dx /= len; dy /= len; }
      const locked = P.shieldUp || s.st !== 'idle';
      if (!locked && (dx || dy)) {
        const want = Math.abs(dx) > Math.abs(dy) + 0.01 ? (dx > 0 ? 'right' : 'left') : Math.abs(dy) > Math.abs(dx) + 0.01 ? (dy > 0 ? 'down' : 'up') : null;
        if (want) P.face = want; else { const [fx, fy] = FACE[P.face]; if (!(fx && Math.sign(fx) === Math.sign(dx)) && !(fy && Math.sign(fy) === Math.sign(dy))) P.face = dy > 0 ? 'down' : 'up'; }
      }
      const onIce=()=>tile(Math.floor(cx(P)/T),Math.floor(cy(P)/T))==='I';
      if(!onIce())P.slide=null;
      if(onIce()&&!P.slide&&(dx||dy))P.slide=Math.abs(dx)>=Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)];
      if(P.slide){[dx,dy]=P.slide;P.kx=P.ky=0;}
      const speed = P.slide?2.2:s.st === 'windup' || s.st === 'swing' ? 0 : s.st === 'spin' ? 0.6 : s.st === 'charge' ? 0.7 : P.shieldUp ? 0.65 : 1.15;
      if (dx || dy) P.walk++;
      const beforeX=P.x,beforeY=P.y;
      move(P, dx * speed + P.kx, 0, 'player'); move(P, 0, dy * speed + P.ky, 'player');
      if(P.slide&&(!onIce()||(P.x===beforeX&&P.y===beforeY)))P.slide=null;
      P.kx *= 0.78; P.ky *= 0.78; if (Math.abs(P.kx) < 0.05) P.kx = 0; if (Math.abs(P.ky) < 0.05) P.ky = 0;
      // sword hits: enemies, bushes, enemy shots during the spin
      const box = swordBox();
      if (box) {
        if(shared?.aggressive)for(const rival of peers()){const target=rival.state.player;if(!s.hit.has(target)&&overlap(box,target)){s.hit.add(target);rival.receiveHit((box.spin?2:1)+Math.max(0,P.swordLevel-1),{x:cx(P),y:cy(P)},'contact');}}
        for (const e of st.ents) {
          if (e.enemy && !e.dead && !s.hit.has(e) && overlap(box, e)) { s.hit.add(e); hurtEnemy(e, (box.spin ? 2 : 1) + Math.max(0,P.swordLevel-1), {x: cx(P), y: cy(P)}, box.spin ? 'spin' : 'sword'); }
          if (box.spin && e.k === 'arrow' && !e.mine && overlap(box, e)) { e.dead = true; st.stats.deflected++; emit({type: 'deflect', x: cx(e), y: cy(e)}); }
          if (box.spin && (e.k === 'rock'||e.k==='fireball') && !e.dead && overlap(box, e)) { e.dead = true; st.stats.deflected++; emit({type: 'deflect', x: cx(e), y: cy(e)}); }
        }
        for (let ty = Math.floor(box.y / T); ty <= Math.floor((box.y + box.h) / T); ty++) for (let tx = Math.floor(box.x / T); tx <= Math.floor((box.x + box.w) / T); tx++) {
          if (tile(tx, ty) === 'b') { setTile(tx, ty, '.'); emit({type: 'cut', x: tx * T + 8, y: ty * T + 8}); if (rnd() < 0.3) st.ents.push({k: 'pickup', item: rnd() < 0.5 ? 'heart' : 'rupee', x: tx * T + 3, y: ty * T + 3, w: 10, h: 10, life: 540, t: 0}); }
        }
      }
      // pits and warps
      const ptx = Math.floor(cx(P) / T), pty = Math.floor(cy(P) / T), here = tile(ptx, pty);
      if (here === 'p' && !P.kx && !P.ky) { emit({type: 'fall'}); P.x = st.entry.x; P.y = st.entry.y; if (hurtPlayer(2, {x: cx(P), y: cy(P) - 1}, 'blast') === 'none') {} P.ifr = Math.max(P.ifr, 40); }
      const warp = def().warps && def().warps[ptx + ',' + pty];
      const key = ptx + ',' + pty;
      if (warp && st.mode === 'quest' && (here === 'u' || here === 'K' || here === 'g') && P.lastTile !== key) { P.lastTile = null; enterRoom(warp.room, warp.x * T + 3, warp.y * T + 3, 'warp'); return; }
      P.lastTile = key;
      checkExit();
    }

    // ---- enemies: each with explicit behaviour states ----
    function towards(e, tx, ty, speed) { const d = Math.hypot(tx - cx(e), ty - cy(e)) || 1; return [(tx - cx(e)) / d * speed, (ty - cy(e)) / d * speed]; }
    function faceTo(e, dx, dy) { e.face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); }
    function updateEnemy(e) {
      if(e.ifr>0)e.ifr--;
      if(e.frozen>0){e.frozen--;e.kx=e.ky=0;if(!e.frozen)emit({type:'frost-thaw',x:cx(e),y:cy(e)});return;}
      e.t+=e.k==='riftmaw'&&e.hp/e.maxHp<.30?1.5:1;if(e.cd>0)e.cd--;
      const kind = e.fly ? 'fly' : 'ground';
      if (e.kx || e.ky) { move(e, e.kx, e.ky, kind); e.kx *= 0.75; e.ky *= 0.75; if (Math.abs(e.kx) + Math.abs(e.ky) < 0.1) e.kx = e.ky = 0; }
      if (e.stun > 0) { e.stun--; return; }
      const d = dist(e, P), px = cx(P), py = cy(P);
      if (e.k === 'slime') {
        // idle → hop (towards you when near) → idle
        if (e.st === 'idle' && e.t > (e.wait || 40)) { e.st = 'hop'; e.t = 0; [e.vx, e.vy] = d < 110 ? towards(e, px, py, 1.1) : towards(e, cx(e) + rnd() * 40 - 20, cy(e) + rnd() * 40 - 20, 0.8); }
        else if (e.st === 'hop') { move(e, e.vx, e.vy, kind); if (e.t > 22) { e.st = 'idle'; e.t = 0; e.wait = 30 + rnd() * 40; } }
      }
      if (e.k === 'bat') {
        // flutter at random → swoop at you → flutter
        if (e.st === 'flutter') {
          if (e.t % 24 === 0) { const a = rnd() * 6.283; e.vx = Math.cos(a) * 0.8; e.vy = Math.sin(a) * 0.8; }
          if (move(e, e.vx, e.vy, kind)) { e.vx = -e.vx; e.vy = -e.vy; }
          if (d < 75 && e.cd <= 0) { e.st = 'swoop'; e.t = 0; [e.vx, e.vy] = towards(e, px, py, 1.9); }
        } else if (e.st === 'swoop') { move(e, e.vx, e.vy, kind); if (e.t > 34) { e.st = 'flutter'; e.t = 0; e.cd = 90; } }
      }
      if (e.k === 'archer') {
        // keep a distance and line up with you → aim (a visible tell) → shoot → recover
        if (e.st === 'keep') {
          const dx = px - cx(e), dy = py - cy(e);
          let mx = 0, my = 0;
          if (d < 50) [mx, my] = towards(e, px, py, -0.6);
          else if (d > 115) [mx, my] = towards(e, px, py, 0.5);
          else if (Math.abs(dx) < Math.abs(dy)) mx = Math.sign(dx) * Math.min(0.6, Math.abs(dx)); else my = Math.sign(dy) * Math.min(0.6, Math.abs(dy));
          move(e, mx, my, kind); faceTo(e, dx, dy);
          const aligned = Math.min(Math.abs(dx), Math.abs(dy)) < 7;
          if (aligned && e.cd <= 0 && d < 150 && lineClear(e, P)) { e.st = 'aim'; e.t = 0; faceTo(e, dx, dy); }
        } else if (e.st === 'aim' && e.t >= 26) {
          const [fx, fy] = FACE[e.face];
          st.ents.push({k: 'arrow', mine: false, x: cx(e) - 3 + fx * 6, y: cy(e) - 3 + fy * 6, w: 6, h: 6, vx: fx * 2.1, vy: fy * 2.1, face: e.face, t: 0});
          e.st = 'recover'; e.t = 0; e.cd = 75; emit({type: 'enemyShot'});
        } else if (e.st === 'recover' && e.t >= 30) { e.st = 'keep'; e.t = 0; }
      }
      if (e.k === 'knight') {
        // patrol → pursue when it sees you; it turns its shield to face you only every so often (flank it!)
        if (e.st === 'patrol') {
          if (e.t % 60 === 0) { const a = Math.floor(rnd() * 4); e.face = ['up', 'down', 'left', 'right'][a]; }
          const [fx, fy] = FACE[e.face]; if (move(e, fx * 0.35, fy * 0.35, kind)) e.face = {up: 'down', down: 'up', left: 'right', right: 'left'}[e.face];
          if (d < 100 && lineClear(e, P)) { e.st = 'pursue'; e.t = 0; }
        } else if (e.st === 'pursue') {
          if (e.t % 22 === 0) faceTo(e, px - cx(e), py - cy(e));
          const [vx, vy] = towards(e, px, py, 0.55); move(e, vx, vy, kind);
          if (d > 150) { e.st = 'patrol'; e.t = 0; }
        }
      }
      if (e.k === 'warden') updateWarden(e, d, px, py);
      if(e.k==='riftmaw')updateRiftmaw(e,d,px,py);
      // touching you hurts (stunned enemies are harmless)
      if (overlap(e, P) && !e.stun && e.st !== 'stunned' && !(e.k==='riftmaw'&&!((e.st==='stalk'&&e.t>=10)||e.st==='rush'))) { const r = hurtPlayer(e.dmg, {x: cx(e), y: cy(e)}, 'contact'); if (r === 'block') { const a = Math.atan2(cy(e) - py, cx(e) - px); e.kx = Math.cos(a) * 3.5; e.ky = Math.sin(a) * 3.5; } }
    }
    function updateWarden(e, d, px, py) {
      const angry = e.hp <= 8;
      if (e.st === 'wake' && e.t > 50) { e.st = 'walk'; e.t = 0; emit({type: 'roar'}); }
      else if (e.st === 'walk') { const [vx, vy] = towards(e, px, py, angry ? 0.55 : 0.4); move(e, vx, vy, 'ground'); faceTo(e, vx, vy); if (e.t > (angry ? 70 : 110)) { e.st = 'windup'; e.t = 0; } }
      else if (e.st === 'windup') { if (e.t === 1) [e.vx, e.vy] = towards(e, px, py, angry ? 3.6 : 3); if (e.t > 34) { e.st = 'charge'; e.t = 0; } }
      // charging into a wall stuns it and exposes its core: that is the moment for the sword
      else if (e.st === 'charge') { if (move(e, e.vx, e.vy, 'ground') || e.t > 90) { e.st = 'stunned'; e.t = 0; emit({type: 'quake', x: cx(e), y: cy(e)}); } }
      else if (e.st === 'stunned' && e.t > (angry ? 100 : 130)) { e.st = 'slam'; e.t = 0; }
      else if (e.st === 'slam' && e.t === 12) {
        const n = angry ? 12 : 8;
        for (let i = 0; i < n; i++) { const a = i / n * 6.283; st.ents.push({k: 'rock', x: cx(e) - 4, y: cy(e) - 4, w: 8, h: 8, vx: Math.cos(a) * 1.6, vy: Math.sin(a) * 1.6, t: 0}); }
        emit({type: 'quake', x: cx(e), y: cy(e)});
      } else if (e.st === 'slam' && e.t > 40) { e.st = 'walk'; e.t = 0; }
    }

    // Four-step attack pattern: fan of fire, invulnerable shield, wing rush,
    // and radial flame eruption. Below 30% the phase clock and all movement /
    // projectile speeds are exactly 1.5 times their normal values.
    function updateRiftmaw(e,d,px,py){
      const enraged=e.hp/e.maxHp<.30,mult=enraged?1.5:1,wide=e.hp<=e.maxHp/2;
      e.enraged=enraged; e.wide=wide; e.attackRate=mult;
      const phase=(st,event)=>{e.st=st;e.t=0;if(event)emit({type:event,x:cx(e),y:cy(e)});};
      const aim=()=>{[e.aimX,e.aimY]=towards(e,px,py,1);if(!e.aimX&&!e.aimY)e.aimY=1;faceTo(e,e.aimX,e.aimY);};
      const crossed=k=>e.t>=k&&e.t-mult<k;
      const fire=(angle,speed,offset=11)=>{const dx=Math.cos(angle),dy=Math.sin(angle);st.ents.push({k:'fireball',x:cx(e)-5+dx*offset,y:cy(e)-5+dy*offset,w:10,h:10,vx:dx*speed*mult,vy:dy*speed*mult,t:0});};
      if(e.st==='wake'){if(e.t>55)phase('stalk','roar');return;}
      if(e.st==='stalk'){
        if(d>43){const [vx,vy]=towards(e,px,py,.48*mult);move(e,vx,vy,'fly');faceTo(e,vx,vy);}
        if((d<100&&e.t>=45)||e.t>=115){
          const pattern=['inhale','shield','rushTell','eruptionTell'];const choice=pattern[(e.attackCycle||0)%pattern.length];e.attackCycle=(e.attackCycle||0)+1;aim();
          phase(choice,{inhale:'fire-tell',shield:'rift-shield',rushTell:'rift-rush-tell',eruptionTell:'rift-eruption-tell'}[choice]);
        }return;
      }
      if(e.st==='shield'){if(e.t>=54)phase('stalk','rift-shield-down');return;}
      if(e.st==='inhale'){if(e.t>=(wide?30:42))phase('breath');return;}
      if(e.st==='breath'){
        for(const k of [1,15,29])if(crossed(k)){
          const angle=Math.atan2(e.aimY,e.aimX),spread=wide?[-.48,-.24,0,.24,.48]:[-.24,0,.24];
          for(const offset of spread)fire(angle+offset,1.9);
          emit({type:'fire-breath',x:cx(e),y:cy(e)});
        }
        if(e.t>=38)phase('recover','riftmaw-open');return;
      }
      if(e.st==='rushTell'){if(e.t>=40)phase('rush','rift-rush');return;}
      if(e.st==='rush'){
        const stop=move(e,e.aimX*1.85*mult,e.aimY*1.85*mult,'fly');
        if(stop||e.t>=32)phase('recover','riftmaw-open');return;
      }
      if(e.st==='eruptionTell'){if(e.t>=42)phase('eruption');return;}
      if(e.st==='eruption'){
        if(crossed(1)){const n=wide?12:8,base=Math.atan2(e.aimY,e.aimX);for(let i=0;i<n;i++)fire(base+2*Math.PI*i/n,1.55,18);emit({type:'rift-eruption',x:cx(e),y:cy(e)});}
        if(e.t>=24)phase('recover','riftmaw-open');return;
      }
      if(e.st==='recover'&&e.t>=(wide?100:130))phase('stalk');
    }

    // ---- everything else that moves ----
    function updateThing(e) {
      e.t = (e.t || 0) + 1;
      if(e.k==='frostBolt'){
        const moveBy=Math.min(3.2,e.rangeLeft)/3.2;e.x+=e.vx*moveBy;e.y+=e.vy*moveBy;e.rangeLeft-=3.2*moveBy;
        if(solidAt(cx(e),cy(e),'shot')||e.rangeLeft<=0){e.dead=true;return;}
        for(const o of st.ents)if(o.enemy&&!o.dead&&overlap(e,o)){
          e.dead=true;
          if(o.k==='warden'||o.k==='riftmaw'){emit({type:'frost-immune',x:cx(o),y:cy(o)});return;}
          if(!o.frozen){o.frozen=FROST_TICKS;o.kx=o.ky=0;emit({type:'frost-hit',x:cx(o),y:cy(o)});}return;
        }return;
      }
      if(e.k==='axeFlight'){
        const step=Math.min(AXE_SPEED,e.rangeLeft),factor=step/AXE_SPEED;
        const nx=e.x+e.vx*factor,ny=e.y+e.vy*factor;
        const tx=Math.floor((nx+4)/T),ty=Math.floor((ny+4)/T);
        if(tile(tx,ty)==='V'){setTile(tx,ty,'.');emit({type:'cut',x:tx*T+8,y:ty*T+8});}
        let stop=solidAt(nx+4,ny+4,'shot');
        if(!stop){e.x=nx;e.y=ny;e.rangeLeft-=step;if(shared?.aggressive){const rival=shared.players.find(o=>o&&o.playerId!==e.owner&&o.state.room===st.room&&!o.state.won&&overlap(e,o.state.player));if(rival){rival.receiveHit(2,{x:cx(e)-e.vx*4,y:cy(e)-e.vy*4},'shot');stop=true;}}for(const o of st.ents){if(o.enemy&&!o.dead&&overlap(e,o)){hurtEnemy(o,2,{x:cx(e)-e.vx*4,y:cy(e)-e.vy*4},'axe');stop=true;break;}}}
        if(stop||e.rangeLeft<=1e-9){e.dead=true;const a={k:'pickup',item:'axe',owner:e.owner,x:cx(e)-5,y:cy(e)-5,w:10,h:10,life:Infinity,t:0};st.ents.push(a);if(!shared)droppedAxes.set(st.room,a);}return;
      }
      if(e.k==='fireball'){
        e.x+=e.vx;e.y+=e.vy;
        if(solidAt(cx(e),cy(e),'shot')||e.t>105){e.dead=true;return;}
        if(overlap(e,P)){hurtPlayer(2,{x:cx(e)-e.vx*6,y:cy(e)-e.vy*6},'shot');e.dead=true;}
        return;
      }
      if (e.k === 'arrow' || e.k === 'rock') {
        e.x += e.vx; e.y += e.vy;
        if (e.mine) {
          if(shared?.aggressive){const rival=shared.players.find(o=>o&&o.playerId!==e.owner&&o.state.room===st.room&&!o.state.won&&overlap(e,o.state.player));if(rival){rival.receiveHit(1,{x:cx(e)-e.vx*4,y:cy(e)-e.vy*4},'shot');e.dead=true;return;}}
          for (const o of st.ents) {
            if (o.enemy && !o.dead && overlap(e, o)) { hurtEnemy(o, 1, {x: cx(e) - e.vx * 4, y: cy(e) - e.vy * 4}, 'arrow'); e.dead = true; return; }
            if (o.k === 'eye' && !st.flags.gate && overlap(e, o)) { st.flags.gate = true; st.flags.gateOpened = false; e.dead = true; emit({type: 'gate', x: cx(o), y: cy(o)}); say(['The stone eye releases the lock. Approach the fortress gate and press A to raise it.']); return; }
            if (o.k === 'crystal' && overlap(e, o)) { e.dead = true; emit({type: 'clank', x: cx(o), y: cy(o)}); if (!st.flags.crystalHint) { st.flags.crystalHint = true; say(['The arrow glances off the crystal. It needs a blow that flies out and comes back.']); } return; }
          }
        } else if (overlap(e, P)) { hurtPlayer(e.k === 'rock' ? 2 : 1, {x: cx(e) - e.vx * 6, y: cy(e) - e.vy * 6}, 'shot'); e.dead = true; return; }
        if (solidAt(cx(e), cy(e), 'shot') || e.t > 160) { e.dead = true; emit({type: 'thud', x: cx(e), y: cy(e)}); }
      }
      if (e.k === 'boomerang') {
        if(shared&&e.owner!==playerId){e.dead=true;for(const it of e.got){it.dead=false;it.x=e.x;it.y=e.y;st.ents.push(it);}return;}
        if (!e.back) { e.x += e.vx; e.y += e.vy; if (e.t > 26 || solidAt(cx(e), cy(e), 'shot')) e.back = true; }
        else { const [vx, vy] = towards(e, cx(P), cy(P), 3.4); e.x += vx; e.y += vy; if (overlap(e, P)) { e.dead = true; for (const it of e.got) collect(it); return; } }
        for (const o of st.ents) {
          if (o.enemy && !o.dead && !e.hits.has(o) && overlap(e, o)) { e.hits.add(o); hurtEnemy(o, 1, {x: cx(e), y: cy(e)}, 'boomerang'); e.back = true; }
          if (o.k === 'crystal' && !st.flags.crystal && overlap(e, o)) { st.flags.crystal = true; e.back = true; emit({type: 'crystal', x: cx(o), y: cy(o)}); say(['The crystal rings out! Somewhere, a great door opens.']); }
          if (o.k === 'pickup' && !o.dead && overlap(e, o)) { o.dead = true; e.got.push(o); }
        }
      }
      if (e.k === 'bomb' && --e.fuse <= 0) {
        e.dead = true;
        const bx = cx(e), by = cy(e), R = 28;
        st.ents.push({k: 'blast', x: bx - R, y: by - R, w: 2 * R, h: 2 * R, t: 0});
        emit({type: 'blast', x: bx, y: by});
        for (const o of st.ents) if (o.enemy && !o.dead && Math.hypot(cx(o) - bx, cy(o) - by) < R + o.w / 2) hurtEnemy(o, (o.k === 'warden'||o.k==='riftmaw') ? 3 : 2, {x: bx, y: by}, 'bomb');
        const selfBlast=(!shared||e.owner===playerId)&&Math.hypot(cx(P)-bx,cy(P)-by)<R;
        for (let ty = Math.floor((by - R) / T); ty <= Math.floor((by + R) / T); ty++) for (let tx = Math.floor((bx - R) / T); tx <= Math.floor((bx + R) / T); tx++) {
          if (tile(tx, ty) !== 'C' || Math.hypot(tx * T + 8 - bx, ty * T + 8 - by) > R + 10) continue;
          const isCave = def().warps && def().warps[tx + ',' + ty];
          // a cracked wall opens along its whole length
          if (isCave) setTile(tx, ty, 'K'); else for (let y = 0; y < ROWS; y++) if (def().rows[y][tx] === 'C') setTile(tx, y, '.');
          emit({type: 'secret', x: tx * T + 8, y: ty * T + 8});
        }
        if(shared?.aggressive){for(const rival of shared.players.filter(o=>o&&o.state.room===st.room&&!o.state.won)){if(Math.hypot(cx(rival.state.player)-bx,cy(rival.state.player)-by)<R)rival.receiveHit(2,{x:bx,y:by},'blast');}}else if(selfBlast)hurtPlayer(2,{x:bx,y:by},'blast');
      }
      if (e.k === 'blast' && e.t > 18) e.dead = true;
      if (e.k === 'pickup') { if (overlap(e, P)) { e.dead = true; collect(e); } else if (e.life !== undefined && --e.life <= 0) e.dead = true; }
    }
    function collect(it) {
      if(it.lootId)st.flags['loot:'+it.lootId]=true;
      if (it.item === 'heart') P.hp = Math.min(P.maxHp, P.hp + 2);
      if (it.item === 'rupee') P.rupees += 1;
      if (it.item === 'rupee5') P.rupees += 5;
      if(it.item==='axe'){P.items.axe=true;P.items.axeUnlocked=true;P.sel='axe';droppedAxes.delete(st.room);}
      if (it.item === 'arrows') P.arrows += it.count ?? 5;
      if (it.item === 'bombsP') P.bombs += 3;
      emit({type: 'pickup', item: it.item, x: cx(it), y: cy(it)});
    }

    // ---- one step of the world ----
    function stepPlayer() {
      if(st.itemMenu){itemMenuInput();g.prev={...g.input};return;}
      if(manualItems&&!st.msg&&!st.shop&&!st.over&&edge('next')){openItemMenu();g.prev={...g.input};return;}
      st.time++;
      if (st.flags.gateOpeningAt != null && gateProgress() >= 1) {
        st.flags.gateOpened = true;
        delete st.flags.gateOpeningAt;
        if (st.room === 'over:2,-2') emit({type: 'gate-opened', x: 7 * T + 8, y: 2 * T + 8});
      }
      if (st.msg) {
        if (edge('attack') || edge('use')) { st.msg.i++; if (st.msg.i >= st.msg.lines.length) st.msg = null; }
        g.prev = {...g.input}; return;
      }
      if (st.shop) { shopInput(); g.prev={...g.input}; return; }
      if (st.over) { g.prev = {...g.input}; return; }
      updatePlayer();
      if(st.shop){g.prev={...g.input};return;}
      g.prev={...g.input};return true;
    }
    function stepEntity(e){if(!e.dead){if(e.enemy)updateEnemy(e);else updateThing(e);}}
    function finishRoom(){
      if(shared){for(let i=st.ents.length-1;i>=0;i--)if(st.ents[i].dead)st.ents.splice(i,1);}
      else st.ents=st.ents.filter(e=>!e.dead);
      // a cleared room may reveal something
      const d = def(), alive = st.ents.some(e => e.enemy);
      if (d.onClear && !alive && !st.flags['clear:' + st.room]) { st.flags['clear:' + st.room] = true; spawn({k: 'chest', ...d.onClear.chest}); emit({type: 'secret', x: d.onClear.chest.x * T + 8, y: d.onClear.chest.y * T + 8}); }
      if (st.room === TRIAL && !alive) {
        if (st.waveT > 0) st.waveT--;
        else if (st.wave < WORLD.WAVES.length) { for (const s of WORLD.WAVES[st.wave]) spawn(s); st.wave++; st.waveT = 90; emit({type: 'wave', n: st.wave}); }
        else if (st.mode === 'arena' && !st.won) { st.won = true; emit({type: 'win'}); }
        else if (st.mode === 'quest' && !st.flags.trial) { st.flags.trial = true; spawnRescuedPerson(); emit({type: 'trial'}); say(['Riftmaw falls and the last flame gutters out. The Ember Trial is won!', '{target} hurries down the stairs.']); }
      }
    }
    g.step=function(){if(stepPlayer()){for(const e of st.ents.slice())stepEntity(e);finishRoom();}};
    if(shared){g.stepPlayer=stepPlayer;g.stepEntity=stepEntity;g.finishRoom=finishRoom;}
    // saving: what you found and opened survives; you come back at your last checkpoint
    g.save = () => JSON.parse(JSON.stringify({cast:st.cast, flags: st.flags, opened: st.opened, chests: st.chests, checkpoint: st.checkpoint, won: st.won,
      player: {hp: P.hp, maxHp: P.maxHp, items: P.items, arrows: P.arrows, bombs: P.bombs, keys: P.keys, rupees: P.rupees, swordLevel:P.swordLevel, sel: P.sel, deaths: P.deaths, talked: !!P.talked}}));
    g.load = d => {
      Object.assign(st, {flags: d.flags || {}, opened: d.opened || {}, chests: d.chests || {}, checkpoint: d.checkpoint || {...WORLD.START}, won: !!d.won});
      // Older saves treated shooting the eye as opening the gate. Preserve that progress.
      if (st.flags.gate && st.flags.gateOpened == null) st.flags.gateOpened = true;
      // An interrupted animation restarts from the unlocked, closed position on load.
      delete st.flags.gateOpeningAt;
      if(d.cast)st.cast=Cast.normalise(d.cast);
      Object.assign(P, d.player || {}); P.hp = P.maxHp;
      const c = st.checkpoint; enterRoom(c.room, c.x * T + 3, c.y * T + 3, 'warp');
    };
    g.objective = () => (st.room==='over:-2,0'||st.room==='over:-2,1')&&!P.items.frostWand
      ? (P.items.tidePearl?'Tideglass quest: return the tide pearl to Shaman Oshara.':!P.items.tideQuest?'Optional quest: speak to Shaman Oshara on the harbour boardwalk.':st.flags['clear:over:-2,1']?'Tideglass quest: open the chest on the pearl reef.':'Tideglass quest: clear the guardians on the reef south of the harbour.')
      : st.room===TRIAL&&st.ents.some(e=>e.k==='riftmaw'&&!e.dead) ? 'Defeat '+Cast.riftmawName(st.cast.warden)+'. Dodge its fire and rush; shield against the eruption. Wait out its barrier, then strike the exposed core.' : stage() === 'eye' && st.flags.gate
      ? (st.flags.gateOpeningAt != null ? 'The fortress gate is rising. Wait, then enter the passage.' : 'The lock is released. Face the fortress gate and press A (J/Z on keyboard) to raise it.')
      : OBJECTIVE[stage()].replaceAll('{target}',Cast.target(st.cast));
    g.setCast=cast=>{st.cast=Cast.normalise(cast);if(st.msg?.templates)st.msg.lines=st.msg.templates.map(dialogueLine);};
    g.riftmawName=()=>Cast.riftmawName(st.cast.warden);g.totalWaves=WORLD.WAVES.length;
    g.heroName=()=>st.cast.heroName;g.rescueName=()=>Cast.target(st.cast);g.axeRange=axeRange;
    g.stage = stage; g.gateProgress = gateProgress;
    g.shopOffers=shopOffers;g.shopBuy=buy;g.closeShop=closeShop;
    g.ownedItems=ownedItems;g.chooseItem=chooseItem;g.closeItemMenu=closeItemMenu;
    g.tile = tile; g.tileIn = tileIn; g.WALK_SOLID = WALK_SOLID; g.def = def; g.swordBox = swordBox; g.FACE = FACE; g.T = T; g.lineClear = lineClear;

    if (mode === 'arena') {
      Object.assign(P, {hp: 12, maxHp: 12, arrows: 30, bombs: 10, sel: 'bow'});
      Object.assign(P.items, {bow: true, bombs: true, boomerang: true});
      enterRoom('arena:0,0', 7 * T + 3, 5 * T + 3, 'warp');
    } else enterRoom(WORLD.START.room, WORLD.START.x * T + 3, WORLD.START.y * T + 3, 'warp');
    g.receiveHit=hurtPlayer;
    return g;
  }

  const api = {create, T, COLS, ROWS, W, H, ENEMY, ITEMS, FACE,FROST_TICKS,FROST_COOLDOWN,FROST_RANGE};
  if (isNode) module.exports = api; else root.Vale = api;
})(typeof self !== 'undefined' ? self : this);


