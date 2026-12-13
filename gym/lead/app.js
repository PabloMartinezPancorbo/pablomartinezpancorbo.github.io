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
  const labels = () => {
    soundBtn.textContent = soundOn ? 'Sound on' : 'Sound off';
    musicBtn.textContent = musicOn ? 'Music on' : 'Music off';
    soundBtn.setAttribute('aria-pressed', String(soundOn));
    musicBtn.setAttribute('aria-pressed', String(musicOn));
  };
  function unlockAudio() {
    if (!soundOn) return;
    try { const a = ac(); if (a.state === 'suspended') a.resume().catch(() => {}); } catch {}
  }
  soundBtn.addEventListener('click', () => { soundOn = !soundOn; store.set('lead-sound', soundOn); if(soundOn) unlockAudio(); labels(); });
  musicBtn.addEventListener('click', () => { musicOn = !musicOn; store.set('lead-music', musicOn); if(musicOn) unlockAudio(); labels(); });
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
    beam: () => tone([1760, 1480], .05, 'sawtooth', .015), flame: () => noise(.15, .05, 900, 300), rocket: () => noise(.2, .05, 400, 2400),
    empty: () => tone([330, 220], .06, 'square', .03), clank: () => tone([2400], .02, 'square', .015), zap: () => noise(.5, .1, 4000, 800),
    charge: () => tone([220, 330, 440, 660, 880], .07, 'sawtooth', .02),
    storm: () => { tone([262, 330, 392, 523, 659, 784, 1047], .05, 'square', .05); noise(1.2, .1, 300, 3000); },
  };

  // music: an original march for two square channels and a noise drum
  const MELODY = 'A4 . C5 E5 D5 . C5 . B4 . G4 . A4 . . . A4 . C5 E5 G5 . E5 . F5 . E5 . D5 . . . F5 . E5 D5 C5 . B4 . C5 . A4 . E5 . . . D5 . C5 B4 A4 . G#4 . A4 . . . . . . .'.split(' ');
  const BASS = 'A2 A2 E2 A2 A2 A2 E2 A2 G2 G2 D2 G2 G2 G2 D2 G2 F2 F2 C3 F2 F2 F2 C3 F2 E2 E2 B2 E2 E2 E2 G#2 E2'.split(' ');
  const BOSS_MELODY = 'E5 . E5 F5 E5 . D5 . E5 . E5 F5 G5 . F5 E5 D5 . D5 E5 D5 . C5 . B4 . C5 . D5 . G#4 .'.split(' ');
  const BOSS_BASS = 'E2 E3 E2 E3 E2 E3 E2 E3 D2 D3 D2 D3 D2 D3 D2 D3'.split(' ');
  const midi = n => { const m = /^([A-G])(#?)(\d)$/.exec(n); return 440 * 2 ** (([9, 11, 0, 2, 4, 5, 7][['A', 'B', 'C', 'D', 'E', 'F', 'G'].indexOf(m[1])] + (m[2] ? 1 : 0) - 9 + (m[3] - 4) * 12) / 12); };
  const MELODY_B = 'E5 . B4 E5 G5 . F#5 E5 D5 . A4 D5 F#5 . E5 D5 C5 . G4 C5 E5 . D5 C5 B4 . F#4 B4 D#5 . . .'.split(' ');
  const BASS_B = 'E2 E2 E3 E2 D2 D2 D3 D2 C2 C2 C3 C2 B1 B1 B2 B1'.split(' ');
  // each stage gets its own key, tempo and tune
  const SONGS = [{mel: MELODY, bass: BASS, up: 0, eighth: .13}, {mel: MELODY_B, bass: BASS_B, up: 0, eighth: .11}, {mel: MELODY, bass: BASS, up: -2, eighth: .15},
    {mel: MELODY_B, bass: BASS_B, up: 3, eighth: .12}, {mel: MELODY, bass: BASS, up: 5, eighth: .1}];
  const music = {next: 0, step: 0, boss: false, song: SONGS[0]};
  function scheduleMusic(playing) {
    if (!musicOn || !soundOn || !audio || !playing) { music.next = 0; return; }
    const a = audio, song = music.song, eighth = music.boss ? .1 : song.eighth;
    if (!music.next || music.next < a.currentTime) music.next = a.currentTime + .05;
    while (music.next < a.currentTime + .25) {
      const mel = music.boss ? BOSS_MELODY : song.mel, bass = music.boss ? BOSS_BASS : song.bass, i = music.step;
      const up = 2 ** ((music.boss ? 0 : song.up) / 12);
      const n = mel[i % mel.length], b = bass[Math.floor(i / 2) % bass.length];
      const play = (f, type, vol, dur) => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, music.next); g.gain.exponentialRampToValueAtTime(.0001, music.next + dur);
        o.connect(g); g.connect(a.destination); o.start(music.next); o.stop(music.next + dur + .01);
      };
      if (n !== '.') play(midi(n) * up, 'square', .022, eighth * 1.6);
      if (i % 2 === 0) play(midi(b) * up, 'triangle', .07, eighth * 1.8);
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

  // ---- Stages, scenery and weather -------------------------------------------------------------
  const STAGES = Lead.STAGES;
  const themeCache = {};
  const themeFor = i => themeCache[STAGES[i].theme] || (themeCache[STAGES[i].theme] = LeadThemes.build(STAGES[i].theme));
  let stageIndex = 0, theme = themeFor(0);
  let cleared = new Set(store.get('lead-cleared', []));
  const particles = [];
  function resetWeather() {
    particles.length = 0;
    const n = {sand: 26, rain: 70, snow: 55, firefly: 18, ember: 34}[theme.particle];
    for (let i = 0; i < n; i++) particles.push(newParticle(true));
  }
  function newParticle(anywhere) {
    const r = Math.random;
    switch (theme.particle) {
      case 'sand': return {x: anywhere ? r() * VW : VW + r() * 20, y: 20 + r() * 120, vx: -1.6 - r() * 1.6, vy: (r() - .5) * .2, len: 2 + Math.floor(r() * 3)};
      case 'rain': return {x: r() * (VW + 60), y: anywhere ? r() * VH : -r() * 20, vx: -1.2, vy: 4 + r() * 1.5};
      case 'snow': return {x: r() * VW, y: anywhere ? r() * VH : -2, vx: 0, vy: .25 + r() * .45, s: r() < .3 ? 2 : 1, ph: r() * 6};
      case 'firefly': return {x: r() * VW, y: 30 + r() * 100, vx: (r() - .5) * .3, vy: (r() - .5) * .3, ph: r() * 6};
      case 'ember': return {x: r() * VW, y: anywhere ? 40 + r() * 104 : VH + 2, vx: (r() - .5) * .3, vy: -.3 - r() * .8, life: 60 + r() * 120};
    }
  }
  let lastCam = 0;
  function updateWeather(cam) {
    const shift = cam - lastCam; lastCam = cam;
    particles.forEach((p, i) => {
      p.x += p.vx - shift * (theme.particle === 'rain' ? 1 : .8); p.y += p.vy;
      if (theme.particle === 'snow') p.x += Math.sin((frame + p.ph * 60) / 40) * .2;
      if (theme.particle === 'firefly') { p.vx += (Math.random() - .5) * .04; p.vy += (Math.random() - .5) * .04; p.vx *= .98; p.vy *= .98; }
      if (theme.particle === 'ember') p.life--;
      if (p.x < -20 || p.x > VW + 70 || p.y > VH + 4 || p.y < 8 || p.life <= 0) particles[i] = newParticle(false);
      if (theme.particle === 'firefly' && (p.x < -4 || p.x > VW + 4)) p.x = (p.x + VW) % VW;
    });
  }
  function drawWeather() {
    for (const p of particles) {
      const x = Math.round(p.x), y = Math.round(p.y);
      switch (theme.particle) {
        case 'sand': bx.fillStyle = 'rgba(248,224,176,.75)'; bx.fillRect(x, y, p.len, 1); break;
        case 'rain': bx.fillStyle = 'rgba(140,180,248,.55)'; bx.fillRect(x, y, 1, 3); bx.fillRect(x - 1, y + 3, 1, 1); break;
        case 'snow': bx.fillStyle = '#f8f8ff'; bx.fillRect(x, y, p.s, p.s); break;
        case 'firefly': if (Math.sin((frame + p.ph * 50) / 14) > 0) { bx.fillStyle = '#e8f870'; bx.fillRect(x, y, 1, 1); bx.fillStyle = 'rgba(232,248,112,.35)'; bx.fillRect(x - 1, y, 3, 1); bx.fillRect(x, y - 1, 1, 3); } break;
        case 'ember': bx.fillStyle = p.life > 60 ? '#f8d830' : '#f86820'; bx.fillRect(x, y, 1, 1); break;
      }
    }
  }
  const tiled = (img, off, y) => { const w = img.width; let x = -(((off % w) + w) % w); for (; x < VW; x += w) bx.drawImage(img, Math.round(x), y); };

  // ---- Game state ----------------------------------------------------------------------------------
  let game = new Lead.Game(1, 0), state = 'title', best = store.get('lead-best', 0), frame = 0, banner = 0, flash = 0;
  $('s-best').textContent = best.toLocaleString('en-GB');
  const input = {left: false, right: false, up: false, down: false, jump: false, fire: false, bomb: false, super: false};

  // ---- Drawing -------------------------------------------------------------------------------------
  function tileSprite(c, x, y) {
    const t = theme.tiles, above = game.tile(x, y - 1);
    if (c === '#') return above === '#' ? (y >= 16 ? t.deep : (x + y) % 3 ? t.ground : t.ground2) : t.groundTop;
    if (c === 'b') return above === 'b' ? t.wall : t.wallTop;
    if (c === '=') return t.plank;
    if (c === 's') return t.barrier;
    if (c === 'm') return t.metal;
    if (c === 'c') return (game.crateHp.get(y * game.w + x) ?? 3) < 3 ? t.crateHit : t.crate;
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
    bx.drawImage(theme.back, 0, 0);
    for (const L of theme.layers) tiled(L.img, cam * L.speed, L.y);
    bx.setTransform(1, 0, 0, 1, sx, sy);
    const ox = Math.round(cam);
    // props behind the action
    for (const [kind, col] of g.deco) {
      const im = theme.props[kind], x = col * T - ox;
      if (!im || x < -24 || x > VW + 4) continue;
      bx.drawImage(im, x, theme.hanging.has(kind) ? HUD : Lead.GROUND * T - im.height);
    }
    // pits: molten metal in the foundry, darkness elsewhere
    const x0 = Math.floor(cam / T), x1 = Math.min(g.w - 1, x0 + 21);
    for (let x = x0; x <= x1; x++) {
      if (g.tiles[Lead.GROUND][x] !== '.') continue;
      const px0 = x * T - ox;
      if (theme.pit === 'lava') {
        for (let i = 0; i < T; i++) {
          const top = Lead.GROUND * T + 5 + Math.round(Math.sin((x * T + i + frame * .6) / 5) * 1.5);
          bx.fillStyle = '#c03010'; bx.fillRect(px0 + i, top, 1, VH - top);
          bx.fillStyle = '#f86820'; bx.fillRect(px0 + i, top, 1, 3);
          bx.fillStyle = '#f8d830'; bx.fillRect(px0 + i, top, 1, 1);
        }
        if ((x * 7 + Math.floor(frame / 20)) % 5 === 0) { bx.fillStyle = '#f8d830'; bx.fillRect(px0 + 3, Lead.GROUND * T + 2 - (frame % 20) / 6, 2, 2); }
      } else {
        for (let y = Lead.GROUND * T; y < VH; y++) { bx.fillStyle = y < Lead.GROUND * T + 4 ? '#382838' : '#181820'; bx.fillRect(px0, y, T, 1); }
      }
    }
    // tiles
    for (let y = 1; y < Lead.ROWS; y++) for (let x = x0; x <= x1; x++) {
      const im = tileSprite(g.tiles[y][x], x, y);
      if (im) bx.drawImage(im, x * T - ox, y * T);
    }
    // barrels, items, hostages
    for (const b of g.barrels) drawSprite(b.flash && frame % 2 ? 'barrelHit' : 'barrel', b.x - ox, b.y);
    for (const it of g.items) {
      const bob = it.vy === 0 ? Math.round(Math.sin((frame + it.x) / 12)) : 0;
      if (it.kind === 'ingot') drawSprite('ingot', it.x - ox, it.y + bob);
      else { drawSprite('item_' + it.gives, it.x - ox, it.y + bob); if (frame % 30 < 4) { bx.fillStyle = '#f8f8f0'; bx.fillRect(Math.round(it.x - ox + 2), Math.round(it.y + bob + 1), 2, 1); } }
    }
    for (const h of g.hostages) {
      const name = h.state === 'tied' ? (Math.floor((frame + h.x) / 30) % 2 ? 'hostage_tied2' : 'hostage_tied')
        : h.state === 'free' ? 'hostage_salute' : (Math.floor(h.t / 6) % 2 ? 'hostage_run1' : 'hostage_run2');
      drawSprite(name, h.x - ox - 3, h.y + h.h - 16, h.state === 'run');
      if (h.state === 'tied' && Math.floor(frame / 20) % 3 === 0) text('HELP', h.x - ox - 3, h.y - 9, '#f8f8f0', 1, '#181820');
    }
    // robots and bosses
    for (const e of g.enemies) {
      if (e.dead && !(e.kind === 'head')) continue;
      const hit = e.flash && frame % 2, x = e.x - ox;
      if (x > VW + 30 || x < -70) continue;
      if (e.kind === 'boss') { drawBoss(e, x, hit); continue; }
      if (e.kind === 'head') continue;   // drawn with the Hydra
      if (e.kind === 'dragon') {
        const flipX = e.facing < 0, tail = e.segs[e.segs.length - 1];
        if (tail) drawSprite(hit ? 'dragon_hit_tail' : 'dragon_tail', tail.x - 4 - ox, tail.y - 3, flipX);
        for (let i = e.segs.length - 2; i >= 0; i--) { const s = e.segs[i]; if (s) drawSprite(hit ? 'dragon_hit_body' : 'dragon_body', s.x - 4 - ox, s.y - 4); }
        drawSprite((hit ? 'dragon_hit_' : 'dragon_') + (e.state === 'breath' ? 'jaw' : 'head'), x - 1, e.y - 1, flipX);
        continue;
      }
      const pose = ENEMY_SPRITE[e.kind](e), name = PREFIX[e.kind] + (hit ? 'hit_' : '') + pose, im = SP[name];
      if (!im) continue;
      const flipX = !SYM.has(e.kind) && e.facing < 0;
      const ix = Math.round(x + e.w / 2 - im.width / 2), iy = Math.round(e.kind === 'ship' || e.kind === 'drone' ? e.y : e.y + e.h - im.height);
      bx.drawImage(flipX ? SP[name + 'L'] : im, ix, iy);
      if (e.kind === 'robot' && e.state === 'aim' && e.t > 20 && frame % 4 < 2) { bx.fillStyle = '#e83c3c'; bx.fillRect(Math.round(x + e.w / 2 + e.facing * 9), Math.round(e.y + 8), 2, 1); }
      if (e.kind === 'dog' && e.state === 'fire' && frame % 4 < 2) pixelCircle(x + e.w / 2 + e.facing * 11, e.y + 1, 1, '#f8d830');
    }
    drawPlayer(ox);
    // player fire
    if (g.beam) {
      const b = g.beam, x0b = Math.round(b.x0 - ox), y0b = Math.round(b.y0), x1b = Math.round(b.x1 - ox), y1b = Math.round(b.y1);
      const horiz = y0b === y1b, w = frame % 4 < 2 ? 3 : 2;
      bx.fillStyle = '#40e0f0';
      if (horiz) bx.fillRect(Math.min(x0b, x1b), y0b - 1, Math.abs(x1b - x0b), w); else bx.fillRect(x0b - 1, Math.min(y0b, y1b), w, Math.abs(y1b - y0b));
      bx.fillStyle = '#f8f8f0';
      if (horiz) bx.fillRect(Math.min(x0b, x1b), y0b, Math.abs(x1b - x0b), 1); else bx.fillRect(x0b, Math.min(y0b, y1b), 1, Math.abs(y1b - y0b));
      pixelCircle(x1b, y1b, 2 + (frame % 3), '#78e0f8'); pixelCircle(x0b, y0b, 2, '#f8f8f0');
    }
    for (const s of g.shots) {
      const x = Math.round(s.x - ox), y = Math.round(s.y);
      if (s.kind === 'flame') { const k = s.life / 22; pixelCircle(x, y, Math.max(1, Math.round(4 - k * 3)), k > .6 ? '#f8f8a0' : k > .3 ? '#f88020' : '#c03818'); }
      else if (s.kind === 'missile') { const a = Math.atan2(s.vy, s.vx); bx.fillStyle = '#e0e8f0'; bx.fillRect(x - 1, y - 1, 3, 3); bx.fillStyle = '#e83c3c'; bx.fillRect(Math.round(x + Math.cos(a) * 2), Math.round(y + Math.sin(a) * 2), 1, 1); bx.fillStyle = frame % 2 ? '#f8d830' : '#f88020'; bx.fillRect(Math.round(x - Math.cos(a) * 3), Math.round(y - Math.sin(a) * 3), 2, 2); }
      else if (s.kind === 'slug') { drawSprite('ingot', x - 6, y - 4); bx.fillStyle = 'rgba(248,248,240,.5)'; bx.fillRect(x - 1, y - 14, 2, 9); }
      else if (s.kind === 'spread') { bx.fillStyle = '#78e0f8'; bx.fillRect(x - 1, y - 1, 3, 3); bx.fillStyle = '#f8f8f0'; bx.fillRect(x, y, 1, 1); }
      else if (s.vx) { bx.fillStyle = s.kind === 'rapid' ? '#f88020' : '#f8d830'; bx.fillRect(x - 2, y - 1, 4, 2); bx.fillStyle = '#f8f8f0'; bx.fillRect(x + (s.vx > 0 ? 1 : -2), y - 1, 1, 2); }
      else { bx.fillStyle = s.kind === 'rapid' ? '#f88020' : '#f8d830'; bx.fillRect(x - 1, y - 2, 2, 4); bx.fillStyle = '#f8f8f0'; bx.fillRect(x - 1, y + (s.vy > 0 ? 1 : -2), 2, 1); }
    }
    for (const gr of g.grenades) bx.drawImage(SP.grenade, Math.round(gr.x - 2 - ox), Math.round(gr.y - 2));
    for (const h of g.hostile) drawHostile(h, ox);
    // effects
    for (const fx of g.effects) {
      const x = fx.x - ox;
      if (fx.kind === 'boom') {
        const k = fx.t / fx.life, r = Math.max(2, Math.round(fx.r * (.45 + k * .7)));
        if (k < .12) pixelCircle(x, fx.y, r + 2, '#f8f8f0');
        else if (k < .7) { pixelCircle(x, fx.y, r, '#c03818'); pixelCircle(x, fx.y, r - 1, '#f88020'); }
        if (k < .55 && k >= .12) pixelCircle(x, fx.y, Math.round(r * .65), k < .3 ? '#f8f8a0' : '#f8d830');
        if (k >= .45) { const rr = Math.round(r * (1.15 - k * .5)); pixelCircle(x - 2, fx.y - 3 - k * 8, Math.max(1, rr - 2), k > .8 ? '#484050' : '#686070'); pixelCircle(x + 3, fx.y - 1 - k * 6, Math.max(1, rr - 4), '#585060'); }
        if (k < .3) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + fx.r; bx.fillStyle = '#f8d830'; bx.fillRect(Math.round(x + Math.cos(a) * fx.r * k * 3.2), Math.round(fx.y + Math.sin(a) * fx.r * k * 3.2), 1, 1); }
      } else if (fx.kind === 'spark') {
        if (fx.t < 6) { bx.fillStyle = fx.t < 3 ? '#f8f8f0' : '#f8d830'; bx.fillRect(Math.round(x) - 1, Math.round(fx.y), 3, 1); bx.fillRect(Math.round(x), Math.round(fx.y) - 1, 1, 3); }
      } else if (fx.kind === 'clank') {
        if (fx.t < 5) { bx.fillStyle = '#a0a8b8'; bx.fillRect(Math.round(x) - 2, Math.round(fx.y) - 2, 1, 1); bx.fillRect(Math.round(x) + 2, Math.round(fx.y) - 1, 1, 1); bx.fillRect(Math.round(x), Math.round(fx.y) + 2, 1, 1); }
      } else if (fx.kind === 'puff') {
        pixelCircle(x, fx.y, fx.t < 5 ? 1 : 2, fx.t < 5 ? '#f8d830' : 'rgba(160,160,176,.6)');
      } else if (fx.kind === 'gear') {
        if (fx.t < 60 || frame % 2) bx.drawImage(SP.gear, Math.round(x - 2), Math.round(fx.y - 2));
      } else if (fx.kind === 'debris') {
        bx.fillStyle = theme.P.crate;
        for (let i = 0; i < 4; i++) bx.fillRect(Math.round(x + (i - 1.5) * fx.t * .8), Math.round(fx.y - 6 + fx.t * fx.t * .08 - (i % 2) * 3), 2, 2);
      }
    }
    bx.setTransform(1, 0, 0, 1, 0, 0);
    drawWeather();
    if (g.storm > 88 || flash > 0) { bx.fillStyle = `rgba(248,248,240,${g.storm > 88 ? .55 : flash / 12})`; bx.fillRect(0, 0, VW, VH); }
    drawHud();
    // banners
    if (banner > 0) {
      const msg = banner > 70 ? 'STAGE ' + (stageIndex + 1) : banner > 35 ? STAGES[stageIndex].name.toUpperCase() : 'GO!';
      const sc = msg.length > 10 ? 1 : 2;
      text(msg, Math.round(VW / 2 - textWidth(msg, sc) / 2), 56, '#f8d830', sc, '#181820');
    }
    if (g.storm > 50) text('LEAD STORM!', Math.round(VW / 2 - textWidth('LEAD STORM!', 1) / 2), 40, frame % 4 < 2 ? '#f8f8f0' : '#f8d830', 1, '#181820');
    const b = g.boss;
    if (g.bossLocked && b && !b.dead && (b.state === 'enter' || b.state === 'rise' || (b.type === 'core' && b.t < 0)) && Math.floor(frame / 12) % 2) text('WARNING', Math.round(VW / 2 - textWidth('WARNING', 2) / 2), 40, '#e83c3c', 2, '#181820');
    if (g.status === 'playing' && b && b.dead && g.clearT > 60) text('STAGE CLEAR', Math.round(VW / 2 - textWidth('STAGE CLEAR', 2) / 2), 50, '#f8d830', 2, '#181820');
    // to the screen
    const dpr = Math.min(devicePixelRatio || 1, 2), box = canvas.getBoundingClientRect();
    const w = Math.round(box.width * dpr), h = Math.round(box.height * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(buffer, 0, 0, w, h);
    $('s-score').textContent = g.score.toLocaleString('en-GB');
    $('s-rescued').textContent = g.rescued;
  }

  function drawBoss(e, x, hit) {
    const H = hit ? 'Hit' : '';
    switch (e.type) {
      case 'crab': {
        const claw = e.state === 'claw' && e.t < 40;
        const name = hit ? (claw ? 'crabHitClaw' : 'crabHit') : (claw ? 'crabClaw' : 'crab') + (Math.floor(e.phase * 2) % 4);
        drawSprite(name, x - 3, e.y + e.h - 40, e.x + e.w / 2 < game.player.x); break;
      }
      case 'gunship': drawSprite('gunship' + (Math.floor(frame / 2) % 3) + H, x - 2, e.y - 2); break;
      case 'mammoth': {
        const charging = e.state === 'charge' && e.t > 50, tele = e.state === 'charge' && e.t <= 50 && frame % 6 < 3;
        drawSprite((charging ? 'mammothCharge' : 'mammoth' + (Math.floor(e.phase * 2) % 2)) + (hit || tele ? 'Hit' : ''), x - 4, e.y + e.h - 38, e.facing > 0); break;
      }
      case 'hydra': {
        const sink = e.state === 'rise' ? Math.round(e.rise * .7) : 0;
        for (const h of e.heads) {
          const a = game.hydraAnchor(h);
          if (h.dead) { for (let i = 0; i < 4; i++) drawSprite('hydraNeck', a.x - 3 - ox() - i * 3, a.y - 3 + i * 2 + sink); continue; }
          const hx = h.x + 9, hy = h.y + 5, n = Math.max(6, Math.round(Math.hypot(hx - a.x, hy - a.y) / 3.5));
          for (let i = 0; i < n; i++) { const t = i / n, sag = Math.sin(t * Math.PI) * 8; drawSprite('hydraNeck', a.x + (hx - a.x) * t - 3 - ox(), a.y + (hy - a.y) * t + sag - 3 + sink * (1 - t)); }
        }
        drawSprite('hydraBody' + (Math.floor(frame / 12) % 2), x - 3, e.y + e.h - 28 + sink);
        for (const h of e.heads) if (!h.dead && e.state !== 'rise') drawSprite('hydraHead' + (h.mouth ? 'Open' : '') + (h.flash && frame % 2 ? 'Hit' : ''), h.x - ox() - 2, h.y - 2, h.facing > 0);
        break;
      }
      case 'core': {
        const name = e.open ? (Math.floor(frame / 8) % 2 ? 'coreOpen' : 'coreOpen2') : 'coreShut';
        drawSprite(name + H, x - 2, e.y - 2);
        if (e.open && frame % 10 < 5) pixelCircle(x + 11, e.y + e.h - 13, 1, '#f8f8f0');
        break;
      }
    }
  }
  const ox = () => Math.round(game.camera);

  function drawPlayer(offset) {
    const p = game.player;
    if (p.invuln && !p.dead && frame % 4 < 2) return;
    const x = Math.round(p.x - offset - 4), feet = Math.round(p.y + p.h), left = p.facing < 0;
    if (p.dead) { drawSprite('heroDead', x, feet - 16, left); return; }
    const torso = p.knifeT ? 'knife' : p.throwT ? 'throw' : p.aim === 'up' ? 'up' : p.aim === 'down' ? 'down' : 'fwd';
    const legs = !p.onGround ? 'jump' : p.crouch ? 'crouch' : p.vx ? ['run1', 'run2', 'run3', 'run2'][Math.floor(p.phase) % 4] : 'stand';
    const L = SP['l_' + legs], ty = feet - L.height - 10;
    // the scarf streams out behind her
    const sf = Math.floor(frame / (p.vx || !p.onGround ? 5 : 12)) % 3;
    drawSprite('scarf' + sf, left ? x + 11 : x - 5, ty + 4, left);
    drawSprite('l_' + legs, x, feet - L.height, left);
    drawSprite('t_' + torso, x, ty, left);
    if (p.shootT > 3 && !p.knifeT && p.gun !== 'laser' && p.gun !== 'flame') {
      const fx = p.aim === 'up' ? x + (left ? 4 : 11) : p.aim === 'down' ? x + 8 : x + (left ? -1 : 16);
      const fy = p.aim === 'up' ? ty - 2 : p.aim === 'down' ? ty + 13 : ty + 9;
      pixelCircle(fx, fy, 2, '#f8d830'); bx.fillStyle = '#f8f8f0'; bx.fillRect(fx, fy, 1, 1);
    }
  }

  function drawHostile(h, offset) {
    const x = Math.round(h.x - offset), y = Math.round(h.y), blink = frame % 4 < 2;
    switch (h.kind) {
      case 'laser': bx.fillStyle = '#e83c3c'; bx.fillRect(x - 3, y - 1, 6, 2); bx.fillStyle = '#f080b8'; bx.fillRect(x - 2, y - 1, 4, 1); break;
      case 'bolt': bx.fillStyle = '#e83c3c'; bx.fillRect(x - 1, y - 3, 2, 6); bx.fillStyle = '#f8f8f0'; bx.fillRect(x, y - 2, 1, 4); break;
      case 'bullet': bx.fillStyle = '#f8d830'; bx.fillRect(x - 1, y - 1, 3, 2); break;
      case 'spore': pixelCircle(x, y, 2, blink ? '#d050a0' : '#a898c0'); bx.fillStyle = '#f8f8f0'; bx.fillRect(x - 1, y - 1, 1, 1); break;
      case 'orb': pixelCircle(x, y, 2, blink ? '#f050a0' : '#f8f8f0'); bx.fillStyle = '#e83c3c'; bx.fillRect(x, y, 1, 1); break;
      case 'missile': drawSprite('missile', x - 4, y - 2, h.vx < 0); if (blink) { bx.fillStyle = '#f88020'; bx.fillRect(h.vx < 0 ? x + 4 : x - 6, y - 1, 2, 2); } break;
      case 'fire': pixelCircle(x, y, 3, '#f88020'); pixelCircle(x, y, 1, blink ? '#f8f8f0' : '#f8d830'); break;
      case 'plasma': pixelCircle(x, y, 2, blink ? '#f080b8' : '#f8f8f0'); break;
      case 'bomb': bx.fillStyle = '#181820'; bx.fillRect(x - 2, y - 2, 4, 5); bx.fillStyle = blink ? '#e83c3c' : '#606878'; bx.fillRect(x - 1, y - 1, 2, 2); break;
      case 'shell': pixelCircle(x, y, 3, '#383c50'); bx.fillStyle = '#f88020'; bx.fillRect(h.vx > 0 ? x - 5 : x + 3, y - 1, 2, 2); break;
      case 'mortar': pixelCircle(x, y, 2, '#383c50'); if (blink) { bx.fillStyle = '#e83c3c'; bx.fillRect(x, y - 1, 1, 1); } break;
      case 'wave': bx.fillStyle = theme.P.top; bx.fillRect(x - 4, y - 2, 8, 5); bx.fillStyle = '#f8f8f0'; bx.fillRect(x - 3 + (frame % 3), y - 4, 2, 2); bx.fillRect(x + 1 - (frame % 3), y - 5, 2, 2); break;
      case 'shard': bx.fillStyle = '#78e0f8'; bx.fillRect(x - 1, y - 2, 3, 5); bx.fillRect(x - 2, y - 1, 5, 3); bx.fillStyle = '#f8f8ff'; bx.fillRect(x, y - 1, 1, 2); break;
      case 'icicle':
        if (h.t < h.wait && blink) { bx.fillStyle = '#e83c3c'; bx.fillRect(x - 2, Lead.GROUND * T - 2, 5, 1); }
        bx.fillStyle = '#181820'; bx.fillRect(x - 2, y - 4, 5, 8); bx.fillStyle = '#c8e8ff'; bx.fillRect(x - 1, y - 4, 3, 6); bx.fillStyle = '#f8f8ff'; bx.fillRect(x - 1, y - 4, 1, 4); bx.fillRect(x, y + 2, 1, 2); break;
      case 'beam': {
        const by = Math.round(h.y), bw = Math.round(h.w);
        if (h.t < h.wait) { if (blink) { bx.fillStyle = '#e83c3c'; for (let i = 0; i < bw; i += 4) bx.fillRect(x + i, by + 2, 2, 1); } }
        else { bx.fillStyle = '#e83c3c'; bx.fillRect(x, by - 1, bw, h.h + 2); bx.fillStyle = '#f080b8'; bx.fillRect(x, by, bw, h.h); bx.fillStyle = '#f8f8f0'; bx.fillRect(x, by + 1 + (frame % 2), bw, 1); }
        break;
      }
    }
  }

  function drawHud() {
    const g = game, p = g.player;
    bx.fillStyle = '#181820'; bx.fillRect(0, 0, VW, HUD);
    text('Pb', 2, 3, '#a8b0c0'); text(String(g.score).padStart(6, '0'), 12, 3, '#f8f8f0');
    const letter = {pistol: '', rapid: 'R', spread: 'S', laser: 'L', flame: 'F', missile: 'M'}[p.gun];
    if (p.gun === 'pistol') { text('ARMS', 40, 3, '#78e0f8'); bx.fillStyle = '#78e0f8'; bx.fillRect(57, 5, 5, 1); bx.fillRect(59, 4, 1, 3); }
    else {
      text(letter + String(Math.max(0, p.ammo)).padStart(3, '0'), 40, 3, p.ammo < p.ammoMax * .2 && frame % 20 < 10 ? '#e83c3c' : '#f8d830');
    }
    bx.drawImage(SP.nadeIcon, 64, 2); text(String(p.grenades).padStart(2, '0'), 71, 3, '#f8f8f0');
    // Lead Storm gauge
    const full = g.charge >= 100;
    bx.fillStyle = '#383c50'; bx.fillRect(81, 3, 26, 5);
    bx.fillStyle = full ? (frame % 10 < 5 ? '#f8f8f0' : '#f8d830') : '#a8b0c0'; bx.fillRect(82, 4, Math.round(24 * g.charge / 100), 3);
    if (full) text('V', 109, 3, '#f8d830');
    for (let i = 0; i < Math.min(g.lives, 5); i++) bx.drawImage(SP.heart, VW - 9 - i * 8, 2);
    const b = g.boss;
    if (b && !b.dead && g.bossLocked && b.maxHp) {
      const name = STAGES[stageIndex].bossName;
      bx.fillStyle = 'rgba(24,24,32,.85)'; bx.fillRect(0, HUD, VW, 7);
      text(name, 2, HUD + 1, '#f88020');
      const bx0 = textWidth(name) + 6, bw = VW - bx0 - 4;
      bx.fillStyle = '#383c50'; bx.fillRect(bx0, HUD + 2, bw, 3);
      bx.fillStyle = '#e83c3c'; bx.fillRect(bx0, HUD + 2, Math.round(bw * Math.max(0, b.hp) / b.maxHp), 3);
    }
  }

  // ---- Flow -------------------------------------------------------------------------------------------
  const list = $('stage-list');
  function renderStages() {
    list.innerHTML = STAGES.map((s, i) => `<button type="button" data-stage="${i}" aria-pressed="${i === stageIndex}">${i + 1}<span>${s.name}</span>${cleared.has(i) ? '<i>✓</i>' : ''}</button>`).join('');
    list.querySelectorAll('[data-stage]').forEach(b => b.addEventListener('click', () => { stageIndex = Number(b.dataset.stage); renderStages(); previewStage(); }));
  }
  function previewStage() { theme = themeFor(stageIndex); game = new Lead.Game(1, stageIndex); resetWeather(); }
  function show(title, body, button, hint, stages = true) {
    $('ov-title').textContent = title; $('ov-text').textContent = body; $('ov-btn').textContent = button; $('ov-hint').textContent = hint || '';
    list.hidden = !stages; if (stages) renderStages();
    overlay.hidden = false;
  }
  function start() {
    if (state !== 'paused') {
      theme = themeFor(stageIndex); game = new Lead.Game(1 + Math.floor(Math.random() * 1e6), stageIndex);
      banner = 110; music.step = 0; music.boss = false; music.song = SONGS[stageIndex]; resetWeather(); lastCam = 0;
    }
    state = 'playing'; overlay.hidden = true;
    const box = canvas.getBoundingClientRect();
    if (matchMedia('(hover: none)').matches) scrollTo({top: scrollY + box.top - 16, behavior: 'smooth'});
    try { ac(); audio.resume?.(); noise(.01, .0001); } catch {}
  }
  function pause() {
    if (state !== 'playing') return;
    state = 'paused'; show('Paused', 'The machines are waiting.', 'Resume', 'P or Enter to carry on', false);
  }
  $('ov-btn').addEventListener('click', start);
  function finish(kind) {
    const record = game.score > best;
    if (record) { best = game.score; store.set('lead-best', best); $('s-best').textContent = best.toLocaleString('en-GB'); }
    state = kind;
    const tally = `${game.score.toLocaleString('en-GB')} Pb · ${game.rescued} engineers rescued.`;
    if (kind === 'cleared') {
      cleared.add(stageIndex); store.set('lead-cleared', [...cleared]);
      const last = stageIndex === STAGES.length - 1;
      if (!last) stageIndex++;
      show(last ? 'The invasion is over!' : record ? 'New best!' : 'Stage clear!', last ? `You brought down the Core. ${tally}` : `${STAGES[stageIndex - 1].bossName} destroyed. ${tally}`,
        last ? 'Play again' : 'Next stage', 'Enter to play');
      tone([523, 659, 784, 1047, 784, 1047, 1319], .12);
    } else { show('Game over', tally, 'Try again', 'Enter to try again'); tone([392, 330, 262, 196], .18); }
  }

  // ---- Input --------------------------------------------------------------------------------------------
  const KEYS = {ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right', ArrowUp: 'up', w: 'up', W: 'up',
    ArrowDown: 'down', s: 'down', S: 'down', ' ': 'jump', z: 'jump', Z: 'jump', j: 'jump', J: 'jump',
    x: 'fire', X: 'fire', k: 'fire', K: 'fire', c: 'bomb', C: 'bomb', l: 'bomb', L: 'bomb', v: 'super', V: 'super', b: 'super', B: 'super'};
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || mode === 'agent') return;
    if (e.key === 'Enter') { if (e.target.closest && e.target.closest('button')) return; e.preventDefault(); if (state !== 'playing') start(); return; }
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') { if (state === 'playing') pause(); else if (state === 'paused') start(); return; }
    if (state !== 'playing' && /^[1-5]$/.test(e.key)) { stageIndex = Number(e.key) - 1; renderStages(); previewStage(); return; }
    const k = KEYS[e.key];
    if (!k) return;
    e.preventDefault();
    input[k] = true;
  });
  addEventListener('keyup', e => { const k = KEYS[e.key]; if (k) input[k] = false; });
  addEventListener('blur', () => { for (const k in input) input[k] = false; });
  document.querySelectorAll('[data-key]').forEach(b => {
    const k = b.dataset.key;
    const on = e => { e.preventDefault(); input[k] = true; b.classList.add('on'); b.setPointerCapture?.(e.pointerId); };
    const off = () => { input[k] = false; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on);
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, off);
    b.addEventListener('contextmenu', e => e.preventDefault());
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(); });

  // ---- Field guide: each machine drawn from the game's own sprites --------------------------------------
  document.querySelectorAll('[data-sprite]').forEach(c => {
    const im = SP[c.dataset.sprite], scale = Number(c.dataset.scale || 3);
    c.width = im.width * scale; c.height = im.height * scale;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, c.width, c.height);
  });


  // ---- Watching the agent ---------------------------------------------------------------------------
  // Two ways of seeing (a window around the hero, or the whole screen), and three ways to run
  // each: a frozen pre-trained network, a fresh one learning from scratch, or the pre-trained
  // one carrying on learning. Learning agents replay their best runs so they don't repeat old
  // mistakes; what you watch is a champion that is only replaced by a measurably better version.
  const arena = $('arena');
  let mode = 'play', kind = 'frozen-full', speed = 15, agentStage = 4, agentEnv = null, playSaved = null;
  const fmt = n => Math.round(n).toLocaleString('en-GB');
  const nets = {partial: null, full: null};           // pre-trained networks, by view
  const learners = {};                                 // live learners, by kind
  const attempts = {};
  const key = () => kind + agentStage;
  const spec = k => { const [learn, view] = k.split('-'); return {learn, view}; };
  // which environment a kind runs in: the second generation, unless only the older full-screen network is available
  const envFor = k => { const {learn, view} = spec(k); return learn !== 'scratch' && view === 'full' && nets.full && nets.full.v1 ? 'v1' : 'v2'; };
  const ACTIONS_OF = k => envFor(k) === 'v1' ? Lead.ACTIONS : Lead.ACTIONS2;
  const F_OF = k => envFor(k) === 'v1' ? Lead.FEATURES : Lead.features2(spec(k).view);
  const VIEW_OF = k => envFor(k) === 'v1' ? {w: 20, h: 16} : Lead.VIEWS2[spec(k).view];
  const LIVE_OPTIONS = {hidden: [128, 64], gamma: 0.97, lr: 3e-4, epsSteps: 150000, epsEnd: 0.02, capacity: 50000, syncEvery: 2000, compact: true};
  const panel = new Viz.Panel($('inside'), {brain: 'net', memory: true});
  const argmax = q => { let b = 0; for (let i = 1; i < q.length; i++) if (q[i] > q[b]) b = i; return b; };
  const courses = {}, course = i => courses[i] ?? (courses[i] = new Lead.Game(1, i).arena - 3);
  const notes = {
    frozen: 'A network trained offline on the four training levels, then loaded here and frozen: it never learns anything new, and plays without exploring. It has never seen level 5, the test level.',
    scratch: 'Learning from scratch, out of sight, on the level you pick, replaying its best runs. What you watch is its champion: a copy that is only replaced when a newer version, tested on three fixed runs without random moves, gets further, or as far but faster, or as far and as fast with more Pb, and never loses a run the champion cleared. So what you watch never gets worse.',
    tune: 'The pre-trained network carrying on learning, out of sight, on the level you pick. What you watch is its champion, starting as the pre-trained network: a newer version replaces it only if, on three fixed runs without random moves, it gets further, or as far but faster, or as far and as fast with more Pb, and never loses a run the champion cleared. So what you watch never gets worse. Once it learns on level 5, that level is no longer an unseen test for it.',
  };
  const viewText = v => v === 'full' ? 'the whole screen' : 'a 10 × 8 window around the hero';
  function viewGrid(f, w, h) {
    const N = w * h, grid = [];
    for (let k = 0; k < N; k++) grid.push(f[4 * N + k] ? 2 : f[2 * N + k] ? 4 : f[N + k] >= .5 ? 3 : f[3 * N + k] ? 4 : f[k] ? 1 : 0);
    return grid;
  }
  function makeLearner(k) {
    const {learn, view} = spec(k), F = F_OF(k), actions = ACTIONS_OF(k);
    const pre = learn === 'tune' ? nets[view] : null;
    if (learn === 'tune' && !pre) return null;
    const agent = new CoinLearning.Learner(F, actions, {...LIVE_OPTIONS, ...(pre ? {epsStart: .15, epsSteps: 40000, warmup: 500} : {})});
    if (pre) { agent.net.copyFrom(pre.net); agent.target.copyFrom(pre.net); }
    agent.trainEnv = null; agent.sinceOffer = 0; agent.trainAttempts = [];
    agent.champ = makeChampion(k, agent.net);
    return agent;
  }
  // the shown policy: a champion that is only replaced by a measurably better challenger
  function makeChampion(k, net) {
    const {view} = spec(k), stage = agentStage, F = F_OF(k), C = course(stage);
    const ch = new GymChampion.Champion({
      runs: [101, 202, 303].map(seed => ({seed})), actions: ACTIONS_OF(k),
      features: env => env.features(new Float32Array(F)),
      play: {
        start: run => new Lead.LeadEnv2({random: Gym.seeded(run.seed), stage, view}),
        step: (env, a) => env.step(a),
        // reaching the boss arena is 90%; the last 10% is damage to the boss; a clear is 100%
        measure: (env, o) => {
          const b = env.game.boss, boss = b && b.maxHp && isFinite(b.maxHp) ? 1 - Math.max(0, b.hp) / b.maxHp : 0;
          const progress = o.result === 'cleared' ? 1 : .9 * Math.min(1, env.distance / C) + .1 * boss;
          return {progress, cleared: o.result === 'cleared', extra: env.game.score};
        },
      },
    });
    ch.stage = stage; ch.setChampion(net);
    return ch;
  }
  // learning happens out of sight on its own copy of the level, with exploration
  function trainSome(live, n) {
    const F = F_OF(kind), actions = ACTIONS_OF(kind), {view} = spec(kind);
    if (live.champ.stage !== agentStage) live.champ = makeChampion(kind, live.champ.net);
    for (let i = 0; i < n; i++) {
      if (!live.trainEnv) { live.trainEnv = new Lead.LeadEnv2({stage: agentStage, view}); live.beginEpisode(agentStage); }
      const env = live.trainEnv, s = env.features(new Float32Array(F)), a = live.choose(s), o = env.step(actions[a]);
      live.remember(s, a, o.reward, env.features(new Float32Array(F)), o.done);
      if (o.done) {
        const cleared = o.result === 'cleared', pct = cleared ? 100 : Math.min(100, 100 * env.distance / course(agentStage));
        live.finishEpisode(pct / 100, cleared); live.trainAttempts.push(pct); live.trainEnv = null;
        if (++live.sinceOffer >= 3 && live.champ.offer(live.net)) live.sinceOffer = 0;
      }
    }
    const ev = live.champ.tick(40);
    if (ev) { if (ev.kind === 'promoted') panel.netChanged(); refreshAgent(); }
  }
  const learner = () => learners[kind] || (learners[kind] = makeLearner(kind));
  function refreshAgent() {
    const list = attempts[key()] || (attempts[key()] = []), {learn, view} = spec(kind), live = learn !== 'frozen' ? learner() : null;
    $('a-tries').textContent = fmt(list.length);
    $('a-far').textContent = list.length ? `${fmt(Math.max(...list.map(a => a.d)))} tiles` : '–';
    $('a-clear').textContent = list.filter(a => a.cleared).length;
    const pre = nets[view];
    $('agent-note').textContent = (learn !== 'scratch' && !pre ? 'This pre-trained network is still training offline and will appear here soon. ' : '') + notes[learn] + ` It sees ${viewText(view)}.`;
    $('reset').hidden = learn === 'frozen';

    const label = `${fmt(F_OF(kind))} → 128 → 64 → ${ACTIONS_OF(kind).length}`;
    if (learn === 'frozen') {
      panel.setStatus({live: false, text: `Frozen · ${view === 'full' ? 'full screen' : 'partial view'}`, train: pre ? `${fmt(pre.moves)} moves · ${fmt(pre.episodes)} attempts offline` : 'still training…', curve: pre ? pre.curve.map(p => p.avg) : []});
      panel.setBrainLabel(label + ' · frozen weights');
    } else {
      const ch = live && live.champ, rec = ch && ch.history.length ? ch.history[ch.history.length - 1] : null;
      panel.setStatus({live: true, text: learn === 'tune' ? 'Learning on from pre-trained' : 'Learning from scratch',
        train: `${fmt(live ? live.steps : 0)} practice moves · champion ${rec ? `${rec.progress}%${rec.cleared ? ` · ${rec.cleared}/${rec.runs} cleared` : ''}` : 'being measured'} · ${ch ? ch.promotions : 0} promoted, ${ch ? ch.rejections : 0} turned down`,
        curve: ch ? ch.history.filter(h => h.kind !== 'rejected').map(h => h.progress) : []});
      panel.setBrainLabel(label + (learn === 'tune' ? ' · fine-tuning' : ' · fresh weights'));
    }
    drawChart();
  }
  function smoothed(v, k = 20) { return v.map((_, i) => { const w = v.slice(Math.max(0, i - k + 1), i + 1); return w.reduce((a, b) => a + b, 0) / w.length; }); }
  function newAttempt() {
    const v2 = envFor(kind) === 'v2';
    agentEnv = v2 ? new Lead.LeadEnv2({stage: agentStage, view: spec(kind).view}) : new Lead.LeadEnv({stage: agentStage});
    game = agentEnv.game;
    if (theme !== themeFor(agentStage)) { theme = themeFor(agentStage); resetWeather(); }
    stageIndex = agentStage; lastCam = 0;
  }
  function decide(render) {
    const {learn, view} = spec(kind), live = learn !== 'frozen' ? learner() : null;
    if (live) trainSome(live, speed > 60 ? 6 : 4);
    const net = live ? live.champ.net : nets[view] && nets[view].net;
    if (!net) return;
    const F = F_OF(kind), actions = ACTIONS_OF(kind), V = VIEW_OF(kind);
    const s = agentEnv.features(new Float32Array(F));
    const greedy = argmax(net.forward(s));
    const a = greedy;
    if (render) {
      const p = agentEnv.game.player;
      panel.setSees([{grid: viewGrid(s, V.w, V.h), size: V.w, label: view === 'full' ? 'The whole screen' : 'A window around the hero'},
        {label: 'Weapon', value: p.gun}, {label: 'Grenades', value: p.grenades}, {label: 'Storm ready', on: agentEnv.game.charge >= 100}]);
      panel.setNet(net, s, a, actions.map(x => x.toLowerCase()));
      panel.seesText = view === 'full' ? 'the whole screen' : 'a window'; panel.brainText = 'neural network';
    }
    const o = agentEnv.step(actions[a]);
    frame += 4; updateWeather(game.camera);
    if (live) panel.setMemory({size: live.size, capacity: live.capacity, sinceSync: live.steps % live.syncEvery, syncEvery: live.syncEvery, learning: live.size >= live.warmup});
    if (render) {
      panel.gameText = `${Math.round(agentEnv.distance)} tiles`;
      panel.step({move: actions[a], reward: o.reward, exploration: live ? live.exploration : 0, explored: false});
    }
    if (o.done) {
      const pct = Math.min(100, 100 * agentEnv.distance / course(agentStage)), cleared = o.result === 'cleared';
      (attempts[key()] = attempts[key()] || []).push({d: Math.round(agentEnv.distance), cleared});
      newAttempt(); refreshAgent();
    }
  }
  const chart = $('chart'), cc = chart.getContext('2d');
  function fitC(c) {
    const dpr = Math.min(devicePixelRatio || 1, 2), box = c.getBoundingClientRect();
    const w = Math.round(box.width * dpr), h = Math.round(box.height * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return dpr;
  }
  const css = name => getComputedStyle(document.documentElement).getPropertyValue('--' + name).trim();
  function goalLine(c, dpr, w, y, label) {
    c.strokeStyle = css('teal'); c.setLineDash([5 * dpr, 4 * dpr]); c.lineWidth = 1.5 * dpr;
    c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); c.setLineDash([]);
    c.font = `${11 * dpr}px Code, monospace`; c.fillStyle = css('teal'); c.fillText(label, 0, 11 * dpr);
  }
  function drawChart() {
    if (mode !== 'agent') return;
    const dpr = fitC(chart), w = chart.width, h = chart.height, top = 18 * dpr, pad = 6 * dpr, C = course(agentStage);
    cc.clearRect(0, 0, w, h);
    const list = (attempts[key()] || []).slice(-300);
    const y = v => h - pad - (Math.min(v, C + 4) / (C + 4)) * (h - pad - top);
    goalLine(cc, dpr, w, y(C), `BOSS ARENA · ${C} TILES`);
    if (!list.length) { cc.fillText('NO ATTEMPTS YET', 0, h / 2); return; }
    list.forEach((a, i) => {
      cc.fillStyle = a.cleared ? css('teal') : css('accent');
      const x = list.length < 2 ? w / 2 : (i / (list.length - 1)) * (w - 4 * dpr) + 2 * dpr;
      cc.fillRect(x - 2 * dpr, y(a.d) - 2 * dpr, 4 * dpr, 4 * dpr);
    });
  }
  let experiment = null;
  const ex = $('exp-chart'), ec = ex.getContext('2d');
  function drawExperiment() {
    if (mode !== 'agent' || !experiment) return;
    const dpr = fitC(ex), w = ex.width, h = ex.height, top = 18 * dpr, pad = 18 * dpr;
    ec.clearRect(0, 0, w, h);
    const curve = experiment.curves.multi; if (!curve.length) return;
    const maxM = curve[curve.length - 1].moves, cap = 120;
    const y = v => h - pad - (Math.min(v, cap) / cap) * (h - pad - top);
    goalLine(ec, dpr, w, y(100), 'BOSS ARENA · 100%');
    for (const [c, colour] of [[experiment.curves.partial, css('ink')], [curve, css('accent')]]) {
      if (!c || !c.length) continue;
      ec.strokeStyle = colour; ec.lineWidth = 2 * dpr; ec.beginPath();
      c.forEach((p, i) => ec[i ? 'lineTo' : 'moveTo']((p.moves / maxM) * w, y(p.avg)));
      ec.stroke();
    }
    ec.textAlign = 'right'; ec.fillText(`${fmt(maxM)} MOVES`, w, h - 3 * dpr); ec.textAlign = 'left';
  }
  function showExperiment(e) {
    experiment = e;
    const bar = (p, v, text) => `<span>${p.name}</span><div class="bar2${p.net === 'multi' ? ' net' : p.net ? ' one' : ''}"><i style="width:${Math.min(100, v)}%"></i></div><b>${text}</b>`;
    $('exp-bars').innerHTML = e.players.map(p => bar(p, p.test, `${Math.round(p.test)}%${p.testClear ? ` · cleared ${p.testClear}%` : ''}`)).join('');
    $('exp-bars2').innerHTML = e.players.map(p => bar(p, p.train, `${Math.round(p.train)}%`)).join('');
    const a = e.attention, box = $('att'), sorted = [...a.values].sort((x, y) => x - y), mx = sorted[Math.floor(sorted.length * .97)], mn = sorted[0];
    box.style.gridTemplateColumns = `repeat(${a.w}, 1fr)`;
    box.innerHTML = a.values.map((v, k) => `<i style="opacity:${(0.04 + 0.96 * Math.min(1, (v - mn) / (mx - mn)) ** 1.3).toFixed(3)}"${k === a.me ? ' class="me"' : ''}></i>`).join('');
    $('exp-note').textContent = e.note;
    if (e.variations) {
      const vbar = (p, c, i) => `<span>${p.name}</span><div class="bar2${i === 0 ? ' one' : ' net'}"><i style="width:${Math.min(100, c.iqm)}%"></i></div><b>${Math.round(c.iqm)}% <small>[${Math.round(c.lo)}–${Math.round(c.hi)}]</small></b>`;
      $('var-test').innerHTML = e.variations.players.map((p, i) => vbar(p, p.test, i)).join('');
      $('var-new').innerHTML = e.variations.players.map((p, i) => vbar(p, p.variations, i)).join('');
      $('var-fixed').innerHTML = e.variations.players.map((p, i) => vbar(p, p.fixed, i)).join('');
      $('var-note').textContent = e.variations.note || '';
      $('var-exp').hidden = false;
    }
    if (e.seeds) {
      const groups = [['Fixed levels only', e.seeds.fixed, ' one'], ['Bold variations', e.seeds.bold, ' net']];
      const sbar = metric => groups.map(([name, g, cls]) => `<span>${name}</span><div class="bar2${cls}"><i style="width:${Math.min(100, g[metric].iqm)}%"></i></div><b>${Math.round(g[metric].iqm)}% <small>[${Math.round(g[metric].lo)}–${Math.round(g[metric].hi)}] · runs ${g.runs.map(r => Math.round(r[metric])).join(', ')}</small></b>`).join('');
      $('seed-test').innerHTML = sbar('test'); $('seed-new').innerHTML = sbar('variations'); $('seed-fixed').innerHTML = sbar('fixed');
      $('seed-note').textContent = e.seeds.note || '';
      $('seed-exp').hidden = false;
    }
    drawExperiment();
  }
  // pre-trained networks: the second generation if present, else the older full-screen one
  const getJSON = f => fetch(f).then(r => r.ok ? r.json() : null).catch(() => null);
  Promise.all([getJSON('network-v2-partial.json?v=1'), getJSON('network-v2-full.json?v=1'), getJSON('network-multi.json?v=1'), getJSON('experiment.json?v=4')]).then(([p, f, m, e]) => {
    if (p) nets.partial = {...p, net: NN.MLP.fromJSON(p.net)};
    if (f) nets.full = {...f, net: NN.MLP.fromJSON(f.net)};
    else if (m) nets.full = {...m, net: NN.MLP.fromJSON(m.net), v1: true};
    document.querySelectorAll('[data-kind]').forEach(b => { const {learn, view} = spec(b.dataset.kind); b.disabled = learn !== 'scratch' && !nets[view]; });
    panel.netChanged(); newAttempt(); refreshAgent(); if (e) showExperiment(e);
  });

  function setMode(next) {
    if (next === mode) return;
    mode = next; arena.dataset.mode = next;
    $('tab-play').setAttribute('aria-selected', next === 'play');
    $('tab-agent').setAttribute('aria-selected', next === 'agent');
    if (next === 'agent') {
      if (state === 'playing') pause();
      playSaved = {game, stageIndex, theme}; overlay.hidden = true;
      newAttempt(); refreshAgent(); drawExperiment();
    } else {
      ({game, stageIndex, theme} = playSaved); resetWeather();
      overlay.hidden = false;
    }
  }
  $('tab-play').addEventListener('click', () => setMode('play'));
  $('tab-agent').addEventListener('click', () => setMode('agent'));
  document.querySelectorAll('[data-kind]').forEach(b => b.addEventListener('click', () => {
    kind = b.dataset.kind;
    document.querySelectorAll('[data-kind]').forEach(o => o.setAttribute('aria-pressed', o === b));
    panel.netChanged(); newAttempt(); refreshAgent();
  }));
  document.querySelectorAll('[data-astage]').forEach(b => b.addEventListener('click', () => {
    agentStage = Number(b.dataset.astage);
    document.querySelectorAll('[data-astage]').forEach(o => o.setAttribute('aria-pressed', o === b));
    newAttempt(); refreshAgent();
  }));
  $('reset').addEventListener('click', () => { learners[kind] = makeLearner(kind); for (const k in attempts) if (k.startsWith(kind)) delete attempts[k]; panel.netChanged(); newAttempt(); refreshAgent(); });

  document.querySelectorAll('[data-speed]').forEach(b => b.addEventListener('click', () => {
    speed = Number(b.dataset.speed);
    document.querySelectorAll('[data-speed]').forEach(o => o.setAttribute('aria-pressed', o === b));
  }));
  new ResizeObserver(() => { drawChart(); drawExperiment(); }).observe(chart);

  // ---- Loop: fixed 60 updates a second -------------------------------------------------------------------
  renderStages(); resetWeather();
  let last = 0, acc = 0;
  const STEP = 1 / 60;
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = last ? Math.min((now - last) / 1000, .1) : 0;
    last = now;
    if (mode === 'agent') {
      acc += dt * speed;
      const t0 = performance.now();
      while (acc >= 1 && performance.now() - t0 < 12) { acc -= 1; decide(acc < 1); }
      if (acc > speed) acc = 0;
    } else if (state === 'playing') {
      acc += dt;
      while (acc >= STEP) {
        acc -= STEP;
        game.step(input);
        frame++; if (banner > 0) banner--; if (flash > 0) flash--;
        updateWeather(game.camera);
        for (const ev of game.events) SOUNDS[ev]?.();
        if (game.events.includes('alarm')) { music.boss = true; music.step = 0; }
        if (game.events.includes('bossDie')) flash = 12;
        game.events.length = 0;
        if (game.status !== 'playing') { finish(game.status); break; }
      }
    } else { acc = 0; frame++; updateWeather(game.camera); }
    scheduleMusic(state === 'playing' && mode === 'play');
    draw();
  }
  requestAnimationFrame(loop);
})();
