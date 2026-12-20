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

  // ---- Bolder structures (the kinds of obstacle the held-out levels are built from, made
  // from scratch here: nothing is copied from levels 3–5) ----------------------------------
  // a stretch of ground on flat, empty ground between x and x + w − 1?
  // (nothing solid in the three rows above it; coins and enemies there are cleared away)
  function flatRun(g, G, x, w) {
    for (let xx = x - 1; xx <= x + w; xx++) {
      if (at(g, xx, G) !== '#') return false;
      for (let y = G - 3; y < G; y++) if (SOLID.has(at(g, xx, y))) return false;
    }
    for (let xx = x - 1; xx <= x + w; xx++) for (let y = G - 3; y < G; y++) g[y][xx] = '.';
    return true;
  }
  function spot(g, r, G, w, end) {
    for (let t = 0; t < 16; t++) { const x = randInt(r, 12, end - w); if (flatRun(g, G, x, w)) return x; }
    return -1;
  }
  // 4 · a pit crossed on floating stone platforms
  function islands(g, r) {
    const G = groundRow(g), end = poleCol(g) - 10, n = randInt(r, 1, 3);
    for (let i = 0; i < n; i++) {
      const w = randInt(r, 7, 14), x0 = spot(g, r, G, w, end);
      if (x0 < 0) continue;
      for (let x = x0; x < x0 + w; x++) for (let y = G; y < g.length; y++) g[y][x] = '.';
      // platforms across the pit: gaps of 2–3 tiles, heights 1–4 above the ground line
      let x = x0 + randInt(r, 1, 2);
      while (x < x0 + w - 2) {
        const pw = randInt(r, 2, 4), y = G - randInt(r, 1, 4);
        for (let k = 0; k < pw && x + k < x0 + w - 1; k++) g[y][x + k] = 'S';
        if (r() < .5) g[y - 2][x + 1] = 'o';
        x += pw + randInt(r, 2, 3);
      }
    }
  }
  // 5 · raised ground: a block of solid ground 1–3 tiles higher, maybe with an enemy on top
  function terraces(g, r) {
    const G = groundRow(g), end = poleCol(g) - 10, n = randInt(r, 1, 3);
    for (let i = 0; i < n; i++) {
      const w = randInt(r, 5, 12), x0 = spot(g, r, G, w, end), h = randInt(r, 1, 3);
      if (x0 < 0) continue;
      for (let x = x0; x < x0 + w; x++) for (let y = G - h; y < G; y++) g[y][x] = '#';
      if (r() < .4) g[G - h - 1][x0 + randInt(r, 1, w - 2)] = r() < .5 ? 'E' : 'K';
      if (r() < .5) for (let x = x0 + 1; x < x0 + w - 1; x += 2) g[G - h - 2][x] = 'o';
    }
  }
  // 6 · brick walls to jump over, sometimes with a floating brick row above the ground
  function walls(g, r) {
    const G = groundRow(g), end = poleCol(g) - 10, n = randInt(r, 1, 3);
    for (let i = 0; i < n; i++) {
      const x0 = spot(g, r, G, 2, end), h = randInt(r, 2, 3);
      if (x0 < 0) continue;
      for (let x = x0; x < x0 + 2; x++) for (let y = G - h; y < G; y++) g[y][x] = 'B';
    }
  }
  // enemies stand on the first free square above something solid
  function standAt(g, x, fromY = 2) {
    for (let y = fromY; y < g.length - 1; y++) if (at(g, x, y) === '.' && SOLID.has(at(g, x, y + 1))) return y;
    return -1;
  }
  // 7 · an ambush: enemies close to the start (they walk towards the player straight away)
  //     and extra ones along the course, on the ground, raised ground or platforms
  function ambush(g, r) {
    const end = poleCol(g) - 6, n = randInt(r, 2, 6);
    if (r() < .6) { const x = randInt(r, 6, 10), y = standAt(g, x); if (y > 0) g[y][x] = r() < .6 ? 'E' : 'K'; }
    for (let i = 0; i < n; i++) {
      const x = randInt(r, 12, end), y = standAt(g, x);
      if (y > 0) { g[y][x] = r() < .5 ? 'E' : 'K'; if (r() < .3 && at(g, x + 2, y) === '.' && SOLID.has(at(g, x + 2, y + 1))) g[y][x + 2] = 'E'; }
    }
  }
  // 8 · a low chamber: a ceiling three squares above the ground with enemies inside, so
  //     the jump has to be timed (there is room to hop over or stomp an enemy, not to jump high)
  function chambers(g, r) {
    const G = groundRow(g), end = poleCol(g) - 10, n = randInt(r, 1, 2);
    for (let i = 0; i < n; i++) {
      const w = randInt(r, 8, 14), x0 = spot(g, r, G, w, end);
      if (x0 < 0) continue;
      // headroom of three squares, or two (just enough to hop over an enemy), sometimes
      // entered under a column hanging down from above
      const roof = r() < .5 ? 'B' : 'S', top = G - (r() < .4 ? 3 : 4);
      for (let x = x0; x < x0 + w; x++) { g[top][x] = roof; if (at(g, x, top - 1) === '.' && r() < .3) g[top - 1][x] = 'o'; }
      if (r() < .5) for (let y = top - 3; y < top; y++) { g[y][x0] = 'S'; g[y][x0 + 1] = 'S'; }
      const k = randInt(r, 1, 2);
      for (let j = 0; j < k; j++) g[G - 1][x0 + randInt(r, 2, w - 2)] = r() < .6 ? 'K' : 'E';
    }
  }
  // 9 · a stone walkway one square high laid across a pit (step up, cross, step down)
  function bridges(g, r) {
    const G = groundRow(g), end = poleCol(g) - 10, n = randInt(r, 1, 2);
    for (let i = 0; i < n; i++) {
      const w = randInt(r, 6, 11), x0 = spot(g, r, G, w, end);
      if (x0 < 0) continue;
      for (let x = x0 + 2; x < x0 + w - 2; x++) for (let y = G; y < g.length; y++) g[y][x] = '.';
      for (let x = x0; x < x0 + w; x++) g[G - 1][x] = 'S';
      if (r() < .3) g[G - 2][x0 + randInt(r, 1, w - 2)] = 'E';
    }
  }
  // 10 · platform hops that need a full-speed jump steered all the way: gaps of 3–5
  //      squares, platforms 0–2 squares higher or lower, short run-ups
  function hops(g, r) {
    const G = groundRow(g), end = poleCol(g) - 12, n = randInt(r, 1, 2);
    for (let i = 0; i < n; i++) {
      const w = randInt(r, 14, 22), x0 = spot(g, r, G, w, end);
      if (x0 < 0) continue;
      for (let x = x0; x < x0 + w; x++) for (let y = G; y < g.length; y++) g[y][x] = '.';
      let x = x0 + randInt(r, 3, 5), y = G - randInt(r, 0, 2);
      while (x < x0 + w - 4) {
        const pw = randInt(r, 2, 5);
        for (let k = 0; k < pw && x + k < x0 + w - 1; k++) g[y][x + k] = 'S';
        if (r() < .4) g[y - 2][x + 1] = 'o';
        x += pw + randInt(r, 3, 5);
        y = Math.max(G - 5, Math.min(G - 1, y + randInt(r, -2, 2)));
      }
    }
  }
  // 11 · a ceiling high overhead (five or six squares up) over a stretch, whatever is below
  function ceilings(g, r) {
    const G = groundRow(g), end = poleCol(g) - 8, n = randInt(r, 1, 3);
    for (let i = 0; i < n; i++) {
      const w = randInt(r, 6, 16), x0 = randInt(r, 12, end - w), y = G - randInt(r, 5, 6);
      for (let x = x0; x < x0 + w; x++) if (at(g, x, y) === '.' && at(g, x, y + 1) === '.') g[y][x] = r() < .5 ? 'S' : 'B';
    }
  }
  const BOLD_MUTATORS = [(L, r) => islands(L.g, r), (L, r) => terraces(L.g, r), (L, r) => walls(L.g, r),
    (L, r) => chambers(L.g, r), (L, r) => bridges(L.g, r), (L, r) => hops(L.g, r), (L, r) => ceilings(L.g, r),
    (L, r) => ambush(L.g, r)];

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
  // bold: also add floating-platform pits, raised ground, brick walls, low chambers with
  // enemies (two or three squares of headroom), stone walkways over pits, platform hops that
  // need a steered full-speed jump, high ceilings, and enemy ambushes (some right at the
  // start), and apply the
  // ordinary mutators one to three times, so variations range from small changes to new courses
  function make(base, seed, {bold = false} = {}) {
    let mutators = MUTATORS;
    if (bold) {
      const passes = 1 + (seed % 3), extra = [];
      for (let i = 0; i < passes; i++) extra.push(...MUTATORS);
      mutators = [...BOLD_MUTATORS, ...extra];
    }
    const v = Variants.make(() => ({g: grid(P.STAGES[base].rows)}), mutators, {seed, check: beatable(base)});
    return v.level ? back(v.level.g) : null;
  }
  const api = {make, slot, beatable, MUTATORS, BOLD_MUTATORS};
  if (node) module.exports = api;
  else root.CoinVariants = api;
})(this);
