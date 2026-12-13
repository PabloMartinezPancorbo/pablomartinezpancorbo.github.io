'use strict';

// Scenery for the five stages of Lead for All: a banded sky with dithered edges,
// parallax layers, tiles, props and weather, all generated as pixel art at start-up.
(function (root) {
  const VW = 160, VH = 144;
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  // px(c, x, y, colour, w, h) or px(c, x, y, w, h, colour)
  const px = (c, x, y, a, b = 1, d = 1) => { if (typeof a === 'number') { c.fillStyle = d; c.fillRect(x, y, a, b); } else { c.fillStyle = a; c.fillRect(x, y, b, d); } };

  // sky in flat bands, with a two-row checker dither between bands, like a handheld palette
  function sky(c, bands, top = 10, band = 14) {
    bands.forEach((col, i) => px(c, 0, top + i * band - (i ? 0 : top), VW, i ? band : band + top, col));
    px(c, 0, top + bands.length * band, VW, VH, bands[bands.length - 1]);
    for (let i = 1; i < bands.length; i++) for (let x = 0; x < VW; x++) for (let k = 0; k < 2; k++) if ((x + k) % 2 === 0) px(c, x, top + i * band - 2 + k, bands[i]);
  }
  function disc(c, cx, cy, r, col, gaps = false) {
    for (let dy = -r; dy <= r; dy++) { if (gaps && (dy + r) % 4 === 3 && dy > 0) continue; const w = Math.floor(Math.sqrt(r * r - dy * dy)); px(c, cx - w, cy + dy, col, w * 2 + 1, 1); }
  }
  // a repeating ridge line: f(x) gives height above the strip bottom
  function ridge(w, h, f, fill, edge) {
    const cv = canvas(w, h), c = cv.getContext('2d');
    for (let x = 0; x < w; x++) { const y = h - Math.round(f(x)); px(c, x, y, fill, 1, h - y); if (edge) px(c, x, y, edge); }
    return cv;
  }
  function stars(c, n, seed, ymax) { const r = rng(seed); for (let i = 0; i < n; i++) px(c, Math.floor(r() * VW), 10 + Math.floor(r() * ymax), r() < .3 ? '#f8f8f0' : '#a8b0e0'); }

  // ---- tiles: 8 × 8, built from a few colours per theme
  function tile(draw) { const cv = canvas(8, 8); draw(cv.getContext('2d')); return cv; }
  function speckle(c, base, dots, seed, y0 = 0) { px(c, 0, y0, base, 8, 8 - y0); const r = rng(seed); for (const [col, n] of dots) for (let i = 0; i < n; i++) px(c, Math.floor(r() * 8), y0 + Math.floor(r() * (8 - y0)), col); }
  function bricks(c, mortar, face, hi, rowH = 4, offset = 4) {
    px(c, 0, 0, face, 8, 8);
    for (let y = 0; y < 8; y += rowH) { px(c, 0, y, mortar, 8, 1); px(c, (y / rowH) % 2 ? offset : 0, y, mortar, 1, rowH); px(c, ((y / rowH) % 2 ? offset : 0) + 1, y + 1, hi, 2, 1); }
  }
  function commonTiles(t, P) {
    t.crate = tile(c => { px(c, 0, 0, '#181820', 8, 8); px(c, 1, 1, P.crate, 6, 6); px(c, 1, 1, P.crateHi, 6, 1); px(c, 1, 1, P.crateHi, 1, 6);
      for (let i = 1; i < 7; i++) { px(c, i, i, '#181820'); px(c, 7 - i, i, P.crateDk); } });
    t.crateHit = tile(c => { c.drawImage(t.crate, 0, 0); px(c, 2, 3, '#181820', 2, 1); px(c, 4, 4, '#181820', 1, 2); px(c, 5, 2, '#181820'); });
    t.metal = tile(c => { px(c, 0, 0, '#181820', 8, 8); px(c, 1, 1, P.metal, 6, 6); px(c, 1, 1, P.metalHi, 6, 1); px(c, 1, 6, P.metalDk, 6, 1); px(c, 6, 1, P.metalDk, 1, 6); px(c, 2, 2, P.metalDk); px(c, 5, 5, P.metalHi); });
    return t;
  }

  const THEMES = {
    // 1 · the desert at dusk, the ruins of a city on the horizon
    desert: () => {
      const back = canvas(VW, VH), c = back.getContext('2d');
      sky(c, ['#283070', '#38459a', '#5868c0', '#a65e9c', '#e0787a', '#f09868', '#f8c878']);
      disc(c, 116, 74, 12, '#f8e8a0', true); disc(c, 116, 74, 8, '#fff4c8', true);
      stars(c, 18, 3, 26);
      const mesas = ridge(256, 70, x => { const k = x % 128; return k < 30 ? 44 + (k < 4 ? k * 3 : 0) : k < 70 ? 20 + Math.sin(k / 5) * 2 : k < 90 ? 52 : 14; }, '#9a5a82', '#c07898');
      const city = (() => {
        const cv = canvas(256, 60), q = cv.getContext('2d'), r = rng(7); let x = 0;
        while (x < 256) {
          const bw = 9 + Math.floor(r() * 14), bh = 14 + Math.floor(r() * 32);
          px(q, x, 60 - bh, '#6a4880', bw, bh); px(q, x, 60 - bh, '#8a62a0', 1, bh);
          q.clearRect(x + Math.floor(r() * bw), 60 - bh, 3, 2 + Math.floor(r() * 5));
          for (let wy = 60 - bh + 4; wy < 56; wy += 5) for (let wx = x + 2; wx < x + bw - 2; wx += 3) if (r() < .45) px(q, wx, wy, r() < .1 ? '#f8b860' : '#4a3060', 1, 2);
          x += bw + Math.floor(r() * 5);
        }
        // a fallen giant robot head
        disc(q, 200, 56, 12, '#58386e'); px(q, 192, 50, '#f86848', 12, 2); px(q, 196, 42, '#58386e', 2, 6);
        return cv;
      })();
      const dunes = ridge(256, 46, x => 22 + Math.sin(x / 256 * Math.PI * 4) * 7 + Math.sin(x / 256 * Math.PI * 10) * 3, '#d89850', '#f0c070');
      const P = {top: '#f8d890', top2: '#e8b868', body: '#d89850', body2: '#c07838', deep: '#a86030', wall: '#c88850', wallHi: '#e8a868', mortar: '#7a4420',
        plank: '#9a5a28', plankHi: '#d89850', crate: '#b87838', crateHi: '#e8a858', crateDk: '#7a4420', metal: '#a0a8b8', metalHi: '#e0e8f0', metalDk: '#606878',
        barrier: '#e0c070', barrierDk: '#a88838'};
      return {back, layers: [{img: mesas, speed: .12, y: 62}, {img: city, speed: .25, y: 70}, {img: dunes, speed: .5, y: 92}],
        tiles: tiles(P, 'sand'), particle: 'sand', pit: 'void', tint: '#f8c878', P};
    },
    // 2 · a neon city at night, in the rain
    city: () => {
      const back = canvas(VW, VH), c = back.getContext('2d');
      sky(c, ['#080820', '#0e1030', '#141840', '#1c2050', '#28205a', '#3a2468']);
      stars(c, 40, 5, 50);
      disc(c, 36, 34, 10, '#e8e0f8'); disc(c, 39, 31, 8, '#c8c0e0'); disc(c, 33, 37, 2, '#a8a0c8');
      const far = (() => {
        const cv = canvas(256, 100), q = cv.getContext('2d'), r = rng(11); let x = 0;
        while (x < 256) {
          const bw = 12 + Math.floor(r() * 16), bh = 40 + Math.floor(r() * 56);
          px(q, x, 100 - bh, '#1a1c48', bw, bh);
          for (let wy = 100 - bh + 3; wy < 98; wy += 4) for (let wx = x + 2; wx < x + bw - 1; wx += 3) if (r() < .35) px(q, wx, wy, r() < .5 ? '#f8d860' : r() < .5 ? '#78e0f8' : '#3a3c78', 1, 2);
          if (r() < .5) { px(q, x + bw / 2 | 0, 100 - bh - 6, '#1a1c48', 1, 6); px(q, x + bw / 2 | 0, 100 - bh - 7, '#f84848'); }
          x += bw + 2 + Math.floor(r() * 4);
        }
        return cv;
      })();
      const near = (() => {
        const cv = canvas(256, 80), q = cv.getContext('2d'), r = rng(23); let x = 0;
        const neon = ['#f050a0', '#40e0f0', '#f8d830', '#90f060'];
        while (x < 256) {
          const bw = 20 + Math.floor(r() * 20), bh = 34 + Math.floor(r() * 40);
          px(q, x, 80 - bh, '#262a5c', bw, bh); px(q, x, 80 - bh, '#363c78', bw, 2);
          for (let wy = 80 - bh + 6; wy < 78; wy += 6) for (let wx = x + 3; wx < x + bw - 3; wx += 5) if (r() < .5) px(q, wx, wy, '#11122c', 3, 3);
          const col = neon[Math.floor(r() * neon.length)], sx = x + 3 + Math.floor(r() * (bw - 12)), sy = 80 - bh + 6 + Math.floor(r() * 12);
          px(q, sx - 1, sy - 1, '#11122c', 10, 14); for (let k = 0; k < 3; k++) px(q, sx + (k % 2) * 2, sy + k * 4, col, 6, 2);
          px(q, sx + 1, sy + 1, '#f8f8f0', 1, 1);
          x += bw + 1;
        }
        return cv;
      })();
      const P = {top: '#9098b8', top2: '#40e0f0', body: '#2c2e48', body2: '#383a58', deep: '#1c1e34', wall: '#4a4e78', wallHi: '#6a70a0', mortar: '#2a2c4c',
        plank: '#5a5e88', plankHi: '#f050a0', crate: '#6a5040', crateHi: '#a07858', crateDk: '#3a2820', metal: '#7080a8', metalHi: '#b8c8e8', metalDk: '#384068',
        barrier: '#f8f8f0', barrierDk: '#e83c3c'};
      return {back, layers: [{img: far, speed: .15, y: 36}, {img: near, speed: .4, y: 60}], tiles: tiles(P, 'street'), particle: 'rain', pit: 'void', tint: '#40e0f0', P};
    },
    // 3 · the tundra under the northern lights
    tundra: () => {
      const back = canvas(VW, VH), c = back.getContext('2d');
      sky(c, ['#0a1030', '#10204a', '#183060', '#204878', '#3a6898', '#78a0c8']);
      stars(c, 45, 9, 60);
      for (let x = 0; x < VW; x++) for (let k = 0; k < 3; k++) {
        const y = 26 + Math.round(Math.sin(x / 19 + k) * 7 + Math.sin(x / 7) * 2) + k * 6;
        if ((x + k) % 2 === 0) px(c, x, y, k === 1 ? '#60f8b0' : '#30c890', 1, 4 + k * 2);
      }
      const peaks = ridge(256, 80, x => { const k = (x * 7) % 256; return 30 + Math.abs(((x % 64) - 32)) * -1.4 + 46 + Math.sin(k) * 2; }, '#5868a0', null);
      const pq = peaks.getContext('2d');
      for (let x = 0; x < 256; x++) { const top = 80 - Math.round(30 + Math.abs(((x % 64) - 32)) * -1.4 + 46); px(pq, x, top, '#e8f0ff', 1, 8 + Math.round(Math.sin(x / 3) * 2)); if (x % 64 < 32) px(pq, x, top + 2, '#b8c8f0', 1, 5); }
      const pines = (() => {
        const cv = canvas(256, 50), q = cv.getContext('2d'), r = rng(31);
        px(q, 0, 40, '#20385a', 256, 10);
        for (let x = 0; x < 256; x += 5 + Math.floor(r() * 5)) {
          const h = 16 + Math.floor(r() * 24);
          for (let y = 0; y < h; y++) { const w = Math.floor((y / h) * 6) + 1 - (y % 4 === 3 ? 1 : 0); px(q, x - w, 50 - h + y, '#20385a', w * 2 + 1, 1); }
          px(q, x - 1, 50 - h, '#e8f0ff', 3, 2); px(q, x - 3, 50 - h + 7, '#e8f0ff', 2, 1); px(q, x + 2, 50 - h + 12, '#e8f0ff', 2, 1);
        }
        return cv;
      })();
      const P = {top: '#f8f8ff', top2: '#c8d8f0', body: '#5870a8', body2: '#7890c8', deep: '#3a4c80', wall: '#98c8f0', wallHi: '#d8f0ff', mortar: '#5878b0',
        plank: '#7a6048', plankHi: '#e8f0ff', crate: '#8a6848', crateHi: '#b89068', crateDk: '#4a3420', metal: '#90a0c0', metalHi: '#e0e8f8', metalDk: '#506080',
        barrier: '#d8e8f8', barrierDk: '#8898c0'};
      return {back, layers: [{img: peaks, speed: .12, y: 50}, {img: pines, speed: .45, y: 82}], tiles: tiles(P, 'snow'), particle: 'snow', pit: 'void', tint: '#78a0c8', P};
    },
    // 4 · overgrown temple ruins in the jungle
    jungle: () => {
      const back = canvas(VW, VH), c = back.getContext('2d');
      sky(c, ['#183828', '#204830', '#2c6040', '#3e7a48', '#68985a', '#a8b870']);
      for (let i = 0; i < 4; i++) for (let y = 10; y < 110; y++) if ((y + i) % 3) px(c, 30 + i * 34 + Math.floor((y - 10) * .4), y, 'rgba(248,248,200,.07)', 6, 1);
      const temple = (() => {
        const cv = canvas(256, 90), q = cv.getContext('2d'), r = rng(41);
        for (let k = 0; k < 2; k++) {
          const x0 = 30 + k * 128;
          for (let s = 0; s < 6; s++) px(q, x0 + s * 5, 90 - (s + 1) * 12, '#2a5a40', 60 - s * 10, 12);
          px(q, x0 + 26, 14, '#1c4430', 8, 8); px(q, x0 + 28, 17, '#f8d860', 4, 2);
        }
        for (let x = 0; x < 256; x += 9 + Math.floor(r() * 9)) { const h = 40 + Math.floor(r() * 40); px(q, x, 90 - h, '#234c36', 3, h); disc(q, x + 1, 90 - h, 8 + Math.floor(r() * 5), '#234c36'); }
        return cv;
      })();
      const canopy = (() => {
        const cv = canvas(256, 70), q = cv.getContext('2d'), r = rng(43);
        for (let x = -10; x < 266; x += 10 + Math.floor(r() * 8)) { const h = 26 + Math.floor(r() * 30); px(q, x, 70 - h, '#163826', 4, h); disc(q, x + 2, 70 - h, 10 + Math.floor(r() * 4), '#1c4430'); disc(q, x - 2, 70 - h + 4, 6, '#265a3a'); }
        for (let x = 0; x < 256; x += 13) { const h = 10 + Math.floor(r() * 20); for (let y = 0; y < h; y++) px(q, x + Math.round(Math.sin(y / 3)), 70 - 50 + y, '#3a7a40'); }
        return cv;
      })();
      const P = {top: '#78c850', top2: '#4a9838', body: '#5a3a24', body2: '#704a2c', deep: '#3a2414', wall: '#7a8a78', wallHi: '#a0b098', mortar: '#4a5848',
        plank: '#a07838', plankHi: '#d8b060', crate: '#8a6438', crateHi: '#c09058', crateDk: '#4a3018', metal: '#8a9888', metalHi: '#c8d8c0', metalDk: '#4a5848',
        barrier: '#a0b098', barrierDk: '#5a6858'};
      return {back, layers: [{img: temple, speed: .15, y: 40}, {img: canopy, speed: .42, y: 58}], tiles: tiles(P, 'grass'), particle: 'firefly', pit: 'void', tint: '#a8b870', P};
    },
    // 5 · inside the machine foundry, over molten metal
    foundry: () => {
      const back = canvas(VW, VH), c = back.getContext('2d');
      sky(c, ['#12080c', '#1a0c10', '#241014', '#30141a', '#46181a', '#6a2418', '#9a3418']);
      const gears = (() => {
        const cv = canvas(256, 110), q = cv.getContext('2d');
        for (const [x, y, r] of [[40, 50, 30], [120, 80, 22], [200, 40, 34], [240, 96, 16]]) {
          disc(q, x, y, r, '#2a1418');
          for (let a = 0; a < 12; a++) { const ang = a / 12 * Math.PI * 2; px(q, Math.round(x + Math.cos(ang) * (r + 2)) - 3, Math.round(y + Math.sin(ang) * (r + 2)) - 3, '#2a1418', 6, 6); }
          disc(q, x, y, Math.round(r * .4), '#1a0c10'); disc(q, x, y, Math.round(r * .15), '#f86820');
        }
        for (let x = 0; x < 256; x += 32) px(q, x + 10, 0, '#23101a', 6, 110);
        return cv;
      })();
      const pipes = (() => {
        const cv = canvas(256, 80), q = cv.getContext('2d');
        px(q, 0, 10, '#3a1c1c', 256, 6); px(q, 0, 10, '#5a2a24', 256, 1); px(q, 0, 30, '#3a1c1c', 256, 4);
        for (let x = 0; x < 256; x += 40) {
          px(q, x, 16, '#3a1c1c', 6, 64); px(q, x, 16, '#5a2a24', 1, 64);
          px(q, x + 14, 40, '#2a1418', 18, 40); px(q, x + 17, 46, '#f86820', 12, 4); px(q, x + 19, 47, '#f8d830', 8, 2);
        }
        return cv;
      })();
      const P = {top: '#9a9aa8', top2: '#f8d830', body: '#3a3040', body2: '#4a4052', deep: '#241c2a', wall: '#5a5068', wallHi: '#8a80a0', mortar: '#2a2234',
        plank: '#6a6878', plankHi: '#f8d830', crate: '#6a5040', crateHi: '#a07858', crateDk: '#3a2820', metal: '#8088a0', metalHi: '#c8d0e0', metalDk: '#404860',
        barrier: '#f8d830', barrierDk: '#181820'};
      return {back, layers: [{img: gears, speed: .12, y: 20}, {img: pipes, speed: .4, y: 50}], tiles: tiles(P, 'grate'), particle: 'ember', pit: 'lava', tint: '#f86820', P};
    },
  };

  // tiles in the theme's colours, with a surface style: sand, street, snow, grass, grate
  function tiles(P, style) {
    const t = {};
    t.ground = tile(c => speckle(c, P.body, [[P.body2, 6], [P.deep, 3]], 5));
    t.ground2 = tile(c => { speckle(c, P.body, [[P.body2, 5], [P.deep, 4]], 9); if (style === 'sand') px(c, 0, 4, P.body2, 8, 1); if (style === 'grass') { px(c, 2, 3, P.deep, 3, 1); px(c, 4, 4, P.deep, 1, 2); } });
    t.deep = tile(c => speckle(c, P.deep, [[P.body, 3], ['#181820', 2]], 13));
    t.groundTop = tile(c => {
      speckle(c, P.body, [[P.body2, 5], [P.deep, 2]], 17, 0);
      if (style === 'sand') { px(c, 0, 0, P.top, 8, 2); px(c, 0, 2, P.top2, 8, 1); px(c, 1, 3, P.top2, 2, 1); px(c, 5, 3, P.top2, 1, 1); px(c, 3, 0, '#fff0c0', 2, 1); }
      if (style === 'street') { px(c, 0, 0, P.top, 8, 2); px(c, 0, 0, '#c8d0e8', 8, 1); px(c, 0, 2, '#181820', 8, 1); px(c, 0, 3, P.top2, 8, 1); px(c, 3, 5, '#46486a', 2, 2); }
      if (style === 'snow') { px(c, 0, 0, P.top, 8, 3); px(c, 0, 3, P.top2, 8, 1); px(c, 2, 4, P.top2, 1, 2); px(c, 6, 4, P.top2, 1, 3); px(c, 6, 7, '#e8f0ff', 1, 1); }
      if (style === 'grass') { px(c, 0, 1, P.top, 8, 2); px(c, 0, 3, P.top2, 8, 1); px(c, 1, 0, P.top, 1, 1); px(c, 4, 0, P.top, 1, 1); px(c, 6, 0, '#a8e070', 1, 1); px(c, 2, 4, P.top2, 1, 1); px(c, 5, 4, P.top2, 2, 1); }
      if (style === 'grate') { px(c, 0, 0, P.top, 8, 3); for (let x = 0; x < 8; x += 2) px(c, x, 1, '#5a5a68', 1, 1); px(c, 0, 3, '#181820', 8, 1); for (let x = 0; x < 8; x += 4) { px(c, x, 4, P.top2, 2, 1); px(c, x + 2, 4, '#181820', 2, 1); } }
    });
    t.wall = tile(c => bricks(c, P.mortar, P.wall, P.wallHi));
    t.wallTop = tile(c => { bricks(c, P.mortar, P.wall, P.wallHi); px(c, 0, 0, P.wallHi, 8, 1);
      if (style === 'snow') { px(c, 0, 0, P.top, 8, 2); px(c, 3, 2, P.top, 1, 2); }
      if (style === 'grass') { px(c, 0, 0, P.top, 8, 1); px(c, 1, 1, P.top2, 2, 2); px(c, 6, 1, P.top2, 1, 3); } });
    t.plank = tile(c => { px(c, 0, 0, '#181820', 8, 4); px(c, 0, 1, P.plank, 8, 2); px(c, 0, 1, P.plankHi, 8, 1); px(c, 1, 4, '#181820', 1, 3); px(c, 6, 4, '#181820', 1, 3); if (style === 'street' || style === 'grate') { px(c, 0, 3, P.plankHi, 3, 1); px(c, 5, 3, P.plankHi, 3, 1); } });
    t.barrier = tile(c => { px(c, 0, 0, '#181820', 8, 8); px(c, 1, 1, P.barrier, 6, 6);
      if (style === 'sand' || style === 'snow') { px(c, 1, 3, P.barrierDk, 6, 1); px(c, 3, 1, P.barrierDk, 1, 2); px(c, 5, 4, P.barrierDk, 1, 3); }
      else for (let i = 0; i < 6; i += 2) px(c, 1 + i, 1, P.barrierDk, 1, 6); });
    return commonTiles(t, P);
  }

  // ---- props
  function sprite(rows, colors) {
    const h = rows.length, w = Math.max(...rows.map(r => r.length)), cv = canvas(w, h), c = cv.getContext('2d');
    rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] !== '.' && colors[row[x]]) px(c, x, y, colors[row[x]]); });
    return cv;
  }
  const K = '#181820';
  const PROPS = {
    palm: () => sprite(['....gg..g.......', '..gGgGGGGg......', '.gG..GGgGGGg....', 'g...gG.uGG.Gg...', '...g..uu...g.g..', '.....uu.........', '.....uu.........', '.....tu.........', '......uu........', '......ut........', '......uu........', '......tu........'], {g: '#3c6020', G: '#88b030', u: '#7a4420', t: '#4a2810'}),
    rock: () => sprite(['...KKKK.....', '..KaaabK....', '.KaabbbbKK..', 'KabbbbbbbbK.', 'KbbbbbbcbbbK', 'KKKKKKKKKKKK'], {K, a: '#e8c890', b: '#c09050', c: '#8a5a30'}),
    wreck: () => sprite(['.....KKKK.......', '....KeeeeK......', '...KeKRRKeK.....', '...KeeeeeeK..K..', '.KKKKeeeKKK.KeK.', 'KeeeKKKKeeeKKeK.', 'KeKeeeeeeeKeeK..', 'KKKKKKKKKKKKKK..'], {K, e: '#606878', R: '#e83c3c'}),
    lamp: () => sprite(['..KKKKK.', '.KYYYYYK', '..KKKKK.', '....K...', '....e...', '....e...', '....e...', '....e...', '....e...', '....e...', '....e...', '....e...', '....e...', '...KeK..', '..KeeeK.'], {K, Y: '#f8f0a0', e: '#505878'}),
    sign: () => sprite(['KKKKKKKKK', 'KPPKCCKYK', 'KPPKCCKYK', 'KKKKKKKKK', '....e....', '....e....', '....e....', '....e....', '...KeK...'], {K, P: '#f050a0', C: '#40e0f0', Y: '#f8d830', e: '#505878'}),
    car: () => sprite(['....KKKKKKK.......', '...KbbKCCKbK......', '..KbbbKCCKbbK.....', 'KKbbbbbbbbbbbbKK..', 'KbbbbbbbbbbbbbbbK.', 'KbRRbbbbbbbbbYYbK.', 'KKKKKKKKKKKKKKKKK.', '.KeeK.......KeeK..', '..KK.........KK...'], {K, b: '#384078', C: '#78e0f8', R: '#e83c3c', Y: '#f8d830', e: '#808898'}),
    pine: () => sprite(['....W....', '...WgW...', '..WgggW..', '...ggg...', '..WgggW..', '.WgggggW.', '..ggggg..', '.WgggggW.', 'WgggggggW', '....u....', '....u....'], {W: '#f0f8ff', g: '#20506a', u: '#5a3a24'}),
    crystal: () => sprite(['...C....', '..CWC...', '..CWCC..', '.CCWCC.C', '.CCWCCCC', 'CCCWCCC.', 'KKKKKKKK'], {K: '#5870a8', C: '#78e0f8', W: '#e8f8ff'}),
    fern: () => sprite(['g.....g...', '.g..g..g..', '..gGg.g...', 'g..GgG..g.', '.ggGGGgg..', '...GGG....'], {g: '#3c8030', G: '#78c850'}),
    bush: () => sprite(['...GGGG.....', '.GGgGGGGG...', 'GGgGGRGgGG..', 'gGGGGGGGGg..', '.gggggggg...'], {G: '#58a840', g: '#2c6a30', R: '#e83c3c'}),
    statue: () => sprite(['..KKKKKK..', '.KssssssK.', 'KsKKssKKsK', 'KsGGssGGsK', 'KssssssssK', 'KsKssssKsK', 'KssKKKKssK', '.KssssssK.', '.KggggggK.', 'KKKKKKKKKK'], {K, s: '#8a9a88', G: '#78c850', g: '#58a840'}),
    gear: () => sprite(['...KK.KK...', '..KeeKeeK..', '.KeeeeeeeK.', 'KeeeKKKeeeK', '.KeeKOKeeK.', 'KeeeKKKeeeK', '.KeeeeeeeK.', '..KeeKeeK..', '...KK.KK...'], {K, e: '#606878', O: '#f86820'}),
    pipe: () => sprite(['KKKKKK', 'KeEeeK', 'KeEeeK', 'KeEeeK', 'KKKKKK', '.KeeK.', '.KeeK.', '.KeeK.', '.KeeK.', 'KKKKKK', 'KeOOeK', 'KKKKKK'], {K, e: '#606878', E: '#a0a8b8', O: '#f86820'}),
    chain: () => sprite(['.K.', 'KeK', '.K.', 'KeK', '.K.', 'KeK', '.K.', 'KeK', '.K.', 'KeK', '.K.', 'KeK', '.K.', 'KeK', 'KKK', 'KeK', 'KKK'], {K, e: '#808898'}),
  };
  const HANGING = new Set(['chain']);

  function build(name) {
    const th = THEMES[name]();
    th.props = {}; for (const k in PROPS) th.props[k] = PROPS[k]();
    th.hanging = HANGING;
    return th;
  }

  root.LeadThemes = {build, names: Object.keys(THEMES)};
})(this);
