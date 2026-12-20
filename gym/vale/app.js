// Ember Vale page: draws the game at 240 × 160 (scaled up crisply), reads keyboard and touch, runs the agent.
(function () {
  'use strict';
  const $ = id => document.getElementById(id), V = Vale, ART = ValeArt, T = 16;
  const cv = $('screen'), ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
  const SAVE = 'ember-vale-v1';

  // ---- theme toggle (shared with the rest of the site) ----
  const setThemeLabel = () => { $('mode-toggle').textContent = document.documentElement.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode'; };
  $('mode-toggle').addEventListener('click', () => { const n = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = n; try { localStorage.setItem('portfolio-theme', n); } catch {} setThemeLabel(); });
  setThemeLabel();

  // ---- modes ----
  let mode = 'quest', g = null, agent = null, speed = 1;
  function start(m, fresh = false) {
    mode = m;
    for (const b of document.querySelectorAll('#modes button')) b.classList.toggle('on', b.dataset.mode === m);
    $('agent-panel').hidden = m !== 'agent'; $('quest-bar').hidden = m !== 'quest';
    g = V.create({mode: m === 'quest' ? 'quest' : 'arena', seed: (Date.now() & 0xffff) || 1});
    if (m === 'quest' && !fresh) { try { const d = JSON.parse(localStorage.getItem(SAVE)); if (d) g.load(d); } catch {} }
    agent = m === 'agent' ? ValeAgent.create() : null;
    fx = []; trans = null; banner = {text: g.def().name, t: 120}; shake = 0;
  }
  for (const b of document.querySelectorAll('#modes button')) b.addEventListener('click', () => start(b.dataset.mode));
  $('new-quest').addEventListener('click', () => { if (confirm('Start the quest over? Your progress will be lost.')) { try { localStorage.removeItem(SAVE); } catch {} start('quest', true); } });
  $('agent-restart').addEventListener('click', () => start('agent'));
  $('agent-speed').addEventListener('change', e => { speed = +e.target.value; });

  // ---- input: keyboard ----
  const keys = new Set();
  const MAP = {ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right',
    j: 'attack', J: 'attack', z: 'attack', Z: 'attack', Enter: 'attack', k: 'use', K: 'use', x: 'use', X: 'use', l: 'shield', L: 'shield', c: 'shield', C: 'shield', Shift: 'shield', q: 'next', Q: 'next', Tab: 'next'};
  // a tap shorter than one frame still counts: presses are latched until the game has read them
const tapped = new Set();
  addEventListener('keydown', e => { const k = MAP[e.key]; if (!k) return; if (document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return; keys.add(k); tapped.add(k); e.preventDefault(); });
  addEventListener('keyup', e => { const k = MAP[e.key]; if (k) keys.delete(k); });
  // ---- input: touch (a stick for eight directions, and four buttons) ----
  const touch = {dx: 0, dy: 0, attack: false, use: false, shield: false, next: false};
  const stick = $('stick'), knob = $('knob');
  function stickAt(e) {
    const r = stick.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, m = r.width / 2;
    const l = Math.hypot(x, y), k = l > m ? m / l : 1;
    knob.style.transform = `translate(${x * k}px, ${y * k}px)`;
    // snap to eight directions with a dead zone, like a d-pad
    if (l < m * 0.25) { touch.dx = touch.dy = 0; return; }
    const a = Math.round(Math.atan2(y, x) / (Math.PI / 4)) * (Math.PI / 4);
    touch.dx = Math.round(Math.cos(a) * 100) / 100; touch.dy = Math.round(Math.sin(a) * 100) / 100;
  }
  stick.addEventListener('pointerdown', e => { try { stick.setPointerCapture(e.pointerId); } catch {} stickAt(e); e.preventDefault(); });
  stick.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch' || stick.hasPointerCapture(e.pointerId)) stickAt(e); });
  for (const ev of ['pointerup', 'pointercancel']) stick.addEventListener(ev, () => { touch.dx = touch.dy = 0; knob.style.transform = ''; });
  for (const b of document.querySelectorAll('.pad-btn')) {
    const k = b.dataset.k;
    b.addEventListener('pointerdown', e => { try { b.setPointerCapture(e.pointerId); } catch {} touch[k] = true; tapped.add(k); b.classList.add('down'); e.preventDefault(); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => { touch[k] = false; b.classList.remove('down'); });
  }
  function humanInput() {
    let dx = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0) + touch.dx, dy = (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0) + touch.dy;
    const held = k => keys.has(k) || touch[k] || tapped.has(k);
    const out = {dx: Math.max(-1, Math.min(1, dx)), dy: Math.max(-1, Math.min(1, dy)), attack: held('attack'), use: held('use'), shield: held('shield'), next: held('next')};
    tapped.clear();
    return out;
  }

  // ---- effects from game events ----
  let fx = [], trans = null, banner = null, shake = 0;
  const buffer = document.createElement('canvas'); buffer.width = 240; buffer.height = 160;
  function spark(x, y, cols, n = 8, spd = 1.2, life = 18) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = spd * (0.5 + Math.random()); fx.push({x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, col: cols[i % cols.length], size: 2}); } }
  function handle(e) {
    switch (e.type) {
      case 'hit': spark(e.x, e.y, ['#ffffff', '#ffd34d'], 8); break;
      case 'clank': spark(e.x, e.y, ['#ffd34d', '#ffffff'], 6, 1.6, 10); fx.push({ring: true, x: e.x, y: e.y, r: 2, life: 10, max: 10, col: '#ffd34d'}); break;
      case 'block': spark(e.x, e.y, ['#8cc8ff', '#ffffff'], 6, 1.4, 12); fx.push({ring: true, x: e.x, y: e.y, r: 3, life: 12, max: 12, col: '#8cc8ff'}); break;
      case 'deflect': spark(e.x, e.y, ['#ffffff', '#c8e8ff'], 8, 1.8, 12); break;
      case 'die': spark(e.x, e.y, ['#ffffff', '#c8c0e8', '#8a80a8'], 14, 1, 24); break;
      case 'cut': spark(e.x, e.y, ['#5aa83a', '#a6dc7a', '#3a7a2a'], 10, 1, 22); break;
      case 'blast': fx.push({ring: true, x: e.x, y: e.y, r: 4, grow: 2.2, life: 14, max: 14, col: '#ffd34d', w: 4}); spark(e.x, e.y, ['#ff8a3a', '#ffd34d', '#ffffff', '#5a5a5a'], 22, 2, 22); shake = 8; break;
      case 'secret': for (let i = 0; i < 3; i++) fx.push({ring: true, x: e.x, y: e.y, r: 2 + i * 4, grow: 0.8, life: 30, max: 30, col: '#fff1a0'}); break;
      case 'quake': shake = 10; spark(e.x, e.y + 12, ['#8a8478', '#b8b2a4'], 12, 1.4, 20); break;
      case 'hurt': shake = 4; break;
      case 'spin': fx.push({ring: true, x: g.state.player.x + 5, y: g.state.player.y + 5, r: 6, grow: 1.1, life: 14, max: 14, col: '#ffffff'}); break;
      case 'charged': spark(g.state.player.x + 5, g.state.player.y + 5, ['#ffffff', '#fff1a0'], 8, 0.8, 14); break;
      case 'gate': case 'crystal': case 'unlock': for (let i = 0; i < 4; i++) fx.push({ring: true, x: e.x, y: e.y, r: 2 + i * 3, grow: 1, life: 28, max: 28, col: '#8cf0ff'}); break;
      case 'room':
        if (e.from) {
          trans = {img: null, dir: e.how, t: 0};
          const c = document.createElement('canvas'); c.width = 240; c.height = 160; c.getContext('2d').drawImage(buffer, 0, 0); trans.img = c;
          banner = {text: g.def().name, t: 110};
          if (mode === 'quest') { try { localStorage.setItem(SAVE, JSON.stringify(g.save())); } catch {} }
        }
        break;
      case 'chest': case 'boss': case 'win': if (mode === 'quest') { try { localStorage.setItem(SAVE, JSON.stringify(g.save())); } catch {} } break;
    }
  }

  // ---- drawing ----
  const cx = e => e.x + e.w / 2, cy = e => e.y + e.h / 2;
  function drawRoomTiles(c, frame) {
    const d = g.def(), theme = d.theme, trees = [];
    for (let y = 0; y < 10; y++) for (let x = 0; x < 15; x++) {
      const ch = g.tile(x, y);
      c.drawImage(ART.tile(ch === 'h' ? '.' : ch, theme === 'forest' ? 'forest' : theme, frame, (x * 7 + y * 13) % 12), x * T, y * T);
      if (ch === 'T') trees.push({y: y * T + 15, draw: () => c.drawImage(ART.treeCanopy(theme === 'forest' ? 'forest' : 'over'), x * T - 2, y * T - 6)});
    }
    // houses, one per 3 × 3 block
    const roofs = ['#c84a3a', '#3b6fb6', '#8a5a32', '#5fae4e'];
    let n = 0;
    for (let y = 0; y < 10; y++) for (let x = 0; x < 15; x++) if (g.tile(x, y) === 'h' && g.tile(x - 1, y) !== 'h' && g.tile(x, y - 1) !== 'h') c.drawImage(ART.house(roofs[n++ % 4]), x * T, y * T);
    return trees;
  }
  function blink(e) { return e.ifr > 0 && Math.floor(e.ifr / 3) % 2; }
  function drawEntity(c, e, t) {
    const x = Math.round(e.x), y = Math.round(e.y);
    switch (e.k) {
      case 'slime': { if (blink(e)) return; const s = ART.sprite(e.st === 'hop' ? 'slime_b' : 'slime_a', 'slime'); c.drawImage(s, x - 2, y - 2); break; }
      case 'bat': { if (blink(e)) return; c.drawImage(ART.sprite(Math.floor(t / 6) % 2 ? 'bat_a' : 'bat_b', 'bat'), x - 2, y - 1 + Math.sin(t / 5) * 1.5); break; }
      case 'archer': {
        if (blink(e)) return;
        c.drawImage(ART.sprite('archer', 'archer', e.face === 'left'), x - 3, y - 4);
        if (e.st === 'aim') { c.fillStyle = Math.floor(t / 4) % 2 ? '#ff4a4a' : '#ffd34d'; c.fillRect(x + 3, y - 9, 4, 4); }
        break;
      }
      case 'knight': {
        if (blink(e)) return;
        c.drawImage(ART.sprite('knight', 'knight', e.face === 'left'), x - 2, y - 4);
        // its shield, on the side it faces
        const [fx, fy] = V.FACE[e.face], sx = cx(e) + fx * 7 - 3, sy = cy(e) + fy * 7 - 4;
        c.fillStyle = '#1c1424'; c.fillRect(sx - 1, sy - 1, fx ? 5 : 8, fx ? 10 : 5); c.fillStyle = e.stun ? '#8a8a9a' : '#4a6ab8'; c.fillRect(sx, sy, fx ? 3 : 6, fx ? 8 : 3);
        break;
      }
      case 'warden': {
        const ov = e.st === 'stunned' ? {r: Math.floor(t / 6) % 2 ? '#ff6a3a' : '#ffd34d', y: '#5a5448'} : e.st === 'windup' ? {y: Math.floor(t / 3) % 2 ? '#ff3a3a' : '#ffd34d'} : null;
        if (blink(e) && e.st !== 'stunned') return;
        const shakeX = e.st === 'windup' ? (t % 2 ? 1 : -1) : 0;
        c.drawImage(ART.sprite('warden', 'warden', false, ov), x - 2 + shakeX, y - 4);
        break;
      }
      case 'npc': c.drawImage(ART.sprite(e.who === 'elder' ? 'elder' : 'girl', e.who === 'elder' ? 'elder' : 'girl'), x, y - 2); break;
      case 'heir': c.drawImage(ART.sprite('heir', 'heir'), x, y - 2); break;
      case 'sign': c.fillStyle = '#1c1424'; c.fillRect(x + 2, y + 2, 12, 9); c.fillRect(x + 7, y + 10, 2, 5); c.fillStyle = '#c8945a'; c.fillRect(x + 3, y + 3, 10, 7); c.fillStyle = '#8a5a32'; c.fillRect(x + 5, y + 5, 6, 1); c.fillRect(x + 5, y + 7, 4, 1); break;
      case 'chest': {
        c.fillStyle = '#1c1424'; c.fillRect(x + 1, y + 3, 14, 12);
        c.fillStyle = e.open ? '#5a3a1a' : '#a8642a'; c.fillRect(x + 2, y + 4, 12, 10);
        c.fillStyle = '#ffd34d'; c.fillRect(x + 2, y + 8, 12, 1); if (!e.open) c.fillRect(x + 7, y + 7, 2, 3);
        if (e.open) { c.fillStyle = '#2a1a0a'; c.fillRect(x + 3, y + 5, 10, 3); }
        break;
      }
      case 'eye': { const open = !g.state.flags.gate; c.fillStyle = '#1c1424'; c.fillRect(x + 3, y + 4, 10, 8); c.fillStyle = open ? '#ffffff' : '#6a6a8a'; c.fillRect(x + 4, y + 5, 8, 6); if (open) { c.fillStyle = '#c83a3a'; c.fillRect(x + 6 + Math.round(Math.sin(t / 30)), y + 6, 4, 4); c.fillStyle = '#1c1424'; c.fillRect(x + 7 + Math.round(Math.sin(t / 30)), y + 7, 2, 2); } break; }
      case 'crystal': { const on = g.state.flags.crystal; c.fillStyle = '#1c1424'; c.beginPath(); c.moveTo(x + 8, y); c.lineTo(x + 14, y + 8); c.lineTo(x + 8, y + 16); c.lineTo(x + 2, y + 8); c.fill(); c.fillStyle = on ? '#8cf0a0' : (Math.floor(t / 20) % 2 ? '#8cc8ff' : '#6aa8f0'); c.beginPath(); c.moveTo(x + 8, y + 2); c.lineTo(x + 12, y + 8); c.lineTo(x + 8, y + 14); c.lineTo(x + 4, y + 8); c.fill(); c.fillStyle = '#ffffff'; c.fillRect(x + 7, y + 5, 1, 3); break; }
      case 'pickup': { if (e.life < 120 && Math.floor(e.life / 4) % 2) return; c.drawImage(ART.item(e.item, t), x - 1, y - 1 + Math.round(Math.sin((t + x) / 8))); break; }
      case 'arrow': {
        const [fx, fy] = V.FACE[e.face] || [Math.sign(e.vx), Math.sign(e.vy)];
        c.strokeStyle = '#1c1424'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx(e) - fx * 6, cy(e) - fy * 6); c.lineTo(cx(e) + fx * 5, cy(e) + fy * 5); c.stroke();
        c.strokeStyle = e.mine ? '#e8d8a8' : '#c84a3a'; c.lineWidth = 1; c.beginPath(); c.moveTo(cx(e) - fx * 6, cy(e) - fy * 6); c.lineTo(cx(e) + fx * 5, cy(e) + fy * 5); c.stroke();
        c.fillStyle = '#c8c8d8'; c.fillRect(cx(e) + fx * 5 - 1, cy(e) + fy * 5 - 1, 2, 2);
        break;
      }
      case 'rock': c.fillStyle = '#1c1424'; c.fillRect(x - 1, y - 1, 10, 10); c.fillStyle = '#8a8478'; c.fillRect(x, y, 8, 8); c.fillStyle = '#b8b2a4'; c.fillRect(x + 1, y + 1, 3, 2); break;
      case 'bomb': { const fl = e.fuse < 36 && Math.floor(e.fuse / 3) % 2; c.drawImage(ART.item('bombs'), x - 1, y - 2); if (fl) { c.fillStyle = 'rgba(255,80,60,.6)'; c.fillRect(x, y, 10, 10); } break; }
      case 'blast': break;
      case 'boomerang': { c.save(); c.translate(cx(e), cy(e)); c.rotate(t * 0.5); c.drawImage(ART.item('boomerang'), -6, -6); c.restore(); break; }
    }
    if (e.stun > 0 && e.enemy) for (let i = 0; i < 3; i++) { const a = t / 8 + i * 2.1; c.fillStyle = '#ffd34d'; c.fillRect(cx(e) + Math.cos(a) * 7 - 1, e.y - 4 + Math.sin(a) * 2, 2, 2); }
  }
  function drawPlayer(c, t) {
    const P = g.state.player, s = P.sword;
    if (P.ifr > 0 && Math.floor(P.ifr / 3) % 2 && P.hp > 0) return;
    const hx = Math.round(P.x - 3), hy = Math.round(P.y - 6), [fx, fy] = V.FACE[P.face], px = cx(P), py = cy(P);
    const step = Math.floor(P.walk / 8) % 2;
    // the sword: wind-up behind, a sweep across the front, held forward while charging, a full turn in the spin
    const a0 = Math.atan2(fy, fx);
    let ang = null, len = 13;
    if (s.st === 'windup') ang = a0 - 1.5;
    else if (s.st === 'swing') ang = a0 - 1.3 + 2.6 * Math.min(1, s.t / 6);
    else if (s.st === 'charge') { ang = a0; len = 11; }
    else if (s.st === 'spin') ang = a0 + (s.t / 30) * Math.PI * 2.2;
    const drawSword = () => {
      if (ang == null) return;
      const ax = px + Math.cos(ang) * 4, ay = py + Math.sin(ang) * 4, bx = px + Math.cos(ang) * (4 + len), by = py + Math.sin(ang) * (4 + len);
      c.strokeStyle = '#1c1424'; c.lineWidth = 4; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
      c.strokeStyle = s.st === 'charge' && s.charge >= 36 && Math.floor(t / 3) % 2 ? '#fff1a0' : '#e8eef8'; c.lineWidth = 2; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
      c.fillStyle = '#c8a040'; c.fillRect(Math.round(ax) - 2, Math.round(ay) - 2, 4, 4);
      if (s.st === 'swing' || s.st === 'spin') { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.beginPath(); c.arc(px, py, 4 + len, ang - (s.st === 'spin' ? 2.2 : 1.2), ang); c.stroke(); }
    };
    const shieldDraw = () => {
      const up = P.shieldUp, sx = up ? px + fx * 8 : px - (fx || 1) * 6 + (fy ? -6 : 0), sy = up ? py + fy * 8 - 2 : py - 1;
      const w = up ? (fx ? 4 : 9) : 5, h = up ? (fx ? 10 : 5) : 7;
      c.fillStyle = '#1c1424'; c.fillRect(Math.round(sx - w / 2) - 1, Math.round(sy - h / 2) - 1, w + 2, h + 2);
      c.fillStyle = '#4a6ab8'; c.fillRect(Math.round(sx - w / 2), Math.round(sy - h / 2), w, h);
      c.fillStyle = '#c8d8f0'; c.fillRect(Math.round(sx) - 1, Math.round(sy) - 1, 2, 2);
    };
    const behind = fy < 0 || (s.st === 'spin' && Math.sin(ang) < 0);
    if (behind) drawSword();
    if (P.face === 'up' && !P.shieldUp) shieldDraw();
    c.drawImage(ART.hero(P.face, step), hx, hy);
    if (P.face !== 'up' || P.shieldUp) shieldDraw();
    if (!behind) drawSword();
    if (s.st === 'charge' && s.charge >= 36) { c.fillStyle = '#fff1a0'; c.fillRect(Math.round(px + Math.cos(t / 3) * 9), Math.round(py + Math.sin(t / 3) * 9), 2, 2); }
  }
  function drawHUD(c, t) {
    const P = g.state.player;
    // hearts: each holds two points of health
    for (let i = 0; i < P.maxHp / 2; i++) {
      const v = Math.max(0, Math.min(2, P.hp - i * 2)), x = 4 + (i % 8) * 9, y = 3 + Math.floor(i / 8) * 8;
      c.fillStyle = '#1c1424'; c.fillRect(x, y + 1, 8, 5); c.fillRect(x + 1, y, 2, 7); c.fillRect(x + 5, y, 2, 7); c.fillRect(x + 2, y + 6, 4, 2);
      c.fillStyle = '#5a2a3a'; c.fillRect(x + 1, y + 2, 6, 3); c.fillRect(x + 2, y + 5, 4, 1);
      c.fillStyle = '#e83a4a'; if (v >= 1) { c.fillRect(x + 1, y + 2, 3, 3); c.fillRect(x + 2, y + 5, 2, 1); } if (v >= 2) { c.fillRect(x + 4, y + 2, 3, 3); c.fillRect(x + 4, y + 5, 2, 1); }
    }
    // the item box and counts
    c.fillStyle = 'rgba(28,20,36,.75)'; c.fillRect(196, 2, 42, 20); c.strokeStyle = '#f8f8e8'; c.lineWidth = 1; c.strokeRect(198.5, 4.5, 16, 16);
    if (P.sel) c.drawImage(ART.item(P.sel), 201, 7);
    c.fillStyle = '#f8f8e8'; c.font = '7px monospace'; c.textAlign = 'left';
    const count = P.sel === 'bow' ? P.arrows : P.sel === 'bombs' ? P.bombs : '';
    if (count !== '') c.fillText(String(count), 217, 12);
    c.fillText('◆' + P.rupees, 217, 20); if (P.keys) { c.fillStyle = '#ffd34d'; c.fillText('k' + P.keys, 4, 22); }
    if (mode !== 'quest') { c.fillStyle = 'rgba(28,20,36,.75)'; c.fillRect(84, 2, 72, 11); c.fillStyle = '#f8f8e8'; c.textAlign = 'center'; c.fillText(g.state.won ? 'ALL WAVES CLEARED' : `WAVE ${g.state.wave} / 4`, 120, 10); }
  }
  function wrap(text, width) { const words = text.split(' '), lines = []; let line = ''; for (const w of words) { if ((line + ' ' + w).trim().length > width) { lines.push(line.trim()); line = w; } else line += ' ' + w; } if (line.trim()) lines.push(line.trim()); return lines; }
  function drawMsg(c, t) {
    const m = g.state.msg; if (!m) return;
    c.fillStyle = '#f8f8e8'; c.fillRect(6, 112, 228, 44); c.strokeStyle = '#1c1424'; c.lineWidth = 2; c.strokeRect(7, 113, 226, 42);
    c.fillStyle = '#1c1424'; c.font = '8px monospace'; c.textAlign = 'left';
    wrap(m.lines[m.i], 36).slice(0, 4).forEach((l, i) => c.fillText(l, 12, 124 + i * 9));
    if (Math.floor(t / 15) % 2) c.fillText('▼', 222, 152);
  }
  let frame = 0;
  function render() {
    const t = frame, c = buffer.getContext('2d'); c.imageSmoothingEnabled = false;
    const anim = Math.floor(t / 20) % 2;
    c.save();
    if (shake > 0) { c.translate(Math.round((Math.random() - 0.5) * shake), Math.round((Math.random() - 0.5) * shake)); shake *= 0.85; if (shake < 0.5) shake = 0; }
    c.fillStyle = '#1c1424'; c.fillRect(-10, -10, 260, 180);
    const trees = drawRoomTiles(c, anim);
    // everything that stands, sorted by its feet so you can walk behind trees and creatures
    const drawables = trees.slice();
    for (const e of g.state.ents) drawables.push({y: e.y + e.h, draw: () => drawEntity(c, e, t)});
    drawables.push({y: g.state.player.y + g.state.player.h, draw: () => drawPlayer(c, t)});
    drawables.sort((a, b) => a.y - b.y).forEach(d => d.draw());
    // effects
    for (const p of fx) {
      p.life--;
      c.globalAlpha = Math.max(0, p.life / p.max);
      if (p.ring) { p.r += p.grow || 0.6; c.strokeStyle = p.col; c.lineWidth = p.w || 1.5; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.stroke(); }
      else { p.x += p.vx; p.y += p.vy; p.vx *= 0.9; p.vy *= 0.9; c.fillStyle = p.col; c.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size); }
    }
    c.globalAlpha = 1; fx = fx.filter(p => p.life > 0);
    for (const e of g.state.ents) if (e.k === 'blast') { const r = 8 + e.t * 1.3; c.fillStyle = `rgba(255,${200 - e.t * 6},80,${0.7 - e.t / 30})`; c.beginPath(); c.arc(cx(e), cy(e), r, 0, 7); c.fill(); }
    c.restore();
    drawHUD(c, t);
    if (banner && banner.t > 0) { banner.t--; c.globalAlpha = Math.min(1, banner.t / 20); c.fillStyle = 'rgba(28,20,36,.75)'; c.fillRect(40, 30, 160, 14); c.fillStyle = '#f8f8e8'; c.font = '8px monospace'; c.textAlign = 'center'; c.fillText(banner.text, 120, 40); c.globalAlpha = 1; }
    drawMsg(c, t);
    if (g.state.over) { c.fillStyle = 'rgba(28,20,36,.7)'; c.fillRect(0, 60, 240, 34); c.fillStyle = '#f8f8e8'; c.font = '8px monospace'; c.textAlign = 'center'; c.fillText(`Defeated on wave ${g.state.wave}`, 120, 74); c.fillText(mode === 'agent' ? 'Press Restart to run it again' : 'Choose a mode above to try again', 120, 86); }
    // the screen: slide in from the previous room, or fade after a warp
    ctx.imageSmoothingEnabled = false;
    if (trans && trans.img) {
      const k = Math.min(1, trans.t / 18), d = trans.dir;
      if (d === 'warp') { ctx.drawImage(buffer, 0, 0); ctx.fillStyle = `rgba(0,0,0,${1 - k})`; ctx.fillRect(0, 0, 240, 160); }
      else {
        const [vx, vy] = d === 'right' ? [-1, 0] : d === 'left' ? [1, 0] : d === 'down' ? [0, -1] : [0, 1];
        ctx.drawImage(trans.img, Math.round(vx * 240 * k), Math.round(vy * 160 * k));
        ctx.drawImage(buffer, Math.round(-vx * 240 * (1 - k)), Math.round(-vy * 160 * (1 - k)));
      }
    } else ctx.drawImage(buffer, 0, 0);
  }

  // ---- the agent's panel ----
  function agentPanel() {
    if (!agent || frame % 6) return;
    const th = agent.thought, st = g.state, P = st.player;
    $('ag-state').textContent = th.state; $('ag-weapon').textContent = th.weapon; $('ag-target').textContent = th.target || '–'; $('ag-why').textContent = th.why;
    $('ag-stats').textContent = `Wave ${st.wave}/4 · health ${P.hp}/${P.maxHp} · defeated ${st.stats.kills} · blocked ${st.stats.blocked} · spin-deflected ${st.stats.deflected} · arrows ${P.arrows} · bombs ${P.bombs}`;
    const foes = st.ents.filter(e => e.enemy).map(e => `${e.k}: ${e.stun ? 'stunned' : e.st}`).join(' · ');
    $('ag-foes').textContent = foes || 'none';
  }

  // ---- loop: fixed 60 steps a second ----
  let acc = 0, last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    acc += Math.min(100, now - last); last = now;
    while (acc >= 1000 / 60) {
      acc -= 1000 / 60;
      for (let k = 0; k < (mode === 'agent' ? speed : 1); k++) {
        if (trans) { trans.t++; if (trans.t > 18) trans = null; break; }
        g.input = agent ? agent.act(g) : humanInput();
        g.step();
        for (const e of g.events) handle(e);
        g.events.length = 0;
        if (trans && trans.dir === 'warp') break;
      }
      frame++;
    }
    render(); agentPanel();
  }
  start('quest');
  requestAnimationFrame(loop);
})();
