'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('board'), ctx = canvas.getContext('2d'), overlay = $('overlay');
  const VW = 320, VH = 240, T = 16;                         // virtual screen: 20 × 15 tiles
  const buffer = document.createElement('canvas'); buffer.width = VW; buffer.height = VH;
  const bx = buffer.getContext('2d'); bx.imageSmoothingEnabled = false;
  const SP = CoinSprites.buildAll(), COL = CoinSprites.COLORS;
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };

  // ---- Theme and sound toggles -------------------------------------------------------------
  const themeBtn = $('mode-toggle');
  const label = () => { themeBtn.textContent = document.documentElement.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode'; };
  themeBtn.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next; try { localStorage.setItem('portfolio-theme', next); } catch {}
    label();
  });
  label();
  let soundOn = store.get('coin-sound', true), audio = null;
  const soundBtn = $('sound');
  const soundLabel = () => { soundBtn.textContent = soundOn ? 'Sound on' : 'Sound off'; };
  soundBtn.addEventListener('click', () => { soundOn = !soundOn; store.set('coin-sound', soundOn); soundLabel(); });
  soundLabel();

  // small square-wave effects, made on the fly
  function tone(freqs, dur = .08, type = 'square', vol = .05) {
    if (!soundOn) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const t0 = audio.currentTime;
      freqs.forEach((f, i) => {
        const o = audio.createOscillator(), g = audio.createGain();
        o.type = type; o.frequency.setValueAtTime(f, t0 + i * dur);
        g.gain.setValueAtTime(vol, t0 + i * dur); g.gain.exponentialRampToValueAtTime(.0001, t0 + (i + 1) * dur);
        o.connect(g); g.connect(audio.destination); o.start(t0 + i * dur); o.stop(t0 + (i + 1) * dur + .02);
      });
    } catch {}
  }
  const SOUNDS = {
    jump: () => tone([392, 523], .05), coin: () => tone([988, 1319], .06), stomp: () => tone([220, 165], .05),
    break: () => tone([180, 120, 90], .04, 'sawtooth', .04), bump: () => tone([150], .06), kick: () => tone([330, 440], .04),
    die: () => tone([494, 440, 392, 330, 262, 196], .1), goal: () => tone([523, 659, 784, 1047, 784, 1047], .09),
    life: () => tone([659, 784, 1319, 1047, 1175, 1568], .07), tick: () => tone([1760], .02, 'square', .02),
    over: () => tone([392, 330, 262, 196], .18), cleared: () => {},
  };

  // ---- Game state -------------------------------------------------------------------------------
  let game = new Platformer.Game(), state = 'title', best = store.get('coin-best', 0), frame = 0;
  $('s-best').textContent = best.toLocaleString('en-GB');
  const input = {left: false, right: false, jump: false, run: false};

  // ---- Drawing ----------------------------------------------------------------------------------
  const TILE_SPRITE = {'#': 'ground', B: 'brick', S: 'stone', '?': 'coinbox', U: 'used', T: 'pillarTop', I: 'pillar'};
  // a sky gradient, far mountains, two layers of hills and clouds, each scrolling at its own pace
  const sky = bx.createLinearGradient(0, 0, 0, VH);
  sky.addColorStop(0, '#4aa3f0'); sky.addColorStop(.62, '#9fd8ff'); sky.addColorStop(1, '#d8f1ff');
  function band(offset, period, base, color, shape) {
    bx.fillStyle = color; bx.beginPath(); bx.moveTo(0, VH);
    for (let x = 0; x <= VW; x += 2) bx.lineTo(x, base - shape(((x + offset) % period + period) % period / period));
    bx.lineTo(VW, VH); bx.closePath(); bx.fill();
  }
  function drawScenery(cam) {
    bx.fillStyle = sky; bx.fillRect(0, 0, VW, VH);
    const px = cam * T;
    // pixel-stepped mountains
    band(px * .1, 420, 168, '#8fb3e8', t => Math.round(Math.max(0, 1 - Math.abs(t * 2 - 1) * 1.6) * 70 / 4) * 4 + (t > .55 && t < .8 ? Math.round((1 - Math.abs((t - .675) * 8)) * 24 / 4) * 4 : 0));
    band(px * .1 + 30, 420, 168, '#b9d0f2', t => t > .3 && t < .42 ? 46 - Math.abs(t - .36) * 300 : 0);
    // hills
    band(px * .3, 300, 196, '#6cc86a', t => Math.round(Math.sin(t * Math.PI) * 38 / 2) * 2);
    band(px * .5 + 120, 240, 212, '#3fa84a', t => Math.round(Math.max(0, Math.sin(t * Math.PI * 2)) * 26 / 2) * 2);
    // clouds
    const cloud = (cx, cy, s) => {
      bx.fillStyle = '#ffffff';
      for (const [dx, dy, r] of [[0, 0, 9], [11, -5, 12], [24, 0, 9], [12, 3, 10]]) { bx.beginPath(); bx.arc(Math.round(cx + dx * s), Math.round(cy + dy * s), r * s, 0, 7); bx.fill(); }
      bx.fillStyle = '#d6ecfb'; bx.fillRect(Math.round(cx - 6 * s), Math.round(cy + 6 * s), Math.round(36 * s), 2);
    };
    const c = -(px * .2) % 400;
    for (let k = -1; k < 3; k++) { cloud(c + k * 400 + 40, 42, 1); cloud(c + k * 400 + 240, 70, .75); cloud(c + k * 400 + 330, 30, .6); }
  }
  function draw() {
    const cam = game.camera, ox = Math.round(cam * T);
    drawScenery(cam);
    const x0 = Math.floor(cam), x1 = Math.min(game.w - 1, x0 + 21);
    for (let y = 0; y < game.h; y++) for (let x = x0; x <= x1; x++) {
      const t = game.tiles[y][x];
      const name = t === '#' && game.tile(x, y - 1) !== '#' ? 'groundTop' : TILE_SPRITE[t];
      if (!name) continue;
      let dy = 0;
      const bump = game.bumps.find(b => b.x === x && b.y === y);
      if (bump) dy = -Math.round(Math.sin(bump.t / .2 * Math.PI) * 5);
      bx.drawImage(SP[name], x * T - ox, y * T + dy);
    }
    // goal pole with lantern and pennant
    if (game.pole) {
      const px = game.pole.x * T - ox;
      if (px > -32 && px < VW + 16) {
        bx.drawImage(SP.poleTop, px, (game.pole.y - 10) * T);
        for (let y = game.pole.y - 9; y < game.pole.y; y++) bx.drawImage(SP.pole, px, y * T);
        const p = game.player, flagY = p.won ? Math.min(p.y, game.pole.y - 1) : game.pole.y - 9;
        bx.drawImage(SP.pennant, px + 8, Math.round(flagY * T));
      }
    }
    // coins spin
    const coinFrame = ['coin1', 'coin2', 'coin3', 'coin2'][Math.floor(frame / 8) % 4];
    for (const c of game.coinItems) if (!c.taken && c.x >= x0 - 1 && c.x <= x1) bx.drawImage(SP[coinFrame], c.x * T - ox, c.y * T);
    for (const q of game.popups) {
      if (q.coin) bx.drawImage(SP[coinFrame], Math.round(q.x * T - 8 - ox), Math.round((q.y - q.t * 3) * T));
      else { bx.fillStyle = '#ffffff'; bx.font = 'bold 8px monospace'; bx.textAlign = 'center'; bx.fillText(q.text, Math.round(q.x * T - ox), Math.round((q.y - q.t * 1.5) * T)); bx.textAlign = 'left'; }
    }
    // enemies
    for (const e of game.enemies) {
      if (!e.active || (e.state === 'dead' && e.timer > .5)) continue;
      const ex = Math.round(e.x * T - ox - 1.6), ey = Math.round((e.y + e.h) * T - 16);
      if (ex < -16 || ex > VW) continue;
      let name;
      if (e.kind === 'walker') name = e.state === 'dead' ? 'blobFlat' : Math.floor(e.phase) % 2 ? 'blobWalk' : 'blob';
      else name = e.state === 'walk' ? (Math.floor(e.phase) % 2 ? 'beetleWalk' : 'beetle') : 'shell';
      if (e.kind === 'beetle' && e.state === 'walk' && e.vx > 0) name += 'L';
      if (e.state === 'flipped') { bx.save(); bx.translate(ex + 8, ey + 8); bx.scale(1, -1); bx.drawImage(SP[name], -8, -8); bx.restore(); }
      else bx.drawImage(SP[name], ex, ey);
    }
    // brick debris
    for (const q of game.particles) bx.drawImage(SP.debris, Math.round(q.x * T - ox), Math.round(q.y * T));
    // Pia
    const p = game.player;
    if (!(p.dead && p.deadTime < .1 && frame % 2)) {
      let name = 'pia';
      if (p.dead) name = 'piaJump';
      else if (!p.onGround && !p.won) name = 'piaJump';
      else if (p.skidding) name = 'piaSkid';
      else if (Math.abs(p.vx) > .2 || (p.won && p.winTime > .1)) name = ['piaRun1', 'piaRun2', 'piaRun3', 'piaRun2'][Math.floor(p.walkPhase * 2.5) % 4];
      if (p.facing < 0) name += 'L';
      bx.drawImage(SP[name], Math.round(p.x * T - ox - 2.2), Math.round((p.y + Platformer.H) * T - 16));
    }
    // to the screen, then the score line in sharp text on top
    const dpr = Math.min(devicePixelRatio || 1, 2), box = canvas.getBoundingClientRect();
    const w = Math.round(box.width * dpr), h = Math.round(box.height * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(buffer, 0, 0, w, h);
    const fs = Math.max(10, Math.round(h / 24));
    ctx.font = `700 ${fs}px Code, monospace`; ctx.textBaseline = 'top';
    const pad = Math.round(h / 40), cols = [
      `SCORE ${String(game.score).padStart(6, '0')}`, `◎×${String(game.coins).padStart(2, '0')}`,
      `TIME ${String(Math.ceil(game.time)).padStart(3, '0')}`, `♥${game.lives}`];
    cols.forEach((t, i) => {
      ctx.textAlign = i === 0 ? 'left' : i === cols.length - 1 ? 'right' : 'center';
      const x = i === 0 ? pad : i === cols.length - 1 ? w - pad : (w * (i / (cols.length - 1))) * .78 + w * .11;
      ctx.fillStyle = 'rgba(26,28,44,.55)'; ctx.fillText(t, x + Math.max(1, fs / 12), pad + Math.max(1, fs / 12));
      ctx.fillStyle = '#ffffff'; ctx.fillText(t, x, pad);
    });
    ctx.textAlign = 'left';
    $('s-score').textContent = game.score.toLocaleString('en-GB');
    $('s-coins').textContent = game.coins;
  }

  // ---- Flow ---------------------------------------------------------------------------------------
  function show(title, text, button, hint) {
    $('ov-title').textContent = title; $('ov-text').textContent = text; $('ov-btn').textContent = button; $('ov-hint').textContent = hint || '';
    overlay.hidden = false;
  }
  function start() {
    if (state === 'over' || state === 'cleared' || state === 'title') game = new Platformer.Game();
    state = 'playing'; overlay.hidden = true;
    const box = canvas.getBoundingClientRect();
    if (matchMedia('(hover: none)').matches) scrollTo({top: scrollY + box.top - 16, behavior: 'smooth'});
    tone([523], .01, 'square', .0001);     // wake the audio on a user gesture
  }
  function pause() {
    if (state !== 'playing') return;
    state = 'paused'; show('Paused', 'Pia is waiting.', 'Resume', 'P or Enter to carry on');
  }
  $('ov-btn').addEventListener('click', () => (state === 'paused' ? (state = 'playing', overlay.hidden = true) : start()));
  function finish(kind) {
    const record = game.score > best;
    if (record) { best = game.score; store.set('coin-best', best); $('s-best').textContent = best.toLocaleString('en-GB'); }
    state = kind;
    if (kind === 'cleared') show(record ? 'New best!' : 'Course clear!', `${game.score.toLocaleString('en-GB')} points and ${game.coins} coins.`, 'Play again', 'Enter to play again');
    else show('Game over', `${game.score.toLocaleString('en-GB')} points and ${game.coins} coins.`, 'Try again', 'Enter to try again');
  }

  // ---- Input ----------------------------------------------------------------------------------------
  const KEYS = {ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right',
    ' ': 'jump', z: 'jump', Z: 'jump', ArrowUp: 'jump', w: 'jump', W: 'jump', Shift: 'run', x: 'run', X: 'run'};
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey) return;
    if (e.key === 'Enter') { if (e.target.closest && e.target.closest('button')) return; e.preventDefault(); if (state === 'paused') { state = 'playing'; overlay.hidden = true; } else if (state !== 'playing') start(); return; }
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') { if (state === 'playing') pause(); else if (state === 'paused') { state = 'playing'; overlay.hidden = true; } return; }
    const k = KEYS[e.key];
    if (!k) return;
    e.preventDefault();
    input[k] = true;
    if (state === 'title' && k === 'jump') start();
  });
  addEventListener('keyup', e => { const k = KEYS[e.key]; if (k) input[k] = false; });
  addEventListener('blur', () => { for (const k in input) input[k] = false; });
  // touch buttons: several can be held at once
  document.querySelectorAll('[data-key]').forEach(b => {
    const k = b.dataset.key;
    const on = e => { e.preventDefault(); input[k] = true; b.classList.add('on'); if (state === 'title') start(); b.setPointerCapture?.(e.pointerId); };
    const off = () => { input[k] = false; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on);
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, off);
    b.addEventListener('contextmenu', e => e.preventDefault());
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  // ---- Loop: fixed 60 updates a second ---------------------------------------------------------------
  let last = 0, acc = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = last ? Math.min((now - last) / 1000, .1) : 0;
    last = now;
    if (state === 'playing') {
      acc += dt;
      while (acc >= Platformer.DT) {
        acc -= Platformer.DT;
        game.step(input);
        frame++;
        for (const ev of game.events) SOUNDS[ev]?.();
        game.events.length = 0;
        if (game.status === 'over') { finish('over'); break; }
        if (game.status === 'cleared') { finish('cleared'); break; }
      }
    } else { acc = 0; frame++; }
    draw();
  }
  requestAnimationFrame(loop);
})();
