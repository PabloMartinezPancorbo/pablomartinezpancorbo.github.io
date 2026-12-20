// Battle effects for Rune Arena (and any canvas game that wants them): element projectiles, impacts,
// heals, drains, focus, smoke, screen flash and shake. Pixel-square particles to match the sprites.
//   const fx = ArenaFX.create();
//   await fx.cast('flame', from, to);   // a projectile flies; resolves when it lands
//   fx.impact('flame', at, strong);     // the burst where it lands
//   fx.draw(g, dt) every frame (after the fighters); fx.offset() gives the shake for this frame
(function (root) {
  const COL = {
    flame: ['#fff1a0', '#ffd34d', '#ffb36b', '#e8743b', '#b4472a'],
    frost: ['#ffffff', '#eaf8ff', '#bfe8fb', '#7cc6e8', '#4a8fb8'],
    storm: ['#ffffff', '#fff8d8', '#fff1a0', '#f2c94a', '#8b6ee8'],
    tide: ['#ffffff', '#d6f0ff', '#8cc8ff', '#3f8fd8', '#255f9e'],
    stone: ['#e4d6bc', '#d0bc9c', '#a08a6e', '#6f5d46', '#4a3d2e'],
    leaf: ['#e8f5c8', '#a6dc7a', '#5fae4e', '#3b7a33', '#f07aa8'],
    plain: ['#ffffff', '#fbf6e6', '#e8e0c8', '#cfc6b0', '#9a9080'],
    heal: ['#ffffff', '#d8ffe0', '#8cf0a0', '#4fc46a'],
    gold: ['#ffffff', '#fff1a0', '#ffd34d', '#e8a83b'],
  };
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];

  function create() {
    let parts = [], shots = [], bolts = [], rings = [], flash = 0, flashCol = '#ffffff', shake = 0;
    const add = p => parts.push({vx: 0, vy: 0, grav: 0, drag: 1, rot: 0, vr: 0, shape: 'sq', size: 8, age: 0, life: 600, fade: true, ...p});

    // ---- impacts: what each element looks like when it lands ----
    function impact(kind, at, strong = false) {
      const [x, y] = at, c = COL[kind] || COL.plain, k = strong ? 1.6 : 1;
      if (strong) { shake = Math.max(shake, 14); flash = 0.35; flashCol = c[0]; }
      rings.push({x, y, r: 10, grow: 0.45 * k, w: 10, col: c[2], age: 0, life: 380});
      if (kind === 'flame') {
        for (let i = 0; i < 28 * k; i++) add({x: x + rnd(-20, 20), y: y + rnd(-10, 20), vx: rnd(-0.25, 0.25), vy: rnd(-0.55, -0.15), col: pick(c), size: rnd(6, 14), life: rnd(400, 800), drag: 0.995});
        for (let i = 0; i < 10 * k; i++) { const a = rnd(0, 6.28); add({x, y, vx: Math.cos(a) * 0.6, vy: Math.sin(a) * 0.6, col: c[1], size: 10, life: 260}); }
      } else if (kind === 'frost') {
        for (let i = 0; i < 16 * k; i++) { const a = i / 16 * 6.28; add({x, y, vx: Math.cos(a) * rnd(0.35, 0.7), vy: Math.sin(a) * rnd(0.35, 0.7), col: pick(c.slice(0, 4)), shape: 'shard', size: rnd(10, 18), rot: a, life: 520, drag: 0.985}); }
        for (let i = 0; i < 18 * k; i++) add({x: x + rnd(-60, 60), y: y + rnd(-70, 10), vx: rnd(-0.05, 0.05), vy: rnd(0.03, 0.12), col: '#ffffff', size: rnd(4, 7), life: rnd(700, 1100)});
      } else if (kind === 'storm') {
        bolts.push({x, y, age: 0, life: 260, w: strong ? 12 : 8});
        flash = Math.max(flash, 0.45); flashCol = '#fff8d8'; shake = Math.max(shake, 8);
        for (let i = 0; i < 22 * k; i++) { const a = rnd(0, 6.28), s = rnd(0.3, 0.9); add({x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, col: pick(c), shape: 'spark', size: rnd(8, 16), rot: a, life: rnd(200, 420), drag: 0.97}); }
      } else if (kind === 'tide') {
        for (let i = 0; i < 26 * k; i++) add({x: x + rnd(-15, 15), y, vx: rnd(-0.45, 0.45), vy: rnd(-0.75, -0.25), grav: 0.0022, col: pick(c), size: rnd(6, 12), life: rnd(600, 900)});
        rings.push({x, y: y + 30, r: 20, grow: 0.3, w: 6, col: c[1], age: 0, life: 520, flat: true});
      } else if (kind === 'stone') {
        for (let i = 0; i < 18 * k; i++) add({x: x + rnd(-25, 25), y: y + rnd(-10, 10), vx: rnd(-0.45, 0.45), vy: rnd(-0.6, -0.1), grav: 0.0026, col: pick(c.slice(1)), size: rnd(8, 18), vr: rnd(-0.02, 0.02), life: rnd(600, 900)});
        for (let i = 0; i < 14; i++) add({x: x + rnd(-40, 40), y: y + rnd(10, 40), vx: rnd(-0.12, 0.12), vy: rnd(-0.08, 0), col: 'rgba(208,188,156,.7)', size: rnd(16, 28), life: rnd(500, 900)});
        shake = Math.max(shake, strong ? 16 : 9);
      } else if (kind === 'leaf') {
        for (let i = 0; i < 22 * k; i++) { const a = rnd(0, 6.28); add({x, y, vx: Math.cos(a) * rnd(0.2, 0.6), vy: Math.sin(a) * rnd(0.2, 0.6) - 0.1, grav: 0.0006, col: pick(c.slice(1, 4)), shape: 'leaf', size: rnd(10, 16), rot: a, vr: rnd(-0.015, 0.015), life: rnd(700, 1100), drag: 0.99}); }
        for (let i = 0; i < 5; i++) add({x: x + rnd(-30, 30), y: y + rnd(-30, 20), col: c[4], size: 8, life: 600, vy: -0.05});
      } else {
        for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; add({x, y, vx: Math.cos(a) * 0.9, vy: Math.sin(a) * 0.9, col: '#ffffff', shape: 'spark', size: 18, rot: a, life: 220, drag: 0.94}); }
        shake = Math.max(shake, 6);
      }
    }

    // ---- projectiles: resolve when they arrive ----
    function cast(kind, from, to, ms = 300) {
      return new Promise(resolve => {
        if (kind === 'storm') { setTimeout(resolve, 80); return; }                 // lightning comes straight down
        if (kind === 'stone') {                                                    // a boulder drops onto the target
          shots.push({kind, x0: to[0] + 30, y0: to[1] - 360, x1: to[0], y1: to[1], arc: 0, age: 0, life: ms, resolve});
          return;
        }
        if (kind === 'plain') { setTimeout(resolve, 60); return; }
        shots.push({kind, x0: from[0], y0: from[1], x1: to[0], y1: to[1], arc: kind === 'tide' ? 90 : kind === 'leaf' ? 40 : 20, age: 0, life: ms, resolve});
      });
    }
    function heal(at) {
      const [x, y] = at;
      rings.push({x, y: y + 40, r: 30, grow: 0.08, w: 6, col: '#8cf0a0', age: 0, life: 700, flat: true});
      for (let i = 0; i < 24; i++) add({x: x + rnd(-45, 45), y: y + rnd(-10, 50), vy: rnd(-0.18, -0.08), col: pick(COL.heal), shape: i % 3 ? 'sq' : 'plus', size: rnd(6, 14), life: rnd(700, 1100)});
    }
    function drain(from, to) {
      for (let i = 0; i < 10; i++) shots.push({kind: 'orb', x0: from[0] + rnd(-20, 20), y0: from[1] + rnd(-20, 20), x1: to[0], y1: to[1], arc: rnd(-60, 60), age: -i * 40, life: 420, resolve: null});
    }
    function focus(at) {
      const [x, y] = at;
      for (let i = 0; i < 3; i++) rings.push({x, y, r: 110 - i * 20, grow: -0.12, w: 5, col: COL.gold[2], age: -i * 120, life: 600});
      for (let i = 0; i < 16; i++) { const a = rnd(0, 6.28); add({x: x + Math.cos(a) * 90, y: y + Math.sin(a) * 90, vx: -Math.cos(a) * 0.15, vy: -Math.sin(a) * 0.15, col: pick(COL.gold), shape: 'spark', size: 10, rot: a, life: 600}); }
    }
    function puff(at) {
      const [x, y] = at;
      for (let i = 0; i < 18; i++) add({x: x + rnd(-40, 40), y: y + rnd(-50, 30), vx: rnd(-0.1, 0.1), vy: rnd(-0.1, -0.02), col: pick(['rgba(255,255,255,.85)', 'rgba(220,214,200,.85)']), size: rnd(18, 30), life: rnd(400, 700)});
    }
    function ko(at) { flash = Math.max(flash, 0.3); flashCol = '#ffffff'; puff(at); }

    // ---- drawing ----
    function shapeAt(g, p, a) {
      const s = p.size * (p.fade ? 0.4 + 0.6 * (1 - p.age / p.life) : 1);
      g.globalAlpha = a; g.fillStyle = p.col;
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
      if (p.shape === 'shard') { g.beginPath(); g.moveTo(s, 0); g.lineTo(0, s * 0.3); g.lineTo(-s * 0.6, 0); g.lineTo(0, -s * 0.3); g.fill(); }
      else if (p.shape === 'spark') g.fillRect(-s * 0.7, -s * 0.12, s * 1.4, s * 0.24);
      else if (p.shape === 'leaf') { g.beginPath(); g.ellipse(0, 0, s * 0.6, s * 0.28, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-s * 0.5, -1, s, 2); }
      else if (p.shape === 'plus') { g.fillRect(-s / 2, -s / 6, s, s / 3); g.fillRect(-s / 6, -s / 2, s / 3, s); }
      else g.fillRect(-s / 2, -s / 2, s, s);
      g.restore();
    }
    function drawShot(g, s, u) {
      const x = s.x0 + (s.x1 - s.x0) * u, y = s.y0 + (s.y1 - s.y0) * u - Math.sin(u * Math.PI) * s.arc, c = COL[s.kind] || COL.heal;
      if (s.kind === 'orb') { g.globalAlpha = 1; g.fillStyle = '#8cf0a0'; g.fillRect(x - 6, y - 6, 12, 12); g.fillStyle = '#ffffff'; g.fillRect(x - 2, y - 2, 4, 4); return; }
      // a trail of particles behind every projectile
      add({x, y, vx: rnd(-0.05, 0.05), vy: rnd(-0.05, 0.05), col: pick(c), size: rnd(6, 12), life: 260, shape: s.kind === 'leaf' ? 'leaf' : s.kind === 'frost' ? 'shard' : 'sq', rot: rnd(0, 6.28)});
      g.globalAlpha = 1;
      if (s.kind === 'flame') { g.fillStyle = c[3]; g.fillRect(x - 16, y - 16, 32, 32); g.fillStyle = c[1]; g.fillRect(x - 11, y - 11, 22, 22); g.fillStyle = c[0]; g.fillRect(x - 5, y - 5, 10, 10); }
      else if (s.kind === 'frost') { const a = Math.atan2(s.y1 - s.y0, s.x1 - s.x0); shapeAt(g, {x, y, rot: a, size: 44, col: c[2], fade: false, age: 0, life: 1}, 1); shapeAt(g, {x, y, rot: a, size: 26, col: c[0], fade: false, age: 0, life: 1}, 1); }
      else if (s.kind === 'tide') { g.fillStyle = c[3]; g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); g.fillStyle = c[1]; g.fillRect(x - 8, y - 10, 8, 6); }
      else if (s.kind === 'stone') { g.fillStyle = '#1c1424'; g.fillRect(x - 24, y - 22, 48, 44); g.fillStyle = c[2]; g.fillRect(x - 21, y - 19, 42, 38); g.fillStyle = c[0]; g.fillRect(x - 15, y - 15, 12, 8); g.fillStyle = c[3]; g.fillRect(x + 4, y + 6, 12, 8); }
      else if (s.kind === 'leaf') { for (let i = 0; i < 4; i++) shapeAt(g, {x: x + Math.cos(u * 20 + i * 1.6) * 16, y: y + Math.sin(u * 20 + i * 1.6) * 16, rot: u * 20 + i, size: 18, col: c[1 + (i % 3)], fade: false, age: 0, life: 1}, 1); }
    }
    function drawBolt(g, b) {
      // a jagged bolt from the top of the screen, redrawn every frame so it crackles
      const pts = [[b.x + rnd(-40, 40), -10]];
      for (let i = 1; i <= 8; i++) pts.push([b.x + rnd(-28, 28) * (1 - i / 9), -10 + (b.y + 10) * i / 8]);
      g.globalAlpha = 1 - b.age / b.life;
      for (const [w, col] of [[b.w + 10, 'rgba(139,110,232,.6)'], [b.w, '#fff1a0'], [b.w / 3, '#ffffff']]) {
        g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(...pts[0]); for (const p of pts) g.lineTo(...p); g.stroke();
      }
    }
    function draw(g, dt) {
      dt = Math.min(dt, 50);
      for (const s of shots) {
        s.age += dt; if (s.age < 0) continue;
        const u = Math.min(1, s.age / s.life);
        drawShot(g, s, u);
        if (u >= 1 && !s.done) { s.done = true; if (s.resolve) s.resolve(); }
      }
      shots = shots.filter(s => !s.done);
      for (const r of rings) {
        r.age += dt; if (r.age < 0) continue;
        const rad = Math.max(1, r.r + r.grow * r.age);
        g.globalAlpha = Math.max(0, 1 - r.age / r.life); g.strokeStyle = r.col; g.lineWidth = r.w;
        g.beginPath(); if (r.flat) g.ellipse(r.x, r.y, rad * 1.6, rad * 0.4, 0, 0, 7); else g.arc(r.x, r.y, rad, 0, 7); g.stroke();
      }
      rings = rings.filter(r => r.age < r.life);
      for (const b of bolts) { b.age += dt; drawBolt(g, b); }
      bolts = bolts.filter(b => b.age < b.life);
      for (const p of parts) {
        p.age += dt; p.vy += p.grav * dt; p.vx *= p.drag; p.vy *= p.drag;
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        shapeAt(g, p, Math.max(0, 1 - p.age / p.life));
      }
      parts = parts.filter(p => p.age < p.life);
      if (flash > 0) { g.globalAlpha = flash; g.fillStyle = flashCol; g.fillRect(-50, -50, 2000, 2000); flash = Math.max(0, flash - dt / 400); }
      g.globalAlpha = 1;
      shake = Math.max(0, shake - dt / 25);
    }
    const offset = () => (shake > 0 ? [rnd(-shake, shake), rnd(-shake, shake)] : [0, 0]);
    const clear = () => { parts = []; shots.forEach(s => s.resolve && s.resolve()); shots = []; bolts = []; rings = []; flash = 0; shake = 0; };
    return {cast, impact, heal, drain, focus, puff, ko, draw, offset, clear, busy: () => shots.length > 0};
  }
  const api = {create, COLOURS: COL};
  if (typeof module !== 'undefined') module.exports = api; else root.ArenaFX = api;
})(typeof self !== 'undefined' ? self : this);
