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
  const HP = {robot: 3, rabbit: 2, mushroom: 5, dog: 6, wolf: 4, mecha: 26, dragon: 20, ship: 10, drone: 2, head: 40};
  const SIZE = {robot: [8, 16], rabbit: [10, 13], mushroom: [12, 14], dog: [16, 12], wolf: [16, 10], mecha: [18, 22],
    dragon: [14, 10], ship: [22, 8], drone: [11, 10], head: [14, 10]};
  // the five bosses: size, health, and whether they fly
  const BOSS = {crab: {size: [50, 32], hp: 140}, gunship: {size: [44, 18], hp: 170, air: true}, mammoth: {size: [52, 32], hp: 210},
    hydra: {size: [34, 24], hp: Infinity}, core: {size: [34, 96], hp: 260}};
  const AIR = new Set(['dragon', 'ship', 'drone', 'head']);
  const CONTACT = new Set(['rabbit', 'dog', 'wolf', 'mecha', 'dragon', 'boss', 'head']);   // touching these is fatal
  // weapons from crates: starting ammo (the laser and flamethrower count frames of fire)
  const AMMO = {R: 200, S: 40, L: 240, F: 150, M: 30};
  const GUN = {R: 'rapid', S: 'spread', L: 'laser', F: 'flame', M: 'missile'};
  const Stages = typeof module === 'object' && module.exports ? require('./stages.js') : root.LeadStages;
  const Snap = typeof module === 'object' && module.exports ? require('../rl/snapshot.js') : root.GymSnapshot;

  // a seeded generator whose state can be copied, so a whole game can be saved and restored
  function seeded(seed) {
    const f = () => { f.a = (f.a + 0x6D2B79F5) >>> 0; let t = f.a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    f.a = seed >>> 0;
    f.clone = () => { const g = seeded(0); g.a = f.a; return g; };
    return f;
  }

  const SOLID = new Set(['#', 'b', 's', 'm', 'c']);

  class Game {
    // layout: optionally a ready-made level (for example a random variation of this stage)
    constructor(seed = 1, stage = 0, layout = null) {
      this.random = seeded(seed);
      this.stage = Stages.STAGES[stage]; this.stageIndex = stage;
      const L = layout || this.stage.build();
      this.w = L.w; this.tiles = L.rows; this.deco = L.deco; this.arena = L.arena;
      // harder stages: robots recover faster, fire faster shots and take more hits
      const k = this.stage.level;
      this.cdRate = 1 + .13 * k; this.spdMul = 1 + .07 * k; this.hpMul = 1 + .15 * k;
      this.slippery = this.stage.theme === 'tundra';
      this.beam = null; this.storm = 0;
      this.crateHp = new Map();
      this.player = this.newPlayer(L.start * T);
      this.camera = 0; this.frame = 0;
      this.score = 0; this.lives = 3; this.nextLife = 20000; this.charge = 0;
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
        gun: 'pistol', ammo: Infinity, ammoMax: 1, grenades: 10, cd: 0, shootT: 0, throwT: 0, knifeT: 0, invuln: 90,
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
      this.charge = Math.min(100, this.charge + n / 50);     // Lead Storm charges as Pb comes in
      if (this.score >= this.nextLife) { this.nextLife += 20000; this.lives = Math.min(9, this.lives + 1); this.events.push('life'); }
    }

    // ---- one frame
    step(input) {
      if (this.status !== 'playing') return;
      this.frame++;
      const pressed = k => input[k] && !this.prev[k];
      this.beam = null;
      this.updatePlayer(input, pressed);
      this.updateStorm(input, pressed);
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
      this.effects = this.effects.filter(fx => fx.t < (fx.kind === 'boom' ? fx.life : fx.kind === 'gear' ? 70 : fx.kind === 'puff' ? 14 : 18));
      for (const fx of this.effects) if (fx.kind === 'gear') { fx.x += fx.vx; fx.y += fx.vy; fx.vy += .15; }
      this.enemies = this.enemies.filter(e => !e.gone && (e.kind === 'boss' || e.x + e.w > this.camera - 48));
      if (this.shake > 0) this.shake--;
      if (this.boss && this.boss.dead) {
        this.clearT++;
        if (this.clearT % 9 === 0 && this.clearT < 150) this.boom(this.boss.x + this.random() * this.boss.w, this.boss.y + this.random() * this.boss.h, 14, 0, false);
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
      const target = dir * (p.crouch ? .45 : PHYS.walk);
      p.vx = this.slippery && p.onGround ? p.vx + (target - p.vx) * .07 : target;
      if (Math.abs(p.vx) < .02) p.vx = 0;
      if (dir) p.phase += Math.abs(p.vx) * .11; else p.phase = 0;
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
      if (e.kind === 'boss' && e.type === 'core') return false;   // the Core is a wall: its weapons do the damage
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
      } else if (p.gun === 'spread') {
        for (const a of [-.22, 0, .22]) {
          const c = Math.cos(a), s = Math.sin(a);
          this.shots.push({x: ox, y: oy, vx: vx * c - vy * s, vy: vx * s + vy * c, dmg: 1, kind: 'spread'});
        }
        p.cd = 13; p.ammo--; this.events.push('spread');
      } else if (p.gun === 'laser') {
        this.fireBeam(ox, oy, Math.sign(vx), Math.sign(vy));
        p.cd = 0; p.ammo--; if (this.frame % 6 === 0) this.events.push('beam');
      } else if (p.gun === 'flame') {
        for (let i = 0; i < 2; i++) {
          const j = (this.random() - .5) * .9;
          this.shots.push({x: ox, y: oy, vx: vx * .62 + (vx ? 0 : j), vy: vy * .62 + (vy ? 0 : j) - (vx ? .15 : 0), dmg: .45, kind: 'flame', life: 22, pierce: true, hit: new Set()});
        }
        p.cd = 3; p.ammo--; if (this.frame % 9 === 0) this.events.push('flame');
      } else if (p.gun === 'missile') {
        this.shots.push({x: ox, y: oy, vx: vx * .3 || (this.random() - .5), vy: vy * .3 || -.3, dmg: 0, kind: 'missile', home: true, t: 0});
        p.cd = 16; p.ammo--; this.events.push('rocket');
      }
      if (p.ammo <= 0) { p.gun = 'pistol'; p.ammo = Infinity; this.events.push('empty'); }
    }

    // the laser: a beam that pierces every robot in its path until it meets a wall
    fireBeam(ox, oy, dx, dy) {
      let len = 0;
      while (len < 170 && !this.solidAt(ox + dx * len, oy + dy * len)) len += 2;
      const box = dx ? {x: dx > 0 ? ox : ox - len, y: oy - 1.5, w: len, h: 3} : {x: ox - 1.5, y: dy > 0 ? oy : oy - len, w: 3, h: len};
      this.beam = {x0: ox, y0: oy, x1: ox + dx * len, y1: oy + dy * len};
      if (this.frame % 3) return;
      for (const e of this.enemies) if (e.active && !e.dead && this.hitTest(box, e)) this.hitEnemy(e, .6, box);
      for (const b of this.barrels) if (!b.gone && overlap(box, b)) this.hitBarrel(b, 1);
      for (const h of this.hostages) if (h.state === 'tied' && overlap(box, h)) this.free(h);
      const cx = Math.floor((ox + dx * len) / T), cy = Math.floor((oy + dy * len) / T);
      if (this.frame % 12 === 0) this.hitCrate(cx, cy, 1);
    }
    // where a robot can be hit; armoured parts only spark
    hitTest(box, e) {
      if (e.kind === 'dragon') return overlap(box, e) || e.segs.some(q => overlap(box, {x: q.x - 4, y: q.y - 4, w: 8, h: 8}));
      if (e.kind === 'boss' && e.type === 'hydra') return false;
      return overlap(box, e);
    }
    hitEnemy(e, dmg, box) {
      if (e.kind === 'boss' && e.type === 'core') {
        const eye = this.coreEye(e);
        if (!e.open || !overlap(box, eye)) { if (this.frame % 4 === 0) this.events.push('clank'); return false; }
      }
      this.damage(e, dmg);
      return true;
    }
    coreEye(e) { return {x: e.x + 2, y: e.y + e.h - 22, w: 18, h: 18}; }

    updateStorm(input, pressed) {
      const p = this.player;
      if (pressed('super') && this.charge >= 100 && !p.dead && !this.storm) { this.storm = 100; this.charge = 0; this.events.push('storm'); this.shake = 12; }
      if (!this.storm) return;
      this.storm--;
      if (this.storm % 4 === 0) {
        // half the slugs fall on robots, the rest across the screen
        const targets = this.enemies.filter(e => e.active && !e.dead && e.x < this.camera + SCREEN_W && e.x + e.w > this.camera);
        const t = targets.length && this.random() < .6 ? targets[Math.floor(this.random() * targets.length)] : null;
        const x = t ? t.x + t.w / 2 + (this.random() - .5) * 6 : this.camera + 8 + this.random() * (SCREEN_W - 16);
        this.shots.push({x, y: -6, vx: 0, vy: 5.5, dmg: 0, kind: 'slug', boom: 16, bdmg: 5});
      }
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
      else if (p.gun === GUN[it.gives]) { p.ammo = Math.min(999, p.ammo + AMMO[it.gives]); p.ammoMax = Math.max(p.ammoMax, p.ammo); }   // same gun: top it up
      else { p.gun = GUN[it.gives]; p.ammo = AMMO[it.gives]; p.ammoMax = p.ammo; }
      this.events.push('pickup');
    }

    // ---- spawning, camera
    spawn() {
      while (this.pending.length && this.pending[0].col * T < this.camera + SCREEN_W + 24) {
        const s = this.pending.shift();
        const spec = s.kind === 'boss' ? BOSS[this.stage.boss] : null;
        const [w, h] = spec ? spec.size : SIZE[s.kind];
        const e = {kind: s.kind, x: s.col * T, y: s.bottom - h, w, h, vx: 0, vy: 0, hp: spec ? spec.hp : Math.round(HP[s.kind] * this.hpMul), facing: -1,
          t: 0, cd: 40 + Math.floor(this.random() * 40), state: 'idle', flash: 0, active: true, dead: false, onGround: false, phase: 0};
        if (s.kind === 'dragon') { e.trail = []; e.segs = []; e.x = this.camera + SCREEN_W + 10; e.home = 0; }
        if (s.kind === 'ship') e.x = this.camera + SCREEN_W + 4;
        if (s.kind === 'boss') this.setupBoss(e, spec);
        this.enemies.push(e);
      }
    }
    setupBoss(e, spec) {
      e.type = this.stage.boss; e.maxHp = spec.hp; e.state = 'enter'; this.boss = e;
      const left = this.arena * T;
      if (e.type === 'gunship') { e.x = left + SCREEN_W + 10; e.y = 16; }
      else if (e.type === 'core') { e.x = left + SCREEN_W - e.w; e.y = GROUND * T - e.h; e.state = 'closed'; e.open = false; e.t = -60; }
      else if (e.type === 'hydra') {
        e.x = left + SCREEN_W - e.w - 2; e.y = GROUND * T - e.h; e.state = 'rise'; e.rise = 40; e.heads = [];
        for (let i = 0; i < 3; i++) {
          const hd = {kind: 'head', x: e.x, y: e.y, w: 14, h: 10, vx: 0, vy: 0, hp: 60, facing: -1, t: i * 40, cd: 60 + i * 50, state: 'idle',
            flash: 0, active: true, dead: false, phase: 0, body: e, slot: i};
          e.heads.push(hd); this.enemies.push(hd);
        }
        e.maxHp = 180;
      } else { e.x = left + SCREEN_W + 4; }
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
      e.t++; if (e.cd > 0) e.cd -= this.cdRate;
      const gravity = () => { e.vy = Math.min(e.vy + PHYS.gravity, PHYS.maxFall); this.moveY(e, e.vy); if (e.y > ROWS * T) e.gone = true; };
      const walk = speed => {
        if (!e.onGround) return;
        if (!this.groundAhead(e, Math.sign(speed))) { e.vx = 0; return; }
        if (this.moveX(e, speed)) e.vx = 0;
      };
      const shoot = (x, y, vx, vy, kind, extra = {}) => this.hostile.push({x, y, vx: vx * this.spdMul, vy: vy * this.spdMul, kind, t: 0, ...extra});
      if (AIR.has(e.kind) && e.kind !== 'head' && !e.minion && (e.t > (e.kind === 'dragon' ? 2400 : 1500) || this.bossLocked)) {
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
        case 'head': this.updateHead(e, dx, shoot); break;
        case 'boss': ({crab: this.updateCrab, gunship: this.updateGunship, mammoth: this.updateMammoth, hydra: this.updateHydra, core: this.updateCore})[e.type].call(this, e, dx, adx, sgn, shoot); break;
      }
      e.facing = e.facing || -1;
    }
    updateCrab(e, dx, adx, sgn, shoot) {
      const floor = GROUND * T - e.h, left = this.arena * T + 4, right = this.arena * T + SCREEN_W - e.w - 4;
      e.y = floor;
      const rage = e.hp < e.maxHp / 2;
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

    // ---- Stage 2: a hovering gunship. Aim up.
    updateGunship(e, dx, adx, sgn, shoot) {
      const left = this.arena * T + 4, right = this.arena * T + SCREEN_W - e.w - 4, rage = e.hp < e.maxHp / 2;
      e.phase += .5;
      const hover = 16 + Math.sin(e.t / 26) * 4;
      if (e.state === 'enter') { e.x -= .9; e.y = hover; if (e.x <= right - 20) { e.state = 'sweep'; e.t = 0; e.dir = -1; this.events.push('roar'); } return; }
      e.y += (hover - e.y) * .1;
      if (e.state === 'sweep') {
        e.x += e.dir * (rage ? 1.1 : .75);
        if (e.x < left) { e.x = left; e.dir = 1; } if (e.x > right) { e.x = right; e.dir = -1; }
        if (e.t % (rage ? 9 : 14) === 0) { shoot(e.x + e.w / 2 + (this.random() - .5) * 24, e.y + e.h, dx / 140, 1.9, 'bolt'); this.events.push('laser'); }
        if (e.t > 210) { e.t = 0; e.state = this.random() < .5 ? 'bombs' : 'salvo'; }
      } else if (e.state === 'bombs') {
        const tx = this.player.x - e.w / 2 + 4;
        e.x += Math.max(-1.3, Math.min(1.3, (tx - e.x) * .05)); e.x = Math.max(left, Math.min(right, e.x));
        if (e.t % 22 === 0 && e.t > 20) { shoot(e.x + e.w / 2, e.y + e.h, 0, .6, 'bomb'); this.events.push('drop'); }
        if (e.t > (rage ? 140 : 110)) { e.t = 0; e.state = 'sweep'; }
      } else if (e.state === 'salvo') {
        if (e.t === 20 || e.t === 50 || (rage && e.t === 80)) { for (const d of [-1, 1]) shoot(e.x + e.w / 2 + d * 16, e.y + 8, d * .9, -.6, 'missile', {homing: true}); this.events.push('missile'); }
        if (e.t > 110) { e.t = 0; e.state = 'sweep'; }
      }
    }
    // ---- Stage 3: the Frost Mammoth. Get up on a ledge when it charges.
    updateMammoth(e, dx, adx, sgn, shoot) {
      const left = this.arena * T + 2, right = this.arena * T + SCREEN_W - e.w - 2, rage = e.hp < e.maxHp / 2;
      e.y = GROUND * T - e.h;
      if (e.state === 'enter') { e.x -= .5; e.phase += .05; e.facing = -1; if (e.x <= right) { e.state = 'walk'; e.t = 0; this.events.push('roar'); } return; }
      if (e.state === 'walk') {
        e.facing = sgn;
        if (adx > 30) { e.x += sgn * (rage ? .5 : .32); e.phase += .05; }
        e.x = Math.max(left, Math.min(right, e.x));
        if (e.t > (rage ? 70 : 100)) { e.t = 0; const r = this.random(); e.state = r < .4 ? 'charge' : r < .7 ? 'shards' : 'stomp'; e.dir = sgn; }
      } else if (e.state === 'charge') {
        if (e.t === 1) this.events.push('roar');
        if (e.t > 50) {
          e.x += e.dir * (rage ? 3.2 : 2.6); e.phase += .25;
          if (e.x <= left || e.x >= right) { e.x = Math.max(left, Math.min(right, e.x)); this.shake = 12; this.events.push('slam'); e.state = 'walk'; e.t = 0;
            for (let i = 0; i < 3; i++) shoot(this.arena * T + 20 + this.random() * 120, 12, 0, 0, 'icicle', {wait: 20 + i * 10}); }
        }
      } else if (e.state === 'shards') {
        if (e.t === 30 || (rage && e.t === 55)) {
          for (const k of [0, 1, 2]) shoot(e.x + (e.facing > 0 ? e.w : 0), e.y + 12, e.facing * (1 + k * .55), -2.4 - k * .25, 'shard');
          this.events.push('spore');
        }
        if (e.t > 80) { e.state = 'walk'; e.t = 0; }
      } else if (e.state === 'stomp') {
        if (e.t === 30) {
          this.shake = 10; this.events.push('slam');
          const n = rage ? 6 : 4;
          for (let i = 0; i < n; i++) shoot(this.arena * T + 10 + (i + this.random() * .8) * (140 / n), 12, 0, 0, 'icicle', {wait: 30 + i * 6});
        }
        if (e.t > 75) { e.state = 'walk'; e.t = 0; }
      }
    }
    // ---- Stage 4: the Hydra. Its body is armoured; take out all three heads.
    updateHydra(e) {
      e.y = GROUND * T - e.h;
      if (e.state === 'rise') { if (this.bossLocked && --e.rise <= 0) { e.state = 'fight'; this.events.push('roar'); } }
      if (e.state === 'fight' && e.heads.every(h => h.dead)) this.killBoss(e);
      e.hp = e.heads.reduce((a, h) => a + Math.max(0, h.hp), 0);
    }
    hydraAnchor(h) { const b = h.body; return {x: b.x + 6 + h.slot * 9, y: b.y + 6}; }
    updateHead(h, dx, shoot) {
      const b = h.body, a = this.hydraAnchor(h);
      h.active = b.state === 'fight';
      if (!h.active) { h.x = a.x - 7; h.y = a.y; return; }
      const alive = b.heads.filter(q => !q.dead).length;
      const home = [{x: -58, y: -46}, {x: -38, y: -74}, {x: -22, y: -26}][h.slot];
      let tx = a.x + home.x + Math.sin((h.t + h.slot * 50) / 40) * 10, ty = a.y + home.y + Math.sin((h.t + h.slot * 30) / 23) * 8;
      if (h.state === 'bite') { tx = this.player.x - 4; ty = this.player.y; if (h.t2++ > 50) h.state = 'idle'; }
      else if (h.t % (420 - alive * 40) === 200 + h.slot * 60) { h.state = 'bite'; h.t2 = 0; this.events.push('howl'); }
      const sp = h.state === 'bite' ? .05 : .04;
      h.x += (tx - h.x) * sp; h.y += (ty - h.y) * sp; h.y = Math.min(h.y, GROUND * T - h.h - 2);
      h.facing = dx < 0 ? -1 : 1;
      if (h.cd <= 0 && h.state !== 'bite') {
        h.cd = 130 - (3 - alive) * 30;
        const p = this.player, ang = Math.atan2(p.y + 7 - (h.y + 5), p.x + 4 - (h.x + 7));
        shoot(h.x + 7, h.y + 6, Math.cos(ang) * 1.4, Math.sin(ang) * 1.4, 'fire'); this.events.push('fire');
        h.mouth = 20;
      }
      if (h.mouth) h.mouth--;
    }
    // ---- Stage 5: the Core. Shoot the eye while it is open.
    updateCore(e, dx, adx, sgn, shoot) {
      const left = this.arena * T, rage = e.hp < e.maxHp / 2;
      if (!this.bossLocked) { e.t = -60; return; }
      if (e.state === 'closed') {
        e.open = false;
        if (e.t === 30) {
          const drones = this.enemies.filter(q => q.minion && !q.dead).length;
          for (let i = drones; i < 2; i++) this.spawnMinion('drone', e.x - 10 - i * 30, 20 + i * 10);
        }
        if (e.t > (rage ? 70 : 110)) { e.state = 'open'; e.t = 0; e.open = true; this.events.push('roar'); e.attack = this.random() < .5 ? 'ring' : 'beam'; }
      } else if (e.state === 'open') {
        const eye = this.coreEye(e), cx = eye.x + eye.w / 2, cy = eye.y + eye.h / 2;
        if ((e.attack === 'ring' || rage) && e.t % 36 === 10) {
          const n = rage ? 10 : 8, off = e.t / 50;
          for (let i = 0; i < n; i++) { const a = Math.PI / 2 + (i / n) * Math.PI + off; shoot(cx, cy, Math.cos(a) * 1.1, Math.sin(a) * 1.1, 'orb'); }
          this.events.push('plasma');
        }
        if (e.attack === 'beam' && e.t === 20) {
          const low = this.random() < .5;
          this.hostile.push({kind: 'beam', x: left, y: GROUND * T - (low ? 5 : 13), w: e.x - left, h: 4, vx: 0, vy: 0, t: 0, wait: 50, life: 100, low});
          this.events.push('charge');
        }
        if (e.t > 170) { e.state = 'closed'; e.t = 0; e.open = false; }
      }
    }
    spawnMinion(kind, x, y) {
      const [w, h] = SIZE[kind];
      this.enemies.push({kind, x, y, w, h, vx: 0, vy: 0, hp: HP[kind], facing: -1, t: 0, cd: 60, state: 'idle', flash: 0, active: true, dead: false, phase: 0, minion: true});
    }
    killBoss(e) {
      if (e.dead) return;
      e.dead = true; e.t = 0; this.addScore(POINTS.boss); this.events.push('bossDie');
      this.boom(e.x + e.w / 2, e.y + e.h / 2, 20, 0, false);
      for (const q of this.enemies) if (q.minion && !q.dead) { q.dead = true; this.boom(q.x + 5, q.y + 5, 10, 0, false); }
      this.hostile = [];
    }

    damage(e, n, how = 'shot') {
      if (e.dead) return;
      if (e.kind === 'boss' && (e.type === 'hydra' || (e.type === 'core' && !e.open))) { this.events.push('clank'); return; }
      e.hp -= n; e.flash = 4;
      if (e.kind === 'boss' && e.state === 'enter') e.hp += n;
      if (e.hp > 0) { this.events.push(e.kind === 'boss' || e.kind === 'head' ? 'bossHit' : 'hit'); return; }
      if (e.kind === 'boss') { this.killBoss(e); return; }
      e.dead = true; e.t = 0;
      this.addScore((POINTS[e.kind] || 2000) + (how === 'knife' ? POINTS.knife : 0));
      // robots sometimes drop lead or a weapon crate
      if (e.kind !== 'head' && !e.minion) {
        const r = this.random();
        if (r < .06) this.items.push({kind: 'crate', gives: 'RSLFMG'[Math.floor(this.random() * 6)], x: e.x + e.w / 2 - 6, y: e.y, w: 12, h: 11, vy: -2});
        else if (r < .16) this.items.push({kind: 'ingot', x: e.x + e.w / 2 - 6, y: e.y, w: 13, h: 8, vy: -2});
      }
      const big = ['mecha', 'dragon', 'ship', 'boss'].includes(e.kind);
      this.boom(e.x + e.w / 2, e.y + e.h / 2, big ? 18 : 11, 0, false);
      if (e.kind === 'dragon') for (const s of e.segs) this.boom(s.x, s.y, 9, 0, false);
      for (let i = 0; i < (big ? 7 : 3); i++) this.effects.push({kind: 'gear', x: e.x + e.w / 2, y: e.y + e.h / 2, vx: (this.random() - .5) * 3, vy: -1.5 - this.random() * 2, t: 0});
      if (big && this.random() < .7) this.items.push({kind: 'ingot', x: e.x + e.w / 2 - 6, y: e.y, w: 13, h: 8, vy: -2});
      this.events.push('robotDie');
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
        if (s.kind === 'missile') this.steer(s);
        if (s.kind === 'flame') { s.vx *= .97; s.vy -= .02; if (--s.life <= 0) { s.gone = true; continue; } }
        s.x += s.vx; s.y += s.vy;
        if (s.x < this.camera - 8 || s.x > this.camera + SCREEN_W + 8 || s.y < -12 || s.y > SCREEN_H + 8) { s.gone = true; continue; }
        const cx = Math.floor(s.x / T), cy = Math.floor(s.y / T);
        const pop = () => { if (s.kind === 'missile') this.boom(s.x, s.y, 12, 4, false); else if (s.kind === 'slug') this.boom(s.x, s.y, s.boom, s.bdmg, false); };
        if (this.solid(cx, cy)) {
          if (s.kind === 'slug' && s.y < 24) { /* falling in from the sky */ }
          else { this.hitCrate(cx, cy, 1); s.gone = true; pop(); if (s.kind !== 'flame') this.effects.push({kind: 'spark', x: s.x, y: s.y, t: 0}); continue; }
        }
        const box = {x: s.x - 2, y: s.y - 1.5, w: 4, h: 3};
        for (const e of this.enemies) {
          if (!e.active || e.dead || e.x > this.camera + SCREEN_W) continue;
          if (s.pierce && s.hit.has(e)) continue;
          if (this.hitTest(box, e)) {
            if (s.kind === 'missile' || s.kind === 'slug') { s.gone = true; pop(); break; }
            const ok = this.hitEnemy(e, s.dmg, box);
            if (s.pierce) { s.hit.add(e); continue; }
            s.gone = true; this.effects.push({kind: ok ? 'spark' : 'clank', x: s.x, y: s.y, t: 0}); break;
          }
        }
        if (s.gone) continue;
        for (const b of this.barrels) if (!b.gone && overlap(box, b)) { this.hitBarrel(b, 1); s.gone = true; break; }
        if (s.gone) continue;
        for (const h of this.hostages) if (h.state === 'tied' && overlap(box, h)) { this.free(h); s.gone = true; break; }
      }
      this.shots = this.shots.filter(s => !s.gone);
    }
    // homing missiles turn towards the nearest robot in front of them
    steer(s) {
      s.t++;
      let best = null, bd = 1e9;
      for (const e of this.enemies) {
        if (!e.active || e.dead || (e.kind === 'boss' && e.type === 'hydra')) continue;
        const tx = e.kind === 'boss' && e.type === 'core' ? this.coreEye(e) : e;
        const d = Math.hypot(tx.x + tx.w / 2 - s.x, tx.y + tx.h / 2 - s.y);
        if (d < bd && d < 150) { bd = d; best = tx; }
      }
      const sp = Math.min(3.6, 1 + s.t * .08);
      let ang = Math.atan2(s.vy, s.vx);
      if (best && s.t > 6) {
        const want = Math.atan2(best.y + best.h / 2 - s.y, best.x + best.w / 2 - s.x);
        let d = want - ang; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        ang += Math.max(-.12, Math.min(.12, d));
      }
      s.vx = Math.cos(ang) * sp; s.vy = Math.sin(ang) * sp;
      if (s.t % 3 === 0) this.effects.push({kind: 'puff', x: s.x, y: s.y, t: 0});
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
        if (this.enemies.some(e => e.active && !e.dead && (this.hitTest(box, e) || (e.kind === 'boss' && overlap(box, e))))) g.boom = true;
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
        if (h.kind === 'shard') h.vy += .1;
        if (h.kind === 'icicle') { if (h.t < h.wait) continue; h.vy = Math.min(h.vy + .14, 4); }
        if (h.kind === 'beam') {
          if (h.t > h.life) { h.gone = true; continue; }
          if (h.t > h.wait && !p.dead && !p.invuln && overlap(h, p)) this.kill();
          if (h.t === h.wait + 1) { this.events.push('zap'); this.shake = 6; }
          continue;
        }
        h.x += h.vx; h.y += h.vy;
        const r = {laser: [5, 2], bolt: [2, 5], bullet: [3, 2], spore: [4, 4], missile: [6, 4], fire: [5, 5], plasma: [5, 5], orb: [4, 4], bomb: [4, 5],
          shell: [7, 5], mortar: [5, 5], wave: [8, 6], shard: [4, 4], icicle: [4, 8]}[h.kind];
        const box = {x: h.x - r[0] / 2, y: h.y - r[1] / 2, w: r[0], h: r[1]};
        const explosive = ['missile', 'bomb', 'plasma', 'mortar', 'shell', 'icicle'].includes(h.kind);
        if (h.kind !== 'wave' && this.solidAt(h.x, h.y)) {
          h.gone = true;
          if (explosive) this.boom(h.x, h.y - 3, 12, 1, true); else this.effects.push({kind: 'spark', x: h.x, y: h.y, t: 0});
          continue;
        }
        if (h.kind === 'wave' && (h.t > 90 || this.solidAt(h.x + Math.sign(h.vx) * 5, h.y))) { h.gone = true; continue; }
        if (h.x < this.camera - 16 || h.x > this.camera + SCREEN_W + 16 || h.y > SCREEN_H + 8 || h.y < -60) { h.gone = true; continue; }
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

  // ---- An environment for reinforcement learning ---------------------------------------
  // One life. Every 4 frames the agent picks one of 9 button combinations (the trigger is
  // always held). It sees the whole 20 × 16 tile screen as five layers: ground, robots,
  // incoming fire, pick-ups and itself, plus a few numbers about its own state.
  const ACTIONS = ['FIRE', 'RIGHT', 'LEFT', 'JUMP', 'RIGHT+JUMP', 'UP', 'RIGHT+UP', 'CROUCH', 'GRENADE'];
  const INPUTS = {
    FIRE: {}, RIGHT: {right: true}, LEFT: {left: true}, JUMP: {jump: true}, 'RIGHT+JUMP': {right: true, jump: true},
    UP: {up: true}, 'RIGHT+UP': {right: true, up: true}, CROUCH: {down: true}, GRENADE: {bomb: true},
  };
  const VIEW_W = 20, VIEW_H = 16, LAYERS = 5, FEATURES = VIEW_W * VIEW_H * LAYERS + 6;
  class LeadEnv {
    constructor({random = Math.random, stage = 0} = {}) { this.random = random; this.stageIndex = stage; this.reset(); }
    reset(startCol = null, stage = this.stageIndex, layout = null) {
      this.stageIndex = stage;
      const g = this.game = new Game(Math.floor(this.random() * 1e9), this.stageIndex, layout);
      g.lives = 1;
      if (startCol !== null) { g.player.x = startCol * T; g.camera = Math.max(0, g.player.x - 64); g.player.invuln = 30; }
      this.startX = g.player.x; this.maxX = g.player.x; this.decisions = 0; this.idle = 0; this.result = null; this.held = false;
      return this;
    }
    get distance() { return (this.maxX - this.startX) / T; }
    // save and restore the whole state (used by search: Go-Explore and look-ahead)
    snapshot() { return Snap.clone({game: this.game, maxX: this.maxX, startX: this.startX, decisions: this.decisions, idle: this.idle, result: this.result}, {share: [this.game.stage]}); }
    restore(s) { const c = Snap.clone(s, {share: [s.game.stage]}); Object.assign(this, c); return this; }
    step(action) {
      const g = this.game, inp = INPUTS[action] || {};
      const before = {score: g.score, bossHp: g.boss && !g.boss.dead ? g.boss.hp : null};
      for (let f = 0; f < 4; f++) {
        // jump is held for the whole move (a full-height jump); keep choosing a jump to keep
        // holding it. A grenade is one press.
        g.step({...inp, fire: f % 2 === 0, bomb: inp.bomb && f === 0});
        g.events.length = 0;
        if (g.status !== 'playing' || g.player.dead) break;
      }
      this.decisions++;
      const p = g.player;
      let reward = -.01;
      if (p.x > this.maxX) { reward += (p.x - this.maxX) / T; this.maxX = p.x; this.idle = 0; } else this.idle++;
      reward += (g.score - before.score) / 400;
      const b = g.boss;
      if (b && before.bossHp !== null && b.hp < before.bossHp && isFinite(before.bossHp)) { reward += (before.bossHp - b.hp) * .15; this.idle = 0; }
      let done = false;
      if (p.dead) { reward -= 10; done = true; this.result = 'died'; }
      else if (g.status === 'cleared' || (b && b.dead)) { reward += 40; done = true; this.result = 'cleared'; }
      else if (this.idle > (g.bossLocked ? 900 : 300)) { reward -= 2; done = true; this.result = 'stuck'; }
      return {reward, done, result: this.result};
    }
    features(out = new Float32Array(FEATURES)) {
      const g = this.game, p = g.player, cx = Math.floor(g.camera / T), N = VIEW_W * VIEW_H;
      out.fill(0);
      const mark = (layer, x, y, w, h, v = 1) => {
        const i0 = Math.max(0, Math.floor(x / T) - cx), i1 = Math.min(VIEW_W - 1, Math.floor((x + w - .01) / T) - cx);
        const j0 = Math.max(0, Math.floor(y / T) - 1), j1 = Math.min(VIEW_H - 1, Math.floor((y + h - .01) / T) - 1);
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) out[layer * N + j * VIEW_W + i] = v;
      };
      for (let j = 0; j < VIEW_H; j++) for (let i = 0; i < VIEW_W; i++) { const c = this.game.tile(cx + i, j + 1); if (SOLID.has(c) || c === '=') out[j * VIEW_W + i] = c === '=' ? .5 : 1; }
      for (const e of g.enemies) {
        if (!e.active || e.dead) continue;
        if (e.kind === 'boss' && e.type === 'core') { const eye = g.coreEye(e); mark(1, e.x, e.y, e.w, e.h, .5); if (e.open) mark(1, eye.x, eye.y, eye.w, eye.h, 1); continue; }
        mark(1, e.x, e.y, e.w, e.h, e.kind === 'boss' && e.type === 'hydra' ? .5 : 1);
        if (e.kind === 'dragon') for (const q of e.segs) if (q) mark(1, q.x - 3, q.y - 3, 6, 6);
      }
      for (const h of g.hostile) {
        if (h.kind === 'beam') { if (h.t > h.wait - 30) mark(2, h.x, h.y, h.w, h.h, h.t > h.wait ? 1 : .5); continue; }
        if (h.kind === 'icicle' && h.t < h.wait) { mark(2, h.x - 2, GROUND * T - 8, 4, 8, .5); continue; }
        mark(2, h.x - 2, h.y - 2, 4, 4);
      }
      for (const it of g.items) mark(3, it.x, it.y, it.w, it.h);
      for (const h of g.hostages) if (h.state === 'tied') mark(3, h.x, h.y, h.w, h.h, .5);
      for (const b of g.barrels) mark(1, b.x, b.y, b.w, b.h, .25);
      mark(4, p.x, p.y, p.w, p.h);
      let k = LAYERS * N;
      out[k++] = p.vy / 4; out[k++] = p.onGround ? 1 : 0; out[k++] = p.facing; out[k++] = p.crouch ? 1 : 0;
      out[k++] = p.gun === 'pistol' ? 0 : 1; out[k++] = g.bossLocked ? 1 : 0;
      return out;
    }
  }

  // ---- Second-generation environment: every move a human has, and two ways of seeing --------
  // 13 button combinations (move and shoot, jump either way, aim up or down, drop through
  // planks, grenades on the move, the Lead Storm). 'full' sees the whole 20 × 16 screen;
  // 'partial' sees a 10 × 8 window around the hero, mostly ahead. Both also know their
  // weapon, grenades left, Storm gauge and the boss's health.
  const ACTIONS2 = ['FIRE', 'RIGHT', 'LEFT', 'JUMP', 'RIGHT+JUMP', 'LEFT+JUMP', 'UP', 'RIGHT+UP', 'DOWN', 'DOWN+JUMP', 'GRENADE', 'RIGHT+GRENADE', 'STORM'];
  const INPUTS2 = {
    FIRE: {}, RIGHT: {right: true}, LEFT: {left: true}, JUMP: {jump: true}, 'RIGHT+JUMP': {right: true, jump: true}, 'LEFT+JUMP': {left: true, jump: true},
    UP: {up: true}, 'RIGHT+UP': {right: true, up: true}, DOWN: {down: true}, 'DOWN+JUMP': {down: true, jump: true},
    GRENADE: {bomb: true}, 'RIGHT+GRENADE': {right: true, bomb: true}, STORM: {super: true},
  };
  const GUNS = ['pistol', 'rapid', 'spread', 'laser', 'flame', 'missile'];
  const VIEWS2 = {full: {w: 20, h: 16, back: null, up: null}, partial: {w: 10, h: 8, back: 2, up: 5}};
  const EXTRA2 = 15;
  const features2 = view => VIEWS2[view].w * VIEWS2[view].h * LAYERS + EXTRA2;
  class LeadEnv2 extends LeadEnv {
    constructor({random = Math.random, stage = 0, view = 'full'} = {}) { super({random, stage}); this.view = view; this.F = features2(view); }
    step(action) {
      const g = this.game, inp = INPUTS2[action] || {};
      const before = {score: g.score, bossHp: g.boss && !g.boss.dead ? g.boss.hp : null};
      for (let f = 0; f < 4; f++) {
        g.step({...inp, fire: f % 2 === 0, bomb: inp.bomb && f === 0, super: inp.super && f === 0});
        g.events.length = 0;
        if (g.status !== 'playing' || g.player.dead) break;
      }
      return this.reward(before);
    }
    reward(before) {
      const g = this.game, p = g.player;
      this.decisions++;
      let reward = -.01;
      if (p.x > this.maxX) { reward += (p.x - this.maxX) / T; this.maxX = p.x; this.idle = 0; } else this.idle++;
      reward += (g.score - before.score) / 400;
      const b = g.boss;
      if (b && before.bossHp !== null && b.hp < before.bossHp && isFinite(before.bossHp)) { reward += (before.bossHp - b.hp) * .15; this.idle = 0; }
      let done = false;
      if (p.dead) { reward -= 10; done = true; this.result = 'died'; }
      else if (g.status === 'cleared' || (b && b.dead)) { reward += 40; done = true; this.result = 'cleared'; }
      else if (this.idle > (g.bossLocked ? 900 : 300)) { reward -= 2; done = true; this.result = 'stuck'; }
      return {reward, done, result: this.result};
    }
    features(out = new Float32Array(this.F)) {
      const g = this.game, p = g.player, v = VIEWS2[this.view], N = v.w * v.h;
      // the window's top-left tile
      const cx = v.back === null ? Math.floor(g.camera / T) : Math.floor((p.x + p.w / 2) / T) - v.back;
      const cy = v.up === null ? 1 : Math.floor((p.y + p.h - .01) / T) - v.up;
      out.fill(0);
      const mark = (layer, x, y, w, h, val = 1) => {
        const i0 = Math.max(0, Math.floor(x / T) - cx), i1 = Math.min(v.w - 1, Math.floor((x + w - .01) / T) - cx);
        const j0 = Math.max(0, Math.floor(y / T) - cy), j1 = Math.min(v.h - 1, Math.floor((y + h - .01) / T) - cy);
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) out[layer * N + j * v.w + i] = val;
      };
      for (let j = 0; j < v.h; j++) for (let i = 0; i < v.w; i++) {
        const ty = cy + j, c = ty >= ROWS ? '.' : g.tile(cx + i, ty);
        if (SOLID.has(c) || c === '=') out[j * v.w + i] = c === '=' ? .5 : 1;
      }
      for (const e of g.enemies) {
        if (!e.active || e.dead) continue;
        if (e.kind === 'boss' && e.type === 'core') { const eye = g.coreEye(e); mark(1, e.x, e.y, e.w, e.h, .5); if (e.open) mark(1, eye.x, eye.y, eye.w, eye.h, 1); continue; }
        mark(1, e.x, e.y, e.w, e.h, e.kind === 'boss' && e.type === 'hydra' ? .5 : 1);
        if (e.kind === 'dragon') for (const q of e.segs) if (q) mark(1, q.x - 3, q.y - 3, 6, 6);
      }
      for (const h of g.hostile) {
        if (h.kind === 'beam') { if (h.t > h.wait - 30) mark(2, h.x, h.y, h.w, h.h, h.t > h.wait ? 1 : .5); continue; }
        if (h.kind === 'icicle' && h.t < h.wait) { mark(2, h.x - 2, GROUND * T - 8, 4, 8, .5); continue; }
        mark(2, h.x - 2, h.y - 2, 4, 4);
      }
      for (const it of g.items) mark(3, it.x, it.y, it.w, it.h);
      for (const h of g.hostages) if (h.state === 'tied') mark(3, h.x, h.y, h.w, h.h, .5);
      for (const b of g.barrels) mark(1, b.x, b.y, b.w, b.h, .25);
      mark(4, p.x, p.y, p.w, p.h);
      let k = LAYERS * N;
      out[k++] = p.vy / 4; out[k++] = p.onGround ? 1 : 0; out[k++] = p.facing; out[k++] = p.crouch ? 1 : 0;
      out[k + GUNS.indexOf(p.gun)] = 1; k += GUNS.length;
      out[k++] = Math.min(1, p.grenades / 10); out[k++] = g.charge / 100; out[k++] = g.charge >= 100 ? 1 : 0;
      const b = g.boss;
      out[k++] = g.bossLocked ? 1 : 0; out[k++] = b && !b.dead && b.maxHp ? Math.max(0, b.hp) / b.maxHp : 0;
      return out;
    }
  }

  function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }

  const api = {Game, T, SCREEN_W, SCREEN_H, ROWS, GROUND, POINTS, SOLID, STAGES: Stages.STAGES, AMMO, GUN, LeadEnv, ACTIONS, FEATURES, VIEW_W, VIEW_H, LAYERS, LeadEnv2, ACTIONS2, VIEWS2, features2};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Lead = api;
})(this);
