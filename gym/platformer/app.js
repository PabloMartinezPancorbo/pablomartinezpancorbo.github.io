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
  const soundBtn = $('sound'), agentSoundBtn = $('agent-sound');
  let agentSoundOn = store.get('coin-agent-sound', false);
  function unlockAudio() {
    if (!soundOn) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
    } catch {}
  }
  const soundLabel = () => {
    soundBtn.textContent = soundOn ? 'Sound on' : 'Sound off';
    soundBtn.setAttribute('aria-pressed', String(soundOn));
    agentSoundBtn.textContent = agentSoundOn ? 'Agent sounds on' : 'Agent sounds off';
    agentSoundBtn.setAttribute('aria-pressed', String(agentSoundOn));
  };
  soundBtn.addEventListener('click', () => { soundOn = !soundOn; store.set('coin-sound', soundOn); if(soundOn) unlockAudio(); soundLabel(); updateAgentSoundNote(); });
  agentSoundBtn.addEventListener('click', () => {
    agentSoundOn = !agentSoundOn; store.set('coin-agent-sound', agentSoundOn);
    if(agentSoundOn) { soundOn = true; store.set('coin-sound', true); unlockAudio(); }
    soundLabel(); updateAgentSoundNote();
  });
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
  const themes = [
    {sky:['#4aa3f0','#9fd8ff','#d8f1ff'],land:['#8fb3e8','#b9d0f2','#6cc86a','#3fa84a'],cloud:['#ffffff','#d6ecfb']},
    {sky:['#805b9e','#f2a365','#ffe0a2'],land:['#9c6079','#c7887d','#d99856','#ad653b'],cloud:['#ffdfa8','#e9b17f'],tiles:{f:'#dfb252',F:'#a76b38',e:'#bc8542',E:'#86502d',h:'#ffe39b',b:'#995130',B:'#c87c46'}},
    {sky:['#355a9b','#9ac7e6','#dff5ff'],land:['#7296bd','#e6f4ff','#9cbfd2','#678eae'],cloud:['#f8fcff','#bddeee'],tiles:{f:'#d8f6ff',F:'#91c2dc',e:'#9ed4e9',E:'#527fa5',h:'#ffffff',b:'#526e91',B:'#819eba',d:'#354b71'}},
    {sky:['#171a40','#454477','#9276aa'],land:['#3d426f','#7776a4','#484b72','#313b55'],cloud:['#b8abc9','#8f83aa'],tiles:{f:'#8b94b6',F:'#515c85',e:'#6a7893',E:'#414963',h:'#bcc6df',b:'#53435f',B:'#786581'}},
    {sky:['#301b39','#913d4b','#e58b52'],land:['#6b374d','#ae5b55','#8f453d','#552c39'],cloud:['#edb084','#bd6960'],tiles:{f:'#ec8b46',F:'#9e492c',e:'#c76a37',E:'#743e35',h:'#ffc077',b:'#73392f',B:'#ab563b',d:'#442c36'}}
  ];
  const skies=themes.map(t=>{const g=bx.createLinearGradient(0,0,0,VH);t.sky.forEach((c,i)=>g.addColorStop([0,.62,1][i],c));return g;});
  const stageTiles=themes.map(t=>{
    if(!t.tiles)return SP;
    const out={...SP};
    for(const name of ['ground','groundTop','brick','stone','pillar','pillarTop']){
      const art=CoinSprites.art[name];if(!art)continue;
      const cv=document.createElement('canvas');cv.width=art[0].length;cv.height=art.length;const c=cv.getContext('2d');
      art.forEach((row,y)=>[...row].forEach((ch,x)=>{if(ch!=='.'){c.fillStyle=t.tiles[ch]||COL[ch];c.fillRect(x,y,1,1);}}));out[name]=cv;
    }return out;
  });
  function band(offset, period, base, color, shape) {
    bx.fillStyle = color; bx.beginPath(); bx.moveTo(0, VH);
    for (let x = 0; x <= VW; x += 2) bx.lineTo(x, base - shape(((x + offset) % period + period) % period / period));
    bx.lineTo(VW, VH); bx.closePath(); bx.fill();
  }
  // Distinct pixel-art scenery for each test world. These are decorative layers,
  // never hidden collisions or inputs to the RL observation.
  function specialScenery(level,px){
    const rect=(x,y,w,h,c)=>{bx.fillStyle=c;bx.fillRect(Math.round(x),Math.round(y),w,h);};
    const wrap=(n,p)=>((n%p)+p)%p;
    if(level===2){
      // Jagged snow-covered peaks and two bands of evergreen silhouettes.
      const shift=wrap(px*.16,180);
      for(let k=-1;k<4;k++){
        const x=k*180-shift;
        bx.fillStyle='#567fa9';bx.beginPath();bx.moveTo(x-20,185);bx.lineTo(x+55,35);bx.lineTo(x+120,185);bx.closePath();bx.fill();
        bx.fillStyle='#e3f7ff';bx.beginPath();bx.moveTo(x+55,35);bx.lineTo(x+78,88);bx.lineTo(x+61,77);bx.lineTo(x+49,88);bx.lineTo(x+32,85);bx.closePath();bx.fill();
      }
      const pines=(speed,spacing,base,color,snow)=>{const off=wrap(px*speed,spacing);for(let k=-1;k<Math.ceil(VW/spacing)+2;k++){const x=k*spacing-off,h=24+((k+10)%3)*8;rect(x-2,base-12,4,12,color);for(let y=0;y<h;y+=4){const w=Math.round(2+y*.45);rect(x-w,base-h+y,w*2,4,color);if(snow&&y%8===0)rect(x-w,base-h+y,w,2,snow);}}};
      pines(.27,33,205,'#729ab6','#cce9f7');pines(.52,46,228,'#527f9c','#d6f2fa');
      // Soft, sparse snowflakes; deterministic and not part of the game physics.
      for(let i=0;i<30;i++){const x=wrap(i*73+Math.floor(frame/5)-px*.12,VW),y=wrap(i*47+Math.floor(frame/7),VH);rect(x,y,i%4===0?2:1,1,'#ecfaff');}
    }else if(level===3){
      // Moon, broken gothic walls, pillars and repeated open archways.
      bx.fillStyle='#d9dbf4';bx.beginPath();bx.arc(252-px*.025%35,40,18,0,Math.PI*2);bx.fill();
      for(let i=0;i<34;i++){rect(wrap(i*91-px*.045,VW),(i*37)%107,1,1,i%3?'#9c9dce':'#e5dffc');}
      const off=wrap(px*.26,144);
      for(let k=-1;k<4;k++){const x=k*144-off,top=84+((k+8)%3)*12;
        rect(x,top,17,240-top,'#303755');rect(x-3,top,23,5,'#454d72');
        rect(x+17,top+22,100,16,'#303755');
        rect(x+117,top+12,19,240-top,'#303755');
        for(let j=0;j<4;j++)rect(x+23+j*24,top+15,11,7,'#303755');
        for(let j=0;j<4;j++)rect(x+2,top+10+j*20,13,1,'#4b5675');
        rect(x+28,top+63,2,8,'#e6b66c');rect(x+26,top+65,6,4,'#936b57');
      }
      // foreground rubble silhouettes behind the walkable tiles
      for(let k=0;k<10;k++){const x=wrap(k*41-px*.58,VW);rect(x,218-(k%3)*5,20,30,'#30334e');rect(x+4,213-(k%3)*5,11,5,'#424768');}
    }else if(level===4){
      // Volcanic horizon, smoky crags and a looming crenellated fortress.
      const off=wrap(px*.12,220);
      for(let k=-1;k<3;k++){const x=k*220-off;
        bx.fillStyle='#572c43';bx.beginPath();bx.moveTo(x-30,210);bx.lineTo(x+64,49);bx.lineTo(x+91,49);bx.lineTo(x+168,210);bx.closePath();bx.fill();
        rect(x+69,49,17,5,'#fa9b55');rect(x+75,54,5,34,'#e65c39');rect(x+79,83,4,28,'#b74635');
      }
      const walls=wrap(px*.32,156);
      for(let k=-1;k<4;k++){const x=k*156-walls,top=92+((k+9)%3)*15;
        rect(x,top,30,150,'#46283b');rect(x+30,top+34,126,125,'#46283b');
        for(let j=0;j<3;j++)rect(x+j*11,top-7,7,8,'#46283b');
        for(let j=0;j<7;j++)rect(x+33+j*17,top+27,9,8,'#46283b');
        for(let j=0;j<3;j++)rect(x+8,top+17+j*25,5,12,'#b85c45');
      }
      // Lava is a background below the floor: falling through a pit remains the
      // same hazard as before. No additional invisible collision mechanic.
      rect(0,228,VW,12,'#9f332e');rect(0,228,VW,3,'#f39743');
      for(let i=0;i<17;i++){const x=wrap(i*31+Math.floor(frame/4)-px*.3,VW);rect(x,232+(i%3)*2,9,1,'#ffba60');}
      for(let i=0;i<20;i++){const x=wrap(i*61-px*.18+Math.floor(frame/9),VW),y=wrap(i*39-Math.floor(frame/5),230);rect(x,y,i%4===0?2:1,1,'#efaa6e');}
    }
  }
  function drawScenery(cam) {
    const theme=themes[game.level]; bx.fillStyle = skies[game.level]; bx.fillRect(0, 0, VW, VH);
    const px = cam * T;
    // pixel-stepped mountains
    band(px * .1, 420, 168, theme.land[0], t => Math.round(Math.max(0, 1 - Math.abs(t * 2 - 1) * 1.6) * 70 / 4) * 4 + (t > .55 && t < .8 ? Math.round((1 - Math.abs((t - .675) * 8)) * 24 / 4) * 4 : 0));
    band(px * .1 + 30, 420, 168, theme.land[1], t => t > .3 && t < .42 ? 46 - Math.abs(t - .36) * 300 : 0);
    // hills
    band(px * .3, 300, 196, theme.land[2], t => Math.round(Math.sin(t * Math.PI) * 38 / 2) * 2);
    band(px * .5 + 120, 240, 212, theme.land[3], t => Math.round(Math.max(0, Math.sin(t * Math.PI * 2)) * 26 / 2) * 2);
    if(game.level>=2){specialScenery(game.level,px);return;}
    // clouds
    const cloud = (cx, cy, s) => {
      bx.fillStyle = theme.cloud[0];
      for (const [dx, dy, r] of [[0, 0, 9], [11, -5, 12], [24, 0, 9], [12, 3, 10]]) { bx.beginPath(); bx.arc(Math.round(cx + dx * s), Math.round(cy + dy * s), r * s, 0, 7); bx.fill(); }
      bx.fillStyle = theme.cloud[1]; bx.fillRect(Math.round(cx - 6 * s), Math.round(cy + 6 * s), Math.round(36 * s), 2);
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
      bx.drawImage(stageTiles[game.level][name], x * T - ox, y * T + dy);
    }
    // goal pole with lantern and pennant
    if (game.pole) {
      const px = game.pole.x * T - ox;
      if (px > -32 && px < VW + 16) {
        const poleHeight=Math.min(10,game.pole.y);
        bx.drawImage(SP.poleTop, px, (game.pole.y - poleHeight) * T);
        for (let y = game.pole.y-poleHeight+1; y < game.pole.y; y++) bx.drawImage(SP.pole, px, y * T);
        const p = game.player, flagY = p.won ? Math.min(p.y, game.pole.y - 1) : game.pole.y-poleHeight+1;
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
  const STAGES=Platformer.STAGES;
  function levelLabel(i){return `Level ${i+1} · ${STAGES[i].name}`;}
  function updateLevelUI(){
    $('curriculum-option').hidden=mode!=='agent';
    $('continual-option').hidden=mode!=='agent';
    $('level-select').value=String(mode==='agent'?agentLevel:game.level);
    $('level-info').textContent=levelLabel(game.level)+' · '+STAGES[game.level].difficulty+' · '+STAGES[game.level].time+' s'+(STAGES[game.level].challenge?' · '+STAGES[game.level].challenge:'')+(mode==='agent'?(game.level<2?' · Training course':' · Held-out test course'):'');
  }
  function showPlayState(){
    const title=levelLabel(game.level);
    if(state==='paused')show('Paused','Pia is waiting.','Resume','P or Enter to carry on');
    else if(state==='cleared'){
      const last=game.level===STAGES.length-1;
      show(last?'Campaign complete!':'Level clear!',title+' · '+game.score.toLocaleString('en-GB')+' points · '+game.coins+' coins.',last?'Play again':'Next level','Enter to continue');
    }else if(state==='over')show('Game over',title+' · '+game.score.toLocaleString('en-GB')+' points.','Try again','Enter to retry');
    else if(state==='title')show(title,'Reach the lantern pole. Clear the stage to advance.','Start','Enter to start');
    else overlay.hidden=true;
  }
  function start() {
    if (state === 'cleared') {
      const level=game.level+1;
      game=level<STAGES.length?new Platformer.Game({level,score:game.score,coins:game.coins,lives:game.lives}):new Platformer.Game();
    } else if (state === 'over' || state === 'title') game = new Platformer.Game({level:game.level});
    updateLevelUI();
    state = 'playing'; overlay.hidden = true;
    const box = canvas.getBoundingClientRect();
    if (matchMedia('(hover: none)').matches) scrollTo({top: scrollY + box.top - 16, behavior: 'smooth'});
    unlockAudio();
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
    showPlayState();
  }

  // ---- Input ----------------------------------------------------------------------------------------
  const KEYS = {ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right',
    ' ': 'jump', z: 'jump', Z: 'jump', ArrowUp: 'jump', w: 'jump', W: 'jump', Shift: 'run', x: 'run', X: 'run'};
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || mode === 'agent') return;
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
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(); });

  // ---- Watching the agent ---------------------------------------------------------------------------
  const stage = $('stage');
  let mode = 'play', kind = 'trained', speed = 15, agentEnv = null, playGame = game, agentLevel = 0;
  const networks = {trained: null, screen: null};
  const snapshots={trained:null,screen:null};
  let frozenSource='offline';
  // which view each agent gets: a window around Pia (partial) or the whole screen.
  // Each view has a pre-trained network and a network that learns live in the browser.
  const PARTIAL = {Env: Platformer.CoinEnv, F: Platformer.FEATURES, w: Platformer.VIEW_W, h: Platformer.VIEW_H, hidden: [96, 64], screen: false};
  const SCREEN = {Env: Platformer.ScreenCoinEnv, F: Platformer.SCREEN_FEATURES, w: Platformer.SCREEN_W, h: Platformer.SCREEN_H, hidden: [128, 64], screen: true};
  const VIEWS = {trained: PARTIAL, screen: SCREEN, live: PARTIAL, liveScreen: SCREEN, transfer: PARTIAL, transferScreen: SCREEN};
  const isTransfer = k => k === 'transfer' || k === 'transferScreen';
  const isLive = k => k === 'live' || k === 'liveScreen' || isTransfer(k);
  const sourceKey = k => VIEWS[k].screen ? 'screen' : 'trained';
  const frozenNetwork = k => frozenSource==='curriculum'?snapshots[sourceKey(k)]:networks[sourceKey(k)];
  const curriculum = () => agentLevel===-1;
  const continual = () => agentLevel===-2;
  const multiCourse = () => curriculum()||continual();
  const scope = () => continual()||agentLevel>=2?'adapt':'clean';
  const panel = new Viz.Panel($('inside'), {brain: 'net', memory: true});
  const blankAttempts=()=>Object.fromEntries(Object.keys(VIEWS).map(k=>[k,[]]));
  const histories=new Map();
  let attempts=blankAttempts();histories.set(0,attempts);
  const pool=()=>({live:null,liveScreen:null,transfer:null,transferScreen:null});
  const pools={clean:pool(),adapt:pool()};
  let lives=pools.clean;
  function selectContext(level){agentLevel=level;lives=pools[scope()];if(!histories.has(level))histories.set(level,blankAttempts());attempts=histories.get(level);}
  let modelLoadFailed = false;
  const ACTIONS = Platformer.ACTIONS, fmt = n => Math.round(n).toLocaleString('en-GB');
  const BASE_COURSE = game.pole.x - game.start.x;
  let COURSE = BASE_COURSE;
  // Four independent live learners can coexist. Bound replay allocation for phones.
  // Scratch and transfer use the same replay budget within each observation type.
  const LIVE_OPTIONS = {...CoinLearning.PRESETS.balanced};
  function newLive(k,reset=false,config=null) {
    const v=VIEWS[k], transfer=isTransfer(k), source=transfer?networks[sourceKey(k)]?.net:null;
    if(transfer&&!source)return null;
    // fine-tuning a convolutional checkpoint keeps its architecture
    const arch=source?.spec?{conv:source.spec,hidden:source.spec.hidden}:{hidden:v.hidden};
    const agent=new CoinLearning.Learner(v.F,ACTIONS,{...LIVE_OPTIONS,...arch,
      capacity:v.screen?6000:10000,compact:true,batch:24,warmup:64,Env:v.Env,
      ...(transfer?{lr:1e-4,epsStart:.10,epsSteps:30000}:{}),...(config||{})});
    if(source){
      // Copy both networks, never share mutable weights with frozen evaluation.
      agent.net.copyFrom(source);agent.target.copyFrom(source);
      // The shipped checkpoint was already tested on these courses. Preserve its certified skills before any fine-tuning.
      for(const c of networks[sourceKey(k)]?.certification||[])if(c.cleared===c.episodes)agent.seedSkill(c.level-1,source,c.episodes);
    }
    // Adaptation may inherit clean training, never the other way round.
    const clean=scope()==='adapt'?pools.clean[k]:null;
    if(clean){const base=clean.guard.best||{net:clean.net,visits:[...clean.visits]};agent.net.copyFrom(base.net);agent.target.copyFrom(base.net);for(const l of base.visits)agent.visits.add(l);if(!transfer&&clean.config.jumpPenalty===agent.config.jumpPenalty&&clean.config.gamma===agent.config.gamma)for(const [l,e] of clean.elites)agent.elites.set(l,e);for(const [l,records] of clean.successes)agent.successes.set(l,[...records]);for(const [l,skill] of clean.skills)agent.skills.set(l,{...skill,net:CoinLearning.clone(skill.net)});}
    agent.guard=new CoinLearning.Guard(v.Env,ACTIONS,scope()==='adapt'?[0,1,2,3,4]:[0,1]);
    agent.protectedMode=isTransfer(k);agent.guard.strict=agent.protectedMode;agent.guard.jumpPenalty=agent.config.jumpPenalty;agent.initialPolicy=CoinLearning.clone(agent.net);agent.guard.start(agent.net,agent.steps,agent.visits);
    const memoryKey=scope()+':'+k+':'+(scope()==='clean'?'course-v5':'course-v6');
    agent.storageStatus='Loading skill memory…';
    const ready=CoinLearning.memoryStore(memoryKey,reset?'delete':'get').then(data=>{if(!reset)agent.importMemory(data);agent.storageStatus='Skills saved locally';}).catch(()=>{agent.storageStatus='Session memory only (storage unavailable)';});
    agent.persist=()=>{agent.storageStatus='Saving skills…';return ready.then(()=>CoinLearning.memoryStore(memoryKey,'put',agent.exportMemory())).then(()=>{agent.storageStatus='Skills saved locally';}).catch(()=>{agent.storageStatus='Session memory only (storage unavailable)';});};
    return agent;
  }
  function ensureLive(){if(isLive(kind)&&!lives[kind]){lives[kind]=newLive(kind);if(lives[kind]&&agentEnv&&mode==='agent'&&!lives[kind].protectedMode)lives[kind].beginEpisode(agentEnv.game.level);}}
  const argmax = q => { let b = 0; for (let i = 1; i < q.length; i++) if (q[i] > q[b]) b = i; return b; };
  const notes = {
    trained: 'Pre-trained, partial view: a network trained offline that only sees a 10 × 8 tile window around Pia, mostly ahead of her. It plays without exploring: every move is its best guess.',
    screen: 'Pre-trained, full-screen view: a network trained offline that sees the whole 20 × 15 tile screen, like a human player, and has to work out for itself which parts matter. It plays without exploring.',
    live: 'Learning live, partial view: a fresh network learning in your browser from random button presses, seeing only the 10 × 8 tile window around Pia. On Very fast it starts to clear the first pits and enemies after a few hundred attempts.',
    liveScreen: 'Learning from scratch: a randomly initialised network learns using the whole 20 × 15 tile screen.',
    transfer: 'Fine-tuning from the Level 1 pre-trained partial-view model. The displayed shared policy uses bounded deterministic stall recovery; experimental learning occurs separately and only non-regressing candidates are promoted.',
    transferScreen: 'Fine-tuning from the certified Levels 1 and 2 pre-trained full-screen model. The displayed shared policy is protected; experimental learning occurs separately and only non-regressing candidates are promoted.',
  };
  function viewGrid(f) {
    const v = VIEWS[kind], N = v.w * v.h, grid = [];
    for (let k = 0; k < N; k++) grid.push(f[N + k] ? 3 : f[2 * N + k] ? 4 : f[k] ? 1 : 0);
    if (v.screen) { for (let k = 0; k < N; k++) if (f[3 * N + k]) grid[k] = 2; }
    else grid[Platformer.VIEW_UP * Platformer.VIEW_W + Platformer.VIEW_BACK] = 2;
    return grid;
  }
  function refreshAgent() {
    const list = attempts[kind];
    $('a-tries').textContent = fmt(list.length);
    $('a-far').textContent = list.length ? (multiCourse()?`${fmt(Math.max(...list.map(a=>a.d)))}%`:`${fmt(Math.max(...list.map(a=>a.d)))} of ${COURSE}`) : '–';
    $('a-clear').textContent = list.filter(a => a.cleared).length;
    const live=lives[kind], network=isLive(kind)?networks[sourceKey(kind)]:frozenNetwork(kind);
    const seen=network?.trainingLevels||[1];
    const protocol=continual()?(isLive(kind)?'Continual learning: all five worlds are adaptation environments, not held-out tests.':'Frozen evaluation across all five worlds; no weight updates.'):curriculum()?(isLive(kind)?'Training curriculum: Levels 1 and 2 alternate each completed attempt. Metrics use percentage progress.':'Frozen evaluation on both training courses. No weight updates.'):agentLevel<2?(seen.includes(agentLevel+1)?'Training course, seen by the selected checkpoint.':'Training course, unseen by the original Level 1 checkpoint.'):isLive(kind)?'Test course used for adaptation; no longer a held-out evaluation for these updated weights.':'Held-out test course: frozen zero-shot evaluation.';
    $('frozen-source-wrap').hidden=isLive(kind);
    $('frozen-source').value=frozenSource;
    const bundled=networks[sourceKey(kind)];
    $('frozen-source').options[0].textContent=bundled?.certification?'Bundled · Levels 1 + 2 certified':'Bundled · Original Level 1';
    $('frozen-source').options[1].disabled=!snapshots[sourceKey(kind)];
    $('freeze-curriculum').hidden=!isLive(kind)||!curriculum();
    const best=live?.guard.best;
    $('freeze-curriculum').disabled=!best||!best.visits.includes(0)||!best.visits.includes(1)||best.steps===0;
    $('restore-best').hidden=!isLive(kind);$('restore-best').disabled=!best;
    $('policy-status').hidden=!isLive(kind);
    $('policy-status').textContent=live?(best?'Best validated policy · '+best.scores.map(x=>`L${x.level+1}: ${x.cleared?'clear'+(live.protectedMode?' · '+(x.decisions/15).toFixed(1)+' s · '+x.coins+' coins':''):Math.round(x.progress*100)+'%'}`).join(' · ')+` · ${live.completed} attempts learned · ${live.elites.size} worlds remembered · ${live.recoveryCount} recoveries`:'Evaluating initial policy…'):'Waiting for model…';
    $('mastery-status').hidden=!isLive(kind);
    $('mastery-status').textContent=live?.protectedMode?`Protected shared policy · deterministic stall recovery · zero random exploration · ${live.guard.promotions} promoted · ${live.guard.totalRejected} rejected · ${live.shadowEpisodes||0} hidden training attempts`:live?`L${game.level+1} · ${live.episodeMode==='mastered'?'Mastered policy · no exploration':live.episodeMode==='verify'?'Greedy verification · no exploration':'Practice · '+(live.episodeEpsilon*100).toFixed(1)+'% exploration'} · ${live.successes.get(game.level)?.length||0} success demonstrations · ${live.skills.has(game.level)?'Neural skill verified '+live.skills.get(game.level).runs+'/'+live.skills.get(game.level).runs:live.consolidation?.level===game.level?'Consolidating successful actions':'Skill not yet verified'} · ${live.storageStatus||'Session memory'}`:'Waiting for model…';
    const recent=list.slice(-20),greedy=list.filter(a=>a.mode==='verify'||a.mode==='mastered'||a.mode==='incumbent').slice(-20);
    $('a-rate').textContent=recent.length?Math.round(100*recent.filter(a=>a.cleared).length/recent.length)+'%':'–';
    $('a-greedy').textContent=greedy.length?Math.round(100*greedy.filter(a=>a.cleared).length/greedy.length)+'%':'–';
    const measured=recent.filter(a=>Number.isFinite(a.jumps)),jumps=measured.reduce((n,a)=>n+a.jumps,0),avoidable=measured.reduce((n,a)=>n+a.avoidable,0);
    $('jump-quality').textContent=measured.length?`${avoidable} / ${jumps} flagged avoidable takeoffs · ${jumps?Math.round(100*avoidable/jumps):0}% (last ${measured.length} attempts)`:'No completed attempts yet';
    $('curriculum-note').textContent=multiCourse()?'Shared model and replay. Completed episodes: '+Array.from({length:continual()?5:2},(_,i)=>`L${i+1}: ${list.filter(a=>a.level===i).length}`).join(' · '):'';
    $('attempt-chart-title').textContent=multiCourse()?'Percentage of course covered in each attempt':'Tiles covered in each attempt';
    $('agent-note').textContent=(!isLive(kind)&&frozenSource==='curriculum'?'Frozen copy of your browser-trained Levels 1 + 2 model. No exploration or weight updates.':notes[kind])+' '+protocol;
    $('agent-protocol').textContent=protocol;
    $('checkpoint-cert').textContent=bundled?.certification?`Bundled ${VIEWS[kind].screen?'full-screen':'partial-view'} checkpoint: ${bundled.certification.map(c=>`L${c.level} ${c.cleared}/${c.episodes} complete`).join(' · ')}. ${bundled.net.spec?'Convolutional network (pattern detectors slid over the whole screen) trained on both courses and 1,200 random variations of them; Levels 3–5 never used for training. Unseen levels: '+(bundled.heldout||[]).map(h=>`L${h.level} ${h.completionRate===1?'cleared every run':Math.round(h.meanProgress*100)+'%'}`).join(' · ')+'.':'Optimised on both courses using episode returns / progress, with frozen greedy evaluation.'}`:'Bundled partial-view checkpoint: Level 1 only; not certified on both courses.';
    $('reset').textContent=isTransfer(kind)?'Reset to pre-trained weights':'Restart from scratch';
    $('reset').disabled=isTransfer(kind)&&!network;
    $('live-comparison-title').textContent='Learning live · '+(VIEWS[kind].screen?'Full-screen':'Partial')+' view: scratch vs pre-trained';
    if(!live)panel.mem=null;
    else panel.setMemory({size:live.size,capacity:live.capacity,sinceSync:live.steps%live.syncEvery,syncEvery:live.syncEvery,learning:live.size>=live.warmup});
    $('rl-lab').hidden=!isLive(kind);
    $('export-weights').disabled=isLive(kind)?!live:!frozenNetwork(kind);
    $('export-tuning').disabled=!isLive(kind)||!live;
    $('import-model').disabled=!isLive(kind)||!live;
    $('import-tuning').disabled=!isLive(kind)||!live;
    $('reset').hidden = !isLive(kind);
    $('live-compare').hidden = !isLive(kind);
    if (!isLive(kind)) {
      panel.setStatus({live:false,text:'Frozen evaluation · no learning',
        train:network?`${fmt(network.moves)} moves · trained on ${(network.trainingLevels||[1]).join(' + ')} · weights locked`:modelLoadFailed?'Model unavailable':'Loading model…',
        curve:network?.curve?network.curve.map(p=>p.avg):[]});
    } else {
      panel.setStatus({live:!!live,text:isTransfer(kind)?'Fine-tuning · pre-trained weights':'Learning · random weights',
        train:live?`${fmt(live.steps)} new moves · ${fmt(list.length)} attempts`:modelLoadFailed?'Model unavailable':'Loading pre-trained weights…',
        curve:smoothed(list.map(a=>a.d))});
    }
    panel.setBrainLabel(`${fmt(VIEWS[kind].F)} → ${VIEWS[kind].hidden.join(' → ')} → 7 · ${isTransfer(kind)?'fine-tuning':isLive(kind)?'fresh weights':'frozen weights'}`);
    drawChart(); drawLiveCompare();
  }
  function smoothed(v, k = 20) { return v.map((_, i) => { const w = v.slice(Math.max(0, i - k + 1), i + 1); return w.reduce((a, b) => a + b, 0) / w.length; }); }
  function newAttempt() { const level=multiCourse()?attempts[kind].length%(continual()?5:2):agentLevel; agentEnv=new VIEWS[kind].Env({level,...(lives[kind]?.protectedMode?{random:()=>.5}:{}),jumpPenalty:isLive(kind)?lives[kind]?.config.jumpPenalty||0:0});game=agentEnv.game;COURSE=multiCourse()?100:game.pole.x-game.start.x;if(isLive(kind)){const live=lives[kind];if(live?.protectedMode)live.displayActing=CoinLearning.clone(live.guard.best?.net||live.initialPolicy);else live?.beginEpisode(level);}updateLevelUI(); }
  // Audio is a presentation side channel: no effects during accelerated training,
  // no backlog, and at most one prioritised effect per wall-clock interval.
  const agentEvents = [];
  let nextAgentSound = 0;
  const audioPriority = ['goal','life','die','coin','stomp','kick','break','jump','bump','tick','over'];
  function agentAudible() { return agentSoundOn && soundOn && speed <= 60 && !document.hidden && audio && audio.state === 'running'; }
  function updateAgentSoundNote() {
    $('agent-sound-note').textContent = !agentSoundOn ? 'Optional: hear the game while agents play or learn.' :
      !soundOn ? 'Muted by the main Sound switch.' :
      speed > 60 ? 'Sounds paused at Very fast to keep training quiet.' : 'Game effects enabled at Normal and Fast speed.';
  }
  function playAgentEvents(now) {
    if (!agentAudible() || now < nextAgentSound) { agentEvents.length = 0; return; }
    const ev = audioPriority.find(e => agentEvents.includes(e));
    agentEvents.length = 0;
    if (ev) {
      SOUNDS[ev]?.();
      nextAgentSound = now + (ev === 'goal' || ev === 'die' || ev === 'life' || ev === 'over' ? 700 : 100);
    }
  }
  updateAgentSoundNote();
  // Fine-tuning uses a private candidate environment. The visible game never
  // executes unvalidated candidate weights or exploration actions.
  function shadowTick(live,limit){
    if(!live?.protectedMode||live.guard.pending)return;
    const v=VIEWS[kind];
    if(live.shadowContext!==agentLevel){live.shadowEnv=null;live.shadowContext=agentLevel;}
    for(let i=0;i<limit;i++){
      if(!live.shadowEnv){
        const level=multiCourse()?(live.shadowEpisodes||0)%(continual()?5:2):agentLevel;
        live.shadowEnv=new v.Env({level,jumpPenalty:live.config.jumpPenalty,progressFirst:true});
        live.beginEpisode(level);
      }
      const e=live.shadowEnv,s=e.features(),a=e.recoveryAction(live.choose(s)),prior=e.jumpStats.avoidable,o=e.step(ACTIONS[a]);
      live.remember(s,a,o.reward,e.features(),o.done,e.jumpStats.avoidable>prior);
      if(o.done){
        live.finishEpisode(o.result==='cleared'?1:Math.min(.999,e.distance/Math.max(1,e.game.pole.x-e.startX)),o.result==='cleared');
        live.shadowEpisodes=(live.shadowEpisodes||0)+1;live.shadowEnv=null;
        // Evaluate candidates every five completed episodes. Do not continue
        // updating it while the frozen candidate is being evaluated.
        if(live.shadowEpisodes%5===0)live.guard.start(live.net,live.steps,live.visits);break;
      }
    }
  }
  function decide(render) {
    const live = lives[kind], v = VIEWS[kind];
    const net = isLive(kind) ? live && (live.protectedMode?(live.displayActing||live.initialPolicy):(live.acting||live.net)) : frozenNetwork(kind)?.net;
    if (!net) return;
    const s = agentEnv.features(new Float32Array(v.F));
    const greedy = argmax(net.forward(s));
    const proposed = !live||live.protectedMode ? greedy : live.choose(s);
    const a = live ? agentEnv.recoveryAction(proposed) : proposed;
    if (render) {
      const p = agentEnv.game.player;
      panel.setSees([{grid: viewGrid(s), size: v.w, label: v.screen ? 'The whole screen' : 'What it sees around Pia'},
        {label: 'Speed', value: p.vx.toFixed(1)}, {label: 'On the ground', on: p.onGround}]);
      panel.setNet(net, s, a, ACTIONS.map(x => x.toLowerCase()));
      panel.seesText = v.screen ? 'the whole screen' : 'a window ahead'; panel.brainText = 'neural network';
    }
    const priorAvoidable=agentEnv.jumpStats.avoidable;
    const o = agentEnv.step(ACTIONS[a], agentAudible() ? agentEvents : null);
    if (live&&!live.protectedMode) {
      live.remember(s, a, o.reward, agentEnv.features(new Float32Array(v.F)), o.done,agentEnv.jumpStats.avoidable>priorAvoidable);
      if (live.steps % 400 === 0) { panel.netChanged(); refreshAgent(); }
      panel.setMemory({size: live.size, capacity: live.capacity, sinceSync: live.steps % live.syncEvery, syncEvery: live.syncEvery, learning: live.size >= live.warmup});
    }
    if (render) {
      panel.gameText = `${Math.round(agentEnv.distance)} tiles`;
      panel.step({move: ACTIONS[a], reward: o.reward, exploration: live&&!live.protectedMode ? live.episodeEpsilon : 0, explored: a !== greedy});
    }
    if (o.done) {
      const cleared=o.result==='cleared',ratio=cleared?1:Math.min(.999,agentEnv.distance/Math.max(1,game.pole.x-agentEnv.startX));
      if(live&&!live.protectedMode){const revision=live.memoryRevision;live.finishEpisode(ratio,cleared);if(live.memoryRevision!==revision)live.persist?.();if(!live.guard.pending&&(live.completed%3===0||!live.guard.best))live.guard.start(live.net,live.steps,live.visits);}
      const progress=multiCourse()?100*ratio:Math.round(agentEnv.distance);
      attempts[kind].push({d:cleared?COURSE:progress,level:game.level,cleared:o.result==='cleared',moves:live?live.steps:0,mode:live?.protectedMode?'incumbent':live?live.episodeMode:'verify',jumps:agentEnv.jumpStats.total,avoidable:agentEnv.jumpStats.avoidable,score:game.score,seconds:agentEnv.steps/15});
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
  function css(name) { return getComputedStyle(document.documentElement).getPropertyValue('--' + name).trim(); }
  function drawChart() {
    if (mode !== 'agent') return;
    const dpr = fitC(chart), w = chart.width, h = chart.height, top = 18 * dpr, pad = 6 * dpr;
    cc.clearRect(0, 0, w, h);
    cc.font = `${11 * dpr}px Code, monospace`; cc.fillStyle = css('teal');
    const list = attempts[kind].slice(-300);
    const y = v => h - pad - (Math.min(v, COURSE) / COURSE) * (h - pad - top);
    cc.strokeStyle = css('teal'); cc.setLineDash([5 * dpr, 4 * dpr]); cc.lineWidth = 1.5 * dpr;
    cc.beginPath(); cc.moveTo(0, y(COURSE)); cc.lineTo(w, y(COURSE)); cc.stroke(); cc.setLineDash([]);
    cc.fillText(`GOAL · ${COURSE}${multiCourse()?'%':' TILES'}`, 0, 11 * dpr);
    if (!list.length) { cc.fillText('NO ATTEMPTS YET', 0, h / 2); return; }
    let record=attempts[kind].slice(0,Math.max(0,attempts[kind].length-300)).reduce((m,a)=>Math.max(m,a.d),0);cc.strokeStyle=css('teal');cc.lineWidth=2*dpr;cc.beginPath();
    list.forEach((a,i)=>{record=Math.max(record,a.d);const x=list.length<2?w/2:i/(list.length-1)*(w-4*dpr)+2*dpr;cc[i?'lineTo':'moveTo'](x,y(record));});cc.stroke();
    list.forEach((a, i) => {
      cc.fillStyle = a.cleared ? css('teal') : css('accent');
      const x = list.length < 2 ? w / 2 : (i / (list.length - 1)) * (w - 4 * dpr) + 2 * dpr;
      cc.fillRect(x - 2 * dpr, y(a.d) - 2 * dpr, 4 * dpr, 4 * dpr);
    });
  }
  // the two live agents side by side: average tiles per attempt against moves practised
  const lc = $('live-chart'), lcc = lc.getContext('2d');
  function drawLiveCompare() {
    if (mode !== 'agent' || !isLive(kind)) return;
    const dpr = fitC(lc), w = lc.width, h = lc.height, top = 18 * dpr, pad = 18 * dpr;
    lcc.clearRect(0, 0, w, h);
    const scratch=VIEWS[kind].screen?'liveScreen':'live', transfer=VIEWS[kind].screen?'transferScreen':'transfer';
    const runs = [[attempts[scratch], css('ink')], [attempts[transfer], css('accent')]];
    const maxM = Math.max(1, ...runs.map(([a]) => a.length ? a[a.length - 1].moves : 0));
    const y = v => h - pad - (Math.min(v, COURSE) / COURSE) * (h - pad - top);
    lcc.strokeStyle = css('teal'); lcc.setLineDash([5 * dpr, 4 * dpr]); lcc.lineWidth = 1.5 * dpr;
    lcc.beginPath(); lcc.moveTo(0, y(COURSE)); lcc.lineTo(w, y(COURSE)); lcc.stroke(); lcc.setLineDash([]);
    for (const [list, colour] of runs) {
      if (!list.length) continue;
      const avg = smoothed(list.map(a => a.d)), step = Math.max(1, Math.floor(list.length / 400));
      lcc.strokeStyle = colour; lcc.lineWidth = 2 * dpr; lcc.beginPath();
      for (let i = 0; i < list.length; i += step) lcc[i ? 'lineTo' : 'moveTo']((list[i].moves / maxM) * w, y(avg[i]));
      lcc.lineTo((list[list.length - 1].moves / maxM) * w, y(avg[avg.length - 1]));
      lcc.stroke();
    }
    lcc.font = `${11 * dpr}px Code, monospace`; lcc.fillStyle = css('teal');
    lcc.fillText(`GOAL · ${COURSE}${multiCourse()?'%':' TILES'}`, 0, 11 * dpr);
    if (!attempts[scratch].length && !attempts[transfer].length) { lcc.fillText('NO ATTEMPTS YET', 0, h / 2); return; }
    lcc.textAlign = 'right'; lcc.fillText(`${fmt(maxM)} MOVES`, w, h - 3 * dpr); lcc.textAlign = 'left';
  }
  // experiment, measured offline
  let experiment = null;
  const ex = $('exp-chart'), ec = ex.getContext('2d');
  function drawExperiment() {
    if (mode !== 'agent' || !experiment) return;
    const dpr = fitC(ex), w = ex.width, h = ex.height, top = 18 * dpr, pad = 18 * dpr;
    ec.clearRect(0, 0, w, h);
    const runs = [[experiment.curves.partial, css('ink')], [experiment.curves.screen, css('accent')]];
    const maxM = Math.max(...runs.map(([c]) => c[c.length - 1].moves));
    const y = v => h - pad - (Math.min(v, BASE_COURSE) / BASE_COURSE) * (h - pad - top);
    ec.strokeStyle = css('teal'); ec.setLineDash([5 * dpr, 4 * dpr]); ec.lineWidth = 1.5 * dpr;
    ec.beginPath(); ec.moveTo(0, y(BASE_COURSE)); ec.lineTo(w, y(BASE_COURSE)); ec.stroke(); ec.setLineDash([]);
    for (const [curve, colour] of runs) {
      ec.strokeStyle = colour; ec.lineWidth = 2 * dpr; ec.beginPath();
      curve.forEach((p, i) => ec[i ? 'lineTo' : 'moveTo']((p.moves / maxM) * w, y(p.avg)));
      ec.stroke();
    }
    ec.font = `${11 * dpr}px Code, monospace`; ec.fillStyle = css('teal');
    ec.fillText(`GOAL · ${BASE_COURSE} TILES`, 0, 11 * dpr);
    ec.textAlign = 'right'; ec.fillText(`${fmt(maxM)} MOVES`, w, h - 3 * dpr); ec.textAlign = 'left';
  }
  // where each network learned to look: average influence of each tile on its choice
  function drawAttention(e) {
    for (const [id, a] of [['att-partial', e.attention.partial], ['att-screen', e.attention.screen]]) {
      const box = $(id), sorted = [...a.values].sort((x, y) => x - y);
      const mx = sorted[Math.floor(sorted.length * .97)], mn = sorted[0];   // ignore a few outliers
      box.style.gridTemplateColumns = `repeat(${a.w}, 1fr)`;
      box.style.aspectRatio = `${a.w} / ${a.h}`;
      box.innerHTML = a.values.map((v, k) => `<i style="opacity:${(0.04 + 0.96 * Math.min(1, (v - mn) / (mx - mn)) ** 1.3).toFixed(3)}"${k === a.pia ? ' class="pia"' : ''}></i>`).join('');
    }
  }
  Promise.all(['network.json?v=1', 'network-conv-screen.json?v=1', 'experiment.json?v=1'].map(f => fetch(f).then(r => {if(!r.ok)throw Error('Could not load '+f);return r.json();}))).then(([n, sn, e]) => {
    networks.trained = {...n, net: NN.MLP.fromJSON(n.net)};
    networks.screen = {...sn, net: NN.netFromJSON(sn.net)};
    drawAttention(e);
    experiment = e;
    const bar = (p, v, text) => `<span>${p.name}</span><div class="bar2${p.net ? ' net' : ''}${p.view === 'screen' ? ' screen' : ''}"><i style="width:${Math.min(100, v)}%"></i></div><b>${text}</b>`;
    $('exp-bars').innerHTML = e.players.map(p => bar(p, p.avg / BASE_COURSE * 100, p.clear === 100 ? 'goal!' : `${Math.round(p.avg)} of ${BASE_COURSE}`)).join('');
    $('exp-bars2').innerHTML = e.players.map(p => bar(p, p.rest, `${p.rest}%`)).join('');
    $('exp-note').textContent = e.note;
    ensureLive(); panel.netChanged(); refreshAgent(); drawExperiment();
  }).catch(error => { modelLoadFailed=true; console.warn('Could not load the agent',error); refreshAgent(); });

  function setMode(next) {
    if (next===mode) return;
    mode = next; stage.dataset.mode = next;
    $('tab-play').setAttribute('aria-selected', next === 'play');
    $('tab-agent').setAttribute('aria-selected', next === 'agent');
    if (next === 'agent') {
      if (agentSoundOn) unlockAudio();
      agentEvents.length = 0; nextAgentSound = 0;
      if (state === 'playing') pause();
      playGame = game; overlay.hidden = true;
      ensureLive(); newAttempt(); refreshAgent(); drawExperiment();
    } else {
      game = playGame;
      showPlayState(); updateLevelUI();
    }
  }
  $('level-select').addEventListener('change', () => {
    const level=Number($('level-select').value);
    if(!Number.isInteger(level)||level<(mode==='agent'?-2:0)||level>=STAGES.length)return;
    if(mode==='play'){
      if(level===game.level)return;
      game=new Platformer.Game({level});playGame=game;state='title';
      for(const k in input)input[k]=false;
      showPlayState();updateLevelUI();
    }else{
      if(level===agentLevel)return;
      selectContext(level);
      // Preserve learners and histories; clean and adaptation pools are isolated.
      ensureLive();
      agentEvents.length=0;nextAgentSound=0;
      panel.netChanged();newAttempt();refreshAgent();drawExperiment();if($('rl-lab').open)loadConfig();
    }
  });
  updateLevelUI();showPlayState();
  $('tab-play').addEventListener('click', () => setMode('play'));
  $('tab-agent').addEventListener('click', () => setMode('agent'));
  document.querySelectorAll('[data-kind]').forEach(b => b.addEventListener('click', () => {
    const wasLive=isLive(kind);kind=b.dataset.kind;
    if(!wasLive&&isLive(kind)&&agentLevel===0)selectContext(-1);
    if(!isLive(kind)&&!snapshots[sourceKey(kind)])frozenSource='offline';
    document.querySelectorAll('[data-kind]').forEach(o => o.setAttribute('aria-pressed', o === b));
    ensureLive();
    panel.netChanged(); newAttempt(); refreshAgent();if($('rl-lab').open)loadConfig();
  }));
  $('frozen-source').addEventListener('change',()=>{
    if(isLive(kind))return;
    frozenSource=$('frozen-source').value==='curriculum'&&snapshots[sourceKey(kind)]?'curriculum':'offline';
    for(const history of histories.values())for(const k of ['trained','screen'])history[k]=[];panel.netChanged();newAttempt();refreshAgent();
  });
  $('freeze-curriculum').addEventListener('click',()=>{
    if(!isLive(kind)||!curriculum()||$('freeze-curriculum').disabled)return;
    const live=lives[kind],key=sourceKey(kind),best=live.guard.best;
    snapshots[key]={net:CoinLearning.clone(best.net),moves:best.steps+(isTransfer(kind)?networks[key].moves:0),trainingLevels:[1,2],curve:[]};
    frozenSource='curriculum';kind=key;selectContext(2);for(const history of histories.values())for(const k of ['trained','screen'])history[k]=[];
    // Frozen snapshot is independent; retain the clean learner and all its replay.
    document.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kind===kind));
    panel.netChanged();newAttempt();refreshAgent();
  });
  $('restore-best').addEventListener('click',()=>{const live=lives[kind];if(!isLive(kind)||!live?.guard.best)return;live.restore(live.guard.best.net);live.shadowEnv=null;panel.netChanged();newAttempt();refreshAgent();});
  $('reset').addEventListener('click', () => { if(!isLive(kind))return; const next=newLive(kind,true,lives[kind]?.config); if(!next)return; lives[kind]=next; for(const [level,history] of histories)if((level===-2||level>=2?'adapt':'clean')===scope())history[kind]=[]; panel.netChanged(); newAttempt(); refreshAgent(); });
  // Experiment controls are intentionally applied only on request, not while editing.
  const hpFields=[...document.querySelectorAll('[data-hp]')];
  function showConfig(cfg){for(const field of hpFields)field.value=cfg[field.dataset.hp];}
  function readConfig(){return CoinLearning.settings(Object.fromEntries(hpFields.map(f=>[f.dataset.hp,Number(f.value)])));}
  function loadConfig(){const live=lives[kind];if(live){showConfig(live.config);$('rl-preset').value='custom';}}
  $('rl-lab').addEventListener('toggle',()=>{if($('rl-lab').open)loadConfig();});
  $('rl-preset').addEventListener('change',()=>{const p=CoinLearning.PRESETS[$('rl-preset').value];if(p)showConfig(p);});
  $('apply-hp').addEventListener('click',()=>{const live=lives[kind];if(!isLive(kind)||!live)return;
    const cfg=live.configure(readConfig());live.shadowEnv=null;showConfig(cfg);newAttempt();refreshAgent();
    $('hp-status').textContent='Applied to current learner. Working weights and verified skills retained; changing reward penalty, return horizon or discount clears incompatible replay.';
  });
  $('new-hp-run').addEventListener('click',()=>{if(!isLive(kind)||!lives[kind])return;
    const cfg=readConfig(),next=newLive(kind,true,cfg);if(!next)return;lives[kind]=next;
    for(const [level,history] of histories)if((level===-2||level>=2?'adapt':'clean')===scope())history[kind]=[];
    newAttempt();refreshAgent();$('hp-status').textContent='New run started with selected settings. Saved memory for this learner was reset.';
  });
  function downloadJSON(payload,name){
    const blob=new Blob([JSON.stringify(payload)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
  }
  $('export-tuning').addEventListener('click',()=>{
    const live=lives[kind];if(!isLive(kind)||!live)return;
    downloadJSON({format:'coin-picker-tuning-v1',game:'super-coin-picker',config:{...live.config},configHistory:live.configHistory,importedTuningHistory:live.importedTuningHistory,steps:live.steps,observation:VIEWS[kind].screen?'full-screen':'partial',exportedAt:new Date().toISOString()},'coin-picker-tuning-'+Date.now()+'.json');
    $('export-status').textContent='Tuning exported: applied parameters and their change history. Unapplied edits are not included.';
  });
  async function importSelected(withModel){
    const file=$('import-file').files[0],status=$('export-status'),selected=kind,context=scope(),current=lives[kind];
    if(!isLive(kind)||!current){status.textContent='Choose a live learning agent first.';return;}
    if(!file){status.textContent='Choose a Coin Picker JSON file first.';return;}
    if(file.size>50*1024*1024){status.textContent='File too large (50 MB maximum).';return;}
    try{
      const data=JSON.parse(await file.text());
      if(mode!=='agent'||kind!==selected||scope()!==context||lives[kind]!==current)throw Error('Agent changed while reading the file. Please retry.');
      if(!withModel){
        const cfg=CoinLearning.readTuning(data),history=CoinLearning.readHistory(data),ancestors=CoinLearning.readImportedHistories(data);current.configure(cfg);current.shadowEnv=null;current.importedTuningHistory=[...current.importedTuningHistory,...ancestors,{steps:Number.isSafeInteger(data.steps)&&data.steps>=0?data.steps:0,configHistory:history}].slice(-20);showConfig(cfg);$('rl-preset').value='custom';newAttempt();refreshAgent();
        status.textContent='Imported and applied hyperparameters only, including source tuning history. Existing model weights and verified skills retained.';
        return;
      }
      const v=VIEWS[kind],sizes=[v.F,...v.hidden,ACTIONS.length],restored=CoinLearning.readExperiment(data,sizes,ACTIONS);
      if(context==='clean'&&(data.scope!=='clean'||restored.visits.some(l=>l>=2)))throw Error('This model is not labelled as clean training. Select a test level or all-five continual learning to import it without contaminating the training curriculum.');
      const best=$('import-policy').value==='validated';
      if(best&&!restored.validated)throw Error('This file contains no validated shared policy. Choose working weights instead.');
      if(best){restored.net=restored.validated;restored.target=CoinLearning.clone(restored.net);}
      const agent=new CoinLearning.Learner(v.F,ACTIONS,{...restored.config,hidden:v.hidden,capacity:v.screen?6000:10000,compact:true,warmup:64,Env:v.Env});
      CoinLearning.restoreExperiment(agent,restored);
      agent.guard=new CoinLearning.Guard(v.Env,ACTIONS,context==='adapt'?[0,1,2,3,4]:[0,1]);agent.protectedMode=isTransfer(kind);agent.guard.strict=agent.protectedMode;agent.initialPolicy=CoinLearning.clone(agent.net);agent.guard.jumpPenalty=agent.config.jumpPenalty;agent.guard.start(agent.net,agent.steps,agent.visits);
      agent.storageStatus='Imported experiment · session memory; export to save';
      // Imported weights remain separate from the previous browser-local skill archive.
      // Any external certification is re-evaluated instead of trusted.
      agent.importedSkills=restored.skills.slice();
      lives[kind]=agent;
      for(const [level,history] of histories)if((level===-2||level>=2?'adapt':'clean')===context)history[kind]=[];
      showConfig(agent.config);$('rl-preset').value='custom';panel.netChanged();newAttempt();refreshAgent();
      status.textContent='Imported '+(best?'validated':'working')+' weights, settings and tuning history. Replay and Adam start fresh; imported specialist policies require local verification.';
    }catch(e){status.textContent='Import rejected: '+e.message;}
  }
  $('import-model').addEventListener('click',()=>importSelected(true));
  $('import-tuning').addEventListener('click',()=>importSelected(false));
  $('export-weights').addEventListener('click',()=>{
    const live=isLive(kind)?lives[kind]:null,source=frozenNetwork(kind);if(!live&&!source)return;
    const serialize=n=>({...(n.spec?{type:'conv',spec:n.spec}:{}),sizes:[...n.sizes],W:n.W.map(w=>Array.from(w)),b:n.b.map(b=>Array.from(b))});
    const payload=live?live.exportWeights():{format:'coin-picker-weights-v1',algorithm:'Frozen neural policy',net:serialize(source.net),actions:[...ACTIONS],inputs:VIEWS[kind].F,trainingLevels:source.trainingLevels||[1],moves:source.moves,certification:source.certification||null};
    if(live?.protectedMode){const incumbent=live.guard.best?.net||live.initialPolicy;payload.experimentalCandidate={net:payload.net,target:payload.target};payload.net=serialize(incumbent);payload.target=serialize(incumbent);payload.primaryPolicy='protected-incumbent';}
    Object.assign(payload,{game:'super-coin-picker',observation:VIEWS[kind].screen?'full-screen':'partial',environmentVersion:'course-v6',mode:kind,scope:live?scope():'frozen',objective:live?.protectedMode?'completion-progress-time-coins-v1':'legacy',selectedLevel:agentLevel,exportedAt:new Date().toISOString()});
    downloadJSON(payload,'coin-picker-'+kind+'-'+Date.now()+'.json');
    $('export-status').textContent='Experiment exported as JSON: weights, applied parameters, tuning history, and available validated/skill policies. In protected fine-tuning, primary weights are the incumbent; experimental candidate is separate. Replay and optimizer state are not included.';
  });
  document.querySelectorAll('[data-speed]').forEach(b => b.addEventListener('click', () => {
    speed = Number(b.dataset.speed);
    agentEvents.length = 0; nextAgentSound = 0;
    updateAgentSoundNote();
    document.querySelectorAll('[data-speed]').forEach(o => o.setAttribute('aria-pressed', o === b));
  }));
  new ResizeObserver(() => { drawChart(); drawExperiment(); drawLiveCompare(); }).observe(chart);

  // ---- Loop: fixed 60 updates a second ---------------------------------------------------------------
  let last = 0, acc = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = last ? Math.min((now - last) / 1000, .1) : 0;
    last = now;
    if (mode === 'agent') {
      acc += dt * speed;
      const t0 = performance.now();
      const live=isLive(kind)?lives[kind]:null;
      if(live&&!live.protectedMode&&!live.consolidation){const imported=live.importedSkills?.shift();if(imported&&!live.skills.has(imported.level)&&(scope()==='adapt'||imported.level<2)){live.consolidation={level:imported.level,net:CoinLearning.clone(imported.net),phase:'verify',updates:0,round:0,seedIndex:0,env:null,decisions:0,imported:true};}else for(const level of live.successes.keys())if(live.startConsolidation(level))break;}
      if(live?.consolidation){acc=0;const mastery=live.consolidationTick(speed>60?24:12);if(mastery){if(mastery.mastered)live.persist?.();newAttempt();refreshAgent();}}
      else {while (acc >= 1 && performance.now() - t0 < 12 && !live?.consolidation) { acc -= 1; decide(acc < 1); }}
      if (acc > speed) acc = 0;
      if(live?.guard.pending){const report=live.guard.tick(speed>60?24:12);if(report){if(!report.accepted&&report.rejected>=3){live.restore(report.best.net);live.guard.rejected=0;live.shadowEnv=null;panel.netChanged();}refreshAgent();}}
      if(live?.protectedMode&&!live.guard.pending&&performance.now()-t0<20)shadowTick(live,speed>60?8:2);
      playAgentEvents(now);
      frame++;
    } else if (state === 'playing') {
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
