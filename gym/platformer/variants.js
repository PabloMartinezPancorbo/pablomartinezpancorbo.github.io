'use strict';
// Random variations of Super Coin Picker's training courses (levels 1 and 2), for agents
// that generalise to the held-out levels 3 to 5. Uses the shared generator in
// gym/rl/variants.js. Mutators edit the course's ASCII rows; `beatable` checks that a
// simple invulnerable runner can still reach the goal pole.
//
//   const CV = require('./variants.js');
//   const rows = CV.make(0, seed);          // a variation of level 1, or null
//   const level = CV.slot(rows);            // a temporary level index to pass as {level}
(function (root) {
  const node = typeof module === 'object' && module.exports;
  const P = node ? require('./game.js') : root.Platformer;
  const Variants = node ? require('../rl/variants.js') : root.GymVariants;
  const SOLID = new Set(['#', 'B', 'S', '?', 'U', 'T', 'I']);
  const grid = rows => rows.map(r => r.split(''));
  const back = g => g.map(r => r.join(''));
  const randInt = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  const groundRow = g => { for (let y = g.length - 1; y >= 0; y--) if (g[y].filter(c => c === '#').length > g[y].length / 2 && !(g[y - 1] || []).filter(c => c === '#').length) return y; return g.length - 2; };
  const poleCol = g => { for (const row of g) { const i = row.indexOf('F'); if (i >= 0) return i; } return g[0].length - 8; };
  const at = (g, x, y) => (g[y] && g[y][x]) || '.';
  const clear = (g, x, y0, y1) => { for (let y = y0; y <= y1; y++) if (at(g, x, y) !== '.') return false; return true; };

  // 1 · gaps a tile wider or narrower (at most 4 wide)
  function gaps(g, r) {
    const G = groundRow(g), end = poleCol(g) - 6;
    for (let x = 8; x < end; x++) {
      if (at(g, x, G) !== '.' || at(g, x - 1, G) === '.') continue;
      let x1 = x; while (at(g, x1 + 1, G) === '.') x1++;
      const width = x1 - x + 1;
      if (r() < .6) {
        if (r() < .5 && width < 4 && x1 + 1 < end) for (let y = G; y < g.length; y++) g[y][x1 + 1] = '.';
        else if (width > 2) for (let y = G; y < g.length; y++) g[y][x1] = '#';
      }
      x = x1 + 1;
    }
  }
  // 2 · new features on flat ground: a gap, a stone step, or a row of bricks and coin boxes overhead
  function features(g, r) {
    const G = groundRow(g), end = poleCol(g) - 8, n = randInt(r, 3, 7);
    for (let i = 0; i < n; i++) {
      const kind = r(), w = kind < .3 ? randInt(r, 2, 3) : kind < .6 ? randInt(r, 1, 3) : randInt(r, 3, 6);
      let x0 = -1;
      for (let t = 0; t < 12 && x0 < 0; t++) {
        const x = randInt(r, 10, end - w);
        let ok = true;
        for (let xx = x - 1; xx <= x + w; xx++) if (at(g, xx, G) !== '#' || !clear(g, xx, G - 6, G - 1)) ok = false;
        if (ok) x0 = x;
      }
      if (x0 < 0) continue;
      if (kind < .3) for (let x = x0; x < x0 + w; x++) for (let y = G; y < g.length; y++) g[y][x] = '.';
      else if (kind < .6) { const h = randInt(r, 1, 3); for (let x = x0; x < x0 + w; x++) for (let y = G - h; y < G; y++) g[y][x] = 'S'; }
      else { const y = G - 4; for (let x = x0; x < x0 + w; x++) g[y][x] = r() < .25 ? '?' : 'B'; if (r() < .6) g[y - 2][x0 + 1] = 'o'; }
    }
  }
  // 3 · enemies moved, swapped, added or removed; coins moved
  function creatures(g, r) {
    const G = groundRow(g), end = poleCol(g) - 6, moved = [];
    for (let y = 0; y < g.length; y++) for (let x = 0; x < g[y].length; x++) {
      const c = g[y][x];
      if (c !== 'E' && c !== 'K' && c !== 'o') continue;
      g[y][x] = '.';
      if ((c === 'E' || c === 'K') && r() < .12) continue;                       // removed
      moved.push({c: c === 'o' ? 'o' : r() < .3 ? (c === 'E' ? 'K' : 'E') : c, x, y});
      if (c !== 'o' && r() < .2) moved.push({c, x: x + randInt(r, 3, 6), y});    // a second one nearby
    }
    for (const m of moved) {
      for (let t = 0; t < 6; t++) {
        const x = m.x + randInt(r, -3, 3);
        if (x < 6 || x >= end) continue;
        if (m.c === 'o') { if (at(g, x, m.y) === '.') { g[m.y][x] = 'o'; break; } continue; }
        // enemies stand on something solid
        let y = -1; for (let yy = 2; yy < g.length; yy++) if (at(g, x, yy) === '.' && SOLID.has(at(g, x, yy + 1))) { y = yy; if (yy >= m.y - 1) break; }
        if (y > 0 && at(g, x, y) === '.') { g[y][x] = m.c; break; }
      }
    }
  }
  const MUTATORS = [(L, r) => gaps(L.g, r), (L, r) => features(L.g, r), (L, r) => creatures(L.g, r)];

  // A temporary level slot: variations are played through an extra entry in STAGES.
  const SLOT = P.STAGES.length;
  function slot(rows, base = 0) {
    P.STAGES[SLOT] = {...P.STAGES[base], name: 'Variation', rows};
    return SLOT;
  }
  function beatable(base) {
    return L => {
      const rows = back(L.g), g = new P.Game({level: slot(rows, base), lives: 1});
      g.enemies = []; g.spawns = [];
      let best = 0, stuck = 0, held = 0;
      for (let f = 0; f < 60 * 120; f++) {
        const p = g.player;
        if (g.status === 'cleared' || p.won) return true;
        if (p.dead || g.status !== 'playing') return false;
        const fx = Math.floor(p.x + P.W + .8), fy = Math.floor(p.y + P.H + .1);
        const wall = g.solid(fx, Math.floor(p.y + P.H - .2)) || g.solid(fx, Math.floor(p.y));
        let floor = false; for (let y = fy; y < g.h; y++) if (g.solid(fx, y) || g.solid(fx + 1, y)) floor = true;
        // hold jump for a high jump, but let go briefly on the ground so the next one starts
        let jump = wall || !floor || stuck > 20 || (held > 0 && !p.onGround);
        if (jump && p.onGround && held > 3) jump = false;
        held = jump ? held + 1 : 0;
        g.step({right: true, run: true, jump});
        g.events.length = 0;
        if (g.player.x > best + .05) { best = g.player.x; stuck = 0; } else if (++stuck > 400) return false;
      }
      return false;
    };
  }
  function make(base, seed) {
    const v = Variants.make(() => ({g: grid(P.STAGES[base].rows)}), MUTATORS, {seed, check: beatable(base)});
    return v.level ? back(v.level.g) : null;
  }
  const api = {make, slot, beatable, MUTATORS};
  if (node) module.exports = api;
  else root.CoinVariants = api;
})(this);
