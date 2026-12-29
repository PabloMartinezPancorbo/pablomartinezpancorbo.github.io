'use strict';

// Platformer engine for the Retro RL Gym. No drawing here: just the world, the
// physics and the rules, so the page and (later) an agent can share it.
// Units are tiles; time is in seconds, stepped at a fixed 60 updates a second.
(function (root) {
  const DT = 1 / 60;
  const P = {
    walk: 5.6, run: 9.2,                 // top speeds
    accel: 16, runAccel: 22,             // ground acceleration
    airAccel: 12,
    friction: 20, skid: 38,              // slowing down, and turning against your momentum
    gravity: 58, jumpGravity: 26,        // lighter gravity while rising with the jump held
    jump: 14.2, jumpRunBonus: 2.2,       // jump speed, plus a little more when running fast
    maxFall: 18, bounce: 11,             // stomp bounce
    coyote: 0.09, buffer: 0.11,          // grace after leaving a ledge / before landing
  };
  const W = 0.72, H = 0.92;              // player hitbox
  const SOLID = new Set(['#', 'B', 'S', '?', 'U', 'T', 'I']);
  const POINTS = {coin: 200, brick: 50, stomp: 100, shell: 400, kick: 400, timeLeft: 50};

  // ---- The course ------------------------------------------------------------------------
  // # ground  B brick (breakable)  S stone (solid)  ? coin box  o coin
  // T/I pillar top/body (solid)  E walker  K beetle  @ start  F goal pole
  const LEVEL = [
    '....................................................................................................................................................................................................',
    '....................................................................................................................................................................................................',
    '....................................................................................................................................................................................................',
    '....................................................................................................................................................................................................',
    '....................................................................................................................................................................................................',
    '....................?.......................................B??B...........................?.....................oooooooo............................................S..............................',
    '.............................................oo..................................................................BBBBBBBB...........................................SS..............................',
    '.....................................oo..........................................oooo...........................................................oo.................SSS..............................',
    '..........................................................oooooooo...................................................................oo...........................SSSS..............................',
    '..............?...B?B?B.....................TT............BBBBBBBB...............S..S...B?BBB?B...S..S......BBBB...........??..............oo..TT........B?B.....SSSSS..............................',
    '........ooo.........................TT......II..........................S.......SS..SS...........SS..SS............................TT..........II...............SSSSSS..............................',
    '............................TT......II......II.................................SSS..SSS.........SSS..SSS...........................II....TT....II..............SSSSSSS..oooo........................',
    '...@....................E...II...E..II...E..II.E..................K...........SSSS..SSSS..E.E.ESSSS..SSSS.....K.......E..E.........II..E.II..K.II.............SSSSSSSS.........F....................',
    '#####################################################...###############...#########################..#########################...######################..###########################################',
    '#####################################################...###############...#########################..#########################...######################..###########################################',
  ];

  // Hand-authored obstacle coordinates. Keep the original training course byte-for-byte.
  const STAGES = [
    {name:'Sunny Meadow', difficulty:'Original', time:300, rows:LEVEL},
    {name:'Amber Canyon', difficulty:'Easy+', time:280, width:222, gaps:[[34,3],[65,3],[98,4],[132,3],[167,4],[192,3]], towers:[[23,1],[51,2],[82,2],[116,2],[150,3],[181,2]], enemies:[15,28,45,57,77,91,109,124,145,158,178,187,204]},
    {name:'Frostpeak Pass', difficulty:'Intermediate', time:260, width:198, challenge:'Mountain ledges · elevation changes · ice bridges'},
    {name:'Moonlit Ruins', difficulty:'Hard', time:240, width:222, challenge:'Low ceilings · breakable passages · beetle chambers'},
    {name:'Ember Citadel', difficulty:'Expert', time:220, width:244, challenge:'Lava islands · aerial crossings · fortress ascent'}
  ];
  function buildCourse(spec, index) {
    const rows=Array.from({length:15},()=>Array(spec.width).fill('.'));
    for(let x=0;x<spec.width;x++)rows[13][x]=rows[14][x]='#';
    rows[12][3]='@';rows[12][spec.width-8]='F';
    for(const [x,n] of spec.gaps){
      for(let i=x;i<x+n;i++)rows[13][i]=rows[14][i]='.';
      for(let i=x-1;i<=x+n;i++)rows[9][i]='o';
    }
    for(const [x,height] of spec.towers){
      // Stair-shaped approach, with a solid landing and a clear exit.
      for(let i=0;i<height;i++)for(let j=0;j<=i;j++)rows[12-j][x+i]='S';
      rows[12-height][x+height-1]='o';
      rows[8][x]='?';
    }
    spec.enemies.forEach((x,i)=>{if(rows[12][x]==='.'&&rows[13][x]==='#')rows[12][x]=(i+index)%Math.max(2,5-index)===0?'K':'E';});
    for(let x=8;x<spec.width-12;x+=11){if(rows[12][x]==='.'&&rows[13][x]==='#'&&rows[11][x]==='.')rows[11][x]='o';}
    return rows.map(r=>r.join(''));
  }
  // Test worlds are deliberately different obstacle grammars, not variations of
  // the training-course gap/stair loop. Static geometry uses existing physics and
  // observation channels; decoration is handled separately by the renderer.
  function authoredWorld(index){
    const spec=STAGES[index], rows=Array.from({length:15},()=>Array(spec.width).fill('.'));
    const rect=(x,y,w,h,t)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(rows[j]&&i>=0&&i<spec.width)rows[j][i]=t;};
    const ground=(x,w,y=13)=>rect(x,y,w,15-y,'#');
    const ledge=(x,y,w,t='S')=>rect(x,y,w,1,t);
    const coins=(x,y,w)=>{for(let i=x;i<x+w;i++)if(rows[y][i]==='.')rows[y][i]='o';};
    const enemy=(x,y,t='E')=>{if(rows[y][x]!=='.')throw Error('Occupied enemy spawn '+index+':'+x);rows[y][x]=t;};
    if(index===2){
      // Alpine traverse: alternating raised ground, descending terraces,
      // broad ice bridges and isolated ledges above deep open chasms.
      ground(0,18);ground(18,12,11);ground(30,10,9);
      ledge(43,9,7);ledge(53,8,7);ground(63,13,10);
      ground(76,15,12);ground(91,12,13);
      ledge(105,11,7);ledge(115,9,6);ledge(124,11,7);ground(134,12,12);
      ground(146,11,10);ground(157,9,8);ledge(169,9,8);ground(180,18,13);
      coins(20,10,7);coins(32,8,6);coins(44,8,5);coins(54,7,5);coins(78,11,8);
      coins(106,10,5);coins(116,8,4);coins(125,10,5);coins(159,7,5);coins(170,8,6);
      enemy(11,12);enemy(70,9);enemy(87,11,'K');enemy(96,12);enemy(141,11);enemy(184,12);
    }else if(index===3){
      // Ruined halls: long solid floor with intermittent pits; ceiling height,
      // brick walls, upper balconies and enemy chambers change jump timing.
      ground(0,71);ground(75,66);ground(145,77);
      ledge(12,10,13,'B');ledge(30,8,10,'S');
      rect(25,11,2,2,'B');rect(43,10,2,3,'B');
      ledge(48,9,12,'B');ledge(60,7,8,'S');
      ledge(69,12,8,'S');rect(81,7,2,4,'S');ledge(81,10,12,'S');
      rect(98,12,2,1,'T');rect(104,11,2,2,'S');
      ledge(111,9,15,'B');rect(128,11,2,2,'B');
      ledge(138,12,9,'S');ledge(151,10,13,'B');
      rect(170,10,2,3,'B');ledge(176,8,10,'S');
      rect(190,12,3,1,'S');rect(193,11,3,2,'S');
      coins(13,9,10);coins(31,7,8);coins(49,8,10);coins(82,9,10);
      coins(113,8,11);coins(152,9,10);coins(178,7,7);coins(198,11,7);
      enemy(7,12);enemy(34,12,'K');enemy(55,12);enemy(85,12,'K');
      enemy(94,12);enemy(118,12);enemy(134,12,'K');enemy(159,12);
      enemy(182,12,'K');enemy(205,12);
    }else{
      // Citadel: open lava basin, wide islands, alternating elevated crossings,
      // and a rising fortress approach. All mandatory jumps are physically tested.
      ground(0,17);ledge(20,11,7);ledge(30,9,6);ground(39,10,11);
      ledge(52,12,6);ledge(61,10,8);ledge(72,8,6);ground(81,12,10);
      ground(93,14,13);ledge(110,11,6);ledge(119,9,6);ledge(128,7,7);
      ground(138,12,9);ground(150,11,11);ground(161,14,13);
      ledge(178,11,8);ledge(189,9,7);ground(199,10,11);
      ground(209,9,9);ground(218,8,7);ledge(229,8,6);ground(238,6,13);
      // End the fortress on its final elevated landing, before the drop.
      rows[7][231]='F';
      coins(21,10,5);coins(31,8,4);coins(53,11,4);coins(62,9,6);
      coins(73,7,4);coins(111,10,4);coins(120,8,4);coins(129,6,5);
      coins(179,10,6);coins(190,8,5);coins(219,6,6);
      enemy(10,12);enemy(44,10,'K');enemy(87,9);enemy(100,12,'K');
      enemy(146,8);enemy(168,12,'K');enemy(204,10);enemy(214,8,'K');
    }
    rows[12][3]='@';if(index!==4)rows[12][spec.width-8]='F';
    return rows.map(r=>r.join(''));
  }
  STAGES[1].rows=buildCourse(STAGES[1],1);
  for(let i=2;i<STAGES.length;i++)STAGES[i].rows=authoredWorld(i);
  function stageIndex(value) { return Number.isInteger(value)&&value>=0&&value<STAGES.length?value:0; }

  function parse(rows) {
    const h = rows.length, w = Math.max(...rows.map(r => r.length));
    const tiles = [], enemies = [], coins = [];
    let start = {x: 2, y: h - 3}, pole = null;
    for (let y = 0; y < h; y++) {
      const row = [];
      for (let x = 0; x < w; x++) {
        const c = rows[y][x] || '.';
        if (c === 'E' || c === 'K') { enemies.push({kind: c === 'E' ? 'walker' : 'beetle', x, y}); row.push('.'); }
        else if (c === 'o') { coins.push({x, y}); row.push('.'); }
        else if (c === '@') { start = {x, y}; row.push('.'); }
        else if (c === 'F') { pole = {x, y}; row.push('S'); }
        else row.push(c);
      }
      tiles.push(row);
    }
    return {w, h, tiles, enemies, coins, start, pole};
  }

  class Game {
    constructor(options = {}) {
      this.random = options.random || Math.random;
      this.level = stageIndex(options.level);
      this.lives = options.lives ?? 3;
      this.score = options.score ?? 0; this.coins = options.coins ?? 0;
      this.events = [];                    // sounds and effects for the page to play
      this.load();
    }
    load() {
      const L = parse(STAGES[this.level].rows);
      Object.assign(this, {w: L.w, h: L.h, tiles: L.tiles, pole: L.pole, start: L.start});
      this.coinItems = L.coins.map(c => ({x: c.x, y: c.y, taken: false}));
      this.spawns = L.enemies;
      this.resetLife();
    }
    resetLife() {
      // checkpoint: halfway through the course, once reached
      const sx = this.checkpoint ? this.checkpoint.x : this.start.x, sy = this.checkpoint ? this.checkpoint.y : this.start.y;
      this.player = {x: sx + .14, y: sy + 1 - H, vx: 0, vy: 0, onGround: false, facing: 1, coyote: 0, buffer: 0,
        jumping: false, dead: false, deadTime: 0, won: false, winTime: 0, walkPhase: 0, skidding: false};
      this.enemies = this.spawns.filter(s => !this.checkpoint || s.x > this.checkpoint.x + 6)
        .map(s => ({kind: s.kind, x: s.x + .1, y: s.y + .2, vx: -2, vy: 0, w: .8, h: .8, state: 'walk', active: false, timer: 0, phase: 0}));
      this.camera = Math.max(0, sx - 6);
      this.time = STAGES[this.level].time;
      this.bumps = [];                     // blocks bouncing after being hit
      this.particles = [];
      this.popups = [];
      this.status = 'playing';
    }
    tile(x, y) {
      if (x < 0 || x >= this.w) return '#';
      if (y < 0) return '.';
      if (y >= this.h) return '.';
      return this.tiles[y][x];
    }
    solid(x, y) { return SOLID.has(this.tile(x, y)); }

    // ---- one fixed step. input: {left, right, jump, run} --------------------------------
    step(input) {
      if (this.status === 'over' || this.status === 'cleared') return;
      const p = this.player;
      if (p.dead) { this.dying(); return; }
      if (p.won) { this.winning(); return; }
      this.time -= DT;
      if (this.time <= 0) { this.time = 0; this.die(); return; }
      this.movePlayer(input);
      this.moveEnemies();
      this.collect();
      this.updateEffects();
      // the camera follows to the right and never scrolls back
      this.camera = Math.max(this.camera, Math.min(p.x - 7.5, this.w - 20));
      if (p.x < this.camera) { p.x = this.camera; if (p.vx < 0) p.vx = 0; }
      if (!this.checkpoint && p.x > this.w * .5) {
        const x=Math.floor(p.x);
        if(this.level===0) this.checkpoint={x,y:this.groundBelow(x)};
        else if(p.onGround && this.tile(x,13)==='#' && this.tile(x,12)==='.' && this.tile(x+1,13)==='#' && this.tile(x+1,12)==='.') this.checkpoint={x,y:12};
      }
      if (p.y > this.h + 1) this.die();
    }
    groundBelow(x) { for (let y = 0; y < this.h; y++) if (this.solid(x, y) && !this.solid(x, y - 1)) return y - 1; return this.start.y; }

    movePlayer(input) {
      const p = this.player;
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      const top = input.run ? P.run : P.walk;
      const accel = p.onGround ? (input.run ? P.runAccel : P.accel) : P.airAccel;
      p.skidding = false;
      if (dir) {
        if (p.onGround && Math.sign(p.vx) === -dir && Math.abs(p.vx) > 1) { p.vx += dir * P.skid * DT; p.skidding = true; }
        else p.vx += dir * accel * DT;
        if (Math.abs(p.vx) > top) p.vx = Math.sign(p.vx) * Math.max(top, Math.abs(p.vx) - P.friction * DT);
        if (p.onGround) p.facing = dir;
      } else if (p.onGround) {
        const s = Math.max(0, Math.abs(p.vx) - P.friction * DT); p.vx = Math.sign(p.vx) * s;
      }
      // jumping: buffered presses, coyote time, and a shorter hop if the button is let go early
      if (input.jump && !p.jumpHeld) p.buffer = P.buffer;
      p.jumpHeld = input.jump;
      p.buffer = Math.max(0, p.buffer - DT);
      p.coyote = p.onGround ? P.coyote : Math.max(0, p.coyote - DT);
      if (p.buffer > 0 && p.coyote > 0) {
        p.vy = -(P.jump + P.jumpRunBonus * Math.min(1, Math.abs(p.vx) / P.run));
        p.buffer = 0; p.coyote = 0; p.onGround = false; p.jumping = true;
        this.events.push('jump');
      }
      const g = p.vy < 0 && input.jump && p.jumping ? P.jumpGravity : P.gravity;
      p.vy = Math.min(P.maxFall, p.vy + g * DT);
      if (p.vy >= 0) p.jumping = false;
      this.moveBody(p, W, H, true);
      if (p.onGround && Math.abs(p.vx) > .1) p.walkPhase += Math.abs(p.vx) * DT * 1.6;
    }

    // move a box through the tiles, x then y; the player also bumps blocks with its head
    moveBody(b, w, h, isPlayer) {
      b.x += b.vx * DT;
      const hitX = this.overlapTiles(b.x, b.y, w, h);
      if (hitX) {
        if (b.vx > 0) b.x = hitX.x - w - 1e-4; else if (b.vx < 0) b.x = hitX.x + 1 + 1e-4;
        b.hitWall = true; b.vx = isPlayer ? 0 : b.vx;
      } else b.hitWall = false;
      b.y += b.vy * DT;
      b.onGround = false;
      const hitY = this.overlapTiles(b.x, b.y, w, h, b.vy < 0);
      if (hitY) {
        if (b.vy > 0) { b.y = hitY.y - h - 1e-4; b.onGround = true; }
        else if (b.vy < 0) {
          b.y = hitY.y + 1 + 1e-4;
          if (isPlayer) this.headBump(b, w);
        }
        b.vy = 0;
      }
    }
    // the first solid tile overlapping the box; when going up, the one nearest the head's centre
    overlapTiles(x, y, w, h, preferCentre) {
      const x0 = Math.floor(x), x1 = Math.floor(x + w - 1e-6), y0 = Math.floor(y), y1 = Math.floor(y + h - 1e-6);
      let found = null, bestD = Infinity;
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
        if (!this.solid(tx, ty)) continue;
        if (!preferCentre) return {x: tx, y: ty};
        const d = Math.abs(tx + .5 - (x + w / 2));
        if (d < bestD) { bestD = d; found = {x: tx, y: ty}; }
      }
      return found;
    }
    headBump(p, w) {
      const tx = Math.floor(p.x + w / 2), ty = Math.floor(p.y - .5);
      let x = tx;
      if (!this.solid(x, ty)) x = this.solid(Math.floor(p.x), ty) ? Math.floor(p.x) : Math.floor(p.x + w - 1e-6);
      const t = this.tile(x, ty);
      // enemies standing on a bumped block are knocked out
      for (const e of this.enemies) if (e.state !== 'dead' && Math.abs(e.x + e.w / 2 - (x + .5)) < .9 && Math.abs(e.y + e.h - ty) < .2) this.knockOut(e);
      for (const c of this.coinItems) if (!c.taken && c.x === x && c.y === ty - 1) { c.taken = true; this.addCoin(c.x, c.y); }
      if (t === 'B') {
        this.tiles[ty][x] = '.'; this.score += POINTS.brick;
        for (let i = 0; i < 4; i++) this.particles.push({x: x + .25 + (i % 2) * .5, y: ty + .25 + (i >> 1) * .5, vx: (i % 2 ? 1 : -1) * (2 + this.random()), vy: -8 - (i >> 1) * 3, life: 1.2});
        this.events.push('break');
      } else if (t === '?') {
        this.tiles[ty][x] = 'U'; this.bumps.push({x, y: ty, t: 0});
        this.addCoin(x, ty - 1, true);
      } else {
        this.bumps.push({x, y: ty, t: 0}); this.events.push('bump');
      }
    }
    addCoin(x, y, fromBox) {
      this.coins++; this.score += POINTS.coin; this.events.push('coin');
      this.popups.push({x: x + .5, y, text: String(POINTS.coin), t: 0, coin: !!fromBox});
      if (this.coins % 100 === 0) { this.lives++; this.events.push('life'); }
    }

    // ---- enemies ----------------------------------------------------------------------------
    moveEnemies() {
      const p = this.player;
      for (const e of this.enemies) {
        if (e.state === 'dead') { e.timer += DT; continue; }
        if (e.state === 'flipped') { e.vy = Math.min(P.maxFall, e.vy + P.gravity * DT); e.y += e.vy * DT; e.x += e.vx * DT; continue; }
        if (!e.active) { if (e.x < this.camera + 21) e.active = true; else continue; }
        if (e.x < this.camera - 4 && e.state !== 'shell-moving') continue;
        e.vy = Math.min(P.maxFall, e.vy + P.gravity * DT);
        const before = e.vx;
        this.moveBody(e, e.w, e.h, false);
        if (e.hitWall) e.vx = -before;
        if (e.state === 'walk') e.phase += DT * 4;
        if (e.state === 'shell') { e.timer += DT; if (e.timer > 7) { e.state = 'walk'; e.vx = p.x < e.x ? -2 : 2; e.h = .8; } }
        if (e.y > this.h + 1) e.state = 'dead';
      }
      // walkers turn round when they meet each other; moving shells knock others out
      const live = this.enemies.filter(e => e.active && (e.state === 'walk' || e.state === 'shell' || e.state === 'shell-moving'));
      for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
        const a = live[i], b = live[j];
        if (!overlap(a.x, a.y, a.w, a.h, b.x, b.y, b.w, b.h)) continue;
        if (a.state === 'shell-moving' && b.state !== 'shell-moving') { this.knockOut(b); this.score += POINTS.shell; continue; }
        if (b.state === 'shell-moving' && a.state !== 'shell-moving') { this.knockOut(a); this.score += POINTS.shell; continue; }
        if (a.state === 'walk' && b.state === 'walk') { if (a.x < b.x) { a.vx = -Math.abs(a.vx); b.vx = Math.abs(b.vx); } else { a.vx = Math.abs(a.vx); b.vx = -Math.abs(b.vx); } }
      }
      // the player and enemies
      if (p.dead) return;
      for (const e of this.enemies) {
        if (!e.active || e.state === 'dead' || e.state === 'flipped') continue;
        if (!overlap(p.x, p.y, W, H, e.x, e.y, e.w, e.h)) continue;
        const stomp = p.vy > 0 && p.y + H - e.y < .55;
        if (e.state === 'shell') {
          // a still shell is kicked away from the player
          e.state = 'shell-moving'; e.vx = (p.x + W / 2 < e.x + e.w / 2 ? 1 : -1) * 12; e.timer = 0;
          this.score += POINTS.kick; this.events.push('kick');
          if (stomp) p.vy = -P.bounce * .7;
          p.x += (e.vx > 0 ? -1 : 1) * .08;
          e.kickGrace = .25;
          continue;
        }
        if (stomp) {
          p.vy = -(p.jumpHeld ? P.bounce * 1.25 : P.bounce); p.jumping = p.jumpHeld;
          this.score += POINTS.stomp; this.events.push('stomp');
          this.popups.push({x: e.x + .4, y: e.y, text: String(POINTS.stomp), t: 0});
          if (e.kind === 'walker') { e.state = 'dead'; e.timer = 0; e.vx = 0; }
          else if (e.state === 'shell-moving') { e.state = 'shell'; e.vx = 0; e.timer = 0; }
          else { e.state = 'shell'; e.vx = 0; e.h = .6; e.y += .2; e.timer = 0; }
          continue;
        }
        if (e.kickGrace > 0) continue;
        this.die();
        return;
      }
      for (const e of this.enemies) if (e.kickGrace > 0) e.kickGrace -= DT;
    }
    knockOut(e) {
      e.state = 'flipped'; e.vy = -8; e.vx = (this.random() < .5 ? -1 : 1) * 1.5;
      this.score += POINTS.stomp; this.events.push('stomp');
    }

    collect() {
      const p = this.player;
      for (const c of this.coinItems) {
        if (c.taken) continue;
        if (overlap(p.x, p.y, W, H, c.x + .25, c.y + .1, .5, .8)) { c.taken = true; this.addCoin(c.x, c.y); }
      }
      // the goal: touching the pole ends the course; higher is worth more
      if (this.pole && p.x + W > this.pole.x - .02) {          // touching the pole or its base stone
        const height = Math.max(0, Math.min(1, (this.pole.y - p.y) / 9));
        const bonus = [100, 400, 800, 2000, 5000][Math.min(4, Math.floor(height * 5))];
        this.score += bonus;
        this.popups.push({x: this.pole.x + .5, y: p.y, text: String(bonus), t: 0});
        p.won = true; p.vx = 0; p.vy = 0; p.x = this.pole.x - W + .3; p.winTime = 0;
        this.events.push('goal');
      }
    }
    updateEffects() {
      for (const b of this.bumps) b.t += DT;
      this.bumps = this.bumps.filter(b => b.t < .2);
      for (const q of this.particles) { q.vy += P.gravity * DT; q.x += q.vx * DT; q.y += q.vy * DT; q.life -= DT; }
      this.particles = this.particles.filter(q => q.life > 0);
      for (const q of this.popups) q.t += DT;
      this.popups = this.popups.filter(q => q.t < .8);
    }

    die() {
      const p = this.player;
      if (p.dead) return;
      p.dead = true; p.deadTime = 0; p.vy = -14; p.vx = 0;
      this.lives--; this.events.push('die');
    }
    dying() {
      const p = this.player;
      p.deadTime += DT;
      if (p.deadTime > .4) { p.vy = Math.min(P.maxFall, p.vy + P.gravity * DT); p.y += p.vy * DT; }
      if (p.deadTime > 2.4) {
        if (this.lives <= 0) { this.status = 'over'; this.events.push('over'); }
        else this.resetLife();
      }
    }
    winning() {
      const p = this.player;
      p.winTime += DT;
      // slide down the pole, then walk off; leftover time turns into points
      const floor = this.pole.y - H;                         // the top of the base stone
      if (p.y < floor) { p.y = Math.min(floor, p.y + 8 * DT); p.slid = true; return; }
      if (!p.hopped) { p.hopped = true; p.x = this.pole.x + 1.1; p.y = this.pole.y + 1 - H; }   // hop off past the base
      if (p.winTime < 1.6) { p.x += 3 * DT; p.facing = 1; p.walkPhase += DT * 5; return; }
      if (this.time > 0) {
        const step = Math.min(this.time, 120 * DT);
        this.time -= step; this.score += Math.round(step * POINTS.timeLeft);
        if (Math.floor(this.time) % 3 === 0) this.events.push('tick');
        return;
      }
      this.time = 0;
      if (p.winTime > 3) { this.status = 'cleared'; this.events.push('cleared'); }
    }
  }
  function overlap(ax, ay, aw, ah, bx, by, bw, bh) { return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by; }

  // ---- For reinforcement learning ----------------------------------------------------------
  // The agent picks one of these button combinations every 4 frames, like a player would.
  const ACTIONS = ['WAIT', 'RIGHT', 'RUN', 'JUMP', 'RIGHT+JUMP', 'RUN+JUMP', 'LEFT'];
  const PRESS = {
    WAIT: {}, RIGHT: {right: true}, RUN: {right: true, run: true}, JUMP: {jump: true},
    'RIGHT+JUMP': {right: true, jump: true}, 'RUN+JUMP': {right: true, run: true, jump: true}, LEFT: {left: true},
  };
  const VIEW_W = 10, VIEW_H = 8, VIEW_BACK = 2, VIEW_UP = 5;          // tiles: 2 behind, 7 ahead; 5 above, 2 below the feet
  const FEATURES = VIEW_W * VIEW_H * 3 + 5;

  // One life per attempt. Rewards: +1 per tile of new ground covered to the right,
  // +1 per coin, +0.5 per enemy stomped, +30 for the goal, −10 for dying,
  // and a small cost per decision so standing still is never worth it.
  // Conservative training-only judgement, not an action mask. Scan the likely
  // jump/landing envelope, including hazards approaching from behind. When in
  // doubt, do not penalise. Uses simulator state for reward, not policy inputs.
  function clearJumpCorridor(g,input){
    const p=g.player,foot=Math.round(p.y+H);
    if(Math.abs(p.y+H-foot)>.15||foot<1||foot>=g.h)return false;
    const left=input.left||p.vx<-.5,right=input.right||p.vx>.5;
    const lo=Math.floor(p.x)-(left||!right?11:3),hi=Math.floor(p.x+W)+(right||!left?11:3);
    if(lo<0||hi>=g.w||g.pole&&g.pole.x>=lo&&g.pole.x<=hi)return false;
    for(let x=lo;x<=hi;x++){
      if(!g.solid(x,foot))return false;
      for(let y=Math.max(0,foot-7);y<foot;y++)if(g.solid(x,y))return false;
    }
    // Any live enemy near the corridor, even one not active yet, could justify
    // anticipating a collision; include moving shells with their larger reach.
    for(const e of g.enemies){
      if(e.state==='dead'||e.state==='flipped')continue;
      const pad=e.state==='shell-moving'?14:4;
      if(e.x+e.w>=lo-pad&&e.x<=hi+pad&&e.y+e.h>=foot-8&&e.y<=foot+2)return false;
    }
    // Ground-level coins are walkable. Airborne coins may justify a jump.
    for(const c of g.coinItems)if(!c.taken&&c.x>=lo&&c.x<=hi&&c.y>=foot-7&&c.y<foot-1)return false;
    return true;
  }
  class CoinEnv {
    constructor(options = {}) { this.random = options.random || Math.random; this.level = stageIndex(options.level); this.actions = ACTIONS; this.progressFirst=!!options.progressFirst; this.jumpPenalty=Number.isFinite(options.jumpPenalty)?Math.max(0,Math.min(1,options.jumpPenalty)):0; this.reset(); }
    reset(startX = null) {
      this.game = new Game({random: this.random, lives: 1, level: this.level});
      const g = this.game;
      if (startX !== null) {
        const p = g.player;
        p.x = startX + .14; p.y = g.groundBelow(startX) + 1 - H;
        g.camera = Math.max(0, startX - 7.5);
      }
      this.startX = g.player.x; this.maxX = g.player.x; this.steps = 0; this.stuck = 0; this.result = null; this.jumpStats={total:0,avoidable:0};
    }
    // Bounded deterministic escape manoeuvre after two seconds without progress.
    // Release jump, build momentum, then jump; retry from a short retreat.
    recoveryAction(a) {
      if(this.stuck<30)return a;
      const phase=(this.stuck-30)%40;
      if(phase<6)return ACTIONS.indexOf('LEFT');
      if(phase<12)return ACTIONS.indexOf('RUN');
      if(phase<30)return ACTIONS.indexOf('RUN+JUMP');
      return ACTIONS.indexOf('RIGHT');
    }
    get distance() { return this.maxX - this.startX; }
    // Save and restore the whole situation exactly (for planners and search). Uses the gym's
    // shared snapshot module; the game's random generator only drives cosmetic effects.
    snapshot() {
      const Snap = typeof module === 'object' && module.exports ? require('../rl/snapshot.js') : root.GymSnapshot;
      return Snap.clone({game: this.game, startX: this.startX, maxX: this.maxX, steps: this.steps, stuck: this.stuck, result: this.result, jumpStats: this.jumpStats});
    }
    restore(s) {
      const Snap = typeof module === 'object' && module.exports ? require('../rl/snapshot.js') : root.GymSnapshot;
      Object.assign(this, Snap.clone(s)); return this;
    }
    step(action, soundEvents = null) {
      const g = this.game, press = PRESS[action];
      const input = {left: !!press.left, right: !!press.right, run: !!press.run, jump: !!press.jump};
      const coins = g.coins, stomps = g.events.length;
      let stomped = 0,avoidable=0;
      for (let f = 0; f < 4; f++) {
        // Only judge a potential takeoff, then count the actual jump event.
        // Holding jump while airborne is not a new jump.
        const p=g.player,clear=((input.jump&&!p.jumpHeld)||p.buffer>DT)&&(p.onGround||p.coyote>DT)&&!p.dead&&!p.won&&clearJumpCorridor(g,input);
        g.step(input);
        for (const e of g.events) {
          if (e === 'stomp') stomped++;
          if (e === 'jump'){this.jumpStats.total++;if(clear){this.jumpStats.avoidable++;avoidable++;}}
          if (soundEvents) soundEvents.push(e);
        }
        g.events.length = 0;
        if (g.player.dead || g.player.won) break;
      }
      this.steps++;
      const p = g.player;
      let reward = -(this.progressFirst?.05:.02)-this.jumpPenalty*avoidable;
      if (p.x > this.maxX) { reward += p.x - this.maxX; this.maxX = p.x; this.stuck = 0; } else this.stuck++;
      reward += (g.coins - coins)*(this.progressFirst?.10:1) + stomped*(this.progressFirst?.05:.5);
      if (p.won) { this.result = 'cleared'; return {reward: reward + (this.progressFirst?60:30), done: true, result: 'cleared'}; }
      if (p.dead) { this.result = 'died'; return {reward: reward - (this.progressFirst?20:10), done: true, result: 'died'}; }
      if (this.stuck > 150) { this.result = 'stuck'; return {reward: reward - 2, done: true, result: 'stuck'}; }
      return {reward, done: false, result: 'moving'};
    }
    // What the network sees: three layers over a 10 × 8 window around Pia (solid ground and
    // blocks, enemies, coins) plus her speed and whether she is standing on something.
    features(out = new Float32Array(FEATURES)) {
      const g = this.game, p = g.player;
      const px = Math.floor(p.x + W / 2), py = Math.floor(p.y + H - .01);
      out.fill(0);
      const N = VIEW_W * VIEW_H;
      for (let j = 0; j < VIEW_H; j++) for (let i = 0; i < VIEW_W; i++) {
        const x = px - VIEW_BACK + i, y = py - VIEW_UP + j;
        out[j * VIEW_W + i] = y >= g.h ? 0 : g.solid(x, y) ? 1 : 0;
      }
      for (const e of g.enemies) {
        if (!e.active || e.state === 'dead' || e.state === 'flipped') continue;
        const i = Math.floor(e.x + e.w / 2) - px + VIEW_BACK, j = Math.floor(e.y + e.h - .01) - py + VIEW_UP;
        if (i >= 0 && i < VIEW_W && j >= 0 && j < VIEW_H) out[N + j * VIEW_W + i] = e.state === 'shell' ? .5 : 1;
      }
      for (const c of g.coinItems) {
        if (c.taken) continue;
        const i = c.x - px + VIEW_BACK, j = c.y - py + VIEW_UP;
        if (i >= 0 && i < VIEW_W && j >= 0 && j < VIEW_H) out[2 * N + j * VIEW_W + i] = 1;
      }
      let k = 3 * N;
      out[k++] = p.vx / 9.2; out[k++] = p.vy / 18; out[k++] = p.onGround ? 1 : 0;
      out[k++] = p.x + W / 2 - px - .5; out[k++] = p.y + H - py - .5;
      return out;
    }
  }

  // Full-screen view: the whole 20 × 15 tile screen the player sees, as four layers
  // (ground and blocks, enemies, coins, Pia), plus her speed and the scroll offset.
  const SCREEN_W = 20, SCREEN_H = 15, SCREEN_FEATURES = SCREEN_W * SCREEN_H * 4 + 4; // 1204
  class ScreenCoinEnv extends CoinEnv {
    features(out = new Float32Array(SCREEN_FEATURES)) {
      const g = this.game, p = g.player, N = SCREEN_W * SCREEN_H;
      const cx = Math.floor(g.camera);
      out.fill(0);
      const put = (layer, x, y, v) => {
        const i = Math.floor(x) - cx, j = Math.floor(y);
        if (i >= 0 && i < SCREEN_W && j >= 0 && j < SCREEN_H) out[layer * N + j * SCREEN_W + i] = v;
      };
      for (let j = 0; j < SCREEN_H; j++) for (let i = 0; i < SCREEN_W; i++) if (g.solid(cx + i, j)) out[j * SCREEN_W + i] = 1;
      for (const e of g.enemies) {
        if (!e.active || e.state === 'dead' || e.state === 'flipped') continue;
        put(1, e.x + e.w / 2, e.y + e.h - .01, e.state === 'shell' ? .5 : 1);
      }
      for (const c of g.coinItems) if (!c.taken) put(2, c.x, c.y, 1);
      put(3, p.x + W / 2, p.y + H - .01, 1);
      put(3, p.x + W / 2, p.y + .01, 1);
      let k = 4 * N;
      out[k++] = p.vx / 9.2; out[k++] = p.vy / 18; out[k++] = p.onGround ? 1 : 0; out[k++] = g.camera - cx;
      return out;
    }
  }

  const api = {Game, LEVEL, STAGES, DT, W, H, POINTS, clearJumpCorridor, ACTIONS, FEATURES, VIEW_W, VIEW_H, VIEW_BACK, VIEW_UP, CoinEnv,
    SCREEN_W, SCREEN_H, SCREEN_FEATURES, ScreenCoinEnv};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Platformer = api;
})(this);
