'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('board'), ctx = canvas.getContext('2d'), overlay = $('overlay');
  const VW = Lead.SCREEN_W, VH = Lead.SCREEN_H, T = Lead.T, HUD = 10;
  const buffer = document.createElement('canvas'); buffer.width = VW; buffer.height = VH;
  const bx = buffer.getContext('2d'); bx.imageSmoothingEnabled = false;
  const SP = LeadSprites.buildAll(), COL = LeadSprites.COLORS;
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };

  // ---- Theme, sound and music toggles ----------------------------------------------------------
  const themeBtn = $('mode-toggle');
  const label = () => { themeBtn.textContent = document.documentElement.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode'; };
  themeBtn.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next; try { localStorage.setItem('portfolio-theme', next); } catch {}
    label();
  });
  label();
  let soundOn = store.get('lead-sound', true), musicOn = store.get('lead-music', true), audio = null;
  const soundBtn = $('sound'), musicBtn = $('music');
  const labels = () => { soundBtn.textContent = soundOn ? 'Sound on' : 'Sound off'; musicBtn.textContent = musicOn ? 'Music on' : 'Music off'; };
  soundBtn.addEventListener('click', () => { soundOn = !soundOn; store.set('lead-sound', soundOn); labels(); });
  musicBtn.addEventListener('click', () => { musicOn = !musicOn; store.set('lead-music', musicOn); labels(); });
  labels();

  // chip sounds: square and noise channels, like a handheld's sound chip
  const ac = () => (audio = audio || new (window.AudioContext || window.webkitAudioContext)());
  let noiseBuf = null;
  function tone(freqs, dur = .06, type = 'square', vol = .04, slide = 0) {
    if (!soundOn) return;
    try {
      const a = ac(), t0 = a.currentTime;
      freqs.forEach((f, i) => {
        const o = a.createOscillator(), g = a.createGain(), t = t0 + i * dur;
        o.type = type; o.frequency.setValueAtTime(f, t);
        if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + dur);
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
        o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + .02);
      });
    } catch {}
  }
  function noise(dur = .2, vol = .08, from = 2000, to = 200) {
    if (!soundOn) return;
    try {
      const a = ac();
      if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime;
      s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(a.destination); s.start(t); s.stop(t + dur);
    } catch {}
  }
  let lastShot = 0;
  const SOUNDS = {
    shot: () => tone([880], .04, 'square', .03, .5),
    rapid: () => { const n = performance.now(); if (n - lastShot > 50) { lastShot = n; tone([660], .03, 'square', .025, .5); } },
    spread: () => tone([520, 390], .035, 'square', .035),
    throw: () => tone([300, 420], .04, 'triangle', .05),
    jump: () => tone([330, 494], .04, 'square', .025),
    boom: () => noise(.25, .09, 1800, 120), bigboom: () => noise(.6, .14, 1400, 60),
    hit: () => tone([180], .03, 'square', .025), bossHit: () => tone([150], .03, 'square', .03),
    robotDie: () => { noise(.2, .07, 3000, 300); tone([440, 220, 110], .04, 'sawtooth', .03); },
    knife: () => noise(.08, .08, 6000, 2000),
    ingot: () => tone([1047, 1568], .05, 'square', .03),
    pickup: () => tone([523, 659, 784, 1047], .06, 'square', .04),
    free: () => tone([784, 988, 1175, 1568], .07, 'square', .035),
    die: () => tone([523, 392, 311, 233, 175], .09, 'square', .05),
    life: () => tone([659, 784, 1319, 1568], .07), crate: () => noise(.1, .06, 1200, 400),
    laser: () => tone([1400], .08, 'sawtooth', .02, .3), mg: () => noise(.04, .05, 5000, 1500),
    spore: () => tone([220, 260], .06, 'triangle', .05), missile: () => noise(.3, .05, 800, 3000),
    fire: () => noise(.3, .06, 600, 2000), plasma: () => tone([600], .1, 'sine', .04, 2), drop: () => tone([900], .1, 'square', .02, .4),
    hop: () => tone([440], .05, 'triangle', .03, 1.8), howl: () => tone([500, 700], .1, 'sawtooth', .02, 1.2),
    cannon: () => noise(.35, .12, 1000, 80), slam: () => noise(.5, .14, 600, 50),
    roar: () => tone([110, 98, 82], .2, 'sawtooth', .05), alarm: () => tone([880, 660, 880, 660, 880, 660], .12, 'square', .04),
    bossDie: () => noise(1.4, .15, 1200, 40), clear: () => {}, over: () => {}, respawn: () => tone([392, 523, 659], .05), crateHit: () => {},
  };

  // music: an original march for two square channels and a noise drum
  const MELODY = 'A4 . C5 E5 D5 . C5 . B4 . G4 . A4 . . . A4 . C5 E5 G5 . E5 . F5 . E5 . D5 . . . F5 . E5 D5 C5 . B4 . C5 . A4 . E5 . . . D5 . C5 B4 A4 . G#4 . A4 . . . . . . .'.split(' ');
  const BASS = 'A2 A2 E2 A2 A2 A2 E2 A2 G2 G2 D2 G2 G2 G2 D2 G2 F2 F2 C3 F2 F2 F2 C3 F2 E2 E2 B2 E2 E2 E2 G#2 E2'.split(' ');
  const BOSS_MELODY = 'E5 . E5 F5 E5 . D5 . E5 . E5 F5 G5 . F5 E5 D5 . D5 E5 D5 . C5 . B4 . C5 . D5 . G#4 .'.split(' ');
  const BOSS_BASS = 'E2 E3 E2 E3 E2 E3 E2 E3 D2 D3 D2 D3 D2 D3 D2 D3'.split(' ');
  const midi = n => { const m = /^([A-G])(#?)(\d)$/.exec(n); return 440 * 2 ** (([9, 11, 0, 2, 4, 5, 7][['A', 'B', 'C', 'D', 'E', 'F', 'G'].indexOf(m[1])] + (m[2] ? 1 : 0) - 9 + (m[3] - 4) * 12) / 12); };
  const music = {next: 0, step: 0, boss: false};
  function scheduleMusic(playing) {
    if (!musicOn || !soundOn || !audio || !playing) { music.next = 0; return; }
    const a = audio, eighth = music.boss ? .1 : .13;
    if (!music.next || music.next < a.currentTime) music.next = a.currentTime + .05;
    while (music.next < a.currentTime + .25) {
      const mel = music.boss ? BOSS_MELODY : MELODY, bass = music.boss ? BOSS_BASS : BASS, i = music.step;
      const n = mel[i % mel.length], b = bass[Math.floor(i / 2) % bass.length];
      const play = (f, type, vol, dur) => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, music.next); g.gain.exponentialRampToValueAtTime(.0001, music.next + dur);
        o.connect(g); g.connect(a.destination); o.start(music.next); o.stop(music.next + dur + .01);
      };
      if (n !== '.') play(midi(n), 'square', .022, eighth * 1.6);
      if (i % 2 === 0) play(midi(b), 'triangle', .07, eighth * 1.8);
      if (i % 4 === 2 && noiseBuf) {
        const s = a.createBufferSource(), g = a.createGain(); s.buffer = noiseBuf; g.gain.setValueAtTime(.025, music.next); g.gain.exponentialRampToValueAtTime(.0001, music.next + .05);
        s.connect(g); g.connect(a.destination); s.start(music.next); s.stop(music.next + .06);
      }
      music.step++; music.next += eighth;
    }
  }

  // ---- A tiny 3 × 5 pixel font for the status bar and banners ---------------------------------
  const FONT = {
    '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001',
    '5': '111100111001111', '6': '111100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001111',
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
    G: '011100101101011', H: '101101111101101', I: '111010010010111', K: '101101110101101', L: '100100100100111', M: '101111111101101',
    N: '110101101101101', O: '010101101101010', P: '110101110100100', R: '110101110101101', S: '011100010001110', T: '111010010010010',
    U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010', b: '100100110101110',
    '!': '010010010000010', ':': '000010000010000', '-': '000000111000000', 'x': '000101010101000', ' ': '000000000000000',
  };
  function text(str, x, y, color = '#f8f8f0', scale = 1, shadow = null) {
    if (shadow) text(str, x + scale, y + scale, shadow, scale);
    bx.fillStyle = color;
    for (const ch of str) {
      const g = FONT[ch] || FONT[ch.toUpperCase()] || FONT[' '];
      for (let i = 0; i < 15; i++) if (g[i] === '1') bx.fillRect(x + (i % 3) * scale, y + Math.floor(i / 3) * scale, scale, scale);
      x += 4 * scale;
    }
  }
  const textWidth = (s, scale = 1) => s.length * 4 * scale - scale;
  function pixelCircle(cx, cy, r, color) {
    bx.fillStyle = color; cx = Math.round(cx); cy = Math.round(cy);
    for (let dy = -r; dy <= r; dy++) { const w = Math.floor(Math.sqrt(r * r - dy * dy)); bx.fillRect(cx - w, cy + dy, w * 2 + 1, 1); }
  }

  // ---- Backdrop: banded dusk sky with dither, a ruined skyline and dunes -----------------------
  const SKY = ['#283070', '#3c4898', '#5868c0', '#c86890', '#f09868', '#f8c878'];
  const backdrop = document.createElement('canvas'); backdrop.width = VW; backdrop.height = VH;
  (() => {
    const c = backdrop.getContext('2d'), band = 16;
    SKY.forEach((col, i) => { c.fillStyle = col; c.fillRect(0, i * band, VW, band); });
    for (let i = 1; i < SKY.length; i++) for (let x = 0; x < VW; x++) for (let k = 0; k < 2; k++) if ((x + k) % 2 === 0) { c.fillStyle = SKY[i]; c.fillRect(x, i * band - 2 + k, 1, 1); }
    c.fillStyle = SKY[SKY.length - 1]; c.fillRect(0, SKY.length * band, VW, VH);
    // sun
    c.fillStyle = '#f8e8a0'; for (let dy = -10; dy <= 10; dy++) { const w = Math.floor(Math.sqrt(100 - dy * dy)); if ((dy + 10) % 4 !== 3) c.fillRect(118 - w, 70 + dy, w * 2 + 1, 1); }
  })();
  function strip(width, height, draw) { const c = document.createElement('canvas'); c.width = width; c.height = height; draw(c.getContext('2d'), width, height); return c; }
  const city = strip(256, 60, (c, w, h) => {
    let x = 0, seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    while (x < w) {
      const bw = 10 + Math.floor(rnd() * 16), bh = 18 + Math.floor(rnd() * 38);
      c.fillStyle = '#6a4880'; c.fillRect(x, h - bh, bw, bh);
      // broken top
      c.fillStyle = 'rgba(0,0,0,0)'; c.clearRect(x + Math.floor(rnd() * bw), h - bh, 3, 3 + Math.floor(rnd() * 4));
      c.fillStyle = '#4a3060';
      for (let wy = h - bh + 4; wy < h - 4; wy += 5) for (let wx = x + 2; wx < x + bw - 2; wx += 4) if (rnd() < .5) c.fillRect(wx, wy, 2, 2);
      c.fillStyle = '#f8a860'; if (rnd() < .3) c.fillRect(x + 3, h - bh + 6, 1, 1);
      x += bw + Math.floor(rnd() * 4);
    }
  });
  const dunes = strip(256, 40, (c, w, h) => {
    for (let x = 0; x < w; x++) {
      const y = Math.round(16 + Math.sin(x / 256 * Math.PI * 4) * 6 + Math.sin(x / 256 * Math.PI * 10) * 3);
      c.fillStyle = '#d89850'; c.fillRect(x, y, 1, h - y); c.fillStyle = '#f0b868'; c.fillRect(x, y, 1, 2);
    }
  });
  const tiled = (img, off, y) => { const w = img.width; let x = -(((off % w) + w) % w); for (; x < VW; x += w) bx.drawImage(img, Math.round(x), y); };

  // ---- Game state ----------------------------------------------------------------------------------
  let game = new Lead.Game(), state = 'title', best = store.get('lead-best', 0), frame = 0, banner = 0;
  $('s-best').textContent = best.toLocaleString('en-GB');
  const input = {left: false, right: false, up: false, down: false, jump: false, fire: false, bomb: false};

  // ---- Drawing -------------------------------------------------------------------------------------
  function tileSprite(c, x, y) {
    const above = game.tile(x, y - 1);
    if (c === '#') return above === '#' ? (y >= 16 ? 'deep' : 'ground') : 'groundTop';
    if (c === 'b') return above === 'b' ? 'brick' : 'brickTop';
    if (c === '=') return 'plank';
    if (c === 's') return 'sandbag';
    if (c === 'm') return 'metal';
    if (c === 'c') return (game.crateHp.get(y * game.w + x) ?? 3) < 3 ? 'crateHit' : 'crate';
    return null;
  }
  const ENEMY_SPRITE = {
    robot: e => e.state === 'aim' ? 'aim' : Math.floor(e.phase) % 2 ? 'walk2' : 'walk1',
    rabbit: e => e.onGround ? 'sit' : 'hop',
    mushroom: e => e.state === 'puff' ? 'puff' : 'idle',
    dog: e => e.state === 'fire' ? 'fire' : Math.floor(e.phase) % 2 ? 'walk2' : 'walk1',
    wolf: e => Math.floor(e.phase) % 2 || !e.onGround ? 'run1' : 'run2',
    mecha: e => Math.floor(e.phase) % 2 ? 'walk2' : 'walk1',
    ship: () => Math.floor(frame / 10) % 2 ? 'b' : 'a',
    drone: () => Math.floor(frame / 4) % 2 ? 'b' : 'a',
  };
  const PREFIX = {robot: 'robot_', rabbit: 'rabbit_', mushroom: 'mush_', dog: 'dog_', wolf: 'wolf_', mecha: 'mecha_', ship: 'ship_', drone: 'drone_', dragon: 'dragon_'};
  const SYM = new Set(['ship', 'drone', 'mecha']);
  function drawSprite(name, x, y, flipX) { const im = SP[flipX ? name + 'L' : name] || SP[name]; if (im) bx.drawImage(im, Math.round(x), Math.round(y)); return im; }

  function draw() {
    const g = game, cam = g.camera;
    const sx = g.shake ? Math.round((Math.random() - .5) * g.shake * .6) : 0, sy = g.shake ? Math.round((Math.random() - .5) * g.shake * .6) : 0;
    bx.setTransform(1, 0, 0, 1, 0, 0);
    bx.drawImage(backdrop, 0, 0);
    tiled(city, cam * .2, 64);
    tiled(dunes, cam * .45, 96);
    bx.setTransform(1, 0, 0, 1, sx, sy);
    const ox = Math.round(cam);
    for (const [kind, col] of g.deco) { const x = col * T - ox; if (x > -20 && x < VW + 4) bx.drawImage(SP.palm, x, Lead.GROUND * T - 12); }
    // tiles
    const x0 = Math.floor(cam / T), x1 = Math.min(g.w - 1, x0 + 21);
    for (let y = 0; y < Lead.ROWS; y++) for (let x = x0; x <= x1; x++) {
      const name = tileSprite(g.tiles[y][x], x, y);
      if (name) bx.drawImage(SP[name], x * T - ox, y * T);
    }
    // barrels, items, hostages
    for (const b of g.barrels) drawSprite(b.flash && frame % 2 ? 'barrelHit' : 'barrel', b.x - ox, b.y);
    for (const it of g.items) {
      const bob = it.vy === 0 ? Math.round(Math.sin((frame + it.x) / 12)) : 0;
      if (it.kind === 'ingot') drawSprite('ingot', it.x - ox, it.y + bob);
      else drawSprite('item_' + it.gives, it.x - ox, it.y + bob);
    }
    for (const h of g.hostages) {
      const name = h.state === 'tied' ? (Math.floor((frame + h.x) / 30) % 2 ? 'hostage_tied2' : 'hostage_tied')
        : h.state === 'free' ? 'hostage_salute' : (Math.floor(h.t / 6) % 2 ? 'hostage_run1' : 'hostage_run2');
      drawSprite(name, h.x - ox - 3, h.y + h.h - 16, h.state === 'run');
      if (h.state === 'tied' && Math.floor(frame / 20) % 3 === 0) text('HELP', h.x - ox - 3, h.y - 9, '#f8f8f0', 1, '#181820');
    }
    // robots
    for (const e of g.enemies) {
      if (e.dead) continue;
      const hit = e.flash && frame % 2, x = e.x - ox;
      if (x > VW + 30 || x < -60) continue;
      if (e.kind === 'boss') {
        const claw = e.state === 'claw' && e.t < 40;
        const name = hit ? (claw ? 'crabHitClaw' : 'crabHit') : (claw ? 'crabClaw' : 'crab') + (Math.floor(e.phase * 2) % 4);
        drawSprite(name, x - 3, e.y + e.h - 40, e.x + e.w / 2 < g.player.x);
        continue;
      }
      if (e.kind === 'dragon') {
        const flipX = e.facing < 0;
        const tail = e.segs[e.segs.length - 1];
        if (tail) drawSprite(hit ? 'dragon_hit_tail' : 'dragon_tail', tail.x - 4 - ox, tail.y - 3, flipX);
        for (let i = e.segs.length - 2; i >= 0; i--) { const s = e.segs[i]; if (s) drawSprite(hit ? 'dragon_hit_body' : 'dragon_body', s.x - 4 - ox, s.y - 4); }
        drawSprite((hit ? 'dragon_hit_' : 'dragon_') + (e.state === 'breath' ? 'jaw' : 'head'), x - 1, e.y - 1, flipX);
        continue;
      }
      const pose = ENEMY_SPRITE[e.kind](e);
      const im = SP[PREFIX[e.kind] + (hit ? 'hit_' : '') + pose];
      if (!im) continue;
      const flipX = !SYM.has(e.kind) && e.facing < 0;
      bx.drawImage(flipX ? SP[PREFIX[e.kind] + (hit ? 'hit_' : '') + pose + 'L'] : im, Math.round(x + e.w / 2 - im.width / 2), Math.round(e.y + e.h - im.height + (e.kind === 'ship' || e.kind === 'drone' ? im.height - e.h : 0)));
      if (e.kind === 'robot' && e.state === 'aim' && e.t > 20 && frame % 4 < 2) bx.fillStyle = '#e83c3c', bx.fillRect(Math.round(x + e.w / 2 + e.facing * 9), Math.round(e.y + 8), 2, 1);
      if (e.kind === 'dog' && e.state === 'fire' && frame % 4 < 2) pixelCircle(x + e.w / 2 + e.facing * 11, e.y + 1, 1, '#f8d830');
    }
    // player
    drawPlayer(ox);
    // player shots and grenades
    for (const s of g.shots) {
      const x = Math.round(s.x - ox), y = Math.round(s.y);
      if (s.kind === 'spread') { bx.fillStyle = '#78e0f8'; bx.fillRect(x - 1, y - 1, 3, 3); bx.fillStyle = '#f8f8f0'; bx.fillRect(x, y, 1, 1); }
      else if (s.vx) { bx.fillStyle = s.kind === 'rapid' ? '#f88020' : '#f8d830'; bx.fillRect(x - 2, y - 1, 4, 2); bx.fillStyle = '#f8f8f0'; bx.fillRect(x + (s.vx > 0 ? 1 : -2), y - 1, 1, 2); }
      else { bx.fillStyle = s.kind === 'rapid' ? '#f88020' : '#f8d830'; bx.fillRect(x - 1, y - 2, 2, 4); bx.fillStyle = '#f8f8f0'; bx.fillRect(x - 1, y + (s.vy > 0 ? 1 : -2), 2, 1); }
    }
    for (const gr of g.grenades) bx.drawImage(SP.grenade, Math.round(gr.x - 2 - ox), Math.round(gr.y - 2));
    // hostile fire
    for (const h of g.hostile) drawHostile(h, ox);
    // effects
    for (const fx of g.effects) {
      const x = fx.x - ox;
      if (fx.kind === 'boom') {
        const k = fx.t / fx.life, r = Math.max(2, Math.round(fx.r * (.45 + k * .7)));
        if (k < .7) pixelCircle(x, fx.y, r, k < .25 ? '#f8f8f0' : '#f88020');
        if (k < .55) pixelCircle(x, fx.y, Math.round(r * .7), k < .15 ? '#f8f8f0' : '#f8d830');
        if (k >= .5) { const rr = Math.round(r * (1.1 - k * .5)); pixelCircle(x - 2, fx.y - 2 - k * 6, Math.max(1, rr - 3), k > .8 ? '#585060' : '#787080'); }
      } else if (fx.kind === 'spark') {
        if (fx.t < 6) { bx.fillStyle = fx.t < 3 ? '#f8f8f0' : '#f8d830'; bx.fillRect(Math.round(x) - 1, Math.round(fx.y), 3, 1); bx.fillRect(Math.round(x), Math.round(fx.y) - 1, 1, 3); }
      } else if (fx.kind === 'gear') {
        if (fx.t < 60 || frame % 2) bx.drawImage(SP.gear, Math.round(x - 2), Math.round(fx.y - 2));
      } else if (fx.kind === 'debris') {
        bx.fillStyle = '#7a4420';
        for (let i = 0; i < 4; i++) bx.fillRect(Math.round(x + (i - 1.5) * fx.t * .8), Math.round(fx.y - 6 + fx.t * fx.t * .08 - (i % 2) * 3), 2, 2);
      }
    }
    bx.setTransform(1, 0, 0, 1, 0, 0);
    drawHud();
    // banners
    if (banner > 0) {
      const msg = banner > 60 ? 'MISSION 1' : 'GO!';
      text(msg, Math.round(VW / 2 - textWidth(msg, 2) / 2), 56, '#f8d830', 2, '#181820');
    }
    if (g.bossLocked && g.boss && g.boss.state === 'enter' && Math.floor(frame / 12) % 2) text('WARNING', Math.round(VW / 2 - textWidth('WARNING', 2) / 2), 40, '#e83c3c', 2, '#181820');
    if (g.status === 'playing' && g.boss && g.boss.dead && g.clearT > 60) text('MISSION CLEAR', Math.round(VW / 2 - textWidth('MISSION CLEAR', 1) / 2), 50, '#f8d830', 1, '#181820');
    // to the screen
    const dpr = Math.min(devicePixelRatio || 1, 2), box = canvas.getBoundingClientRect();
    const w = Math.round(box.width * dpr), h = Math.round(box.height * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(buffer, 0, 0, w, h);
    $('s-score').textContent = g.score.toLocaleString('en-GB');
    $('s-rescued').textContent = g.rescued;
  }

  function drawPlayer(ox) {
    const p = game.player;
    if (p.invuln && !p.dead && frame % 4 < 2) return;
    const x = Math.round(p.x - ox - 4), feet = Math.round(p.y + p.h), left = p.facing < 0;
    if (p.dead) { drawSprite('heroDead', x, feet - 16, left); return; }
    const torso = p.knifeT ? 'knife' : p.throwT ? 'throw' : p.aim === 'up' ? 'up' : p.aim === 'down' ? 'down' : 'fwd';
    const legs = !p.onGround ? 'jump' : p.crouch ? 'crouch' : p.vx ? ['run1', 'run2', 'run3', 'run2'][Math.floor(p.phase) % 4] : 'stand';
    const L = SP['l_' + legs];
    drawSprite('l_' + legs, x, feet - L.height, left);
    const ty = feet - L.height - 10;
    drawSprite('t_' + torso, x, ty, left);
    if (p.shootT > 3 && !p.knifeT) {
      const fx = p.aim === 'up' ? x + (left ? 4 : 11) : p.aim === 'down' ? x + 8 : x + (left ? -1 : 16);
      const fy = p.aim === 'up' ? ty - 2 : p.aim === 'down' ? ty + 13 : ty + 7;
      pixelCircle(fx, fy, 2, '#f8d830'); bx.fillStyle = '#f8f8f0'; bx.fillRect(fx, fy, 1, 1);
    }
  }

  function drawHostile(h, ox) {
    const x = Math.round(h.x - ox), y = Math.round(h.y), blink = frame % 4 < 2;
    switch (h.kind) {
      case 'laser': bx.fillStyle = '#e83c3c'; bx.fillRect(x - 3, y - 1, 6, 2); bx.fillStyle = '#f080b8'; bx.fillRect(x - 2, y - 1, 4, 1); break;
      case 'bullet': bx.fillStyle = '#f8d830'; bx.fillRect(x - 1, y - 1, 3, 2); break;
      case 'spore': pixelCircle(x, y, 2, blink ? '#d050a0' : '#a898c0'); bx.fillStyle = '#f8f8f0'; bx.fillRect(x - 1, y - 1, 1, 1); break;
      case 'missile': drawSprite('missile', x - 4, y - 2, h.vx < 0); if (blink) { bx.fillStyle = '#f88020'; bx.fillRect(h.vx < 0 ? x + 4 : x - 6, y - 1, 2, 2); } break;
      case 'fire': pixelCircle(x, y, 3, '#f88020'); pixelCircle(x, y, 1, blink ? '#f8f8f0' : '#f8d830'); break;
      case 'plasma': pixelCircle(x, y, 2, blink ? '#f080b8' : '#f8f8f0'); break;
      case 'bomb': bx.fillStyle = '#181820'; bx.fillRect(x - 2, y - 2, 4, 5); bx.fillStyle = blink ? '#e83c3c' : '#606878'; bx.fillRect(x - 1, y - 1, 2, 2); break;
      case 'shell': pixelCircle(x, y, 3, '#383c50'); bx.fillStyle = '#f88020'; bx.fillRect(h.vx > 0 ? x - 5 : x + 3, y - 1, 2, 2); break;
      case 'mortar': pixelCircle(x, y, 2, '#383c50'); if (blink) { bx.fillStyle = '#e83c3c'; bx.fillRect(x, y - 1, 1, 1); } break;
      case 'wave': bx.fillStyle = '#e0c070'; bx.fillRect(x - 4, y - 2, 8, 5); bx.fillStyle = '#f8f8f0'; bx.fillRect(x - 3 + (frame % 3), y - 4, 2, 2); bx.fillRect(x + 1 - (frame % 3), y - 5, 2, 2); break;
    }
  }

  function drawHud() {
    const g = game, p = g.player;
    bx.fillStyle = '#181820'; bx.fillRect(0, 0, VW, HUD);
    text('Pb', 2, 3, '#a8b0c0'); text(String(g.score).padStart(6, '0'), 13, 3, '#f8f8f0');
    const gun = p.gun === 'pistol' ? 'ARMS' : p.gun === 'rapid' ? 'R' + String(p.ammo).padStart(3, '0') : 'S' + String(p.ammo).padStart(3, '0');
    text(gun, 46, 3, p.gun === 'pistol' ? '#78e0f8' : '#f8d830');
    if (p.gun === 'pistol') { bx.fillStyle = '#78e0f8'; bx.fillRect(64, 5, 5, 1); bx.fillRect(66, 4, 1, 3); }
    bx.drawImage(SP.nadeIcon, 76, 2); text(String(p.grenades).padStart(2, '0'), 84, 3, '#f8f8f0');
    text('x' + g.rescued, 100, 3, '#f8d830'); bx.drawImage(SP.hostage_salute, 0, 0, 16, 7, 109, 2, 9, 4);
    for (let i = 0; i < Math.min(g.lives, 5); i++) bx.drawImage(SP.heart, VW - 9 - i * 8, 2);
    const b = g.boss;
    if (b && !b.dead && g.bossLocked) {
      bx.fillStyle = '#181820'; bx.fillRect(30, HUD, 100, 5);
      bx.fillStyle = '#e83c3c'; bx.fillRect(31, HUD + 1, Math.round(98 * Math.max(0, b.hp) / 140), 3);
      text('CRAB', 12, HUD, '#f88020');
    }
  }

  // ---- Flow -------------------------------------------------------------------------------------------
  function show(title, body, button, hint) {
    $('ov-title').textContent = title; $('ov-text').textContent = body; $('ov-btn').textContent = button; $('ov-hint').textContent = hint || '';
    overlay.hidden = false;
  }
  function start() {
    if (state !== 'paused') { game = new Lead.Game(1 + Math.floor(Math.random() * 1e6)); banner = 120; music.step = 0; music.boss = false; }
    state = 'playing'; overlay.hidden = true;
    const box = canvas.getBoundingClientRect();
    if (matchMedia('(hover: none)').matches) scrollTo({top: scrollY + box.top - 16, behavior: 'smooth'});
    try { ac(); audio.resume?.(); noise(.01, .0001); } catch {}
  }
  function pause() {
    if (state !== 'playing') return;
    state = 'paused'; show('Paused', 'The machines are waiting.', 'Resume', 'P or Enter to carry on');
  }
  $('ov-btn').addEventListener('click', start);
  function finish(kind) {
    const record = game.score > best;
    if (record) { best = game.score; store.set('lead-best', best); $('s-best').textContent = best.toLocaleString('en-GB'); }
    state = kind;
    const tally = `${game.score.toLocaleString('en-GB')} Pb · ${game.rescued} of 5 engineers rescued.`;
    if (kind === 'cleared') { show(record ? 'New best!' : 'Mission clear!', `The Scrap Crab is scrap. ${tally}`, 'Play again', 'Enter to play again'); tone([523, 659, 784, 1047, 784, 1047, 1319], .12); }
    else { show('Game over', tally, 'Try again', 'Enter to try again'); tone([392, 330, 262, 196], .18); }
  }

  // ---- Input --------------------------------------------------------------------------------------------
  const KEYS = {ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right', ArrowUp: 'up', w: 'up', W: 'up',
    ArrowDown: 'down', s: 'down', S: 'down', ' ': 'jump', z: 'jump', Z: 'jump', j: 'jump', J: 'jump',
    x: 'fire', X: 'fire', k: 'fire', K: 'fire', c: 'bomb', C: 'bomb', l: 'bomb', L: 'bomb'};
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Enter') { if (e.target.closest && e.target.closest('button')) return; e.preventDefault(); if (state !== 'playing') start(); return; }
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') { if (state === 'playing') pause(); else if (state === 'paused') start(); return; }
    const k = KEYS[e.key];
    if (!k) return;
    e.preventDefault();
    input[k] = true;
  });
  addEventListener('keyup', e => { const k = KEYS[e.key]; if (k) input[k] = false; });
  addEventListener('blur', () => { for (const k in input) input[k] = false; });
  document.querySelectorAll('[data-key]').forEach(b => {
    const k = b.dataset.key;
    const on = e => { e.preventDefault(); input[k] = true; b.classList.add('on'); if (state === 'title') start(); b.setPointerCapture?.(e.pointerId); };
    const off = () => { input[k] = false; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on);
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, off);
    b.addEventListener('contextmenu', e => e.preventDefault());
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  // ---- Field guide: each robot drawn from the game's own sprites -----------------------------------------
  document.querySelectorAll('[data-sprite]').forEach(c => {
    const im = SP[c.dataset.sprite], scale = Number(c.dataset.scale || 3);
    c.width = im.width * scale; c.height = im.height * scale;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, c.width, c.height);
  });

  // ---- Loop: fixed 60 updates a second -------------------------------------------------------------------
  let last = 0, acc = 0;
  const STEP = 1 / 60;
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = last ? Math.min((now - last) / 1000, .1) : 0;
    last = now;
    if (state === 'playing') {
      acc += dt;
      while (acc >= STEP) {
        acc -= STEP;
        game.step(input);
        frame++; if (banner > 0) banner--;
        for (const ev of game.events) SOUNDS[ev]?.();
        if (game.events.includes('alarm')) { music.boss = true; music.step = 0; }
        game.events.length = 0;
        if (game.status !== 'playing') { finish(game.status); break; }
      }
    } else { acc = 0; frame++; }
    scheduleMusic(state === 'playing');
    draw();
  }
  requestAnimationFrame(loop);
})();
