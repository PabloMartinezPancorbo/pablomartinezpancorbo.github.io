'use strict';

// Lead for All: a run-and-gun against a machine invasion. This file is the world,
// the physics and the rules, with no drawing, so the page (and later an agent) can
// share it. Units are pixels on a 160 × 144 screen; one step is one frame at 60 Hz.
(function (root) {
  const T = 8, SCREEN_W = 160, SCREEN_H = 144, ROWS = 18, GROUND = 15;
  const PW = 8, PH = 15, PH_CROUCH = 10;
  const PHYS = {gravity: .2, maxFall: 4, walk: 1.1, jump: 3.7, cut: .45};
  const POINTS = {robot: 100, rabbit: 120, mushroom: 150, dog: 300, wolf: 250, mecha: 1000, dragon: 1500,
    ship: 800, drone: 150, boss: 10000, crate: 20, barrel: 50, ingot: 100, hostage: 500, knife: 50, rescue: 1000};
  const HP = {robot: 3, rabbit: 2, mushroom: 5, dog: 6, wolf: 4, mecha: 26, dragon: 20, ship: 10, drone: 2, boss: 140};
  const SIZE = {robot: [8, 16], rabbit: [10, 13], mushroom: [12, 14], dog: [16, 12], wolf: [16, 10], mecha: [18, 22],
    dragon: [14, 10], ship: [22, 8], drone: [11, 10], boss: [50, 32]};
  const AIR = new Set(['dragon', 'ship', 'drone']);
  const CONTACT = new Set(['rabbit', 'dog', 'wolf', 'mecha', 'dragon', 'boss']);   // touching these is fatal

  function seeded(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ---- The mission, built in code so it stays easy to read and edit -------------------
  // Tiles: # ground  b brick  = plank (stand on it, jump up through it)  s sandbag
  //        m metal  c crate (breaks after 3 hits)
  function buildLevel() {
    const W = 236, rows = Array.from({length: ROWS}, () => Array(W).fill('.'));
    const things = [], deco = [];
    const fill = (x0, x1, y0, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) rows[y][x] = c; };
    const pit = (x0, x1) => fill(x0, x1, GROUND, ROWS - 1, '.');
    const put = (kind, x, feet = GROUND, extra = {}) => things.push({kind, x, feet, ...extra});
    fill(0, W - 1, GROUND, ROWS - 1, '#');

    // A · the outskirts: learn to run, jump and shoot
    deco.push(['palm', 4], ['palm', 13], ['palm', 27]);
    put('ingot', 8, 14); put('ingot', 10, 14); put('ingot', 12, 14);
    fill(17, 18, 13, 14, 'c'); put('ingot', 17, 12);
    put('robot', 22); put('rabbit', 30); put('robot', 33);
    put('hostage', 36, GROUND, {gives: 'R'});

    // B · the ruined town
    fill(42, 50, 11, 14, 'b'); put('mushroom', 46, 11); put('robot', 49, 11);
    fill(53, 53, 13, 14, 's');
    put('barrel', 56); put('barrel', 57); put('robot', 59); put('robot', 61); put('dog', 66);
    fill(64, 71, 11, 11, '='); put('ingot', 65, 11); put('ingot', 67, 11); put('hostage', 70, 11, {gives: 'S'});
    put('rabbit', 69); put('rabbit', 74); put('drone', 78, 5);
    fill(80, 83, 12, 14, 'b'); put('robot', 81, 12);
    deco.push(['palm', 58], ['palm', 76]);

    // C · the broken bridge
    pit(89, 96); fill(91, 94, 13, 13, '=');
    put('ingot', 92, 13); put('ingot', 93, 13);
    put('wolf', 102); put('ship', 104, 4); put('wolf', 110);
    put('mushroom', 114); fill(118, 119, 13, 14, 's'); put('robot', 118, 13); put('robot', 121);
    put('hostage', 125, GROUND, {gives: 'G'}); fill(127, 127, 14, 14, 'c'); fill(128, 128, 13, 14, 'c'); put('ingot', 128, 12);
    deco.push(['palm', 99], ['palm', 122]);

    // D · the machine camp
    fill(134, 136, 12, 14, 'm'); put('dog', 140); put('drone', 142, 5);
    fill(144, 151, 10, 10, '='); put('robot', 146, 10); put('ingot', 149, 10);
    put('mecha', 156);
    put('barrel', 163); put('robot', 165); put('robot', 167); put('dog', 172);
    fill(170, 171, 12, 14, 'm');
    put('dragon', 178, 6);
    put('hostage', 182, GROUND, {gives: 'P'});
    fill(186, 192, 11, 11, '='); put('mushroom', 189, 11); put('rabbit', 186); put('rabbit', 191);
    put('wolf', 196); put('drone', 198, 5); put('drone', 202, 4);
    put('hostage', 205, GROUND, {gives: 'R'}); put('robot', 209); put('ship', 210, 4);
    deco.push(['palm', 179], ['palm', 203]);

    // E · the foundry gate: the Scrap Crab
    put('boss', 226);
    return {w: W, rows, things, deco, arena: 216, start: 3};
  }

  const SOLID = new Set(['#', 'b', 's', 'm', 'c']);

  class Game {
    constructor(seed = 1) {
      this.random = seeded(seed);
      const L = buildLevel();
      this.w = L.w; this.tiles = L.rows; this.deco = L.deco; this.arena = L.arena;
      this.crateHp = new Map();
      this.player = this.newPlayer(L.start * T);
      this.camera = 0; this.frame = 0;
      this.score = 0; this.lives = 3; this.nextLife = 20000;
      this.rescued = 0;
      this.enemies = []; this.shots = []; this.hostile = []; this.grenades = []; this.effects = []; this.items = [];
      this.hostages = []; this.barrels = [];
      this.pending = [];
      for (const t of L.things) {
        const bottom = t.feet * T;
        if (t.kind === 'ingot') this.items.push({kind: 'ingot', x: t.x * T, y: bottom - 8, w: 13, h: 8, vy: 0});
        else if (t.kind === 'hostage') this.hostages.push({x: t.x * T, y: bottom - 13, w: 10, h: 13, state: 'tied', t: 0, gives: t.gives});
        else if (t.kind === 'barrel') this.barrels.push({x: t.x * T, y: bottom - 10, w: 8, h: 10, hp: 3, flash: 0});
        else this.pending.push({kind: t.kind, col: t.x, bottom});
      }
      this.pending.sort((a, b) => a.col - b.col);
      this.status = 'playing';       // 'playing' | 'over' | 'cleared'
      this.events = [];
      this.shake = 0;
      this.bossLocked = false; this.boss = null; this.clearT = 0;
      this.prev = {};
    }
    newPlayer(x) {
      return {x, y: GROUND * T - PH, w: PW, h: PH, vx: 0, vy: 0, onGround: true, facing: 1, crouch: false, aim: 'fwd',
        gun: 'pistol', ammo: Infinity, grenades: 10, cd: 0, shootT: 0, throwT: 0, knifeT: 0, invuln: 90,
        dead: false, deadT: 0, phase: 0, drop: 0};
    }

    // ---- tiles
    tile(cx, cy) { return cy < 0 || cx < 0 || cx >= this.w || cy >= ROWS ? '.' : this.tiles[cy][cx]; }
    solid(cx, cy) { return cx < 0 || cx >= this.w ? true : SOLID.has(this.tile(cx, cy)); }
    oneway(cx, cy) { return this.tile(cx, cy) === '='; }
    solidAt(px, py) { return this.solid(Math.floor(px / T), Math.floor(py / T)); }
    hitCrate(cx, cy, dmg) {
      if (this.tile(cx, cy) !== 'c') return;
      const key = cy * this.w + cx, hp = (this.crateHp.get(key) ?? 3) - dmg;
      this.crateHp.set(key, hp);
      if (hp <= 0) {
        this.tiles[cy][cx] = '.'; this.addScore(POINTS.crate);
        this.effects.push({kind: 'debris', x: cx * T + 4, y: cy * T + 4, t: 0});
        if (this.random() < .5) this.items.push({kind: 'ingot', x: cx * T - 3, y: cy * T - 2, w: 13, h: 8, vy: -1.5});
        this.events.push('crate');
      }
    }
    moveX(e, dx) {
      e.x += dx;
      const top = Math.floor(e.y / T), bot = Math.floor((e.y + e.h - .01) / T);
      if (dx > 0) {
        const c = Math.floor((e.x + e.w - .01) / T);
        for (let r = top; r <= bot; r++) if (this.solid(c, r)) { e.x = c * T - e.w; e.vx = 0; return true; }
      } else if (dx < 0) {
        const c = Math.floor(e.x / T);
        for (let r = top; r <= bot; r++) if (this.solid(c, r)) { e.x = (c + 1) * T; e.vx = 0; return true; }
      }
      return false;
    }
    moveY(e, dy, drop = false) {
      const prevBottom = e.y + e.h;
      e.y += dy; e.onGround = false;
      const l = Math.floor(e.x / T), r = Math.floor((e.x + e.w - .01) / T);
      if (dy > 0) {
        const row = Math.floor((e.y + e.h - .01) / T);
        for (let c = l; c <= r; c++) {
          if (this.solid(c, row) || (!drop && this.oneway(c, row) && prevBottom <= row * T + .01)) {
            e.y = row * T - e.h; e.vy = 0; e.onGround = true; return true;
          }
        }
      } else if (dy < 0) {
        const row = Math.floor(e.y / T);
        for (let c = l; c <= r; c++) if (this.solid(c, row)) { e.y = (row + 1) * T; e.vy = 0; return true; }
      }
      return false;
    }
    groundAhead(e, dir) {
      const cx = Math.floor((dir > 0 ? e.x + e.w + 1 : e.x - 1) / T), cy = Math.floor((e.y + e.h + 1) / T);
      return this.solid(cx, cy) || this.oneway(cx, cy);
    }
    addScore(n) {
      this.score += n;
      if (this.score >= this.nextLife) { this.nextLife += 20000; this.lives = Math.min(9, this.lives + 1); this.events.push('life'); }
    }

    // ---- one frame
    step(input) {
      if (this.status !== 'playing') return;
      this.frame++;
      const pressed = k => input[k] && !this.prev[k];
      this.updatePlayer(input, pressed);
      this.prev = {...input};
      this.spawn();
      this.updateCamera();
      for (const e of this.enemies) this.updateEnemy(e);
      this.updateShots();
      this.updateGrenades();
      this.updateHostile();
      this.updateItems();
      this.updateHostages();
      for (const b of this.barrels) if (b.flash) b.flash--;
      for (const fx of this.effects) fx.t++;
      this.effects = this.effects.filter(fx => fx.t < (fx.kind === 'boom' ? fx.life : fx.kind === 'gear' ? 70 : 18));
      for (const fx of this.effects) if (fx.kind === 'gear') { fx.x += fx.vx; fx.y += fx.vy; fx.vy += .15; }
      this.enemies = this.enemies.filter(e => !e.gone && (e.kind === 'boss' || e.x + e.w > this.camera - 48));
      if (this.shake > 0) this.shake--;
      if (this.boss && this.boss.dead) {
        this.clearT++;
        if (this.clearT % 9 === 0 && this.clearT < 150) this.boom(this.boss.x + this.random() * 50, this.boss.y + this.random() * 30, 14, 0, false);
        if (this.clearT === 200) {
          this.addScore(this.rescued * POINTS.rescue);
          this.status = 'cleared'; this.events.push('clear');
        }
      }
    }

    updatePlayer(input, pressed) {
      const p = this.player;
      if (p.dead) {
        p.deadT++;
        if (p.deadT === 1) { p.vy = -2.6; p.vx = -p.facing * .6; }
        p.vy = Math.min(p.vy + PHYS.gravity, PHYS.maxFall); this.moveY(p, p.vy); if (!p.onGround) this.moveX(p, p.vx);
        if (p.deadT >= 90) {
          if (this.lives <= 0) { this.status = 'over'; this.events.push('over'); return; }
          let x = Math.max(this.camera + 16, Math.min(p.x, this.camera + 100));
          // never drop back into a pit: walk back to solid ground
          const safe = px => [0, PW - 1].every(d => this.solid(Math.floor((px + d) / T), GROUND));
          if (!safe(x)) {
            let bestX = x, bestD = Infinity;
            for (let c = this.camera + 4; c < this.camera + SCREEN_W - 12; c += 2) if (safe(c) && Math.abs(c - x) < bestD) { bestD = Math.abs(c - x); bestX = c; }
            x = bestX;
          }
          Object.assign(p, this.newPlayer(x), {y: 16, grenades: 10, invuln: 150, onGround: false});
          this.events.push('respawn');
        }
        return;
      }
      if (p.invuln) p.invuln--;
      for (const k of ['cd', 'shootT', 'throwT', 'knifeT', 'drop']) if (p[k] > 0) p[k]--;
      // crouch
      const wantCrouch = !!(input.down && p.onGround);
      if (wantCrouch !== p.crouch) {
        if (wantCrouch) { p.y += PH - PH_CROUCH; p.h = PH_CROUCH; p.crouch = true; }
        else if (!this.solidAt(p.x + 1, p.y - (PH - PH_CROUCH)) && !this.solidAt(p.x + p.w - 1, p.y - (PH - PH_CROUCH))) { p.y -= PH - PH_CROUCH; p.h = PH; p.crouch = false; }
      }
      // move
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (dir) p.facing = dir;
      p.vx = dir * (p.crouch ? .45 : PHYS.walk);
      if (p.vx) p.phase += Math.abs(p.vx) * .11; else p.phase = 0;
      this.moveX(p, p.vx);
      if (p.x < this.camera) p.x = this.camera;
      if (p.x > this.camera + SCREEN_W - p.w) p.x = this.camera + SCREEN_W - p.w;
      // jump, or drop through a plank with down + jump
      if (pressed('jump') && p.onGround) {
        if (p.crouch && this.oneway(Math.floor((p.x + 4) / T), Math.floor((p.y + p.h + 1) / T))) { p.drop = 10; p.y -= PH - PH_CROUCH; p.h = PH; p.crouch = false; }
        else {
          if (p.crouch) { p.y -= PH - PH_CROUCH; p.h = PH; p.crouch = false; }
          p.vy = -PHYS.jump; p.onGround = false; this.events.push('jump');
        }
      }
      if (!input.jump && p.vy < -1) p.vy *= PHYS.cut + .3;
      p.vy = Math.min(p.vy + PHYS.gravity, PHYS.maxFall);
      this.moveY(p, p.vy, p.drop > 0);
      if (p.y > ROWS * T) { this.kill(true); return; }
      // aim
      p.aim = input.up ? 'up' : input.down && !p.onGround ? 'down' : 'fwd';
      // fire (or knife when a robot is right in front)
      if (input.fire && p.cd <= 0) this.fire(p, pressed('fire'));
      if (pressed('bomb') && p.grenades > 0 && this.grenades.length < 2) {
        p.grenades--; p.throwT = 14;
        this.grenades.push({x: p.x + 4 + p.facing * 4, y: p.y + 2, vx: p.facing * 1.7 + p.vx * .3, vy: -2.4, t: 0, bounced: false});
        this.events.push('throw');
      }
      // touch hostages, items
      for (const h of this.hostages) if (h.state === 'tied' && overlap(p, h)) this.free(h);
      for (const it of this.items) if (!it.taken && overlap(p, it)) this.pickup(it);
      // touch danger
      if (!p.invuln) for (const e of this.enemies) if (e.active && !e.dead && CONTACT.has(e.kind) && this.touches(p, e)) { this.kill(); return; }
    }
    touches(p, e) {
      if (e.kind === 'dragon') return overlap(p, e) || e.segs.some(s => overlap(p, {x: s.x - 3, y: s.y - 3, w: 6, h: 6}));
      const m = e.kind === 'boss' ? 4 : 2;    // a little forgiveness at the edges
      return overlap(p, {x: e.x + m, y: e.y + m, w: e.w - 2 * m, h: e.h - m});
    }
    kill(fell = false) {
      const p = this.player;
      if (p.dead || (p.invuln && !fell)) return;
      p.dead = true; p.deadT = 0; this.lives--; this.shake = 10;
      if (p.crouch) { p.y -= PH - PH_CROUCH; p.h = PH; p.crouch = false; }
      this.events.push('die');
    }

    fire(p, tap) {
      const cx = p.x + p.w / 2;
      // knife: any grounded robot within reach in front
      if (p.aim === 'fwd') {
        const reach = {x: p.facing > 0 ? p.x + p.w - 2 : p.x - 10, y: p.y, w: 12, h: p.h};
        const target = this.enemies.find(e => e.active && !e.dead && !AIR.has(e.kind) && e.kind !== 'boss' && overlap(reach, e));
        if (target) { p.knifeT = 12; p.cd = 14; this.damage(target, 3, 'knife'); this.events.push('knife'); return; }
      }
      let ox, oy, vx, vy;
      if (p.aim === 'up') { ox = cx + p.facing * 2; oy = p.y - 2; vx = 0; vy = -5; }
      else if (p.aim === 'down') { ox = cx; oy = p.y + p.h; vx = 0; vy = 5; }
      else { ox = cx + p.facing * 8; oy = p.y + (p.crouch ? 4 : 8); vx = p.facing * 5; vy = 0; }
      p.shootT = 6;
      if (p.gun === 'pistol') {
        if (this.shots.length >= 5) return;
        this.shots.push({x: ox, y: oy, vx, vy, dmg: 1, kind: 'pistol'}); p.cd = tap ? 6 : 10; this.events.push('shot');
      } else if (p.gun === 'rapid') {
        const j = (this.random() - .5) * .6;
        this.shots.push({x: ox, y: oy + (vy ? 0 : j * 4), vx: vx * 1.2 + (vx ? 0 : j), vy: vy * 1.2 + (vy ? 0 : 0), dmg: 1, kind: 'rapid'});
        p.cd = 4; p.ammo--; this.events.push('rapid');
      } else {
        for (const a of [-.22, 0, .22]) {
          const c = Math.cos(a), s = Math.sin(a);
          this.shots.push({x: ox, y: oy, vx: vx * c - vy * s, vy: vx * s + vy * c, dmg: 1, kind: 'spread'});
        }
        p.cd = 13; p.ammo--; this.events.push('spread');
      }
      if (p.ammo <= 0) { p.gun = 'pistol'; p.ammo = Infinity; }
    }

    free(h) {
      h.state = 'free'; h.t = 0; this.rescued++; this.addScore(POINTS.hostage); this.events.push('free');
      const kind = h.gives === 'P' ? 'ingot' : 'crate';
      if (kind === 'ingot') for (let i = 0; i < 5; i++) this.items.push({kind: 'ingot', x: h.x - 10 + i * 6, y: h.y - 4, w: 13, h: 8, vy: -2 - i * .3});
      else this.items.push({kind: 'crate', gives: h.gives, x: h.x - 1, y: h.y - 4, w: 12, h: 11, vy: -2});
    }
    pickup(it) {
      it.taken = true;
      const p = this.player;
      if (it.kind === 'ingot') { this.addScore(POINTS.ingot); this.events.push('ingot'); return; }
      if (it.gives === 'G') p.grenades = Math.min(99, p.grenades + 10);
      else { p.gun = it.gives === 'R' ? 'rapid' : 'spread'; p.ammo = it.gives === 'R' ? 150 : 40; }
      this.events.push('pickup');
    }

    // ---- spawning, camera
    spawn() {
      while (this.pending.length && this.pending[0].col * T < this.camera + SCREEN_W + 24) {
        const s = this.pending.shift();
        const [w, h] = SIZE[s.kind];
        const e = {kind: s.kind, x: s.col * T, y: s.bottom - h, w, h, vx: 0, vy: 0, hp: HP[s.kind], facing: -1,
          t: 0, cd: 40 + Math.floor(this.random() * 40), state: 'idle', flash: 0, active: true, dead: false, onGround: false, phase: 0};
        if (s.kind === 'dragon') { e.trail = []; e.segs = []; e.x = this.camera + SCREEN_W + 10; e.home = 0; }
        if (s.kind === 'ship') e.x = this.camera + SCREEN_W + 4;
        if (s.kind === 'boss') { e.x = this.arena * T + SCREEN_W + 4; e.state = 'enter'; this.boss = e; }
        this.enemies.push(e);
      }
    }
    updateCamera() {
      const p = this.player;
      const lock = this.arena * T;
      if (!this.bossLocked) {
        this.camera = Math.max(this.camera, Math.min(p.x - 64, lock));
        if (this.camera >= lock) { this.camera = lock; this.bossLocked = true; this.events.push('alarm'); }
      }
    }

    // ---- robots
    updateEnemy(e) {
      if (e.flash) e.flash--;
      if (e.dead) {
        e.t++;
        if (e.kind !== 'boss' && e.t > 2) e.gone = true;
        return;
      }
      const p = this.player, dx = (p.x + p.w / 2) - (e.x + e.w / 2), adx = Math.abs(dx), sgn = Math.sign(dx) || 1;
      const visible = e.x < this.camera + SCREEN_W && e.x + e.w > this.camera;
      e.t++; if (e.cd > 0) e.cd--;
      const gravity = () => { e.vy = Math.min(e.vy + PHYS.gravity, PHYS.maxFall); this.moveY(e, e.vy); if (e.y > ROWS * T) e.gone = true; };
      const walk = speed => {
        if (!e.onGround) return;
        if (!this.groundAhead(e, Math.sign(speed))) { e.vx = 0; return; }
        if (this.moveX(e, speed)) e.vx = 0;
      };
      const shoot = (x, y, vx, vy, kind, extra = {}) => this.hostile.push({x, y, vx, vy, kind, t: 0, ...extra});
      if (AIR.has(e.kind) && (e.t > (e.kind === 'dragon' ? 2400 : 1500) || (this.bossLocked && e.kind !== 'boss'))) {
        e.y -= 1.2; e.x += e.kind === 'ship' ? 1.5 : 0;
        if (e.trail) { e.trail.unshift({x: e.x + e.w / 2, y: e.y + e.h / 2}); e.trail.pop(); e.segs = [7, 14, 21, 28, 35, 42].map(i => e.trail[Math.min(i, e.trail.length - 1)]); }
        if (e.y < -60) e.gone = true;
        return;
      }
      switch (e.kind) {
        case 'robot': {
          e.facing = sgn;
          if (e.state === 'aim') {
            if (e.t >= 34) {
              shoot(e.x + e.w / 2 + e.facing * 8, e.y + 8, e.facing * 1.9, 0, 'laser');
              this.events.push('laser'); e.state = 'idle'; e.cd = 70 + Math.floor(this.random() * 60);
            }
          } else if (adx > 96 || !visible) { walk(sgn * .45); e.phase += .06; }
          else if (e.cd <= 0) { e.state = 'aim'; e.t = 0; }
          else if (adx < 28) { walk(-sgn * .5); e.phase += .08; }
          gravity(); break;
        }
        case 'rabbit': {
          if (e.onGround) {
            e.vx = 0;
            if (e.t > 26 && visible) { e.facing = sgn; e.vy = -2.9 - this.random() * .6; e.vx = sgn * 1.25; e.t = 0; this.events.push('hop'); }
          }
          if (e.vx) this.moveX(e, e.vx);
          gravity(); break;
        }
        case 'mushroom': {
          e.facing = sgn;
          if (visible && e.cd <= 0) {
            e.state = 'puff'; e.t = 0; e.cd = 120;
            for (const vx of [-.9, -.35, .35, .9]) shoot(e.x + e.w / 2, e.y + 2, vx + sgn * .25, -2.5, 'spore');
            this.events.push('spore');
          }
          if (e.state === 'puff' && e.t > 16) e.state = 'idle';
          gravity(); break;
        }
        case 'dog': {
          e.facing = sgn;
          if (e.state === 'fire') {
            if (e.t % 6 === 0) { shoot(e.x + e.w / 2 + e.facing * 9, e.y + 1, e.facing * 2.6, 0, 'bullet'); this.events.push('mg'); }
            if (e.t >= 30) { e.state = 'idle'; e.cd = 80 + Math.floor(this.random() * 40); }
          } else if (adx > 72 || !visible) { walk(sgn * .9); e.phase += .12; }
          else if (e.cd <= 0) { e.state = 'fire'; e.t = 0; }
          gravity(); break;
        }
        case 'wolf': {
          if (e.onGround) {
            if (e.state === 'leap') { e.state = 'idle'; e.cd = 40; }
            e.facing = sgn;
            if (visible && adx < 44 && e.cd <= 0) { e.state = 'leap'; e.vy = -2.6; e.vx = sgn * 2.3; this.events.push('howl'); }
            else if (visible && e.cd <= 0) e.vx = sgn * 1.9;
            else e.vx = 0;
          }
          if (e.vx) { if (this.moveX(e, e.vx)) e.vx = 0; e.phase += .2; }
          gravity(); break;
        }
        case 'mecha': {
          e.facing = sgn;
          if (visible && adx > 40) { walk(sgn * .3); e.phase += .04; }
          if (visible && e.cd <= 0) {
            e.cd = 150;
            for (const side of [-1, 1]) shoot(e.x + e.w / 2 + side * 6, e.y + 1, side * .5 + sgn * .4, -2.2, 'missile', {homing: true});
            this.events.push('missile');
          }
          gravity(); break;
        }
        case 'dragon': {
          // swims through the air in a slow figure of eight, on screen
          e.home = Math.min(1, e.home + .01);
          const tx = this.camera + 100 + Math.sin(e.t / 70) * 44, ty = 50 + Math.sin(e.t / 33) * 22;
          e.x += (tx - e.x) * .02 * e.home + (e.home < 1 ? -.8 * (1 - e.home) : 0); e.y += (ty - e.y) * .03;
          e.facing = dx < 0 ? -1 : 1;
          e.trail.unshift({x: e.x + e.w / 2, y: e.y + e.h / 2}); if (e.trail.length > 48) e.trail.pop();
          e.segs = [7, 14, 21, 28, 35, 42].map(i => e.trail[Math.min(i, e.trail.length - 1)]);
          if (e.cd <= 0) {
            e.cd = 120; e.state = 'breath'; e.t2 = 0;
            const a = Math.atan2((p.y + 6) - (e.y + 6), dx);
            for (const da of [-.2, 0, .2]) shoot(e.x + e.w / 2, e.y + 7, Math.cos(a + da) * 1.5, Math.sin(a + da) * 1.5, 'fire');
            this.events.push('fire');
          }
          if (e.state === 'breath' && ++e.t2 > 24) e.state = 'idle';
          break;
        }
        case 'ship': {
          const tx = this.camera + 80 + Math.sin(e.t / 80) * 58;
          e.x += Math.max(-1.2, Math.min(1.2, (tx - e.x - e.w / 2) * .05)); e.y = e.y + (26 - e.y) * .05;
          if (e.cd <= 0 && visible) { e.cd = 90; shoot(e.x + 6, e.y + 9, 0, .6, 'plasma'); shoot(e.x + 16, e.y + 9, 0, .6, 'plasma'); this.events.push('plasma'); }
          break;
        }
        case 'drone': {
          const tx = p.x - 2 + Math.sin(e.t / 40) * 10;
          e.x += Math.max(-.9, Math.min(.9, (tx - e.x) * .03)); e.y += ((34 + Math.sin(e.t / 25) * 6) - e.y) * .04;
          if (visible && adx < 8 && e.cd <= 0) { e.cd = 80; shoot(e.x + 5, e.y + 11, 0, .8, 'bomb'); this.events.push('drop'); }
          break;
        }
        case 'boss': this.updateBoss(e, dx, adx, sgn, shoot); break;
      }
      e.facing = e.facing || -1;
    }
    updateBoss(e, dx, adx, sgn, shoot) {
      const floor = GROUND * T - e.h, left = this.arena * T + 4, right = this.arena * T + SCREEN_W - e.w - 4;
      e.y = floor;
      const rage = e.hp < HP.boss / 2;
      if (e.state === 'enter') { e.x -= .5; e.phase += .05; if (e.x <= right - 8) { e.state = 'walk'; e.t = 0; this.events.push('roar'); } return; }
      if (e.state === 'walk') {
        e.dir = e.dir || -1;
        e.x += e.dir * (rage ? .55 : .35); e.phase += .05;
        if (e.x < left) { e.x = left; e.dir = 1; } if (e.x > right) { e.x = right; e.dir = -1; }
        if (e.t > (rage ? 70 : 100)) {
          e.t = 0;
          e.state = adx < 44 ? 'claw' : this.random() < (rage ? .5 : .3) ? 'mortar' : 'cannon';
        }
      } else if (e.state === 'cannon') {
        if (e.t === 30 || (rage && e.t === 50)) { shoot(e.x + 6, e.y + 8, -2.2 * (dx < 0 ? 1 : -1), 0, 'shell'); this.shake = 4; this.events.push('cannon'); }
        if (e.t > 70) { e.state = 'walk'; e.t = 0; }
      } else if (e.state === 'mortar') {
        if (e.t === 24) {
          for (const k of [-1, 0, 1]) shoot(e.x + e.w / 2, e.y, (dx / 60) + k * .55, -3.2, 'mortar');
          this.events.push('missile');
        }
        if (e.t > 60) { e.state = 'walk'; e.t = 0; }
      } else if (e.state === 'claw') {
        if (e.t === 40) {
          this.shake = 8; this.events.push('slam');
          for (const d of [-1, 1]) shoot(e.x + e.w / 2 + d * 22, GROUND * T - 6, d * 1.6, 0, 'wave');
        }
        if (e.t > 70) { e.state = 'walk'; e.t = 0; }
      }
    }

    damage(e, n, how = 'shot') {
      if (e.dead) return;
      e.hp -= n; e.flash = 4;
      if (e.kind === 'boss' && e.state === 'enter') e.hp += n;
      if (e.hp > 0) { this.events.push(e.kind === 'boss' ? 'bossHit' : 'hit'); return; }
      e.dead = true; e.t = 0;
      this.addScore(POINTS[e.kind] + (how === 'knife' ? POINTS.knife : 0));
      const big = ['mecha', 'dragon', 'ship', 'boss'].includes(e.kind);
      this.boom(e.x + e.w / 2, e.y + e.h / 2, big ? 18 : 11, 0, false);
      if (e.kind === 'dragon') for (const s of e.segs) this.boom(s.x, s.y, 9, 0, false);
      for (let i = 0; i < (big ? 7 : 3); i++) this.effects.push({kind: 'gear', x: e.x + e.w / 2, y: e.y + e.h / 2, vx: (this.random() - .5) * 3, vy: -1.5 - this.random() * 2, t: 0});
      if (big && this.random() < .7) this.items.push({kind: 'ingot', x: e.x + e.w / 2 - 6, y: e.y, w: 13, h: 8, vy: -2});
      this.events.push(e.kind === 'boss' ? 'bossDie' : 'robotDie');
    }
    boom(x, y, r, dmg, hostile) {
      this.effects.push({kind: 'boom', x, y, r, t: 0, life: 22});
      this.shake = Math.max(this.shake, r > 14 ? 8 : 4);
      this.events.push(r > 14 ? 'bigboom' : 'boom');
      if (!dmg) return;
      const near = o => { const cx = Math.max(o.x, Math.min(x, o.x + o.w)), cy = Math.max(o.y, Math.min(y, o.y + o.h)); return (cx - x) ** 2 + (cy - y) ** 2 <= r * r; };
      if (hostile) { if (!this.player.dead && near(this.player)) this.kill(); return; }
      for (const e of this.enemies) if (e.active && !e.dead && near(e)) this.damage(e, dmg, 'blast');
      for (const b of this.barrels) if (!b.gone && near(b)) this.hitBarrel(b, 3);
      for (let cy = Math.floor((y - r) / T); cy <= Math.floor((y + r) / T); cy++)
        for (let cx = Math.floor((x - r) / T); cx <= Math.floor((x + r) / T); cx++) this.hitCrate(cx, cy, 3);
      for (const h of this.hostages) if (h.state === 'tied' && near(h)) this.free(h);
    }
    hitBarrel(b, n) {
      b.hp -= n; b.flash = 4;
      if (b.hp <= 0 && !b.gone) { b.gone = true; this.addScore(POINTS.barrel); this.boom(b.x + 4, b.y + 5, 26, 10, false); }
    }

    // ---- projectiles
    updateShots() {
      for (const s of this.shots) {
        s.x += s.vx; s.y += s.vy;
        if (s.x < this.camera - 8 || s.x > this.camera + SCREEN_W + 8 || s.y < -8 || s.y > SCREEN_H + 8) { s.gone = true; continue; }
        const cx = Math.floor(s.x / T), cy = Math.floor(s.y / T);
        if (this.solid(cx, cy)) { this.hitCrate(cx, cy, 1); s.gone = true; this.effects.push({kind: 'spark', x: s.x, y: s.y, t: 0}); continue; }
        const box = {x: s.x - 2, y: s.y - 1.5, w: 4, h: 3};
        for (const e of this.enemies) {
          if (!e.active || e.dead || e.x > this.camera + SCREEN_W) continue;
          const hit = e.kind === 'dragon' ? overlap(box, e) || e.segs.some(q => overlap(box, {x: q.x - 4, y: q.y - 4, w: 8, h: 8})) : overlap(box, e);
          if (hit) { this.damage(e, s.dmg); s.gone = true; this.effects.push({kind: 'spark', x: s.x, y: s.y, t: 0}); break; }
        }
        if (s.gone) continue;
        for (const b of this.barrels) if (!b.gone && overlap(box, b)) { this.hitBarrel(b, 1); s.gone = true; break; }
        if (s.gone) continue;
        for (const h of this.hostages) if (h.state === 'tied' && overlap(box, h)) { this.free(h); s.gone = true; break; }
      }
      this.shots = this.shots.filter(s => !s.gone);
    }
    updateGrenades() {
      for (const g of this.grenades) {
        g.t++; g.vy = Math.min(g.vy + .15, PHYS.maxFall);
        g.x += g.vx;
        if (this.solidAt(g.x, g.y)) { g.x -= g.vx; g.vx *= -.4; }
        g.y += g.vy;
        const cy = Math.floor((g.y + 2) / T), cx = Math.floor(g.x / T);
        if (g.vy > 0 && (this.solid(cx, cy) || this.oneway(cx, cy))) {
          g.y = cy * T - 2;
          if (!g.bounced) { g.bounced = true; g.vy = -1.4; g.vx *= .6; } else g.boom = true;
        }
        const box = {x: g.x - 2, y: g.y - 2, w: 4, h: 4};
        if (this.enemies.some(e => e.active && !e.dead && (overlap(box, e) || (e.kind === 'dragon' && e.segs.some(q => Math.abs(q.x - g.x) < 6 && Math.abs(q.y - g.y) < 6))))) g.boom = true;
        if (g.t > 90 || g.y > ROWS * T) g.boom = true;
        if (g.boom) this.boom(g.x, g.y - 2, 20, 8, false);
      }
      this.grenades = this.grenades.filter(g => !g.boom);
    }
    updateHostile() {
      const p = this.player;
      for (const h of this.hostile) {
        h.t++;
        if (h.kind === 'spore') h.vy = Math.min(h.vy + .06, 1.4);
        if (h.kind === 'mortar') h.vy += .09;
        if (h.kind === 'missile') {
          h.vy += h.t < 30 ? .04 : .06;
          if (h.t > 25 && h.homing) { const dx = p.x + 4 - h.x; h.vx += Math.sign(dx) * .05; h.vx = Math.max(-1.4, Math.min(1.4, h.vx)); }
        }
        if (h.kind === 'bomb' || h.kind === 'plasma') h.vy = Math.min(h.vy + .05, 2.4);
        h.x += h.vx; h.y += h.vy;
        const r = {laser: [5, 2], bullet: [3, 2], spore: [4, 4], missile: [6, 4], fire: [5, 5], plasma: [5, 5], bomb: [4, 5], shell: [7, 5], mortar: [5, 5], wave: [8, 6]}[h.kind];
        const box = {x: h.x - r[0] / 2, y: h.y - r[1] / 2, w: r[0], h: r[1]};
        const explosive = ['missile', 'bomb', 'plasma', 'mortar', 'shell'].includes(h.kind);
        if (h.kind !== 'wave' && this.solidAt(h.x, h.y)) {
          h.gone = true;
          if (explosive) this.boom(h.x, h.y - 3, 12, 1, true); else this.effects.push({kind: 'spark', x: h.x, y: h.y, t: 0});
          continue;
        }
        if (h.kind === 'wave' && (h.t > 90 || this.solidAt(h.x + Math.sign(h.vx) * 5, h.y))) { h.gone = true; continue; }
        if (h.x < this.camera - 16 || h.x > this.camera + SCREEN_W + 16 || h.y > SCREEN_H + 8 || h.y < -40) { h.gone = true; continue; }
        if (!p.dead && !p.invuln && overlap(box, p)) {
          h.gone = true;
          if (explosive) this.boom(h.x, h.y, 12, 1, true);
          this.kill();
        }
      }
      this.hostile = this.hostile.filter(h => !h.gone);
    }
    updateItems() {
      for (const it of this.items) {
        if (it.taken) continue;
        it.vy = Math.min(it.vy + .15, 3);
        this.moveY(it, it.vy);
        if (it.y > ROWS * T) it.taken = true;
      }
      this.items = this.items.filter(it => !it.taken && it.x > this.camera - 32);
    }
    updateHostages() {
      for (const h of this.hostages) {
        if (h.state === 'free') {
          h.t++;
          if (h.t > 46) { h.state = 'run'; h.t = 0; }
        } else if (h.state === 'run') {
          h.t++; h.x -= .9;
          h.vy = Math.min((h.vy || 0) + PHYS.gravity, PHYS.maxFall); this.moveY(h, h.vy);
          if (h.x < this.camera - 20) h.gone = true;
        }
      }
      this.hostages = this.hostages.filter(h => !h.gone);
      this.barrels = this.barrels.filter(b => !b.gone);
    }
  }

  function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }

  const api = {Game, T, SCREEN_W, SCREEN_H, ROWS, GROUND, POINTS, SOLID, buildLevel};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Lead = api;
})(this);
