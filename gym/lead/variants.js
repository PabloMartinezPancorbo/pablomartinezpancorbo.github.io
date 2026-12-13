'use strict';
// Random variations of Lead for All's levels (for training only). Each mutator changes one
// thing about a level built by stages.js; `beatable` checks the result can still be run
// through, so a variation never asks the impossible.
//
//   const LV = require('./variants.js');
//   const pool = LV.pool(stageIndex, {first: 1, size: 200});   // training variations
//   new Lead.Game(seed, stageIndex, pool.sample(random));
(function (root) {
  const node = typeof module === 'object' && module.exports;
  const Lead = node ? require('./game.js') : root.Lead;
  const Variants = node ? require('../rl/variants.js') : root.GymVariants;
  const ROWS = 18, GROUND = 15;
  const GROUND_ROBOTS = ['robot', 'rabbit', 'mushroom', 'dog', 'wolf'];
  const AIR_ROBOTS = ['drone', 'ship'];
  const SOLID = new Set(['#', 'b', 's', 'm', 'c']);
  const tile = (L, x, y) => (x < 0 || x >= L.w || y < 0 || y >= ROWS ? '.' : L.rows[y][x]);
  const standable = (L, x, feet) => (SOLID.has(tile(L, x, feet)) || tile(L, x, feet) === '=') && tile(L, x, feet - 1) === '.' && tile(L, x, feet - 2) === '.';
  const play = L => L.arena - 2;            // never touch the boss arena
  const randInt = (r, a, b) => a + Math.floor(r() * (b - a + 1));

  // 1 · move robots, pick-ups and engineers a few tiles, onto any spot they can stand on
  function shuffle(L, r, k = 1) {
    for (const t of L.things) {
      if (t.kind === 'boss') continue;
      const air = AIR_ROBOTS.includes(t.kind) || t.kind === 'dragon';
      for (let tries = 0; tries < 6; tries++) {
        const x = t.x + randInt(r, -3 * k, 3 * k);
        if (x < 8 || x >= play(L)) continue;
        if (air) { t.x = x; break; }
        // keep its height if it can stand there, otherwise drop to the surface below
        let feet = t.feet;
        if (!standable(L, x, feet)) { feet = -1; for (let y = 2; y < ROWS; y++) if (standable(L, x, y)) { feet = y; break; } }
        if (feet > 0) { t.x = x; t.feet = feet; break; }
      }
    }
  }
  // 2 · swap robots for others of the same kind (ground for ground, air for air)
  function swap(L, r, k = 1) {
    for (const t of L.things) {
      if (r() > .35 * k) continue;
      if (GROUND_ROBOTS.includes(t.kind)) t.kind = GROUND_ROBOTS[Math.floor(r() * GROUND_ROBOTS.length)];
      else if (AIR_ROBOTS.includes(t.kind)) t.kind = AIR_ROBOTS[Math.floor(r() * AIR_ROBOTS.length)];
    }
  }
  // 3 · more or fewer robots
  function density(L, r, k = 1) {
    const extra = [];
    L.things = L.things.filter(t => !(GROUND_ROBOTS.includes(t.kind) && r() < .12 * k));
    for (const t of L.things) {
      if (!GROUND_ROBOTS.includes(t.kind) || r() > .22 * k) continue;
      const x = t.x + randInt(r, 3, 7);
      if (x < play(L) && standable(L, x, t.feet)) extra.push({...t, x});
    }
    L.things.push(...extra);
  }
  // 4 · walls a tile taller or shorter (never more than 4 tiles, so they stay climbable)
  function walls(L, r, k = 1) {
    for (let x = 6; x < play(L); x++) {
      const c = tile(L, x, GROUND - 1);
      if (!['b', 'm', 's'].includes(c) || tile(L, x - 1, GROUND - 1) === c) continue;
      let x1 = x; while (tile(L, x1 + 1, GROUND - 1) === c) x1++;
      if (r() < .8 * k) {
        let top = GROUND - 1; while (tile(L, x, top - 1) === c) top--;
        const height = GROUND - top, next = Math.max(1, Math.min(4, height + (r() < .5 ? -1 : 1)));
        for (let xx = x; xx <= x1; xx++) {
          for (let y = GROUND - 4; y < GROUND; y++) if (tile(L, xx, y) === c || tile(L, xx, y) === '.') L.rows[y][xx] = y >= GROUND - next ? c : '.';
        }
        for (const t of L.things) if (t.x >= x && t.x <= x1 && t.feet === top) t.feet = GROUND - next;
      }
      x = x1;
    }
  }
  // 5 · pits a tile wider or narrower
  function pits(L, r, k = 1) {
    for (let x = 6; x < play(L); x++) {
      if (tile(L, x, GROUND) !== '.' || tile(L, x - 1, GROUND) === '.') continue;
      let x1 = x; while (tile(L, x1 + 1, GROUND) === '.') x1++;
      if (r() < .5 * k) {
        const grow = r() < .5;
        const col = grow ? x1 + 1 : x1;
        if (col < play(L) && !(grow && tile(L, col, GROUND - 1) !== '.')) for (let y = GROUND; y < ROWS; y++) L.rows[y][col] = grow ? '.' : '#';
      }
      x = x1 + 1;
    }
    // nothing may be left standing over a new hole
    L.things = L.things.filter(t => t.kind === 'boss' || AIR_ROBOTS.includes(t.kind) || t.kind === 'dragon' || standable(L, t.x, t.feet) || t.feet !== GROUND);
  }
  // 6 · a few extra crates and barriers on open ground
  function clutter(L, r, k = 1) {
    const n = randInt(r, 0, Math.round(4 * k));
    for (let i = 0; i < n; i++) {
      const x = randInt(r, 10, play(L) - 2);
      if (standable(L, x, GROUND) && !L.things.some(t => Math.abs(t.x - x) < 2)) L.rows[GROUND - 1][x] = r() < .6 ? 'c' : 's';
    }
  }
  // 7 · new structures on open flat ground: walls, gaps and raised platforms
  function structures(L, r, k = 1) {
    const flat = (x0, x1) => { for (let x = x0; x <= x1; x++) { if (tile(L, x, GROUND) !== '#') return false; for (let y = GROUND - 6; y < GROUND; y++) if (tile(L, x, y) !== '.') return false; } return !L.things.some(t => t.x >= x0 && t.x <= x1 && t.kind !== 'boss' && !AIR_ROBOTS.includes(t.kind) && t.kind !== 'dragon'); };
    const n = randInt(r, 2, Math.round(3 + 4 * k));
    for (let i = 0; i < n; i++) {
      const kind = r(), w = kind < .4 ? randInt(r, 2, 6) : kind < .65 ? randInt(r, 2, 3) : randInt(r, 4, 8);
      let x0 = -1;
      for (let t = 0; t < 12 && x0 < 0; t++) { const x = randInt(r, 12, play(L) - w - 4); if (flat(x - 1, x + w)) x0 = x; }
      if (x0 < 0) continue;
      if (kind < .4) {                       // a wall 1 to 3 tiles high, sometimes with a robot on top
        const h = randInt(r, 1, 3), c = r() < .7 ? 'b' : 'm';
        for (let x = x0; x < x0 + w; x++) for (let y = GROUND - h; y < GROUND; y++) L.rows[y][x] = c;
        if (w >= 3 && r() < .5) L.things.push({kind: GROUND_ROBOTS[Math.floor(r() * 3)], x: x0 + 1, feet: GROUND - h});
      } else if (kind < .65) {               // a gap 2 or 3 tiles wide
        for (let x = x0; x < x0 + w; x++) for (let y = GROUND; y < ROWS; y++) L.rows[y][x] = '.';
      } else {                               // a raised plank with lead or a robot on it
        const row = randInt(r, 11, 12);
        for (let x = x0; x < x0 + w; x++) L.rows[row][x] = '=';
        L.things.push(r() < .5 ? {kind: 'ingot', x: x0 + 1, feet: row} : {kind: GROUND_ROBOTS[Math.floor(r() * GROUND_ROBOTS.length)], x: x0 + Math.floor(w / 2), feet: row});
      }
    }
  }
  // 8 · (bold) splice in a stretch of another training level, so layouts mix and match
  function splice(L, r, k = 1) {
    if (k < 2) return;
    const donors = [0, 1, 2, 3].filter(s => s !== L.stageIndex);
    const n = randInt(r, 1, 3);
    for (let i = 0; i < n; i++) {
      const D = Lead.STAGES[donors[Math.floor(r() * donors.length)]].build();
      const w = randInt(r, 18, 40), from = randInt(r, 8, D.arena - w - 4), to = randInt(r, 10, play(L) - w - 4);
      for (let y = 1; y < ROWS; y++) for (let x = 0; x < w; x++) L.rows[y][to + x] = D.rows[y][from + x];
      L.things = L.things.filter(t => t.kind === 'boss' || t.x < to || t.x >= to + w)
        .concat(D.things.filter(t => t.kind !== 'boss' && t.kind !== 'hostage' && t.x >= from && t.x < from + w).map(t => ({...t, x: t.x - from + to})));
    }
  }
  // 9 · (bold) a different mix of robots, including heavier ones and more from the air
  function mix(L, r, k = 1) {
    if (k < 2) return;
    const heavy = ['robot', 'rabbit', 'mushroom', 'dog', 'wolf', 'mecha'];
    for (const t of L.things) {
      if (GROUND_ROBOTS.includes(t.kind) && r() < .5) t.kind = heavy[Math.floor(r() * (r() < .1 ? heavy.length : heavy.length - 1))];
    }
    const air = randInt(r, 0, 3);
    for (let i = 0; i < air; i++) L.things.push({kind: r() < .15 ? 'dragon' : AIR_ROBOTS[Math.floor(r() * 2)], x: randInt(r, 20, play(L) - 10), feet: randInt(r, 4, 6)});
  }
  // 10 · (bold) wide gaps bridged by planks, like the lava pits further on
  function bridges(L, r, k = 1) {
    if (k < 2) return;
    const n = randInt(r, 0, 2);
    for (let i = 0; i < n; i++) {
      const w = randInt(r, 5, 7), x0 = randInt(r, 15, play(L) - w - 6);
      let ok = true; for (let x = x0 - 2; x <= x0 + w + 1; x++) { if (tile(L, x, GROUND) !== '#') ok = false; for (let y = GROUND - 6; y < GROUND; y++) if (tile(L, x, y) !== '.') ok = false; }
      if (!ok) continue;
      for (let x = x0; x < x0 + w; x++) for (let y = GROUND; y < ROWS; y++) L.rows[y][x] = '.';
      const a = x0 + 1, b = x0 + w - 3, row = randInt(r, 12, 13);
      for (let x = a; x <= Math.min(b + 1, x0 + w - 2); x++) L.rows[row][x] = '=';
      L.things = L.things.filter(t => !(t.x >= x0 && t.x < x0 + w && t.feet === GROUND));
    }
  }
  const MUTATORS = [splice, walls, pits, structures, bridges, clutter, shuffle, swap, density, mix];

  // Can the level still be run through? A simple runner that can't be hurt must reach the
  // boss arena: this checks the ground, walls and pits, not how hard the robots are.
  function beatable(stage) {
    return level => {
      const g = new Lead.Game(1, stage, JSON.parse(JSON.stringify(level))), T = Lead.T;
      g.enemies = []; g.pending = g.pending.filter(q => q.kind === 'boss');
      let stuck = 0, best = 0;
      for (let f = 0; f < 9000 && g.status === 'playing'; f++) {
        const p = g.player; p.invuln = 5;
        if (p.dead) return false;
        const fx = Math.floor((p.x + p.w + 6) / T), feet = Math.floor((p.y + p.h + 1) / T);
        const wall = g.solid(fx, Math.floor((p.y + p.h - 2) / T)) || g.solid(fx, Math.floor((p.y + 2) / T));
        const pit = ![feet, feet + 1, feet + 2].some(y => g.solid(fx, y) || g.oneway(fx, y)) && !g.solid(fx, GROUND);
        const jump = (wall || pit || stuck > 30) && (p.onGround || p.vy < 0);
        g.step({right: true, jump, fire: f % 3 === 0});
        g.events.length = 0;
        if (g.player.x > best + .5) { best = g.player.x; stuck = 0; } else stuck++;
        if (g.player.x >= level.arena * T) return true;
        if (stuck > 400) return false;
      }
      return false;
    };
  }
  const builder = stage => () => Object.assign(Lead.STAGES[stage].build(), {stageIndex: stage});
  function make(stage, seed, strength = 1) {
    return Variants.make(builder(stage), MUTATORS, {seed, strength, check: beatable(stage)}).level;
  }
  const pool = (stage, opts = {}) => new Variants.Pool(builder(stage), MUTATORS, {...opts, check: beatable(stage)});
  const api = {make, pool, beatable, MUTATORS};
  if (node) module.exports = api;
  else root.LeadVariants = api;
})(this);
