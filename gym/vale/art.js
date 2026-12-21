// Ember Vale art, drawn in code at double density (32 px per tile, characters about 30 px tall) through the
// gym's pixel-art renderer (../ui/pix.js): shapes and gradients at 4×, reduced to crisp shaded pixel art.
// The world (the engine) works in 16 px tiles; everything here is in art pixels, two per world pixel.
(function (root) {
  const {make, hash, vnoise, bayer, hex, mix, blob, lin} = Pix;
  const A = 2, TS = 32, INK = '#1a1226';
  const cache = {};
  const memo = (key, fn) => cache[key] || (cache[key] = fn());

  // ---- palettes, after lush handheld fantasy art ----
  const PAL = {
    over: {grass: ['#2e6a30', '#4a9038', '#6cb444', '#8cc850', '#b4dc68', '#d4ec88'], dirt: ['#7a5432', '#a07444', '#c09458', '#d8b070', '#ecd090'], flower: ['#ffc830', '#ff9a2a', '#ff7ab0', '#ffffff', '#b07ae0']},
    coast: {grass:['#a18e64','#bba676','#d2bd88','#e4d0a0','#f0dcb2','#ffebc4'],dirt:['#9d7950','#b99262','#c8ac77','#dec592','#efe0b3'],flower:['#ffad91','#f4d492','#e1f5c0','#d9edff']},
    forest: {grass: ['#1e4e30', '#2e6a3a', '#3e8a44', '#58a84e', '#7cc45a', '#a0dc70'], dirt: ['#5a4430', '#7a5c3c', '#9a7a50', '#b89868', '#d0b484'], flower: ['#ffffff', '#c8a8ff', '#ffd860', '#ff8ac0', '#a8e0ff']},
    dun: {stone: ['#3a3050', '#4e4468', '#62587e', '#786c94', '#9286ac', '#b0a4c8'], moss: ['#3a6a3a', '#5a8a4a', '#7aa85a'], rune: '#4af0c8'},
    cave: {stone: ['#3a2a20', '#54402e', '#6e543a', '#8a6c4a', '#a8885e', '#c4a478'], moss: ['#4a6a3a', '#6a8a4a', '#8aa85a'], rune: '#ffb050'},
    arena: {stone: ['#6a5a48', '#8a7860', '#a89478', '#c4b090', '#d8c8a8', '#ece0c4'], moss: ['#6a8a4a', '#8aa85a', '#a8c070'], rune: '#ffd34d'},
  };
  const paletteOf = theme => PAL[theme] || PAL.over;
  const outdoor = theme => theme === 'over' || theme === 'forest' || theme === 'coast';

  // ---------------------------------------------------------------- sprites --------------------------------
  // the hero: messy auburn hair, a teal scarf, a red tunic and a blue cape
  function hero(face, step) {
    return memo(`hero${face}${step}`, () => make(30, 38, (g) => {
      const side = face === 'left' || face === 'right', up = face === 'up', s = step ? 1 : -1;
      if (face === 'left') { g.translate(30, 0); g.scale(-1, 1); }
      // cape behind
      if (!side) { g.fillStyle = lin(g, 0, 16, 0, 33, ['#4a6ad8', '#2a3a98']); g.beginPath(); g.moveTo(9, 17); g.lineTo(21, 17); g.lineTo(up ? 25 : 23, 32); g.lineTo(up ? 5 : 7, 32); g.fill(); }
      else { g.fillStyle = lin(g, 0, 16, 0, 33, ['#4a6ad8', '#2a3a98']); g.beginPath(); g.moveTo(13, 17); g.lineTo(7 - s, 31); g.lineTo(13, 31); g.lineTo(16, 18); g.fill(); }
      // legs and boots, striding
      const legs = side ? [[12 + s * 2, 0], [16 - s * 2, 0]] : [[11, step ? -1 : 0], [17, step ? 0 : -1]];
      for (const [lx, ly] of legs) { g.fillStyle = lin(g, 0, 26, 0, 32, ['#efe6cc', '#bcae8a']); g.fillRect(lx - 2, 26 + ly, 4.5, 5); g.fillStyle = lin(g, 0, 30, 0, 35, ['#9a6a3e', '#5a3a22']); g.fillRect(lx - 2.5, 30 + ly, 5.5, 4.5); }
      // tunic and belt
      g.fillStyle = lin(g, 0, 16, 0, 28, ['#ff8a5a', '#d8503c', '#a0322a']);
      g.beginPath(); if (side) { g.moveTo(10, 17); g.lineTo(19, 17); g.lineTo(20, 28); g.lineTo(9, 28); } else { g.moveTo(9, 17); g.lineTo(21, 17); g.lineTo(23, 28); g.lineTo(7, 28); } g.fill();
      g.fillStyle = '#5a3a22'; g.fillRect(side ? 9.5 : 8, 23, side ? 10.5 : 14, 2.2); g.fillStyle = '#ffd34d'; g.fillRect(side ? 16 : 13.5, 22.6, 3, 3);
      // arms
      g.fillStyle = '#f2c09a';
      if (side) { g.beginPath(); g.ellipse(15 - s * 2.5, 21, 2, 4, s * 0.4, 0, 7); g.fill(); }
      else { g.beginPath(); g.ellipse(7.5, 21 + (step ? 1 : 0), 2, 3.6, 0.2, 0, 7); g.ellipse(22.5, 21 + (step ? 0 : 1), 2, 3.6, -0.2, 0, 7); g.fill(); }
      // scarf
      g.fillStyle = lin(g, 0, 15, 0, 19, ['#7af0dc', '#2aa898']); g.beginPath(); g.ellipse(15, 17, side ? 5 : 6.5, 2.4, 0, 0, 7); g.fill();
      if (side) { g.beginPath(); g.moveTo(11, 17); g.quadraticCurveTo(6, 18 + s, 3, 16 + s * 2); g.lineTo(5, 19); g.quadraticCurveTo(8, 20, 11, 19); g.fill(); }
      // head
      blob(g, side ? 16 : 15, 10.5, 6.6, '#ffe2c4', '#f2c09a', '#c88c6a', 6.4);
      // hair: messy spikes
      g.fillStyle = lin(g, 0, 2, 0, 12, ['#d0844a', '#9a5228', '#6a3418']);
      g.beginPath();
      if (up) { g.ellipse(15, 9.5, 7.2, 7, 0, 0, 7); }
      else if (side) { g.moveTo(9, 10); g.lineTo(6, 4); g.lineTo(11, 5); g.lineTo(10, 1); g.lineTo(15, 3.5); g.lineTo(18, 0.5); g.lineTo(20, 4); g.lineTo(23, 5); g.lineTo(21, 9); g.lineTo(18, 7); g.lineTo(15, 9); g.lineTo(12, 13); }
      else { g.moveTo(8, 11); g.lineTo(6.5, 5); g.lineTo(10, 5.5); g.lineTo(10, 1.5); g.lineTo(14, 3.5); g.lineTo(16.5, 0.5); g.lineTo(18.5, 4); g.lineTo(22, 3); g.lineTo(22.5, 7); g.lineTo(23.5, 11); g.lineTo(20, 8); g.lineTo(17, 9.5); g.lineTo(14, 7.5); g.lineTo(11, 9.5); }
      g.fill();
      g.fillStyle = 'rgba(255,220,160,.55)'; g.fillRect(up ? 12 : 11, 3, 3, 1.4);
      if (!up) { // eyes with a glint
        g.fillStyle = '#2a1830';
        if (side) g.fillRect(19, 9.5, 1.8, 3); else { g.fillRect(11.6, 9.8, 1.8, 3); g.fillRect(16.6, 9.8, 1.8, 3); }
        g.fillStyle = '#ffffff'; if (side) g.fillRect(19.6, 9.8, 0.8, 0.9); else { g.fillRect(12, 10, 0.8, 0.9); g.fillRect(17, 10, 0.8, 0.9); }
        g.fillStyle = 'rgba(232,110,110,.45)'; if (!side) { g.fillRect(10, 13.2, 2, 1); g.fillRect(18, 13.2, 2, 1); }
      }
    }, {levels: 22}));
  }
  function slime(squash, hurt) {
    return memo(`slime${squash}${hurt}`, () => make(30, 26, (g) => {
      const w = squash ? 13 : 11, h = squash ? 8.5 : 10.5, cy = 24 - h;
      g.fillStyle = 'rgba(30,60,30,.0)';
      g.beginPath(); g.moveTo(15 - w, 24); g.bezierCurveTo(15 - w, cy - h * 0.2, 15 + w, cy - h * 0.2, 15 + w, 24); g.closePath();
      const gr = g.createRadialGradient(11, cy, 2, 15, 18, 15); gr.addColorStop(0, hurt ? '#ffffff' : '#d8ffb8'); gr.addColorStop(0.45, hurt ? '#ffe0e0' : '#6ad06a'); gr.addColorStop(1, hurt ? '#ff8a8a' : '#2a8a44');
      g.fillStyle = gr; g.fill();
      g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(10, cy + 2.5, 3, 1.8, -0.5, 0, 7); g.fill();
      g.fillStyle = '#1a2a1a'; g.beginPath(); g.ellipse(11.5, 18, 1.6, 2.4, 0, 0, 7); g.ellipse(18.5, 18, 1.6, 2.4, 0, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; g.fillRect(11.4, 16.6, 0.9, 0.9); g.fillRect(18.4, 16.6, 0.9, 0.9);
      g.fillStyle = '#1a3a1a'; g.beginPath(); g.ellipse(15, 21.5, 2.2, 1, 0, 0, Math.PI); g.fill();
    }, {levels: 20}));
  }
  function bat(frame) {
    return memo(`bat${frame}`, () => make(40, 28, (g) => {
      const wy = [-8, 0, 7][frame], fold = [0, 2, 5][frame];
      for (const sgn of [-1, 1]) {
        // a membrane wing with finger bones and a claw at the wrist
        g.fillStyle = lin(g, 20, 8, 20 + sgn * 19, 14, ['#9a6ad8', '#5a2e98', '#2e1258']);
        g.beginPath(); g.moveTo(20, 13); g.lineTo(20 + sgn * 9, 6 + wy * 0.6); g.lineTo(20 + sgn * (19 - fold), 9 + wy); g.lineTo(20 + sgn * (16 - fold), 15 + wy * 0.4); g.lineTo(20 + sgn * 13, 13 + wy * 0.2); g.lineTo(20 + sgn * 10, 18); g.lineTo(20 + sgn * 6, 15); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(220,190,255,.7)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(20, 13); g.lineTo(20 + sgn * 9, 6 + wy * 0.6); g.lineTo(20 + sgn * (19 - fold), 9 + wy); g.moveTo(20 + sgn * 9, 6 + wy * 0.6); g.lineTo(20 + sgn * (16 - fold), 15 + wy * 0.4); g.moveTo(20 + sgn * 9, 6 + wy * 0.6); g.lineTo(20 + sgn * 10, 18); g.stroke();
        g.fillStyle = '#e8d8ff'; g.fillRect(20 + sgn * 9 - 0.6, 4.6 + wy * 0.6, 1.4, 1.6);
      }
      blob(g, 20, 14, 6.5, '#c8a0f0', '#7a4ab0', '#3a1a62', 7);
      g.fillStyle = '#e8d0ff'; g.beginPath(); g.ellipse(20, 17, 3.2, 2.4, 0, 0, 7); g.fill();
      for (const sgn of [-1, 1]) { g.fillStyle = '#5a2a8a'; g.beginPath(); g.moveTo(20 + sgn * 2, 9); g.lineTo(20 + sgn * 5, 2); g.lineTo(20 + sgn * 6, 9); g.fill(); g.fillStyle = '#ff9ac8'; g.beginPath(); g.moveTo(20 + sgn * 3.4, 8.5); g.lineTo(20 + sgn * 5, 4.5); g.lineTo(20 + sgn * 5.4, 8.5); g.fill(); }
      const eg = g.createRadialGradient(20, 12, 0, 20, 12, 6); eg.addColorStop(0, 'rgba(255,240,120,.55)'); eg.addColorStop(1, 'rgba(255,240,120,0)'); g.fillStyle = eg; g.fillRect(13, 6, 14, 12);
      g.fillStyle = '#fff070'; g.fillRect(16.5, 11, 2.4, 2.2); g.fillRect(21.1, 11, 2.4, 2.2); g.fillStyle = '#c83a1a'; g.fillRect(17.4, 11.6, 0.9, 1.2); g.fillRect(22, 11.6, 0.9, 1.2);
      g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(18, 15); g.lineTo(18.8, 17.6); g.lineTo(19.4, 15); g.moveTo(20.6, 15); g.lineTo(21.2, 17.6); g.lineTo(22, 15); g.fill();
    }, {levels: 22}));
  }
  function archer(face, aim) {
    return memo(`archer${face}${aim}`, () => make(30, 38, (g) => {
      if (face === 'left') { g.translate(30, 0); g.scale(-1, 1); }
      const up = face === 'up';
      g.fillStyle = lin(g, 0, 14, 0, 34, ['#5a9a4a', '#2e5e30', '#1e3a22']); g.beginPath(); g.moveTo(10, 13); g.lineTo(20, 13); g.lineTo(25, 34); g.lineTo(5, 34); g.fill();
      g.fillStyle = '#3a2a1c'; g.fillRect(10, 33, 4, 3); g.fillRect(16, 33, 4, 3);
      blob(g, 15, 11, 7.5, '#6aaa5a', '#3a6a3a', '#1e3a22', 7.8);
      if (!up) { g.fillStyle = '#2a1a1a'; g.beginPath(); g.ellipse(15.5, 12.5, 4.5, 4, 0, 0, 7); g.fill(); g.fillStyle = aim ? '#ff5050' : '#ffd860'; g.fillRect(13, 12, 1.6, 1.4); g.fillRect(16.8, 12, 1.6, 1.4); }
      g.fillStyle = '#c89a5a'; g.fillRect(19, 15, 2, 12); g.fillStyle = '#e8e0c8'; g.fillRect(21.5, 14, 1.5, 6);
      // the bow
      g.strokeStyle = '#8a5a2a'; g.lineWidth = 1.6; g.beginPath(); g.arc(up ? 15 : 17, 22, 8, -1.2, 1.2); g.stroke();
      g.strokeStyle = '#f0e8d0'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(up ? 17.8 : 19.8, 14.5); g.lineTo(aim ? 13 : 19.8, 22); g.lineTo(up ? 17.8 : 19.8, 29.5); g.stroke();
    }, {levels: 20}));
  }
  function knight(face, stun) {
    return memo(`knight${face}${stun}`, () => make(32, 38, (g) => {
      if (face === 'left') { g.translate(32, 0); g.scale(-1, 1); }
      const up = face === 'up', side = face === 'left' || face === 'right';
      const steel = ['#f4f8ff', '#b8c2d4', '#6a7490', '#3a4258'];
      g.fillStyle = '#3a3048'; g.fillRect(10, 31, 5, 5); g.fillRect(17, 31, 5, 5);
      g.fillStyle = lin(g, 0, 15, 0, 32, steel); g.beginPath(); g.moveTo(8, 15); g.lineTo(24, 15); g.lineTo(23, 32); g.lineTo(9, 32); g.fill();
      g.fillStyle = '#c84040'; g.fillRect(10, 25, 12, 2);
      blob(g, 16, 10, 7, steel[0], steel[1], steel[3]);
      g.fillStyle = '#e04848'; g.beginPath(); g.moveTo(16, 3); g.quadraticCurveTo(up ? 24 : 9, -1, up ? 22 : 7, 6); g.lineTo(16, 5); g.fill();
      if (!up) { g.fillStyle = '#1a1226'; g.fillRect(side ? 16 : 11, 9, side ? 7 : 10, 2); g.fillStyle = stun ? '#a0a0a0' : '#ff7050'; g.fillRect(side ? 20 : 13, 9.3, 1.5, 1.2); if (!side) g.fillRect(18, 9.3, 1.5, 1.2); }
      // the shield, on the side it faces (it blocks frontal blows)
      if (!up) {
        const sx = side ? 22 : 9, sy = 18, sw = side ? 6 : 14, sh = 13;
        g.fillStyle = stun ? lin(g, 0, sy, 0, sy + sh, ['#a8a8b0', '#6a6a78']) : lin(g, 0, sy, 0, sy + sh, ['#6a9af0', '#2a4aa8']);
        g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + sw, sy); g.lineTo(sx + sw, sy + sh * 0.6); g.quadraticCurveTo(sx + sw / 2, sy + sh + 2, sx, sy + sh * 0.6); g.fill();
        g.fillStyle = '#ffd34d'; g.fillRect(sx + sw / 2 - 1, sy + 2, 2, sh - 5); g.fillRect(sx + 1.5, sy + 4.5, sw - 3, 1.6);
      }
    }, {levels: 20}));
  }
  // the Warden: a golem of angular stones held together by rune fire in the gaps
  function warden(state, t, variant='ember') {
    const palette=(root.ValeCast?.WARDENS[variant]||root.ValeCast?.WARDENS.ember)||{tones:['#e2dccc','#b8b0a0','#8e8676','#655e52','#3e3932'],glow:['#ff8a3a','#ffb050','#ffe070']};
    const eye = state === 'windup' ? (Math.floor(t / 4) % 2 ? '#ff3030' : '#ffd34d') : palette.glow[0];
    const core = state === 'stunned' ? (Math.floor(t / 6) % 2 ? palette.glow[2] : palette.glow[0]) : '#5a3a2a';
    const pulse = state === 'stunned' ? 2 : Math.floor(t / 20) % 2, slump = state === 'stunned' ? 3 : 0, raise = state === 'windup' ? -4 : 0;
    return memo(`warden${variant}${eye}${core}${pulse}${slump}${raise}`, () => make(80, 72, (g) => {
      const TONES = palette.tones;
      const glow = palette.glow[pulse===2?2:pulse?1:0];
      // a rock: a polygon split into facets from an inner point, each lit by which way it faces
      function rock(pts, moss = false) {
        const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]), ic = [c[0] - 1.5, c[1] - 1.5];
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i], q = pts[(i + 1) % pts.length], nx = q[1] - p[1], ny = -(q[0] - p[0]), n = Math.hypot(nx, ny) || 1;
          const lit = (-nx * 0.6 - ny * 0.8) / n;        // light from the top left
          g.fillStyle = TONES[Math.max(0, Math.min(4, Math.round(2 - lit * 1.8)))];
          g.beginPath(); g.moveTo(ic[0], ic[1]); g.lineTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.closePath(); g.fill();
        }
        g.fillStyle = TONES[1]; g.beginPath(); pts.forEach(([x, y], i) => { const px = ic[0] + (x - ic[0]) * 0.45, py = ic[1] + (y - ic[1]) * 0.45; i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(255,255,240,.35)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); g.lineTo(pts[1][0], pts[1][1]); g.stroke();
        if (moss) { g.fillStyle = '#5a8a44'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); g.lineTo(pts[1][0], pts[1][1]); g.lineTo(pts[1][0] - 1, pts[1][1] + 2.5); g.lineTo(pts[0][0] + 2, pts[0][1] + 2.5); g.fill(); g.fillStyle = '#8ac060'; g.fillRect(pts[0][0] + 2, pts[0][1] - 0.5, 3, 1.2); }
      }
      // rune fire showing in a gap between stones
      function seam(x0, y0, x1, y1, w = 2.2) { g.strokeStyle = glow; g.lineWidth = w; g.shadowColor = glow; g.shadowBlur = 4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.shadowBlur = 0; }
      const y = slump;
      seam(30, 58, 26, 46 + y); seam(50, 58, 54, 46 + y);                                    // hips
      seam(22, 28 + y, 15, 34 + y + raise); seam(58, 28 + y, 65, 34 + y + raise);              // shoulders to arms
      seam(12, 44 + y + raise, 11, 50 + y + raise); seam(68, 44 + y + raise, 69, 50 + y + raise); // elbows
      seam(34, 18 + y, 46, 18 + y, 2.6);                                                       // neck
      // legs: two slabs and blocky feet
      rock([[23, 50], [36, 49], [37, 63], [21, 64]]); rock([[44, 49], [57, 50], [59, 64], [43, 63]]);
      rock([[17, 63], [38, 62], [39, 70], [15, 70]]); rock([[42, 62], [63, 63], [65, 70], [41, 70]]);
      // the torso: a broad, uneven slab with a cracked chest plate
      rock([[22, 22 + y], [58, 22 + y], [62, 38 + y], [54, 52 + y], [26, 52 + y], [18, 38 + y]]);
      rock([[28, 30 + y], [52, 30 + y], [54, 44 + y], [26, 44 + y]]);
      // shoulders: big angular stones with moss
      rock([[10, 22 + y], [26, 18 + y], [30, 30 + y], [18, 36 + y], [7, 31 + y]], true);
      rock([[54, 18 + y], [70, 22 + y], [73, 31 + y], [62, 36 + y], [50, 30 + y]], true);
      // arms: stacked blocks ending in heavy fists
      rock([[8, 34 + y + raise], [19, 35 + y + raise], [17, 45 + y + raise], [7, 44 + y + raise]]);
      rock([[61, 35 + y + raise], [72, 34 + y + raise], [73, 44 + y + raise], [63, 45 + y + raise]]);
      rock([[3, 49 + y + raise], [19, 48 + y + raise], [21, 60 + y + raise], [12, 63 + y + raise], [2, 58 + y + raise]]);
      rock([[61, 48 + y + raise], [77, 49 + y + raise], [78, 58 + y + raise], [68, 63 + y + raise], [59, 60 + y + raise]]);
      for (const [x, yy] of [[6, 58], [11, 59], [16, 58], [64, 58], [69, 59], [74, 58]]) { g.fillStyle = TONES[4]; g.fillRect(x, yy + y + raise, 1.2, 3); }
      // the head: a blocky stone sunk between the shoulders, with a heavy brow
      rock([[30, 4 + y], [50, 4 + y], [53, 13 + y], [48, 21 + y], [32, 21 + y], [27, 13 + y]], true);
      g.fillStyle = TONES[0]; g.beginPath(); g.moveTo(28, 10 + y); g.lineTo(52, 10 + y); g.lineTo(50, 12.5 + y); g.lineTo(30, 12.5 + y); g.fill();
      g.fillStyle = '#1c1814'; g.fillRect(32, 13 + y, 6, 3); g.fillRect(42, 13 + y, 6, 3);
      g.fillStyle = eye; g.shadowColor = eye; g.shadowBlur = 4; g.fillRect(33, 13.6 + y, 4, 1.8); g.fillRect(43, 13.6 + y, 4, 1.8); g.shadowBlur = 0;
      g.fillStyle = '#1c1814'; g.fillRect(35, 18 + y, 10, 1.6);
      // rune lines carved into the chest, and the core
      g.strokeStyle = glow; g.lineWidth = 1; g.shadowColor = glow; g.shadowBlur = 3;
      for (const pth of [[[30, 33], [33, 36], [31, 40]], [[50, 33], [47, 36], [49, 40]], [[13, 25], [17, 29]], [[67, 25], [63, 29]]]) { g.beginPath(); g.moveTo(pth[0][0], pth[0][1] + y); for (const q of pth.slice(1)) g.lineTo(q[0], q[1] + y); g.stroke(); }
      g.shadowBlur = 0;
      g.fillStyle = '#1c1814'; g.beginPath(); g.moveTo(35, 33 + y); g.lineTo(45, 33 + y); g.lineTo(47, 38 + y); g.lineTo(40, 43 + y); g.lineTo(33, 38 + y); g.fill();
      const cg = g.createRadialGradient(40, 37.5 + y, 0.5, 40, 37.5 + y, 6); cg.addColorStop(0, state === 'stunned' ? '#ffffff' : '#7a5a4a'); cg.addColorStop(0.5, core); cg.addColorStop(1, '#2a1a12');
      g.fillStyle = cg; g.beginPath(); g.moveTo(36, 34 + y); g.lineTo(44, 34 + y); g.lineTo(45.5, 38 + y); g.lineTo(40, 42 + y); g.lineTo(34.5, 38 + y); g.fill();
      if (state !== 'stunned') { rock([[34, 34.5 + y], [46, 34.5 + y], [45, 39 + y], [35, 39 + y]]); }
    }, {levels: 22, dither: 0.5}));
  }
  // Riftmaw, an original stone drake with a horned reptilian skull, fractured
  // armour and leathery wings. Palette and flame colour follow the Wardens.
  function riftmaw(state,t,variant='ember',enraged=false,face='down'){
    const p=root.ValeCast?.WARDENS[variant]||root.ValeCast?.WARDENS.ember;
    const T=p?.tones||['#e2dccc','#b8b0a0','#8e8676','#655e52','#3e3932'],F=p?.glow||['#ff8a3a','#ffb050','#ffe070'];
    const frame=Math.floor(t/8)%4,open=state==='breath'||state==='inhale',rest=state==='recover';
    const lift=rest?5:open?-4:[0,2,0,-2][frame],jaw=state==='breath'?7:state==='inhale'?3:0,headX=face==='left'?-4:face==='right'?4:0;
    return memo(`riftmaw|${variant}|${state}|${frame}|${!!enraged}|${face}`,()=>make(112,100,g=>{
      const edge='#1b1524',dark=T[4],mid=T[2],light=T[0],membrane='rgb('+mix(hex(dark),hex(F[0]),.28).join(',')+')',membraneHi='rgb('+mix(hex(T[3]),hex(F[0]),.46).join(',')+')',glow=F[enraged?1:0];
      const poly=(pts,fill,stroke=edge,w=1.5)=>{g.fillStyle=fill;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.lineJoin='round';g.stroke();}};
      const line=(pts,col,w=1)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=col;g.lineWidth=w;g.lineJoin='round';g.lineCap='round';g.stroke();};
      const seam=(pts,w=1.6)=>{g.shadowColor=F[0];g.shadowBlur=3;line(pts,glow,w);g.shadowBlur=0;line(pts,F[2],.65);};
      function rock(pts){
        poly(pts,T[3],edge,1.7);
        const c=pts.reduce((a,[x,y])=>[a[0]+x/pts.length,a[1]+y/pts.length],[0,0]),ic=[c[0]-1,c[1]-1.5];
        for(let i=0;i<pts.length;i++){
          const a=pts[i],b=pts[(i+1)%pts.length],nx=b[1]-a[1],ny=a[0]-b[0],d=Math.hypot(nx,ny)||1;
          poly([ic,a,b],T[Math.max(0,Math.min(4,Math.round(2+(nx*.6+ny*.8)/d*1.8)))],null);
        }
        line([pts[0],pts[1]],T[0],.7);
      }
      // Heavy tail curls out behind the left foot, ending in a stone arrowhead.
      line([[53,75],[40,82],[23,84],[15,76],[15,67]],edge,10);line([[53,75],[40,82],[23,84],[15,76],[15,67]],T[3],7);
      line([[40,80],[24,81],[17,74]],T[1],1.5);poly([[9,68],[16,59],[23,69],[16,77]],T[2]);seam([[17,66],[17,72]],1);
      // Each wing has an angular bony frame and scalloped membranes, not a cape.
      for(const side of [-1,1]){
        const pt=(x,y)=>[56+side*x,y],q=(x,y)=>pt(x,y+lift);
        const wing=[pt(17,42),q(24,19),q(41,7),q(53,19),q(50,39),q(43,31),q(37,51),q(31,42),q(23,59),pt(16,53)];
        poly(wing,membrane,edge,2);
        poly([pt(18,42),q(24,19),q(41,7),q(35,34),q(31,42)],membraneHi,null);
        poly([q(41,7),q(53,19),q(50,39),q(43,31),q(35,34)],membrane,null);
        for(const [x,y] of [[50,39],[37,51],[23,59]])line([pt(18,46),q(24,19),q(x,y)],dark,2);
        line([pt(18,42),q(24,19),q(41,7),q(53,19)],edge,4);line([pt(18,42),q(24,19),q(41,7),q(53,19)],T[1],2);
        poly([q(39,11),q(43,2),q(46,13)],T[0],edge,1);
      }
      // Back spikes, haunches, clawed legs.
      for(const side of [-1,1]){
        const pt=(x,y)=>[56+side*x,y];
        poly([pt(10,31),pt(18,15),pt(23,34)],T[1]);poly([pt(18,37),pt(29,27),pt(28,48)],T[2]);
        rock([pt(5,67),pt(19,65),pt(23,79),pt(10,87),pt(2,80)]);
        rock([pt(9,80),pt(22,80),pt(26,92),pt(4,96),pt(1,89)]);
        for(const x of [6,13,20])poly([pt(x-3,90),pt(x+4,91),pt(x+2,98)],light,edge,1);
      }
      // Broad segmented stone cuirass, with luminous cracks between plates.
      rock([[42,37],[70,37],[77,53],[70,71],[62,81],[50,81],[42,71],[35,53]]);
      for(const side of [-1,1]){
        const pt=(x,y)=>[56+side*x,y];
        rock([pt(11,42),pt(27,34),pt(34,42),pt(31,55),pt(21,60),pt(12,54)]);
        rock([pt(27,55),pt(34,53),pt(40,66),pt(36,77),pt(25,73),pt(22,64)]);
        rock([pt(26,72),pt(37,71),pt(41,82),pt(33,88),pt(24,82)]);
        for(const [x,y] of [[27,82],[32,85],[37,82]])poly([pt(x-2,y-3),pt(x+3,y-2),pt(x+2,y+6)],light,edge,1);
        seam([pt(20,44),pt(23,48),pt(21,52)]);seam([pt(27,59),pt(31,64),pt(29,69)]);
        rock([pt(2,57),pt(16,55),pt(14,63),pt(5,67)]);
        rock([pt(2,68),pt(13,66),pt(11,73),pt(3,76)]);
      }
      // Open chest visibly exposes the glowing inner core after the fire attack.
      poly([[49,44],[63,44],[67,54],[56,65],[45,54]],edge,edge,2);
      if(rest||open){
        g.shadowColor=F[0];g.shadowBlur=7;poly([[53,45],[59,45],[63,53],[56,60],[49,53]],F[0],null);g.shadowBlur=0;
        poly([[56,46],[60,53],[56,58],[52,53]],F[2],null);seam([[45,55],[40,60]]);seam([[67,55],[72,60]]);
      }else{
        rock([[47,44],[65,44],[66,51],[56,58],[46,51]]);seam([[49,47],[56,52],[64,47]]);
      }
      // Reptilian neck and horned skull. Jaw opens on the telegraph and
      // muzzle shines during the breath; the upper face turns with the aim.
      g.save();g.translate(headX,rest?3:0);
      rock([[44,28],[68,28],[69,42],[56,47],[43,42]]);
      for(const side of [-1,1]){
        const pt=(x,y)=>[56+side*x,y];
        poly([pt(8,16),pt(17,9),pt(20,1),pt(24,9),pt(20,20),pt(12,24)],T[1],edge,1.7);
        poly([pt(15,13),pt(20,1),pt(21,9),pt(18,15)],light,null);
        poly([pt(13,22),pt(22,17),pt(20,29),pt(13,31)],T[3]);
      }
      rock([[45,12],[67,12],[72,23],[67,34],[45,34],[40,23]]);
      poly([[42,21],[51,21],[54,25],[48,28],[44,27]],edge,null);
      poly([[58,25],[61,21],[70,21],[68,27],[64,28]],edge,null);
      g.shadowColor=F[0];g.shadowBlur=open?5:2;poly([[45,23],[50,23],[51,25],[47,26]],F[2],null);poly([[61,25],[62,23],[67,23],[65,26]],F[2],null);g.shadowBlur=0;
      // Long snout, nostrils, open mouth, teeth.
      poly([[47,27],[65,27],[69,34],[64,40],[48,40],[43,34]],T[2]);
      poly([[48,28],[64,28],[66,32],[46,32]],T[0],null);
      g.fillStyle=edge;g.fillRect(48,33,3,2);g.fillRect(61,33,3,2);
      poly([[46,36],[66,36],[64,41+jaw],[56,43+jaw],[48,41+jaw]],edge);
      if(open){g.shadowColor=F[0];g.shadowBlur=6;poly([[49,37],[63,37],[61,41+jaw],[56,42+jaw],[51,41+jaw]],F[0],null);g.shadowBlur=0;poly([[54,37],[59,38],[56,41+jaw]],F[2],null);}
      for(const x of [48,53,59,64])poly([[x-1,36],[x+2,36],[x,40+(jaw?1:0)]],light,null);
      poly([[48,41+jaw],[64,41+jaw],[61,44+jaw],[51,44+jaw]],T[3],edge,1);
      g.restore();
      // Floating embers accent the enraged phase without obscuring hitboxes.
      if(enraged||open){for(let i=0;i<7;i++){const x=35+hash(i,frame,3)*42,y=7+hash(i,frame,7)*60;g.fillStyle=i%2?F[0]:F[2];g.fillRect(x,y,1.5,2);}}
    },{levels:28,dither:.35}));
  }
  function riftFire(frame,variant='ember'){
    const F=root.ValeCast?.WARDENS[variant]?.glow||['#ff8a3a','#ffb050','#ffe070'];
    return memo(`rift-fire${variant}${frame}`,()=>make(28,22,g=>{
      const l=frame%3;g.fillStyle=F[0];g.shadowColor=F[0];g.shadowBlur=6;
      g.beginPath();g.moveTo(2,11);g.lineTo(9,6-l);g.lineTo(7,2+l);g.lineTo(18,5);g.quadraticCurveTo(27,5,26,12);g.quadraticCurveTo(25,20,15,20);g.lineTo(4,18-l);g.lineTo(8,14);g.closePath();g.fill();g.shadowBlur=0;
      g.fillStyle=F[1];g.beginPath();g.ellipse(17,12,8,7,0,0,7);g.fill();g.fillStyle=F[2];g.beginPath();g.ellipse(21,11,4,4,0,0,7);g.fill();
    },{levels:24,dither:.2}));
  }
  function person(who) {
    return memo(`person${who}`, () => make(30, 38, (g) => {
      const C = {elder: {robe: ['#9aa8f0', '#5a64b8', '#323a7a'], hair: '#f4f4f4', skin: '#f0c8a0'}, girl: {robe: ['#8ae09a', '#3aa86a', '#1e6a42'], hair: '#f08a3a', skin: '#f6c8a0'}, heir: {robe: ['#ffb0d8', '#e86aa8', '#a83a78'], hair: '#f8d870', skin: '#f8d2b0'}}[who];
      g.fillStyle = lin(g, 0, 15, 0, 35, C.robe); g.beginPath(); g.moveTo(10, 15); g.lineTo(20, 15); g.lineTo(who === 'heir' ? 27 : 24, 35); g.lineTo(who === 'heir' ? 3 : 6, 35); g.fill();
      if (who === 'elder') { g.strokeStyle = '#8a5a2a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(25, 8); g.lineTo(25, 35); g.stroke(); blob(g, 25, 7, 2.5, '#c8f8ff', '#4ad8f0', '#1a7a9a'); }
      blob(g, 15, 10.5, 6.4, '#ffe2c4', C.skin, '#c88c6a');
      g.fillStyle = C.hair;
      if (who === 'elder') { g.beginPath(); g.ellipse(15, 6, 7, 4, 0, Math.PI, 0); g.fill(); g.beginPath(); g.moveTo(9, 12); g.quadraticCurveTo(15, 26, 21, 12); g.fill(); }
      else { g.beginPath(); g.ellipse(15, 8, 7.5, 6, 0, Math.PI, 0); g.fill(); g.fillRect(7.5, 8, 3, who === 'heir' ? 16 : 9); g.fillRect(19.5, 8, 3, who === 'heir' ? 16 : 9); }
      if (who === 'heir') { g.fillStyle = '#ffd34d'; g.beginPath(); g.moveTo(10, 4.5); g.lineTo(11.5, 1); g.lineTo(13.5, 3.5); g.lineTo(15, 0); g.lineTo(16.5, 3.5); g.lineTo(18.5, 1); g.lineTo(20, 4.5); g.fill(); g.fillStyle = '#4af0c8'; g.fillRect(14.3, 2, 1.6, 1.6); }
      g.fillStyle = '#2a1830'; g.fillRect(12, 10, 1.6, 2.4); g.fillRect(16.6, 10, 1.6, 2.4); g.fillStyle = '#fff'; g.fillRect(12.3, 10.2, 0.7, 0.7); g.fillRect(16.9, 10.2, 0.7, 0.7);
    }, {levels: 20}));
  }
  // ---- objects and items ----
  const chest = open => memo(`chest${open}`, () => make(30, 28, (g) => {
    g.fillStyle = lin(g, 0, 10, 0, 26, ['#c8843a', '#8a4a1e']); g.fillRect(3, 12, 24, 14);
    if (open) { g.fillStyle = '#2a140a'; g.fillRect(4, 12, 22, 4); g.fillStyle = lin(g, 0, 2, 0, 12, ['#d8944a', '#9a5a26']); g.fillRect(3, 3, 24, 8); const gl = g.createRadialGradient(15, 12, 1, 15, 12, 10); gl.addColorStop(0, 'rgba(255,240,160,.9)'); gl.addColorStop(1, 'rgba(255,240,160,0)'); g.fillStyle = gl; g.fillRect(3, 2, 24, 14); }
    else { g.fillStyle = lin(g, 0, 5, 0, 13, ['#e09a52', '#a0602a']); g.beginPath(); g.moveTo(3, 13); g.lineTo(3, 9); g.quadraticCurveTo(15, 3, 27, 9); g.lineTo(27, 13); g.fill(); }
    g.fillStyle = '#ffd34d'; g.fillRect(3, 12, 24, 1.8); g.fillRect(6, open ? 3 : 7, 2, 19); g.fillRect(22, open ? 3 : 7, 2, 19); if (!open) { g.fillRect(13, 11, 4, 5); g.fillStyle = '#5a3a10'; g.fillRect(14.3, 13, 1.4, 2); }
  }));
  const sign = () => memo('sign', () => make(30, 28, (g) => { g.fillStyle = '#6a4424'; g.fillRect(13.5, 14, 3, 13); g.fillStyle = lin(g, 0, 3, 0, 17, ['#e0a868', '#a86c38']); g.fillRect(4, 4, 22, 12); g.fillStyle = '#7a4a24'; g.fillRect(7, 7, 16, 1.5); g.fillRect(7, 10.5, 12, 1.5); }));
  function item(name, t = 0) {
    const sh = Math.floor(t / 10) % 2;
    return memo(`item${name}${name.startsWith('rupee') ? sh : ''}`, () => make(20, 20, (g) => {
      if (name === 'heart') { g.fillStyle = lin(g, 0, 4, 0, 17, ['#ff9aa8', '#e8304a', '#a01830']); g.beginPath(); g.moveTo(10, 17); g.bezierCurveTo(1, 11, 2, 3, 7, 4); g.quadraticCurveTo(9, 4.5, 10, 7); g.quadraticCurveTo(11, 4.5, 13, 4); g.bezierCurveTo(18, 3, 19, 11, 10, 17); g.fill(); g.fillStyle = '#fff'; g.fillRect(5.5, 6.5, 2, 2); }
      else if (name.startsWith('rupee')) { const c = name === 'rupee' ? ['#c8ffd0', '#3ad86a', '#1a8a3a'] : ['#c8e0ff', '#4a8aff', '#1a3aa8']; g.fillStyle = lin(g, 5, 2, 15, 18, c); g.beginPath(); g.moveTo(10, 1.5); g.lineTo(15.5, 6); g.lineTo(15.5, 13); g.lineTo(10, 18.5); g.lineTo(4.5, 13); g.lineTo(4.5, 6); g.fill(); g.fillStyle = sh ? '#ffffff' : 'rgba(255,255,255,.6)'; g.fillRect(7.5, 5, 2, 7); }
      else if (name === 'arrows') { for (let i = 0; i < 3; i++) { g.fillStyle = '#9a6a3a'; g.fillRect(4 + i * 5, 4, 1.6, 13); g.fillStyle = '#d8dcec'; g.beginPath(); g.moveTo(4.8 + i * 5, 1); g.lineTo(7 + i * 5, 5); g.lineTo(2.6 + i * 5, 5); g.fill(); g.fillStyle = '#f04848'; g.fillRect(3.5 + i * 5, 15, 2.6, 3); } }
      else if (name === 'bombs' || name === 'bombsP') { blob(g, 10, 12, 6.5, '#8a8ad8', '#3a3a7a', '#141432'); g.fillStyle = '#c8a040'; g.fillRect(9, 3, 2.4, 3.5); g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(11.5, 2.5, 1.8, 0, 7); g.fill(); g.fillStyle = '#ff7a3a'; g.fillRect(12, 1, 1.4, 1.4); }
      else if (name === 'key') { g.fillStyle = lin(g, 0, 2, 0, 18, ['#fff4a0', '#ffc830', '#b8801a']); g.beginPath(); g.arc(10, 6, 4.5, 0, 7); g.fill(); g.fillRect(8.6, 9, 2.8, 9); g.fillRect(11, 13, 4, 2); g.fillRect(11, 16, 3, 2); g.fillStyle = '#7a5410'; g.beginPath(); g.arc(10, 6, 1.8, 0, 7); g.fill(); }
      else if (name === 'bow') { g.strokeStyle = '#a8763a'; g.lineWidth = 2.4; g.beginPath(); g.arc(4, 10, 9, -1.15, 1.15); g.stroke(); g.strokeStyle = '#f0e8d0'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(7.6, 2); g.lineTo(7.6, 18); g.stroke(); }
      else if(name==='frostWand'){g.strokeStyle='#3b4c67';g.lineWidth=4;g.beginPath();g.moveTo(4,17);g.lineTo(13,7);g.stroke();g.strokeStyle='#b8e1de';g.lineWidth=1.5;g.stroke();g.fillStyle='#4f94d7';g.beginPath();g.moveTo(10,7);g.lineTo(13,1);g.lineTo(18,4);g.lineTo(16,10);g.closePath();g.fill();g.fillStyle='#d8ffff';g.fillRect(13,3,3,3);g.fillStyle='#88eaf3';g.fillRect(12,7,3,2);}
      else if(name==='tidePearl'){blob(g,10,10,7,'#f7fff8','#a6ded8','#496e90');g.fillStyle='#ffffff';g.fillRect(7,6,3,2);}
      else if(name==='axe'){g.fillStyle='#633b23';g.fillRect(9,5,3,14);g.fillStyle='#b98246';g.fillRect(9,6,1,12);g.fillStyle='#536678';g.fillRect(3,2,13,8);g.fillStyle='#d9e9f2';g.fillRect(2,3,3,6);g.fillRect(13,3,4,6);g.fillStyle='#f4fbff';g.fillRect(3,3,12,1);}
      else if(name==='manuscript'){g.fillStyle='#805b36';g.fillRect(3,2,14,16);g.fillStyle='#f4dfaa';g.fillRect(5,3,10,14);g.fillStyle='#946c43';for(let y=6;y<15;y+=3)g.fillRect(7,y,6,1);}
      else if (name === 'boomerang') { g.fillStyle = lin(g, 2, 2, 18, 18, ['#ffb060', '#c8602a', '#7a3418']); g.beginPath(); g.moveTo(2, 3); g.lineTo(17, 3); g.quadraticCurveTo(17, 7, 13, 7); g.lineTo(7, 7); g.lineTo(7, 13); g.quadraticCurveTo(7, 17, 3, 17); g.lineTo(2, 3); g.fill(); g.fillStyle = '#ffd34d'; g.fillRect(3, 4, 3, 3); }
      else if (name === 'relic') { blob(g, 10, 10, 7, '#fff8c0', '#ff9a3a', '#a83a1a'); g.fillStyle = '#fff'; g.fillRect(7, 6, 2, 3); }
    }));
  }
  const eye = open => memo(`eye${open}`, () => make(30, 30, (g) => {
    g.fillStyle = lin(g, 0, 4, 0, 26, ['#9a8ec0', '#5a4e7a']); g.beginPath(); g.ellipse(15, 15, 12, 9, 0, 0, 7); g.fill();
    if (open) { g.fillStyle = '#f8f4ec'; g.beginPath(); g.ellipse(15, 15, 9, 5.5, 0, 0, 7); g.fill(); blob(g, 15, 15, 3.6, '#ff9a9a', '#d02a3a', '#6a0a1a'); g.fillStyle = '#1a1226'; g.fillRect(14, 13.5, 2, 3); g.fillStyle = '#fff'; g.fillRect(16, 12.5, 1.2, 1.2); }
    else { g.strokeStyle = '#2a2040'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(5, 15); g.quadraticCurveTo(15, 20, 25, 15); g.stroke(); }
  }));
  const crystal = (on, t) => memo(`crystal${on}${Math.floor(t / 12) % 3}`, () => make(28, 34, (g) => {
    const k = Math.floor(t / 12) % 3, c = on ? ['#e8fff0', '#6af0a0', '#1a8a4a'] : [['#e8f8ff', '#6ac8ff', '#2a4ab8'], ['#f0fcff', '#7ad0ff', '#2a52c0'], ['#e0f4ff', '#62c0f8', '#2244b0']][k];
    g.fillStyle = lin(g, 6, 2, 22, 32, c); g.beginPath(); g.moveTo(14, 2); g.lineTo(23, 13); g.lineTo(14, 32); g.lineTo(5, 13); g.fill();
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(14, 4); g.lineTo(18, 13); g.lineTo(14, 16); g.lineTo(10, 13); g.fill();
  }));
  // big pieces of scenery
  function tree(v, theme) {
    return memo(`tree${v}${theme}`, () => make(64, 76, (g) => {
      const F = theme === 'forest' ? ['#a8e070', '#58a84e', '#2e6a3a', '#163a24'] : ['#d4ec88', '#7cc04a', '#3e8a3a', '#1e4e2a'];
      g.fillStyle = lin(g, 26, 0, 38, 0, ['#9a6a40', '#6a4426', '#3e2614']); g.beginPath(); g.moveTo(27, 76); g.lineTo(29, 46); g.lineTo(35, 46); g.lineTo(37, 76); g.fill();
      g.fillStyle = '#4a2e18'; g.beginPath(); g.moveTo(22, 76); g.quadraticCurveTo(28, 70, 29, 64); g.lineTo(35, 64); g.quadraticCurveTo(36, 70, 42, 76); g.fill();
      // leaf clusters: dark underlayer, then lit clumps from the top left
      const clumps = [[32, 30, 22, 18], [18, 38, 13, 11], [46, 38, 13, 11], [24, 20, 12, 10], [40, 20, 12, 10], [32, 12, 12, 9], [32, 42, 14, 9]];
      for (const [x, y, rx, ry] of clumps) { g.fillStyle = F[3]; g.beginPath(); g.ellipse(x, y + 2, rx, ry, 0, 0, 7); g.fill(); }
      clumps.forEach(([x, y, rx, ry], i) => blob(g, x + (hash(i, v) - 0.5) * 3, y, rx * 0.92, F[0], F[1], F[2], ry * 0.92));
      for (let i = 0; i < 26; i++) { const a = hash(i, v, 3) * 6.28, r = hash(i, v, 4) * 18; g.fillStyle = hash(i, v, 5) > 0.5 ? F[0] : F[2]; g.fillRect(32 + Math.cos(a) * r - 1, 26 + Math.sin(a) * r * 0.8 - 1, 2.2, 2.2); }
    }, {levels: 20}));
  }
  const bush = theme => memo(`bush${theme}`, () => make(32, 30, (g) => {
    const F = theme === 'forest' ? ['#a8e070', '#58a84e', '#2e6a3a'] : ['#c8ec80', '#6cb444', '#2e6a30'];
    for (const [x, y, r] of [[10, 18, 8], [22, 18, 8], [16, 12, 9]]) blob(g, x, y, r, F[0], F[1], F[2]);
    g.fillStyle = '#ff7ab0'; g.fillRect(10, 11, 2, 2); g.fillRect(21, 15, 2, 2);
  }));
  const boulder = cracked => memo(`boulder${cracked}`, () => make(32, 30, (g) => {
    blob(g, 16, 17, 14, '#d8d4cc', '#9a948a', '#4a463e', 11);
    g.fillStyle = '#6a9a4a'; g.beginPath(); g.ellipse(13, 8, 8, 3, 0, 0, 7); g.fill();
    if (cracked) { g.strokeStyle = '#2a2620'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(10, 10); g.lineTo(15, 17); g.lineTo(12, 23); g.moveTo(15, 17); g.lineTo(22, 19); g.stroke(); }
  }));
  function house(roof) {
    return memo(`house${roof}`, () => make(96, 96, (g) => {
      const R = {red: ['#ff8a6a', '#d8503c', '#8a2a22'], blue: ['#8ab8ff', '#3b6fb6', '#1e3a7a'], brown: ['#d8a070', '#8a5a32', '#4a2e18'], green: ['#a8e080', '#5fae4e', '#2e6a2e']}[roof];
      g.fillStyle = lin(g, 0, 70, 0, 94, ['#c8c0b0', '#8a8478']); g.fillRect(8, 82, 80, 12);
      for (let x = 8; x < 88; x += 10) { g.fillStyle = 'rgba(40,30,30,.3)'; g.fillRect(x, 82, 1, 12); }
      g.fillStyle = lin(g, 0, 44, 0, 84, ['#fff4dc', '#e4d4b0']); g.fillRect(10, 44, 76, 40);
      g.fillStyle = '#6a4424'; for (const x of [10, 30, 64, 84]) g.fillRect(x, 44, 3, 40); g.fillRect(10, 44, 76, 3); g.fillRect(10, 62, 76, 2.5);
      // windows, lit warm
      for (const x of [16, 68]) { g.fillStyle = '#4a3020'; g.fillRect(x - 1, 50, 14, 12); const wg = g.createLinearGradient(0, 51, 0, 61); wg.addColorStop(0, '#fff2a8'); wg.addColorStop(1, '#ffb060'); g.fillStyle = wg; g.fillRect(x, 51, 12, 10); g.fillStyle = '#4a3020'; g.fillRect(x + 5.5, 51, 1.4, 10); g.fillRect(x, 55.5, 12, 1.4); g.fillStyle = '#5fae4e'; g.fillRect(x - 2, 62, 16, 3); g.fillStyle = '#ff7ab0'; g.fillRect(x, 61, 2, 2); g.fillRect(x + 8, 61, 2, 2); }
      // door
      g.fillStyle = '#4a2e18'; g.beginPath(); g.moveTo(40, 94); g.lineTo(40, 70); g.quadraticCurveTo(48, 62, 56, 70); g.lineTo(56, 94); g.fill();
      g.fillStyle = lin(g, 42, 0, 54, 0, ['#b8784a', '#8a5430']); g.beginPath(); g.moveTo(42, 94); g.lineTo(42, 71); g.quadraticCurveTo(48, 65, 54, 71); g.lineTo(54, 94); g.fill(); g.fillStyle = '#ffd34d'; g.fillRect(51, 82, 2, 2);
      // roof with tile rows and a chimney
      g.fillStyle = lin(g, 70, 4, 74, 0, ['#a8a094', '#6a6458']); g.fillRect(68, 6, 9, 22);
      g.fillStyle = lin(g, 0, 4, 0, 48, R); g.beginPath(); g.moveTo(2, 48); g.lineTo(48, 4); g.lineTo(94, 48); g.fill();
      g.strokeStyle = 'rgba(30,10,10,.35)'; g.lineWidth = 1; for (let y = 12; y < 48; y += 5) { g.beginPath(); g.moveTo(48 - (y - 4) * 1.04, y); g.lineTo(48 + (y - 4) * 1.04, y); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(10, 44); g.lineTo(48, 7); g.lineTo(48, 14); g.lineTo(17, 44); g.fill();
    }, {levels: 22, inkMix: 0.65}));
  }
  // A civic archive with a slate roof, pale stone, book emblem and landscaped entry.
  function archive() {
    return memo('archive-v1',()=>make(224,96,g=>{
      const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
      const P=(points,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(...points[0]);for(const p of points.slice(1))g.lineTo(...p);g.closePath();g.fill();};
      R(4,81,216,15,'#6d6c68');R(6,84,212,8,'#cdc7b1');R(4,92,216,3,'#9b927d');
      R(8,39,208,44,'#78664f');R(11,42,202,40,'#d3bc94');R(11,43,202,3,'#f4e0b2');
      for(let y=48;y<82;y+=8){R(11,y,202,1,'#b5a17c');for(let x=14+(y%16?7:0);x<210;x+=16)R(x,y,1,7,'#b5a17c');}
      P([[2,44],[22,15],[202,15],[222,44]],'#303e55');P([[5,40],[24,17],[200,17],[219,40]],'#526d8b');
      for(let y=21;y<40;y+=5){R(23-(y-21)/2,y,178+(y-21),1,'#3f536e');for(let x=27+(y%2?6:0);x<201;x+=12)R(x,y,1,4,'#627d96');}
      R(2,43,220,4,'#3b3f54');R(5,43,214,1,'#b5c4d4');
      // Triangular entrance pediment and sturdy portico columns.
      P([[72,44],[112,7],[152,44]],'#464853');P([[78,41],[112,12],[146,41]],'#dcc8a5');P([[85,38],[112,17],[139,38]],'#baa783');
      R(98,25,28,13,'#6f6155');R(99,26,26,11,'#eee1c0');R(111,26,2,11,'#98694b');R(102,29,7,1,'#7a6c64');R(115,29,7,1,'#7a6c64');R(102,32,7,1,'#7a6c64');R(115,32,7,1,'#7a6c64');
      R(73,42,78,4,'#5e5961');R(75,45,74,3,'#f2dcae');
      for(const x of [77,137]){R(x,48,10,36,'#8e7d67');R(x+1,48,7,35,'#e0d0ad');R(x+1,49,2,33,'#fff0cf');R(x-2,47,14,4,'#d3c19e');R(x-2,80,14,4,'#a39179');}
      P([[94,84],[94,61],[100,53],[112,49],[124,53],[130,61],[130,84]],'#52463e');
      P([[98,84],[98,62],[103,56],[112,53],[121,56],[126,62],[126,84]],'#6e4938');
      R(111,55,2,29,'#3b2a2c');for(const x of [104,118]){R(x,61,2,20,'#976943');R(x,72,2,2,'#e6c77e');}
      for(const x of [22,48,162,188]){
        P([[x,71],[x,53],[x+8,48],[x+16,53],[x+16,71]],'#675c56');R(x+2,54,12,15,'#476e85');R(x+3,55,10,4,'#b7e0dd');R(x+7,53,2,16,'#8f795c');R(x+2,61,12,2,'#8f795c');R(x-1,71,18,3,'#e5cfab');
        R(x-1,76,18,4,'#755d43');R(x,75,16,3,'#659452');R(x+3,75,2,2,'#f7c8b1');R(x+11,75,2,2,'#ffe19c');
      }
      R(90,84,44,4,'#d9cbb0');R(86,88,52,4,'#afa491');R(82,92,60,4,'#817d75');
    },{levels:26,inkMix:.45}));
  }
  // A compact workshop on a single collision tile, with the taller chimney and canopy
  // projecting above it like the other scenery. Three ember/smoke frames keep it alive.
  function forge(frame=0, indoor=false) {
    const f=frame%3;
    return memo('forge-v3'+f+indoor,()=>make(60,76,g=>{
      const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
      const poly=(p,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(...p[0]);for(const v of p.slice(1))g.lineTo(...v);g.closePath();g.fill();};
      const dark=indoor?'#333044':'#342627', mortar=indoor?'#625a71':'#706051';
      const stone=indoor?'#9d94af':'#a69a83', light=indoor?'#c4bad3':'#c8bba0';
      // Chimney, layered roof, timber posts.
      rect(7,3,13,24,dark);rect(9,4,9,21,stone);rect(6,3,15,4,light);
      for(let y=9;y<26;y+=6)rect(9,y,9,1,mortar);
      for(let i=0;i<3;i++)rect(14+i*4+f,1-i,4-i,2,'rgba(174,166,171,'+(.46-i*.09)+')');
      rect(8,28,44,38,dark);rect(10,31,40,32,'#513830');
      poly([[1,28],[12,14],[48,14],[59,28],[59,32],[1,32]],dark);
      poly([[3,27],[13,15],[47,15],[57,27]],indoor?'#776b8b':'#9d4938');
      for(let y=18;y<28;y+=3)rect(12-(y-15)*.8,y,36+(y-15)*1.6,1,'rgba(33,18,26,.38)');
      rect(3,29,54,3,indoor?'#a098b3':'#d3a06a');
      rect(8,32,4,34,'#392927');rect(9,33,1,30,'#bb8554');
      rect(48,32,4,34,'#392927');rect(49,33,1,30,'#bb8554');
      // Large readable shop sign, using original hand-drawn 5x7 pixel letters.
      rect(15,7,42,15,'#392927');rect(16,8,40,13,'#b9844d');rect(17,9,38,11,'#563327');
      const letters={S:['11111','10000','10000','11111','00001','00001','11111'],H:['10001','10001','10001','11111','10001','10001','10001'],O:['01110','10001','10001','10001','10001','10001','01110'],P:['11110','10001','10001','11110','10000','10000','10000']};
      [...'SHOP'].forEach((ch,i)=>letters[ch].forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='1')rect(19+i*9+x*1.35,10+y*1.35,1.35,1.35,'#fff0bd');})));
      // Stone forge and orange hearth.
      rect(12,43,18,20,mortar);rect(13,40,16,6,stone);rect(12,45,18,16,stone);
      rect(12,45,3,16,light);rect(27,45,3,16,dark);
      poly([[16,59],[16,49],[19,46],[23,46],[26,49],[26,59]],'#281a23');
      rect(17,56,8,3,'#e95129');poly([[17,57],[18,52],[20,54-f],[21,49+f],[24,53],[25,57]],'#ff9e38');rect(20,55,3,2,'#fff09a');
      rect(12,61,18,2,light);
      // The proprietor is rendered separately by ValeChars, so the forge
      // does not contain a second, identical baked-in human sprite.
      rect(36,35,12,2,'#ab8c65');rect(38,37,2,10,'#936644');rect(46,37,2,10,'#936644');
      // Anvil, stump, metal blank; foreground work surface.
      rect(34,60,10,6,'#704730');rect(35,60,2,5,'#b77b50');
      poly([[30,53],[47,53],[51,56],[46,58],[43,58],[43,61],[35,61],[35,58],[30,56]],'#242332');
      rect(31,53,16,2,'#bfc3d1');rect(35,58,8,2,'#747886');rect(31,52,14,1,'#fae3b5');
      if(f===2){rect(43,50,2,1,'#ffdc7b');rect(46,48,1,2,'#ffb44e');rect(41,47,1,1,'#fff0aa');}
      rect(14,66,32,6,dark);rect(15,66,30,3,stone);rect(15,66,30,1,light);
      for(const x of [22,30,38])rect(x,67,1,2,mortar);
    },{levels:26,inkMix:.45}));
  }
  // Monumental exterior, occupying the same nine solid tiles as the shrine's frontage.
  // The west/east towers and stepped central keep frame the existing gate and eye.
  function shrine() {
    return memo('fortress-v3',()=>make(288,96,g=>{
      const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
      const P=(points,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(...points[0]);for(const p of points.slice(1))g.lineTo(...p);g.closePath();g.fill();};
      const dark='#302b43',shadow='#484058',mid='#797184',light='#aca5b4',edge='#cdc4c0';
      R(0,0,288,96,dark);
      R(0,0,288,13,shadow);R(0,0,288,3,light);
      R(0,13,288,83,mid);
      for(let y=18;y<96;y+=9){R(0,y,288,1,shadow);for(let x=(y%2?8:0);x<288;x+=19)R(x,y,1,9,shadow);}
      R(0,37,288,6,dark);R(0,38,288,3,light);
      for(let x=69;x<222;x+=18){R(x,5,12,14,dark);R(x+1,6,10,8,light);}
      R(0,92,288,4,dark);
      // Great central hall, receding roof and pediment.
      P([[64,36],[94,12],[194,12],[224,36],[224,92],[64,92]],dark);
      P([[67,34],[96,13],[192,13],[221,34]],'#4e526b');
      P([[78,32],[101,15],[143,15],[130,32]],'#85849b');
      for(let x=96;x<200;x+=12)R(x,16,1,15,'#34364c');
      R(68,34,152,7,light);R(69,41,150,51,mid);
      for(let y=44;y<91;y+=10){R(69,y,150,1,shadow);for(let x=72+(y%20?6:0);x<220;x+=20)R(x,y,1,9,shadow);}
      P([[111,35],[144,19],[177,35]],dark);P([[116,34],[144,22],[172,34]],light);
      P([[138,30],[144,24],[150,30],[144,35]],'#65cbb5');R(143,27,2,5,'#d3ffe6');
      // Two massive defensive towers, with crenellations, courses and arrow slits.
      for(const x of [5,217]){
        R(x,13,66,79,dark);R(x+3,16,60,72,mid);
        R(x+3,16,7,72,light);R(x+55,17,8,70,shadow);
        R(x-2,11,70,10,dark);R(x,13,66,5,light);
        for(let k=0;k<4;k++){R(x+k*17,4,12,12,dark);R(x+k*17+1,5,10,6,light);}
        for(let y=24;y<88;y+=9){R(x+4,y,56,1,shadow);for(let j=x+12+(y%2?9:0);j<x+59;j+=18)R(j,y,1,8,shadow);}
        for(let y of [34,58]){R(x+28,y,10,17,dark);R(x+29,y,2,15,light);R(x+32,y+4,4,11,'#262331');}
        R(x-2,88,70,5,light);R(x-3,93,72,3,shadow);
      }
      // Deep vaulted passage; its clear floor is the 32px walkable gate tile.
      for(const x of [104,173]){R(x,42,11,51,dark);R(x+2,43,7,49,light);R(x+2,45,2,42,edge);R(x-2,39,15,5,light);R(x-2,88,15,5,shadow);}
      P([[113,96],[113,61],[120,48],[132,40],[144,36],[156,40],[168,48],[175,61],[175,96]],dark);
      P([[117,96],[117,62],[124,50],[135,43],[144,40],[153,43],[164,50],[171,62],[171,96]],light);
      P([[123,96],[123,63],[130,52],[144,45],[158,52],[165,63],[165,96]],shadow);
      P([[128,96],[128,64],[130,57],[144,50],[158,57],[160,64],[160,96]],'#171827');
      R(128,89,32,7,'#77717b');R(128,92,32,2,'#aaa3a0');R(128,95,32,1,'#453f4d');
      R(128,85,32,3,'#4e4958');R(128,82,32,2,'#393643');
      // Stone voussoirs and iron guide rails frame the lift gate.
      for(const [x,y] of [[117,64],[122,54],[130,46],[142,41],[155,46],[163,54],[168,64]]) R(x,y,4,2,edge);
      R(124,64,4,32,dark);R(160,64,4,32,dark);
      R(126,64,1,29,edge);R(161,64,1,29,edge);
      // Heraldic banners, torch sconces, and the stone lock beside the portal.
      for(const x of [82,192]){
        R(x,45,14,28,dark);R(x+1,46,12,22,'#763c4b');P([[x+1,68],[x+7,76],[x+13,68]],'#763c4b');
        R(x-2,44,18,2,edge);P([[x+7,50],[x+10,55],[x+7,61],[x+4,55]],'#efc37b');
      }
      R(164,63,30,30,dark);R(166,65,26,26,light);R(169,68,20,20,shadow);
      // Moss, worn foundations and horizontal stone ledges.
      for(let x=0;x<288;x+=16){if(x>=128&&x<160)continue;R(x,93,15,3,shadow);if(hash(x,93,5)>.58){R(x+3,89,8,2,'#68865a');R(x+5,87,3,2,'#8ca66a');}}
    },{levels:26,inkMix:.5}));
  }
  function shrineGate(progress, unlocked) {
    const frame=Math.floor(Math.max(0,Math.min(1,progress))*8);
    return memo('fortress-gate'+frame+unlocked,()=>make(32,32,g=>{
      if(frame===8)return;
      const y=-frame*4, R=(x,a,w,h,c)=>{g.fillStyle=c;g.fillRect(x,a,w,h);};
      g.save();g.beginPath();g.rect(0,0,32,32);g.clip();
      // Heavy metal lattice, riveted crossbars and a lock plate, all rising together.
      for(let x=1;x<32;x+=6){R(x,y,4,29,'#211e2b');R(x+1,y,2,28,'#9b9ba6');R(x+2,y,1,28,'#d3ced0');
        g.fillStyle='#2c2935';g.beginPath();g.moveTo(x,y+27);g.lineTo(x+4,y+27);g.lineTo(x+2,y+32);g.fill();}
      for(const a of [3,15,25]){R(0,y+a,32,4,'#242130');R(0,y+a,32,1,'#bcb8b7');for(let x=3;x<32;x+=6)R(x,y+a+1,1,1,'#e1d5bd');}
      R(11,y+11,10,10,'#262330');R(12,y+12,8,8,unlocked?'#73bd9c':'#c99d57');R(15,y+14,2,4,'#34313c');
      if(unlocked)R(13,y+12,6,1,'#e3ffd7');
      g.restore();
    },{outline:false,levels:22,inkMix:.2}));
  }
  const well = () => memo('well', () => make(32, 32, (g) => { blob(g, 16, 18, 13, '#d8d4e0', '#9a96a8', '#5a566a', 11); const w = g.createRadialGradient(14, 16, 1, 16, 18, 9); w.addColorStop(0, '#a8e0ff'); w.addColorStop(1, '#2a6ab8'); g.fillStyle = w; g.beginPath(); g.ellipse(16, 18, 8.5, 6.5, 0, 0, 7); g.fill(); }));
  const flame = k => memo(`flame${k}`, () => make(16, 20, (g) => { const sx = [0, 1, -1][k]; const fg = g.createRadialGradient(8, 14, 1, 8, 11, 9); fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.3, '#fff070'); fg.addColorStop(0.65, '#ff9a2a'); fg.addColorStop(1, '#d83a1a'); g.fillStyle = fg; g.beginPath(); g.moveTo(8 + sx, 1 + k); g.quadraticCurveTo(14, 10, 12, 15); g.quadraticCurveTo(8, 19, 4, 15); g.quadraticCurveTo(2, 10, 8 + sx, 1 + k); g.fill(); }, {outline: false}));
  function heartIcon(v) { return memo(`hud${v}`, () => make(16, 15, (g) => { g.fillStyle = '#4a1a2a'; const path = () => { g.beginPath(); g.moveTo(8, 14); g.bezierCurveTo(0, 9, 0.5, 2, 5, 2.5); g.quadraticCurveTo(7, 3, 8, 5); g.quadraticCurveTo(9, 3, 11, 2.5); g.bezierCurveTo(15.5, 2, 16, 9, 8, 14); }; path(); g.fill(); if (v) { g.save(); path(); g.clip(); g.fillStyle = lin(g, 0, 2, 0, 14, ['#ffa0b0', '#f0304a', '#a01830']); g.fillRect(0, 0, v === 2 ? 16 : 8, 16); g.restore(); g.fillStyle = '#fff'; g.fillRect(4, 4.5, 2, 1.6); } })); }

  // ---------------------------------------------------------------- the room background -------------------
  // Everything that doesn't move is baked once per room (and rebuilt when a wall breaks or a bush is cut).
  function tideHut(v=0){
    return memo('tide-hut'+v,()=>make(80,86,g=>{
      const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
      const poly=(pts,c,edge='#473b32')=>{g.fillStyle=c;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();if(edge){g.strokeStyle=edge;g.lineWidth=1.5;g.stroke();}};
      // Raised platform, pilings and hand-woven walls.
      for(const x of [12,30,51,68]){R(x,56,5,27,'#604437');R(x,56,2,27,'#ac8451');}
      poly([[6,61],[73,61],[79,67],[1,67]],'#aa804d');R(3,67,74,4,'#6a4834');
      R(13,29,54,32,'#825b41');R(16,31,48,27,'#cfb17a');
      for(let y=33;y<57;y+=4)R(16,y,48,1,'#aa8855');
      for(const x of [14,34,63])R(x,30,3,32,'#694835');
      R(33,43,14,17,'#493a32');R(36,44,8,15,'#6d4a3b');
      R(20,41,9,8,'#325b65');R(51,41,9,8,'#325b65');R(21,42,6,2,'#90c6be');R(52,42,6,2,'#90c6be');
      // Curved reed roof with turquoise or ochre woven bands.
      const roof=v%2?['#b99a57','#dfc27d','#977646']:['#537e72','#8cb79a','#3c625a'];
      poly([[3,32],[12,20],[27,10],[40,1],[53,10],[68,20],[77,32],[63,34],[40,29],[17,34]],roof[0]);
      poly([[12,23],[40,3],[68,23],[57,23],[40,12],[23,23]],roof[1],null);
      for(let y=13;y<=28;y+=4){const d=(y-1)*.97;R(40-d,y,d*2,1,roof[2]);}
      poly([[3,32],[17,34],[40,29],[63,34],[77,32],[70,37],[40,34],[10,37]],'#704c37');
      R(39,1,2,10,'#d0c79b');R(28,61,24,2,'#edd5a0');
      // Coral-shell hanging ornaments and an open front step.
      for(const x of [17,61]){R(x,36,1,8,'#573e32');R(x-2,44,5,3,v%2?'#87ece1':'#f4c096');}
      R(30,66,20,4,'#bc8b53');R(32,70,16,3,'#8b5f41');
    },{levels:30,inkMix:.36}));
  }

  function room(game) {
    const d = game.def(), theme = d.theme, P = paletteOf(theme), W = 480, H = 320;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), im = g.createImageData(W, H), px = im.data;
    const tile = (tx, ty) => (tx < 0 || ty < 0 || tx >= 15 || ty >= 10) ? 'edge' : game.tile(tx, ty);
    const isPath = ch => ch === '=';
    const isWall = ch => ch === 'X' || ch === 'edge' && !outdoor(theme) || 'LBDGg'.includes(ch) || (ch === 'C' && !outdoor(theme));
    const pathF = (x, y) => { // smooth path field from the tiles around
      const fx = x / TS - 0.5, fy = y / TS - 0.5, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
      const v = (a, b) => (isPath(tile(a, b)) ? 1 : 0);
      return (v(x0, y0) * (1 - tx) + v(x0 + 1, y0) * tx) * (1 - ty) + (v(x0, y0 + 1) * (1 - tx) + v(x0 + 1, y0 + 1) * tx) * ty;
    };
    const set = (i, col) => { px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2]; px[i + 3] = 255; };
    const G = (P.grass || PAL.over.grass).map(hex), D = (P.dirt || PAL.over.dirt).map(hex), S = (P.stone || PAL.dun.stone).map(hex), M = (P.moss || PAL.dun.moss).map(hex);
    const ROCK = ['#3e3e4c', '#5a5a68', '#787884', '#9898a2', '#b8b8c0', '#d8d8dc'].map(hex), MOSS = PAL.dun.moss.map(hex);
    const waterCol = (theme==='coast'?['#125875','#247c97','#2e9da7','#50c6ba','#92e4d3','#e0fff0']:['#1e5aa8', '#2a72c8', '#3a8ad8', '#5ab0ec', '#a8dcff', '#e8f8ff']).map(hex);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4, tx = Math.floor(x / TS), ty = Math.floor(y / TS), ch = tile(tx, ty), lx = x % TS, ly = y % TS;
      const b = bayer(x, y);
      if(ch==='j'){
        // Weathered planks, staggered joins and nail heads on raised boardwalk.
        const plank=Math.floor(ly/8),join=(lx+(plank%2)*16)%32;
        const wood=[[153,102,61],[172,123,76],[190,140,90],[202,153,99]][(plank+tx+ty)%4];
        const edge=ly%8===7||join===31,grain=hash(x>>2,y,5)>.88;
        set(i,edge?[85,59,42]:((lx===3||lx===29)&&ly%8===3?[73,56,43]:grain?[wood[0]-12,wood[1]-9,wood[2]-5]:wood));continue;
      }
      if(ch==='s'){const k=(Math.floor(lx/8)+Math.floor(ly/8)+tx+ty)%3;set(i,lx%8===0||ly%8===0?[142,130,112]:[[201,185,155],[211,195,167],[193,179,155]][k]);continue;}
      if (outdoor(theme) && !isWall(ch) && ch !== 'w' && ch !== 'z' && ch !== '^') {
        // grass with sunlit patches and blades, or a dirt path with soft, worn edges
        const pf = pathF(x, y) + (vnoise(x, y, 7, 3) - 0.5) * 0.45;
        if (pf > 0.5) { const n = vnoise(x, y, 9, 5) * 0.7 + hash(x, y, 1) * 0.3 + b * 0.25; set(i, D[Math.max(0, Math.min(4, Math.floor(n * 4.2)))]); if (hash(x, y, 9) > 0.988) { set(i, D[4]); } continue; }
        // broad sunlit patches with only a little dithering at their edges, and clustered tufts of blades
        const sun = vnoise(x, y, 34, 1) * 0.72 + vnoise(x, y, 12, 2) * 0.28 + b * 0.07 - (pf > 0.38 ? 0.22 : 0);
        let k = Math.max(1, Math.min(4, Math.floor(sun * 4.4) + 1));
        const tuft = vnoise(x, y, 5, 14) > 0.66, h = hash(x, y, 4);
        if (tuft && h > 0.55) { k = (y + (x >> 1)) % 3 === 0 ? Math.max(0, k - 2) : Math.min(5, k + 1); }
        else if (h > 0.992) k = Math.min(5, k + 1);
        set(i, G[k]); continue;
      }
      if(ch==='I'){const glint=(lx+ly+tx*3+ty*5)%17===0;set(i,glint?[225,250,255]:lx===0||ly===0?[116,177,204]:[161,216,235]);continue;}
      if (ch === 'w' || ch==='z') { // water beneath raised huts
        let near = 99; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!['w','j','z','edge'].includes(tile(tx + dx, ty + dy))) near = Math.min(near, dx === 1 ? TS - lx : dx === -1 ? lx : dy === 1 ? TS - ly : ly);
        const k = near < 2 + vnoise(x, y, 4) * 3 ? 5 : near < 6 ? 4 : Math.min(3, Math.floor(1 + vnoise(x, y, 14, 6) * 2.6 + b * 0.4));
        set(i, theme==='coast'&&k<4&&(Math.floor(y+Math.sin(x*.11)*3)%19===0)&&hash(x>>3,y>>2,8)>.42?waterCol[Math.min(k+1,5)]:waterCol[k]); continue;
      }
      if (ch === '^') { // cliff: a grassy lip over a stone face with cracks and moss
        if (ly < 7) { set(i, G[Math.min(5, 2 + Math.floor((vnoise(x, y, 6) + b * 0.3) * 3))]); continue; }
        const face = vnoise(x, y * 2, 6, 8) * 0.6 + hash(x >> 2, y >> 3, 2) * 0.3 + b * 0.2 - (ly - 7) / 60;
        let col = ROCK[Math.max(0, Math.min(5, 1 + Math.floor(face * 4)))]; if (vnoise(x, y, 5, 11) > 0.66 && ly < 18) col = MOSS[1 + (hash(x, y) > 0.5 ? 1 : 0)]; if (hash(x, 0, 7) > 0.92) col = ROCK[0];
        set(i, ly === 7 ? G[0] : col); continue;
      }
      if (isWall(ch) || ch === 'edge') { // stone blocks: a lighter top face, then courses of brick
        const openBelow = !isWall(tile(tx, ty + 1)) && tile(tx, ty + 1) !== 'edge';
        if (!openBelow && !isWall(tile(tx, ty - 1)) && ty > 0) { // the near wall's top: textured stone with a lit rim
          const n = vnoise(x, y, 7, 15) + b * 0.25; let col = S[Math.min(5, 2 + Math.floor(n * 2.6))];
          if (ly < 2) col = S[0]; else if (ly < 4) col = S[5]; else if ((x + (y >> 3) * 5) % 18 === 0) col = S[1];
          set(i, col); continue;
        }
        if (!openBelow) { const n = vnoise(x, y, 8, 12) + b * 0.3; set(i, S[Math.min(5, 2 + Math.floor(n * 2.4))]); if (hash(x, y, 3) > 0.97) set(i, S[1]); continue; }
        const row = Math.floor(ly / 8), off = row % 2 ? 8 : 0, mortar = ly % 8 === 7 || (lx + off) % 16 === 15;
        const brick = hash(Math.floor((x + off) / 16), Math.floor(y / 8), 5);
        let col = mortar ? S[0] : S[Math.min(5, 1 + Math.floor(brick * 3 + vnoise(x, y, 4) * 0.8 + b * 0.3))];
        if (ly < 2) col = S[5]; if (!mortar && vnoise(x, y, 6, 21) > 0.72 && ly > 20) col = M[0];
        set(i, col); continue;
      }
      if (ch === 'p') { const k = ly < 4 ? 2 : ly < 8 ? 1 : 0; set(i, ly < 3 ? S[3] : [[10, 8, 18], [18, 14, 30], [30, 24, 44]][Math.min(2, k)]); continue; }
      // floors: irregular flagstones with dark joints and moss in the cracks
      const cs = theme === 'arena' ? 20 : 16, cx0 = Math.floor(x / cs), cy0 = Math.floor(y / cs);
      let d1 = 1e9, d2 = 1e9, id = 0;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        const fx = (cx0 + ox + 0.2 + hash(cx0 + ox, cy0 + oy, 1) * 0.6) * cs, fy = (cy0 + oy + 0.2 + hash(cx0 + ox, cy0 + oy, 2) * 0.6) * cs, dd = Math.hypot(x - fx, y - fy);
        if (dd < d1) { d2 = d1; d1 = dd; id = hash(cx0 + ox, cy0 + oy, 3); } else if (dd < d2) d2 = dd;
      }
      const edge = d2 - d1;
      let col;
      if (edge < 1.3) col = vnoise(x, y, 9, 4) > 0.58 ? M[0] : S[0];
      else { const n = id * 0.6 + vnoise(x, y, 5, 9) * 0.3 + b * 0.25 - (edge < 2.5 ? 0.15 : 0); col = S[Math.max(1, Math.min(4, 1 + Math.floor(n * 3.6)))]; if (vnoise(x, y, 7, 13) > 0.74 && edge < 4) col = M[1]; }
      // ambient occlusion under walls
      if (ly < 7 && isWall(tile(tx, ty - 1))) col = mix(col, [12, 8, 24], (7 - ly) / 12);
      set(i, col);
    }
    g.putImageData(im, 0, 0);
    // decorations: flowers, tufts, shadows, houses, bushes, doors and the rest
    const sprites = [];
    let houseN = 0;
    for (let ty = 0; ty < 10; ty++) for (let tx = 0; tx < 15; tx++) {
      const ch = tile(tx, ty), X = tx * TS, Y = ty * TS;
      if (outdoor(theme) && (ch === '.' || ch === ',') && !isPath(ch)) {
        const n = ch === ',' ? 6 : hash(tx, ty, 8) > 0.7 ? 2 : 0, F = P.flower;
        for (let k = 0; k < n; k++) { const fx = X + 4 + hash(tx, ty, k * 3) * 24, fy = Y + 4 + hash(tx, ty, k * 3 + 1) * 24, col = F[Math.floor(hash(tx, ty, k * 3 + 2) * F.length)]; g.fillStyle = '#2e6a30'; g.fillRect(fx, fy + 2, 1, 3); g.fillStyle = col; g.fillRect(fx - 1, fy, 3, 2); g.fillRect(fx, fy - 1, 1, 4); g.fillStyle = '#ffe070'; g.fillRect(fx, fy, 1, 1); }
      }
      if (ch === 'T') { g.fillStyle = 'rgba(10,30,10,.35)'; g.beginPath(); g.ellipse(X + 16, Y + 28, 22, 8, 0, 0, 7); g.fill(); }
      if(ch==='z'&&tile(tx-1,ty)!=='z'&&tile(tx,ty-1)!=='z'){
        g.drawImage(tideHut(tx<5?0:1),X-7,Y-18,78,86);
      }
      if(ch==='j'){
        // Visible supports at exposed boardwalk edges, not collision obstacles.
        for(const [dx,dy] of [[-1,0],[1,0],[0,1]])if(tile(tx+dx,ty+dy)==='w'){
          g.fillStyle='#654631';const px=X+(dx<0?0:dx>0?28:4),py=Y+(dy?27:5);g.fillRect(px,py,4,6);g.fillStyle='#d4ac74';g.fillRect(px,py,4,2);
          if(dy){g.fillStyle='#815737';g.fillRect(X+22,py,4,6);g.fillStyle='#d4ac74';g.fillRect(X+22,py,4,2);}
        }
      }
      if (ch === 'h' && tile(tx - 1, ty) !== 'h' && tile(tx, ty - 1) !== 'h') { g.fillStyle = 'rgba(10,30,10,.3)'; g.fillRect(X + 4, Y + 90, 92, 8); g.save();g.imageSmoothingEnabled=false;g.drawImage(house(['red', 'blue', 'brown', 'green'][houseN++ % 4]), X-8, Y-20, 112, 116);g.restore(); }
      if (ch === 'b') { g.fillStyle = 'rgba(10,30,10,.3)'; g.beginPath(); g.ellipse(X + 16, Y + 27, 14, 5, 0, 0, 7); g.fill(); g.drawImage(bush(theme), X, Y + 1); }
      if (ch === 'C' && outdoor(theme)) g.drawImage(boulder(true), X, Y + 1);
      if (ch === 'C' && !outdoor(theme)) { g.strokeStyle = '#1a1226'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X + 10, Y + 6); g.lineTo(X + 16, Y + 16); g.lineTo(X + 12, Y + 26); g.moveTo(X + 16, Y + 16); g.lineTo(X + 24, Y + 18); g.stroke(); }
      if (ch === 'K') { const kg = g.createRadialGradient(X + 16, Y + 18, 2, X + 16, Y + 18, 15); kg.addColorStop(0, '#000'); kg.addColorStop(1, 'rgba(0,0,0,.2)'); g.fillStyle = kg; g.beginPath(); g.ellipse(X + 16, Y + 18, 14, 12, 0, 0, 7); g.fill(); }
      if (ch === 'o') g.drawImage(well(), X, Y);
      if (ch === 'i') { g.fillStyle = lin(g, 0, Y + 12, 0, Y + 32, ['#b8aec8', '#5a5070']); g.fillRect(X + 11, Y + 14, 10, 17); g.fillStyle = '#3a3048'; g.fillRect(X + 9, Y + 12, 14, 4); }
      if (ch === 'u') { for (let k = 0; k < 4; k++) { g.fillStyle = S[4 - k] ? `rgb(${S[4 - k]})` : '#888'; g.fillRect(X + 3, Y + 3 + k * 7, 26, 5); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(X + 3, Y + 8 + k * 7, 26, 2); } }
      if ('LBGDg'.includes(ch) && !(game.state.room==='over:2,-2' && 'Gg'.includes(ch))) {
        g.fillStyle = '#1a1226'; g.beginPath(); g.moveTo(X + 3, Y + 32); g.lineTo(X + 3, Y + 10); g.quadraticCurveTo(X + 16, Y - 2, X + 29, Y + 10); g.lineTo(X + 29, Y + 32); g.fill();
        if (ch !== 'g') {
          g.fillStyle = ch === 'L' ? lin(g, 0, Y, 0, Y + 32, ['#b8784a', '#6a3e1e']) : ch === 'B' ? lin(g, 0, Y, 0, Y + 32, ['#8a3a5a', '#3e1428']) : lin(g, 0, Y, 0, Y + 32, ['#9a92b8', '#4e4668']);
          g.beginPath(); g.moveTo(X + 5, Y + 32); g.lineTo(X + 5, Y + 11); g.quadraticCurveTo(X + 16, Y + 1, X + 27, Y + 11); g.lineTo(X + 27, Y + 32); g.fill();
          if (ch === 'L') { g.fillStyle = '#ffd34d'; g.fillRect(X + 12, Y + 16, 8, 8); g.fillStyle = '#1a1226'; g.fillRect(X + 15, Y + 18, 2, 4); }
          if (ch === 'B') { g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(X + 16, Y + 17, 6, 0, 7); g.fill(); g.fillStyle = '#3e1428'; g.fillRect(X + 13, Y + 15, 2, 2); g.fillRect(X + 17, Y + 15, 2, 2); }
          if (ch === 'G') { g.strokeStyle = P.rune || '#4af0c8'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(X + 16, Y + 8); g.lineTo(X + 16, Y + 30); g.moveTo(X + 10, Y + 16); g.lineTo(X + 16, Y + 20); g.lineTo(X + 22, Y + 16); g.stroke(); }
        }
      }
      if (ch === 'X' && outdoor(theme) && ty > 0 && hash(tx, ty, 2) > 0.5) { g.strokeStyle = '#4af0c8'; g.globalAlpha = 0.8; g.lineWidth = 1; g.beginPath(); g.moveTo(X + 8, Y + 12); g.lineTo(X + 16, Y + 8); g.lineTo(X + 24, Y + 12); g.moveTo(X + 16, Y + 8); g.lineTo(X + 16, Y + 22); g.stroke(); g.globalAlpha = 1; }
    }
    if(game.state.room==='over:2,-2')g.drawImage(shrine(),3*TS,0);
    if(game.state.room==='over:-1,0')g.drawImage(archive(),3*TS,TS);
    // trees stand in the scene (drawn by the renderer so you can walk behind them)
    if(theme==='coast'){
      // Reef grasses and coral silhouettes in shallow water; a moored canoe.
      for(let ty=0;ty<10;ty++)for(let tx=0;tx<15;tx++){
        if(tile(tx,ty)!=='w'||hash(tx,ty,24)<.70)continue;
        const x=tx*TS+8+hash(tx,ty,26)*12,y=ty*TS+12+hash(tx,ty,27)*10;
        g.fillStyle='rgba(15,91,100,.40)';g.beginPath();g.ellipse(x,y,7,3,0,0,Math.PI*2);g.fill();
        g.strokeStyle='rgba(159,236,183,.45)';g.lineWidth=1.5;g.beginPath();g.moveTo(x,y);g.lineTo(x-3,y-8);g.moveTo(x,y);g.lineTo(x+4,y-6);g.moveTo(x,y);g.lineTo(x+1,y-10);g.stroke();
      }
      if(d.name==='Tideglass harbour'){
        const x=43,y=175;g.save();g.translate(x,y);g.rotate(-.16);
        g.fillStyle='rgba(7,49,65,.40)';g.beginPath();g.ellipse(0,4,13,29,0,0,Math.PI*2);g.fill();
        g.fillStyle='#634232';g.beginPath();g.moveTo(0,-27);g.quadraticCurveTo(23,0,0,27);g.quadraticCurveTo(-23,0,0,-27);g.closePath();g.fill();
        g.fillStyle='#c39658';g.beginPath();g.moveTo(0,-21);g.quadraticCurveTo(16,0,0,21);g.quadraticCurveTo(-16,0,0,-21);g.closePath();g.fill();
        g.fillStyle='#755039';g.fillRect(-8,-7,16,3);g.fillRect(-8,5,16,3);g.strokeStyle='#d8c094';g.lineWidth=1.5;g.beginPath();g.moveTo(4,-17);g.lineTo(19,-23);g.stroke();g.restore();
      }
    }
    for (let ty = 0; ty < 10; ty++) for (let tx = 0; tx < 15; tx++) if (tile(tx, ty) === 'T') sprites.push({x: tx * TS + 16 - 32, y: ty * TS + 32 - 76 + 2, foot: ty * TS + 30, img: tree(Math.floor(hash(tx, ty, 6) * 3), theme)});
    return {canvas: c, trees: sprites};
  }

  const api = {A, TS, hero, slime, bat, archer, knight, warden, riftmaw,riftFire,person, chest, sign, item, eye, crystal, tree, bush, boulder, house, tideHut, forge, archive, shrine, shrineGate, well, flame, heartIcon, room, PAL};
  root.ValeArt = api;
})(typeof self !== 'undefined' ? self : this);


