// Ember Vale page: draws the game at 240 × 160 (scaled up crisply), reads keyboard and touch, runs the agent.
(function () {
  'use strict';
  const $ = id => document.getElementById(id), V = Vale, ART = ValeArt, T = 16;
  // the pixel world is drawn at 480 × 320 (two art pixels per world pixel), then shown at 960 × 640 with
  // a modern layer on top: lighting, sun shafts, particles (the gym's shared effects) and a smooth sword
  const cv = $('screen'), ctx = cv.getContext('2d');
  const art = document.createElement('canvas'); art.width = 480; art.height = 320;
  const ac = art.getContext('2d'); ac.imageSmoothingEnabled = false;
  const FX = ArenaFX.create();
  const box = GBBox.create($('vbox'), {ids: 'v-'}); box.show(false);
  const SAVE = 'ember-vale-v1', CAST_SAVE='ember-vale-cast-v1';
  let castConfig=ValeCast.normalise(),hasCast=false,needsName=false;
  try{const data=JSON.parse(localStorage.getItem(CAST_SAVE));if(data){castConfig=ValeCast.normalise(data);hasCast=true;needsName=!data.heroName;}}catch{}
  const creatorDialog=$('cast-dialog'),creator=ValeCreator.create(creatorDialog,applyCast);
  const atlasDialog=$('world-atlas'), atlas=ValeAtlas.create(atlasDialog,ValeWorld.ROOMS);

  // ---- theme toggle (shared with the rest of the site) ----
  const setThemeLabel = () => { $('mode-toggle').textContent = document.documentElement.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode'; };
  $('mode-toggle').addEventListener('click', () => { const n = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = n; try { localStorage.setItem('portfolio-theme', n); } catch {} setThemeLabel(); });
  setThemeLabel();

  // ---- modes ----
  let mode = 'quest', g = null, agent = null, speed = 1;
  let race=null,raceRunning=false,camera=0,raceSeed=1,raceSpeed=1;
  const isBrawl=()=>mode.startsWith('brawl-');
  const aggressiveBrawl=()=>mode.endsWith('-aggressive');
  const isRace=()=>mode==='race-agents'||mode==='race-human'||isBrawl();
  const humanRace=()=>mode==='race-human'||mode.startsWith('brawl-human');
  const raceWord=()=>isBrawl()?'brawl':'race';
  const adventure=()=>mode==='quest'||mode==='journey'||isRace();
  let policy='balanced',shopSignature='',itemSignature='';
  try{const saved=localStorage.getItem('vale-policy');if(ValeAgent.PROFILES[saved])policy=saved;}catch{}
  const makeAgent=m=>m==='agent'?ValeAgent.create(policy):m==='journey'?ValeQuestAgent.create(policy):null;
  function showPolicy(){
    $('agent-policy').value=policy;
    $('agent-desc').textContent='Rule-based policy · '+ValeAgent.PROFILES[policy].description;
  }
  $('agent-policy').addEventListener('change',e=>{
    policy=e.target.value;try{localStorage.setItem('vale-policy',policy);}catch{}
    agent=makeAgent(mode);showPolicy();shopSignature='';
    // Keep the current room, inventory and health when switching policy.
  });
  showPolicy();
  function resetView(){
    sparks=[];motes=[];trans=null;hitStop=0;banner={text:g.def().name,t:130};goal={text:'',t:0};bgKey='';
    FX.clear();box.show(false);lastMsg=null;popupT=0;itemSignature='';shopSignature='';$('shop-panel').hidden=true;$('item-panel').hidden=true;
  }
  function bindCamera(i){
    if(!race)return;
    camera=i;g=race.lanes[i].game;agent=race.lanes[i].agent;
    resetView();updateCastSummary();keys.clear();tapped.clear();touch.dx=touch.dy=0;knob.style.transform='';
    for(const k of ['attack','use','shield','next'])touch[k]=false;
    $('agent-panel').hidden=!agent;
    $('race-viewport-name').textContent='Watching '+(i+1)+' · '+race.lanes[i].label;
    $('race-controls-note').textContent=humanRace()?(i===0?(isBrawl()?(aggressiveBrawl()?'Aggressive brawl: weapons damage rivals. Death returns you home.':'Friendly brawl: push rivals without damaging them.'):'Your controls are active. The rival keeps racing.'):'Spectating the rival. Switch to You to resume control; your world keeps running.'):(isBrawl()?(aggressiveBrawl()?'Aggressive brawl: agents can damage each other.':'Friendly brawl: agents can push but cannot damage each other.'):'Both agents continue racing regardless of the selected camera.');
    renderRace(true);
  }
  function resetRace(){
    raceRunning=false;raceSeed=(Date.now()&0xffff)||1;
    race=ValeRace.create({human:humanRace(),brawl:isBrawl(),aggressive:aggressiveBrawl(),profiles:[$('race-agent-0').value,$('race-agent-1').value],seed:raceSeed,cast:castConfig});
    $('race-agent-0').disabled=false;$('race-agent-1').disabled=false;
    $('race-start').textContent='Start '+raceWord();bindCamera(0);
  }
  $('race-start').addEventListener('click',()=>{
    if(!isRace())return;
    if(raceRunning||race.complete){resetRace();return;}
    raceRunning=true;$('race-agent-0').disabled=true;$('race-agent-1').disabled=true;
    $('race-start').textContent='Reset '+raceWord();renderRace(true);
  });
  for(const id of ['race-agent-0','race-agent-1'])$(id).addEventListener('change',()=>{if(isRace()&&!raceRunning)resetRace();});
  $('race-speed').addEventListener('change',e=>{raceSpeed=+e.target.value;});
  for(const b of document.querySelectorAll('[data-camera]'))b.addEventListener('click',()=>{if(isRace()&&camera!==+b.dataset.camera)bindCamera(+b.dataset.camera);});
  const modeGroup=m=>['quest','arena','race-human','brawl-human','brawl-human-aggressive'].includes(m)?'play':'watch';
  const rememberedMode={play:'quest',watch:'journey'};
  function showMode(m){
    const group=modeGroup(m);rememberedMode[group]=m;
    for(const key of ['play','watch']){
      const active=key===group,b=$('tab-'+key);b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;
      $(key+'-modes').hidden=!active;
    }
    for(const b of document.querySelectorAll('#modes button')){
      const active=b.dataset.mode===m;b.classList.toggle('on',active);b.setAttribute('aria-pressed',String(active));
    }
  }
  function chooseGroup(group){if(modeGroup(mode)!==group)start(rememberedMode[group]);}
  for(const group of ['play','watch']){
    const tab=$('tab-'+group);
    tab.addEventListener('click',()=>chooseGroup(group));
    tab.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();e.stopPropagation();
      const next=e.key==='Home'?'play':e.key==='End'?'watch':group==='play'?'watch':'play';
      chooseGroup(next);$('tab-'+next).focus();
    });
  }
  function start(m, fresh = false) {
    mode = m;
    showMode(m);
    $('race-panel').hidden=!isRace();$('race-speed-wrap').hidden=!isRace()||humanRace();$('race-first-select').hidden=humanRace();
    $('agent-actions').hidden=isRace();
    if(isRace()){
      $('agent-select-bar').hidden=true;$('quest-bar').hidden=true;
      resetRace();return;
    }
    race=null;raceRunning=false;
    const agentMode = m === 'agent' || m === 'journey';
    $('agent-panel').hidden = !agentMode; $('agent-select-bar').hidden=!agentMode; shopSignature=''; itemSignature=''; $('quest-bar').hidden = m !== 'quest';
    g = V.create({mode: m === 'quest' || m === 'journey' ? 'quest' : 'arena', seed: (Date.now() & 0xffff) || 1, manualItems: !agentMode,cast:castConfig});
    if (m === 'quest' && !fresh) { try { const d = JSON.parse(localStorage.getItem(SAVE)); if (d) {g.load(d);if(hasCast)g.setCast(castConfig);else castConfig=g.state.cast;} } catch {} }
    agent = makeAgent(m);
    resetView();updateCastSummary();
  }
  for (const b of document.querySelectorAll('#modes button')) b.addEventListener('click', () => {if(b.dataset.mode!==mode)start(b.dataset.mode);});
  $('new-quest').addEventListener('click', () => { if (confirm('Start a new quest? Current quest progress will be lost only when you confirm the new cast.')) openCreator(true); });
  $('agent-restart').addEventListener('click', () => start(mode));
  $('agent-speed').addEventListener('change', e => { speed = +e.target.value; });

  // ---- input: keyboard ----
  const keys = new Set();
  const MAP = {ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right',
    j: 'attack', J: 'attack', z: 'attack', Z: 'attack', Enter: 'attack', k: 'use', K: 'use', x: 'use', X: 'use', l: 'shield', L: 'shield', c: 'shield', C: 'shield', Shift: 'shield', q: 'next', Q: 'next', Tab: 'next'};
  // a tap shorter than one frame still counts: presses are latched until the game has read them
const tapped = new Set();
  addEventListener('keydown', e => {
    if(creator.open)return;
    if(e.key.toLowerCase()==='m'&&!e.repeat&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName||'')){e.preventDefault();atlas.open?atlas.close():openAtlas();return;}
    // A modal traps focus and handles Escape/Tab itself; no game input may leak through.
    if(atlas.open)return;
    if(e.key==='Escape'&&g?.state.itemMenu){e.preventDefault();g.closeItemMenu();renderItemMenu();return;}
    if(e.key==='Enter'&&document.activeElement?.tagName==='BUTTON')return;
    const k=MAP[e.key];if(!k)return;
    if(document.activeElement&&/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;
    keys.add(k);tapped.add(k);e.preventDefault();
  });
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
  function clearGameInput(){
    keys.clear();tapped.clear();touch.dx=touch.dy=0;knob.style.transform='';
    for(const k of ['attack','use','shield','next'])touch[k]=false;
    document.querySelectorAll('.pad-btn.down').forEach(b=>b.classList.remove('down'));
  }
  function updateCastSummary(){
    const cast=g?.state.cast||castConfig,target=ValeCast.target(cast);$('cast-summary').textContent=cast.heroName+' · Rescue '+target;$('story-target').textContent=target;
  }
  function openCreator(fresh=false,initial=false){
    if(atlas.open||creator.open)return;clearGameInput();creator.show(g?.state.cast||castConfig,fresh,initial);
  }
  function applyCast(next,fresh){
    castConfig=ValeCast.normalise(next);hasCast=true;needsName=false;
    try{localStorage.setItem(CAST_SAVE,JSON.stringify(castConfig));}catch{}
    if(fresh){try{localStorage.removeItem(SAVE);}catch{}start('quest',true);}
    else if(isRace()){for(const lane of race.lanes)lane.game.setCast(castConfig);}
    else if(g)g.setCast(castConfig);
    if(mode==='quest'&&g){try{localStorage.setItem(SAVE,JSON.stringify(g.save()));}catch{}}
    updateCastSummary();goal={text:'',t:0};
  }
  $('customise-cast').addEventListener('click',()=>openCreator());
  creatorDialog.addEventListener('close',()=>{if(!hasCast||needsName){hasCast=true;needsName=false;try{localStorage.setItem(CAST_SAVE,JSON.stringify(castConfig));}catch{}}clearGameInput();acc=0;last=performance.now();$('customise-cast').focus({preventScroll:true});});
  function openAtlas(){
    if(!g||atlas.open||creator.open)return;
    clearGameInput();
    atlasDialog.classList.remove('atlas-large');$('atlas-zoom').setAttribute('aria-pressed','false');$('atlas-zoom').textContent='Larger map';atlasDialog.scrollTop=0;
    const players=isRace()?race.lanes.map((lane,i)=>({game:lane.game,label:lane.label,number:String(i+1),active:i===camera})):
      [{game:g,label:agent?'Agent':'You',active:true}];
    atlas.show(g,players);
  }
  $('see-map').addEventListener('click',openAtlas);
  $('atlas-close').addEventListener('click',()=>atlas.close());
  $('atlas-zoom').addEventListener('click',()=>{const large=atlasDialog.classList.toggle('atlas-large');$('atlas-zoom').setAttribute('aria-pressed',String(large));$('atlas-zoom').textContent=large?'Fit all':'Larger map';});
  atlasDialog.addEventListener('close',()=>{clearGameInput();acc=0;last=performance.now();$('see-map').focus({preventScroll:true});});
  function humanInput() {
    let dx = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0) + touch.dx, dy = (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0) + touch.dy;
    const held = k => keys.has(k) || touch[k] || tapped.has(k);
    const out = {dx: Math.max(-1, Math.min(1, dx)), dy: Math.max(-1, Math.min(1, dy)), attack: held('attack'), use: held('use'), shield: held('shield'), next: held('next')};
    tapped.clear();
    return out;
  }

  // ---- effects from game events (the shared Rune Arena effects, plus small sparks) ----
  let sparks = [], trans = null, banner = null, motes = [], hitStop = 0, goal = {text: '', t: 0};
  const D = 4, AR = 2;                       // display and art pixels per world pixel
  const W2D = (x, y) => [x * D, y * D];
  function spark(x, y, cols, n = 8, spd = 3, life = 18, size = 4) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = spd * (0.5 + Math.random()); sparks.push({x: x * D, y: y * D, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, col: cols[i % cols.length], size}); } }
  function ring(x, y, col, life = 14, grow = 3, w = 3) { sparks.push({ring: true, x: x * D, y: y * D, r: 6, grow, life, max: life, col, w}); }
  let popupT = 0;
  function itemPopup() {
    const P = g.state.player, own = V.ITEMS.filter(i => P.items[i]); if (!own.length || g.state.msg) return;
    const name = {bow: 'BOW', bombs: 'BOMBS', boomerang: 'BOOMERANG', axe:'THROWING AXE',frostWand:'FROST WAND'}, sub = i => (i === 'bow' ? P.arrows + ' arrows' : i === 'bombs' ? P.bombs + ' left' : i==='axe'?'Retrieve after throwing':i==='frostWand'?'Freezes foes for 4 seconds':'returns');
    const to = own.indexOf(P.sel), from = (to - 1 + own.length) % own.length;
    box.show(true); box.text(agent ? `${agentName()} switches item` : 'Item'); box.menu(own.map(i => ({label: name[i], sub: sub(i)})), {cursor: from});
    box.setCursor(to); box.press(to); popupT = 70;
  }
  const agentName = () => isRace()?race.lanes[camera].label:ValeAgent.PROFILES[policy].name;
  function handle(e) {
    switch (e.type) {
      case 'hit': if (!isRace()&&(e.kind === 'sword' || e.kind === 'spin')) hitStop = 4; FX.impact(e.kind === 'arrow' ? 'plain' : e.kind === 'bomb' ? 'flame' : 'plain', W2D(e.x, e.y), e.kind === 'spin'); break;
      case 'clank': spark(e.x, e.y, ['#ffd34d', '#ffffff'], 7, 4, 10); ring(e.x, e.y, '#ffd34d', 10, 2.5); break;
      case 'block': spark(e.x, e.y, ['#8cc8ff', '#ffffff'], 8, 3.5, 12); ring(e.x, e.y, '#8cc8ff', 12, 2.5); break;
      case 'deflect': spark(e.x, e.y, ['#ffffff', '#c8e8ff'], 10, 5, 12); ring(e.x, e.y, '#ffffff', 10, 3); break;
      case 'die': FX.puff(W2D(e.x, e.y)); if(e.k==='riftmaw')FX.impact('flame',W2D(e.x,e.y),true); if (e.k === 'warden') FX.impact('stone', W2D(e.x, e.y), true); break;
      case 'cut': spark(e.x, e.y, ['#5aa83a', '#a6dc7a', '#3a7a2a', '#ff7ab0'], 12, 3, 24); break;
      case 'blast': FX.impact('flame', W2D(e.x, e.y), true); FX.impact('stone', W2D(e.x, e.y), false); break;
      case 'secret': FX.focus(W2D(e.x, e.y)); break;
      case 'fire-breath': spark(e.x,e.y,ValeCast.WARDENS[g.state.cast.warden].glow,12,3,18); break;
      case 'frost-cast': ring(e.x,e.y,'#a9f7ff',7,1.5,12); break;
      case 'frost-hit': spark(e.x,e.y,['#bdfbff','#77b9ff','#ffffff'],16,2.4,18);ring(e.x,e.y,'#a9f7ff',12,2,16);break;
      case 'frost-thaw': spark(e.x,e.y,['#bdfbff','#edfaff'],12,2,14);break;
      case 'frost-immune': ring(e.x,e.y,'#9cb8d0',12,2,16);break;
      case 'rift-shield': ring(e.x,e.y,'#b8d9ff',18,2.2,20);break;
      case 'rift-shield-down': spark(e.x,e.y,['#9cc8ff','#edfaff'],12,2,16);break;
      case 'rift-eruption': ring(e.x,e.y,ValeCast.WARDENS[g.state.cast.warden].glow[0],18,3.0,18);break;
      case 'riftmaw-open': ring(e.x,e.y,ValeCast.WARDENS[g.state.cast.warden].glow[1],14,1.8,12); break;
      case 'riftmaw-defeated': ring(e.x,e.y,ValeCast.WARDENS[g.state.cast.warden].glow[2],24,3,20); break;
      case 'quake': FX.impact('stone', W2D(e.x, e.y + 8), true); break;
      case 'hurt': FX.impact('plain', W2D(e.x, e.y), false); break;
      case 'spin': ring(g.state.player.x + 5, g.state.player.y + 5, '#ffffff', 16, 3.2, 4); break;
      case 'charged': FX.focus(W2D(g.state.player.x + 5, g.state.player.y + 5)); break;
      case 'heal': FX.heal(W2D(g.state.player.x + 5, g.state.player.y + 5)); break;
      case 'stun': spark(e.x, e.y, ['#ffd34d', '#fff1a0'], 8, 2, 20); break;
      case 'gate': case 'crystal': case 'unlock': FX.focus(W2D(e.x, e.y)); FX.impact('frost', W2D(e.x, e.y), false); break;
      case 'chest': FX.focus(W2D(e.x, e.y)); break;
      case 'pickup': spark(e.x, e.y, ['#ffffff', '#fff1a0'], 6, 2, 12, 3); break;
      case 'select': if(agent)itemPopup(); break;
      case 'room':
        if (e.from) {
          if(!isRace()){const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;c.getContext('2d').drawImage(cv,0,0);trans={img:c,dir:e.how,t:0};} FX.clear();sparks=[];
          banner = {text: g.def().name, t: 130}; goal.t = Math.max(goal.t, 420);
          if (mode === 'quest') { try { localStorage.setItem(SAVE, JSON.stringify(g.save())); } catch {} }
        }
        break;
      case 'trial': case 'boss': case 'win': if (mode === 'quest') { try { localStorage.setItem(SAVE, JSON.stringify(g.save())); } catch {} } break;
    }
    if (['chest','purchase','pickup','select','gate','gate-opened'].includes(e.type) && mode === 'quest') { try { localStorage.setItem(SAVE, JSON.stringify(g.save())); } catch {} }
  }

  // ---- the baked room, rebuilt when anything in it opens or breaks ----
  let bg = null, bgKey = '';
  function roomKey() { const st = g.state; return st.room + JSON.stringify(st.opened[st.room] || {}) + !!st.flags.gate + !!st.flags.gateOpened + !!st.flags.crystal; }

  // ---- drawing the pixel world ----
  const cx = e => e.x + e.w / 2, cy = e => e.y + e.h / 2;
  const blink = e => e.ifr > 0 && Math.floor(e.ifr / 3) % 2;
  const shieldSprite = (face) => ART_SHIELD[face] || (ART_SHIELD[face] = Pix.make(face === 'left' || face === 'right' ? 10 : 16, face === 'left' || face === 'right' ? 18 : 12, (c, w, h) => { c.fillStyle = Pix.lin(c, 0, 0, 0, h, ['#a8c8ff', '#4a6ad8', '#1e2e88']); c.beginPath(); c.moveTo(1, 1); c.lineTo(w - 1, 1); c.lineTo(w - 1, h * 0.55); c.quadraticCurveTo(w / 2, h + 1, 1, h * 0.55); c.fill(); c.fillStyle = '#ffd34d'; c.fillRect(w / 2 - 1, 2.5, 2, h - 6); c.fillRect(2.5, h * 0.35, w - 5, 1.6); }));
  const ART_SHIELD = {};
  function sprite(img, x, y) { ac.drawImage(img, Math.round(x), Math.round(y)); }
  // when hit: flash white for a few frames instead of blinking out
  function flashSprite(e, img, x, y) { sprite(e.ifr > 10 && Math.floor(e.ifr / 2) % 2 ? ValeChars.white(img) : img, x, y); }
  function drawEntity(e, t) {
    const bx = cx(e) * AR, by = (e.y + e.h) * AR;
    switch (e.k) {
      case 'slime': { const fr = e.st === 'hop' ? (e.t < 8 ? 2 : 1) : (Math.floor(t / 20) % 2 ? 0 : 1); flashSprite(e, ValeChars.slime(fr, false), bx - 13, by - 21); break; }
      case 'bat': flashSprite(e, ART.bat([0, 1, 2, 1][Math.floor(t / 5) % 4]), bx - 20, by - 34 + Math.sin(t / 5) * 2); break;
      case 'archer': { const moving = e.st === 'keep'; flashSprite(e, ValeChars.sprite('archer', e.face, moving ? Math.floor(t / 8) % 4 : 0, e.st === 'aim' ? 1 : 0, {bow: true, aim: e.st === 'aim'}), bx - 12, by - 31); break; }
      case 'knight': {
        const fr = e.st === 'pursue' || e.st === 'patrol' ? Math.floor(t / 9) % 4 : 0, [fx, fy] = V.FACE[e.face];
        const sh = ValeChars.shield('knight', e.face, e.stun > 0), sx = bx + fx * 10 - sh.width / 2 + (fy ? -2 : 0), sy = by - 16 + fy * 4 - sh.height / 2;
        if (e.face === 'up') sprite(sh, sx, sy - 4);
        flashSprite(e, ValeChars.sprite('knight', e.face, fr), bx - 12, by - 31);
        if (e.face !== 'up') sprite(sh, sx, sy);
        break;
      }
      case 'warden': flashSprite(e, ART.warden(e.st, t, g.state.cast.warden), bx - 40 + (e.st === 'windup' ? (t % 2 ? 2 : -2) : 0), by - 70); break;
      case 'riftmaw':
        flashSprite(e,ART.riftmaw(e.st,t,g.state.cast.warden,e.enraged,e.face),bx-56,by-98);
        if(e.st==='shield'){ac.save();ac.fillStyle='rgba(100,180,255,.20)';ac.strokeStyle='#b2e4ff';ac.lineWidth=3;ac.beginPath();ac.ellipse(bx,by-51,60,52,0,0,Math.PI*2);ac.fill();ac.stroke();ac.strokeStyle='rgba(255,255,255,.85)';ac.lineWidth=1;ac.beginPath();ac.ellipse(bx,by-51,55,47,0,t/12,t/12+4.1);ac.stroke();ac.restore();}break;
      case 'frostBolt': ac.save();ac.translate(cx(e)*AR,cy(e)*AR-4);ac.rotate(Math.atan2(e.vy,e.vx));ac.fillStyle='#65d8f5';ac.fillRect(-15,-2,16,4);ac.fillStyle='#c6ffff';ac.beginPath();ac.moveTo(8,0);ac.lineTo(0,-6);ac.lineTo(-6,0);ac.lineTo(0,6);ac.closePath();ac.fill();ac.restore();break;
      case 'fireball': ac.save();ac.translate(cx(e)*AR,cy(e)*AR-5);ac.rotate(Math.atan2(e.vy,e.vx));sprite(ART.riftFire(Math.floor(t/4)%3,g.state.cast.warden),-14,-11);ac.restore();break;
      case 'npc':
        if(e.shop)sprite(ART.forge(Math.floor(t/9)%3,g.def().theme==='dun'),bx-30,by-72);
        // Every resident has a stable individual appearance, including both
        // forgekeepers. Offset idle poses so neighbours don't bob in sync.
        sprite(ValeChars.sprite(e.who,e.face||'down',Math.floor((t+e.x*3+e.y*5)/53)%2),bx-12,by-32);
        break;
      case 'heir': sprite(ValeChars.sprite('heir', 'down', Math.floor(t / 40) % 2 ? 1 : 0,0,{person:g.state.cast.rescue}), e.x * AR + 4, e.y * AR - 1); break;
      case 'sign': sprite(ART.sign(), e.x * AR + 1, e.y * AR + 2); break;
      case 'chest': sprite(ART.chest(e.open), e.x * AR + 1, e.y * AR + 2); break;
      case 'eye': sprite(ART.eye(!g.state.flags.gate), e.x * AR + 1, e.y * AR + 1); break;
      case 'crystal': sprite(ART.crystal(!!g.state.flags.crystal, t), e.x * AR + 2, e.y * AR - 4 + Math.sin(t / 20) * 1.5); break;
      case 'pickup': if (!(e.life < 120 && Math.floor(e.life / 4) % 2)) sprite(ART.item(e.item, t), bx - 10, by - 18 + Math.sin((t + e.x) / 8) * 1.5); break;
      case 'bomb': sprite(ART.item('bombs'), bx - 10, by - 18); if (e.fuse < 36 && Math.floor(e.fuse / 3) % 2) { ac.fillStyle = 'rgba(255,80,60,.55)'; ac.beginPath(); ac.arc(bx, by - 7, 8, 0, 7); ac.fill(); } break;
      case 'axeFlight': ac.save(); ac.translate(bx,by-8); ac.rotate(t*0.55); ac.drawImage(ART.item('axe'),-10,-10); ac.restore(); break;
      case 'boomerang': ac.save(); ac.translate(bx, by - 8); ac.rotate(t * 0.55); ac.drawImage(ART.item('boomerang'), -10, -10); ac.restore(); break;
      case 'rock': sprite(ROCK || (ROCK = Pix.make(14, 13, (c) => Pix.blob(c, 7, 7, 5.5, '#d8d4cc', '#9a948a', '#4a463e'))), bx - 7, by - 12); break;
      case 'arrow': {
        const [fx, fy] = V.FACE[e.face] || [Math.sign(e.vx), Math.sign(e.vy)], x0 = cx(e) * AR - fx * 9, y0 = cy(e) * AR - fy * 9, x1 = cx(e) * AR + fx * 8, y1 = cy(e) * AR + fy * 8;
        ac.strokeStyle = '#1a1226'; ac.lineWidth = 3; ac.beginPath(); ac.moveTo(x0, y0); ac.lineTo(x1, y1); ac.stroke();
        ac.strokeStyle = '#c8945a'; ac.lineWidth = 1.5; ac.beginPath(); ac.moveTo(x0, y0); ac.lineTo(x1, y1); ac.stroke();
        ac.fillStyle = '#e8eef8'; ac.fillRect(x1 - 1.5, y1 - 1.5, 3, 3); ac.fillStyle = e.mine ? '#ffffff' : '#ff4a4a'; ac.fillRect(x0 - 1.5, y0 - 1.5, 3, 3);
        break;
      }
    }
    if(e.frozen>0&&e.enemy){
      ac.save();const h=e.k==='bat'?32:37,y=by-h;ac.fillStyle='rgba(102,211,247,.35)';ac.strokeStyle='#baf4ff';ac.lineWidth=1.5;
      ac.beginPath();ac.moveTo(bx-16,by-3);ac.lineTo(bx-18,y+10);ac.lineTo(bx-8,y);ac.lineTo(bx+9,y+2);ac.lineTo(bx+18,y+13);ac.lineTo(bx+14,by-2);ac.closePath();ac.fill();ac.stroke();
      ac.strokeStyle='rgba(231,255,255,.85)';ac.beginPath();ac.moveTo(bx-8,y+3);ac.lineTo(bx-5,by-9);ac.moveTo(bx+10,y+5);ac.lineTo(bx+5,by-5);ac.stroke();
      ac.fillStyle='#152c4e';ac.fillRect(bx-13,y-6,26,3);ac.fillStyle='#8cf4ff';ac.fillRect(bx-13,y-6,26*e.frozen/240,3);ac.restore();
    }
    if (e.stun > 0 && e.enemy) for (let i = 0; i < 3; i++) { const a = t / 8 + i * 2.1; ac.fillStyle = '#ffd34d'; ac.fillRect(bx + Math.cos(a) * 12 - 1.5, by - (e.k === 'warden' ? 72 : 38) + Math.sin(a) * 3, 3, 3); }
  }
  let ROCK = null;
  function drawPlayer(t,game=g,lane=null) {
    const P = game.state.player, s = P.sword;
    if (P.ifr > 0 && Math.floor(P.ifr / 3) % 2 && P.hp > 0) return;
    const bx = cx(P) * AR, by = (P.y + P.h) * AR, [fx, fy] = V.FACE[P.face];
    const moving = Math.hypot(game.input.dx || 0, game.input.dy || 0) > 0.2 && (s.st === 'idle' || s.st === 'charge');
    // walk cycle while moving; the action pose while swinging; during the spin the body turns through all four sides
    const face = s.st === 'spin' ? ['down', 'left', 'up', 'right'][Math.floor(s.t / 3) % 4] : P.face;
    const frame = moving ? Math.floor(P.walk / 7) % 4 : 0, act = s.st === 'windup' || s.st === 'swing' || s.st === 'charge' ? 1 : 0;
    const [sfx, sfy] = V.FACE[face], up = P.shieldUp;
    const sh = ValeChars.shield('hero', face);
    const sx = up ? bx + sfx * 11 - sh.width / 2 : bx - (sfx || (face === 'up' ? 0 : 1)) * 9 - sh.width / 2 + (face === 'down' ? -1 : 0);
    const sy = up ? by - 15 + sfy * 6 - sh.height / 2 : by - 15 - sh.height / 2;
    const back = face === 'up' ? !up : (face === 'left' || face === 'right') ? !up : false;
    if (back) sprite(sh, sx, sy);
    sprite(ValeChars.sprite('hero', face, frame, act,{person:game.state.cast.hero,rival:lane===1}), bx - 12, by - 31);
    if (!back) sprite(sh, sx, sy);
    // dust at the heels every few steps
    if(lane!==null){
      ac.fillStyle=lane===0?'#255a9b':'#8a3d63';ac.fillRect(bx-6,by-42,12,10);
      ac.font='bold 8px monospace';ac.fillStyle='#fff4e0';ac.textAlign='center';ac.fillText(String(lane+1),bx,by-34);ac.textAlign='left';
    }
    if (game===g&&moving && P.walk % 14 === 0 && P.walk !== lastDust) { lastDust = P.walk; const out = g.def().theme === 'over' || g.def().theme === 'forest' || g.def().theme === 'coast'; spark(cx(P) - fx * 4, P.y + P.h, out ? ['#e8d8b0', '#c8b088', '#a6dc7a'] : ['#c8c0d8', '#9a90b0'], 5, 1.4, 16, 4); }
  }
  let lastDust = -1;

  // ---- the modern layer on top ----
  function drawSword(t,game=g) {
    const P = game.state.player, s = P.sword, [fx, fy] = V.FACE[P.face], px = cx(P) * D, py = cy(P) * D - 10, a0 = Math.atan2(fy, fx);
    let ang = null, len = 54;
    if (s.st === 'windup') ang = a0 - 1.5;
    else if (s.st === 'swing') ang = a0 - 1.3 + 2.6 * Math.min(1, s.t / 6);
    else if (s.st === 'charge') { ang = a0; len = 46; }
    else if (s.st === 'spin') ang = a0 + (s.t / 30) * Math.PI * 2.2;
    if (ang == null) return;
    // the trail: a bright fan behind the blade
    if (s.st === 'swing' || s.st === 'spin') {
      const span = s.st === 'spin' ? 2.4 : 1.3, gr = ctx.createRadialGradient(px, py, 14, px, py, len + 18);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, s.st === 'spin' ? 'rgba(160,230,255,.55)' : 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, len + 18, ang - span, ang); ctx.closePath(); ctx.fill();
    }
    const ax = px + Math.cos(ang) * 14, ay = py + Math.sin(ang) * 14, bx = px + Math.cos(ang) * (14 + len), by = py + Math.sin(ang) * (14 + len);
    const charged = s.st === 'charge' && s.charge >= 36;
    if (charged || s.st === 'spin') { ctx.save(); ctx.shadowColor = '#8cf0ff'; ctx.shadowBlur = 18; }
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#1a1226'; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    const bl = ctx.createLinearGradient(ax, ay, bx, by); bl.addColorStop(0, '#9aa8c8'); bl.addColorStop(0.5, charged && Math.floor(t / 3) % 2 ? '#fff8c0' : '#f4f8ff'); bl.addColorStop(1, '#c8d4f0');
    ctx.strokeStyle = bl; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    if (charged || s.st === 'spin') ctx.restore();
    ctx.fillStyle = '#ffd34d'; ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang); ctx.fillRect(-4, -10, 8, 20); ctx.fillStyle = '#8a5a2a'; ctx.fillRect(-14, -3, 10, 6); ctx.restore();
  }
  function lighting(t) {
    const theme = g.def().theme, out = theme === 'over' || theme === 'forest' || theme === 'coast';
    if (out) {
      // sun shafts drifting through the trees, then a warm vignette
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      const n = theme === 'forest' ? 5 : 3;
      for (let i = 0; i < n; i++) {
        const x = ((i * 260 + t * 0.15) % 1400) - 300, a = 0.06 + 0.04 * Math.sin(t / 90 + i);
        const gr = ctx.createLinearGradient(x, 0, x + 360, 640); gr.addColorStop(0, `rgba(255,248,200,${a * 1.6})`); gr.addColorStop(1, 'rgba(255,248,200,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x, -10); ctx.lineTo(x + 70 + i * 14, -10); ctx.lineTo(x + 440, 650); ctx.lineTo(x + 330, 650); ctx.fill();
      }
      ctx.restore();
      const v = ctx.createRadialGradient(480, 300, 260, 480, 320, 640); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, theme === 'forest' ? 'rgba(6,26,30,.5)' : 'rgba(30,20,50,.32)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, 960, 640);
      return;
    }
    // indoors: darkness, cut away around the hero, torches, crystals and anything burning
    const L = lightMask, lc = L.getContext('2d');
    lc.globalCompositeOperation = 'source-over'; lc.clearRect(0, 0, 240, 160);
    lc.fillStyle = theme === 'arena' ? 'rgba(20,12,30,.22)' : theme === 'cave' ? 'rgba(14,8,6,.66)' : 'rgba(8,5,22,.62)'; lc.fillRect(0, 0, 240, 160);
    lc.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a = 1) => { const gr = lc.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); lc.fillStyle = gr; lc.beginPath(); lc.arc(x, y, r, 0, 7); lc.fill(); };
    const P = g.state.player; hole(cx(P), cy(P), 74);
    const glows = [];
    for (let y = 0; y < 10; y++) for (let x = 0; x < 15; x++) if (g.tile(x, y) === 'i') { const f = 44 + Math.sin(t / 6 + x * 3) * 3 + Math.random() * 2; hole(x * 16 + 8, y * 16 + 2, f); glows.push([x * 16 + 8, y * 16 + 2, '#ff9a3a']); }
    for (const e of g.state.ents) {
      if (e.k === 'crystal') { hole(cx(e), cy(e), 34, 0.8); glows.push([cx(e), cy(e), g.state.flags.crystal ? '#6af0a0' : '#6ac8ff']); }
      if (e.k === 'blast') hole(cx(e), cy(e), 70);
      if (e.k === 'bomb') hole(cx(e), cy(e), 16, 0.6);
      if (e.k === 'warden' && e.st === 'stunned') { hole(cx(e), cy(e), 40); glows.push([cx(e), cy(e) + 4, '#ff7a3a']); }
      if (e.k==='riftmaw'){hole(cx(e),cy(e),48);if(e.st==='inhale'||e.st==='breath'||e.st==='recover')glows.push([cx(e),cy(e),ValeCast.WARDENS[g.state.cast.warden].glow[0]]);}
      if(e.k==='fireball'){hole(cx(e),cy(e),14,.65);}
      if (e.k === 'chest' && e.open) hole(cx(e), cy(e), 20, 0.5);
      if (e.k === 'heir') hole(cx(e), cy(e), 40);
    }
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(L, 0, 0, 960, 640); ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const [x, y, col] of glows) { const gr = ctx.createRadialGradient(x * D, y * D, 0, x * D, y * D, 90); gr.addColorStop(0, col + '55'); gr.addColorStop(1, col + '00'); ctx.fillStyle = gr; ctx.fillRect(x * D - 90, y * D - 90, 180, 180); }
    ctx.restore();
  }
  const lightMask = document.createElement('canvas'); lightMask.width = 240; lightMask.height = 160;
  function ambient(t) {
    const theme = g.def().theme, out = theme === 'over' || theme === 'forest' || theme === 'coast';
    if (motes.length < (out ? 26 : 22) && Math.random() < 0.3) motes.push(out
      ? {x: Math.random() * 1000 - 20, y: -10, vx: 0.4 + Math.random() * 0.6, vy: 0.5 + Math.random() * 0.6, k: theme === 'forest' && Math.random() < 0.5 ? 'fly' : 'petal', life: 900, ph: Math.random() * 6}
      : {x: Math.random() * 960, y: 640 + 10, vx: (Math.random() - 0.5) * 0.3, vy: -0.25 - Math.random() * 0.3, k: 'dust', life: 900, ph: Math.random() * 6});
    for (const m of motes) {
      m.life--; m.x += m.vx + Math.sin((t + m.ph * 60) / 40) * 0.5; m.y += m.vy;
      if (m.k === 'petal') { ctx.fillStyle = Math.sin(t / 10 + m.ph) > 0 ? '#ffb8d0' : '#ffe8f0'; ctx.fillRect(m.x, m.y, 5, 3); }
      else if (m.k === 'fly') { const a = 0.5 + 0.5 * Math.sin(t / 12 + m.ph); const gr = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, 10); gr.addColorStop(0, `rgba(220,255,140,${a})`); gr.addColorStop(1, 'rgba(220,255,140,0)'); ctx.fillStyle = gr; ctx.fillRect(m.x - 10, m.y - 10, 20, 20); }
      else { ctx.fillStyle = `rgba(255,240,210,${0.25 + 0.2 * Math.sin(t / 15 + m.ph)})`; ctx.fillRect(m.x, m.y, 3, 3); }
    }
    motes = motes.filter(m => m.life > 0 && m.y < 660 && m.y > -20 && m.x < 1000);
  }
  // the head-up display, in the handheld style but crisp
  function gbPanel(x, y, w, h) { ctx.fillStyle = '#1c1424'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.fillStyle = '#f8f8e8'; ctx.beginPath(); ctx.roundRect(x + 4, y + 4, w - 8, h - 8, 7); ctx.fill(); ctx.strokeStyle = '#d8d0b0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(x + 8, y + 8, w - 16, h - 16, 4); ctx.stroke(); }
  function hud(t) {
    const P = g.state.player;
    ctx.imageSmoothingEnabled = false;
    for (let i = 0; i < P.maxHp / 2; i++) { const v = Math.max(0, Math.min(2, P.hp - i * 2)), x = 14 + (i % 10) * 42, y = 12 + Math.floor(i / 10) * 38; ctx.drawImage(ART.heartIcon(v), x, y, 40, 37); }
    gbPanel(828, 8, 124, 92);
    if (P.sel) ctx.drawImage(ART.item(P.sel), 838, 22, 60, 60);
    ctx.fillStyle = '#1c1424'; ctx.font = '700 22px ui-monospace, monospace'; ctx.textAlign = 'left';
    const count = P.sel === 'bow' ? P.arrows : P.sel === 'bombs' ? P.bombs : '';
    if (count !== '') ctx.fillText('×' + count, 896, 50);
    if(P.sel==='frostWand'){ctx.font='700 14px ui-monospace, monospace';ctx.fillStyle='#286b8a';ctx.fillText(P.frostCool>0?(P.frostCool/60).toFixed(1)+'s':'Ready',888,50);}
    ctx.font = '700 18px ui-monospace, monospace'; ctx.fillStyle = '#2a8a44'; ctx.fillText('◆' + P.rupees, 896, 76);
    if (P.keys) { ctx.fillStyle = '#a07a10'; ctx.fillText('⚷' + P.keys, 14, 72); }
    if (!adventure() || g.state.room === 'arena:0,0') {
      const boss=g.state.ents.find(e=>e.k==='riftmaw'&&!e.dead);
      if(boss){
        gbPanel(310,8,340,86);ctx.textAlign='center';ctx.fillStyle='#1c1424';ctx.font='700 17px ui-monospace, monospace';
        ctx.fillText('WAVE '+g.state.wave+' / '+g.totalWaves+' · '+g.riftmawName().toUpperCase(),480,29);
        ctx.fillStyle='#332034';ctx.fillRect(329,39,302,15);
        ctx.fillStyle=ValeCast.WARDENS[g.state.cast.warden].glow[0];ctx.fillRect(331,41,298*Math.max(0,boss.hp/boss.maxHp),11);
        ctx.fillStyle='#1c1424';ctx.font='700 15px ui-monospace, monospace';
        const phase=boss.st==='inhale'?'FIRE BREATH INCOMING':boss.st==='breath'?'DODGE OR SHIELD':boss.st==='recover'?'CORE EXPOSED · STRIKE':boss.st==='wake'?'AWAKENING':boss.st==='shield'?'SHIELD · INVULNERABLE':boss.st==='rushTell'?'WING RUSH INCOMING':boss.st==='rush'?'SIDESTEP THE CHARGE':boss.st==='eruptionTell'?'RADIAL ERUPTION INCOMING':boss.st==='eruption'?'SHIELD AGAINST FIRE':boss.enraged?'ENRAGED · 1.5× SPEED':'WATCH FOR ATTACKS';
        ctx.fillText(phase,480,76);
      }else{gbPanel(330,8,300,56);ctx.fillStyle='#1c1424';ctx.font='700 22px ui-monospace, monospace';ctx.textAlign='center';ctx.fillText(g.state.won||g.state.flags.trial?'ALL WAVES CLEARED':`WAVE ${g.state.wave} / ${g.totalWaves}`,480,44);}
    }
    // the current objective: shown when it changes and on entering a room
    if (adventure() && g.objective) {
      const o = g.objective();
      if (o !== goal.text) { goal.fresh = goal.text !== ''; goal.text = o; goal.t = 600; }
      if (goal.t > 0 && !g.state.msg) {
        goal.t--;
        ctx.globalAlpha = Math.min(1, goal.t / 30);
        ctx.font = '700 15px ui-monospace, monospace';
        const words = ('NEXT: ' + o).split(' '), lines = [''];
        for (const w of words) { const tryL = (lines[lines.length - 1] + ' ' + w).trim(); if (ctx.measureText(tryL).width > 560 && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] = tryL; }
        const h = 16 + lines.length * 20, y = 640 - h - 12;
        gbPanel(180, y, 600, h);
        if (goal.fresh && goal.t > 540 && Math.floor(t / 8) % 2) { ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 3; ctx.strokeRect(178, y - 2, 604, h + 4); }
        ctx.textAlign = 'left';
        lines.forEach((l, i) => { if (i === 0) { ctx.fillStyle = '#b8402a'; ctx.fillText('NEXT:', 196, y + 24); ctx.fillStyle = '#1c1424'; ctx.fillText(l.slice(5), 196 + ctx.measureText('NEXT:').width, y + 24); } else { ctx.fillStyle = '#1c1424'; ctx.fillText(l, 196, y + 24 + i * 20); } });
        ctx.globalAlpha = 1;
      }
    }
    if (banner && banner.t > 0 && !g.state.ents.some(e=>e.k==='riftmaw'&&!e.dead)) { banner.t--; ctx.globalAlpha = Math.min(1, banner.t / 25); gbPanel(270, 70, 420, 60); ctx.fillStyle = '#1c1424'; ctx.font = '700 22px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillText(banner.text, 480, 108); ctx.globalAlpha = 1; }
    if (g.state.over) { gbPanel(220, 250, 520, 120); ctx.fillStyle = '#1c1424'; ctx.font = '700 24px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillText(`Defeated on wave ${g.state.wave}`, 480, 300); ctx.font = '500 18px ui-monospace, monospace'; ctx.fillText(mode === 'agent' ? 'Press Restart to run it again' : 'Choose a mode above to try again', 480, 334); }
  }
  // dialogue goes in the shared Game Boy box
  let lastMsg = null;
  function dialogue(t) {
    if(g.state.shop||g.state.itemMenu){box.show(false);lastMsg=null;popupT=0;return;}
    const m = g.state.msg;
    if (m) { const key = m.lines[m.i]; if (key !== lastMsg) { box.show(true); box.menu([]); box.text(key.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])) + ' <span class="cb-more">▼</span>'); lastMsg = key; } popupT = 0; return; }
    if (lastMsg !== null) { lastMsg = null; box.show(false); }
    if (popupT > 0 && --popupT === 0) box.show(false);
  }

  function renderItemMenu(){
    const panel=$('item-panel'),menu=g.state.itemMenu,P=g.state.player;
    panel.hidden=!menu;
    if(!menu){itemSignature='';return;}
    const own=g.ownedItems(),signature=JSON.stringify([own,menu.cursor,P.sel,P.arrows,P.bombs]);
    if(signature===itemSignature)return;
    itemSignature=signature;
    const grid=$('item-options');grid.replaceChildren();
    const names={bow:'Bow',bombs:'Bombs',boomerang:'Boomerang',axe:'Throwing axe',frostWand:'Frost Wand'};
    const detail={bow:P.arrows+' arrows',bombs:P.bombs+' remaining',boomerang:'Reusable',axe:'Retrieve after throwing',frostWand:'4-second freeze · 5-second recharge'};
    $('item-empty').hidden=!!own.length;
    own.forEach((id,i)=>{
      const b=document.createElement('button');b.type='button';b.className='item-option'+(i===menu.cursor?' selected':'');
      b.setAttribute('aria-pressed',String(P.sel===id));
      b.textContent=names[id]+(P.sel===id?' · Equipped':'');
      const sub=document.createElement('small');sub.textContent=detail[id];b.append(sub);
      b.addEventListener('click',()=>{g.chooseItem(id);renderItemMenu();});grid.append(b);
    });
  }
  $('item-close').addEventListener('click',()=>{if(g?.state.itemMenu){g.closeItemMenu();renderItemMenu();}});
  function renderShop(){
    const panel=$('shop-panel'),sh=g.state.shop;
    panel.hidden=!sh;
    if(!sh){shopSignature='';return;}
    const offers=g.shopOffers(),P=g.state.player;
    const signature=JSON.stringify([sh.name,sh.cursor,sh.note,P.rupees,offers,!!agent]);
    if(signature===shopSignature)return;
    shopSignature=signature;
    $('shop-title').textContent=sh.name;
    $('shop-money').textContent='◆ '+P.rupees;
    $('shop-note').textContent=sh.note;
    const grid=$('shop-offers');grid.replaceChildren();
    offers.forEach((o,i)=>{
      const b=document.createElement('button');b.type='button';b.className='shop-item'+(i===sh.cursor?' selected':'');
      b.disabled=!!agent||!o.enabled;
      b.textContent=o.label+(o.id==='leave'?'': ' · ◆ '+o.price);
      if(!o.enabled){const sub=document.createElement('small');sub.textContent=o.why||'Not enough diamonds';b.append(sub);}
      b.addEventListener('click',()=>{if(!agent){g.shopBuy(o.id);renderShop();}});grid.append(b);
    });
  }
  let frame = 0;
  function render() {
    const t = frame, st = g.state;
    const key = roomKey(); if (key !== bgKey) { bg = ART.room(g); bgKey = key; }
    ac.clearRect(0, 0, 480, 320); ac.drawImage(bg.canvas, 0, 0);
    if (st.room === 'over:2,-2') ac.drawImage(ART.shrineGate(g.gateProgress(), !!st.flags.gate), 7 * 32, 2 * 32);
    // flames, water sparkle
    const fk = Math.floor(t / 6) % 3;
    for (let y = 0; y < 10; y++) for (let x = 0; x < 15; x++) {
      const ch = g.tile(x, y);
      if (ch === 'i') ac.drawImage(ART.flame((fk + x) % 3), x * 32 + 8, y * 32 - 4);
      if (ch === 'w' && Pix.hash(x, y, Math.floor(t / 12)) > 0.6) { ac.fillStyle = '#ffffff'; ac.fillRect(x * 32 + Pix.hash(x, y, Math.floor(t / 12) + 1) * 28, y * 32 + Pix.hash(x, y, Math.floor(t / 12) + 2) * 28, 3, 1); }
    }
    // The translucent fan is drawn on the floor before sprites. It shows the
    // committed breath direction, not a homing indicator.
    for(const e of st.ents)if(e.k==='riftmaw'&&['inhale','breath'].includes(e.st)){
      const x=cx(e)*AR,y=cy(e)*AR,a=Math.atan2(e.aimY,e.aimX),spread=e.enraged?.58:.34,col=ValeCast.WARDENS[st.cast.warden].glow[0];
      ac.save();ac.fillStyle=col;ac.globalAlpha=e.st==='inhale'?.12+.05*Math.sin(t/3):.16;ac.beginPath();ac.moveTo(x,y);ac.arc(x,y,222,a-spread,a+spread);ac.closePath();ac.fill();
      ac.globalAlpha=.68;ac.strokeStyle=col;ac.lineWidth=1.5;ac.setLineDash([6,5]);ac.beginPath();ac.moveTo(x,y);ac.lineTo(x+Math.cos(a-spread)*222,y+Math.sin(a-spread)*222);ac.moveTo(x,y);ac.lineTo(x+Math.cos(a+spread)*222,y+Math.sin(a+spread)*222);ac.stroke();ac.restore();
    }
    for(const e of st.ents)if(e.k==='riftmaw'&&['rushTell','rush','eruptionTell','eruption'].includes(e.st)){
      const x=cx(e)*AR,y=cy(e)*AR,col=ValeCast.WARDENS[st.cast.warden].glow[0];ac.save();ac.strokeStyle=col;ac.fillStyle=col;ac.globalAlpha=e.st.endsWith('Tell')?.30:.16;
      if(e.st==='rushTell'||e.st==='rush'){const ax=e.aimX||0,ay=e.aimY||1;ac.beginPath();ac.moveTo(x-ay*22,y+ax*22);ac.lineTo(x+ax*160-ay*22,y+ay*160+ax*22);ac.lineTo(x+ax*160+ay*22,y+ay*160-ax*22);ac.lineTo(x+ay*22,y-ax*22);ac.closePath();ac.fill();ac.globalAlpha=.85;ac.lineWidth=2;ac.stroke();}
      else{ac.beginPath();ac.arc(x,y,65+Math.min(45,e.t)*1.1,0,Math.PI*2);ac.fill();ac.globalAlpha=.8;ac.lineWidth=2;ac.stroke();}
      ac.restore();
    }
    // shadows, then everything that stands, sorted by its feet
    ac.fillStyle = 'rgba(10,10,30,.32)';
    const shadow = (x, y, r) => { ac.beginPath(); ac.ellipse(x, y, r, r * 0.38, 0, 0, 7); ac.fill(); };
    for (const e of st.ents) if (e.enemy || e.k === 'npc' || e.k === 'heir') shadow(cx(e) * AR, (e.y + e.h) * AR, e.k==='riftmaw'?36:e.k === 'warden' ? 28 : e.shop ? 16 : 10);
    const visiblePlayers=isBrawl()?race.lanes.map((l,i)=>({game:l.game,i})).filter(l=>l.game.state.room===st.room):[{game:g,i:null}];
    for(const {game} of visiblePlayers){const p=game.state.player;shadow(cx(p)*AR,(p.y+p.h)*AR,10);}
    const items = bg.trees.map(tr => ({y: tr.foot, draw: () => ac.drawImage(tr.img, tr.x, tr.y)}));
    for (const e of st.ents) items.push({y: (e.y + e.h) * AR + (e.k === 'bat' ? 30 : 0), draw: () => drawEntity(e, t)});
    for(const {game,i} of visiblePlayers){const p=game.state.player;items.push({y:(p.y+p.h)*AR,draw:()=>drawPlayer(t,game,i)});}
    items.sort((a, b) => a.y - b.y).forEach(d => d.draw());
    // House roofs are foreground occluders, independent of actor/tree foot depth.
    // Use the same sprite, placement and palette order as ART.room; clip to roof
    // and chimney only, so characters in front of the walls remain visible.
    let roofN = 0;
    for (let y = 0; y < 10; y++) for (let x = 0; x < 15; x++) {
      if (g.tile(x,y) !== 'h' || g.tile(x-1,y) === 'h' || g.tile(x,y-1) === 'h') continue;
      const roof = ART.house(['red','blue','brown','green'][roofN++ % 4]);
      ac.save();
      ac.translate(x*32-8,y*32-20);
      ac.scale(112/96,116/96);
      ac.beginPath();
      ac.moveTo(1,49); ac.lineTo(48,3); ac.lineTo(95,49); ac.closePath();
      ac.rect(67,5,11,24);
      ac.clip();
      ac.imageSmoothingEnabled = false;
      ac.drawImage(roof,0,0);
      ac.restore();
    }
    // to the screen, with shake from the effects
    const [ox, oy] = FX.offset();
    ctx.save(); ctx.translate(ox, oy);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(art, 0, 0, 960, 640);
    for(const {game} of visiblePlayers)drawSword(t,game);
    lighting(t);
    ambient(t);
    FX.draw(ctx, 1000 / 60);
    for (const p of sparks) {
      p.life--; ctx.globalAlpha = Math.max(0, p.life / p.max);
      if (p.ring) { p.r += p.grow; ctx.strokeStyle = p.col; ctx.lineWidth = p.w; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.stroke(); }
      else { p.x += p.vx; p.y += p.vy; p.vx *= 0.9; p.vy *= 0.9; ctx.fillStyle = p.col; ctx.fillRect(p.x, p.y, p.size, p.size); }
    }
    ctx.globalAlpha = 1; sparks = sparks.filter(p => p.life > 0);
    ctx.restore();
    hud(t); dialogue(t);
    // slide in from the previous room, or fade in after a warp
    if (trans) {
      const k = Math.min(1, trans.t / 18), d = trans.dir;
      if (d === 'warp') { ctx.fillStyle = `rgba(0,0,0,${1 - k})`; ctx.fillRect(0, 0, 960, 640); }
      else {
        const cur = document.createElement('canvas'); cur.width = 960; cur.height = 640; cur.getContext('2d').drawImage(cv, 0, 0);
        const [vx, vy] = d === 'right' ? [-1, 0] : d === 'left' ? [1, 0] : d === 'down' ? [0, -1] : [0, 1];
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 960, 640);
        ctx.drawImage(trans.img, Math.round(vx * 960 * k), Math.round(vy * 640 * k));
        ctx.drawImage(cur, Math.round(-vx * 960 * (1 - k)), Math.round(-vy * 640 * (1 - k)));
      }
    }
  }

  // ---- the agent's panel ----
  function agentPanel() {
    if (!agent || frame % 6) return;
    const th = agent.thought, st = g.state, P = st.player;
    $('ag-state').textContent = th.state; $('ag-weapon').textContent = th.weapon; $('ag-target').textContent = th.target || '–'; $('ag-why').textContent = th.why;
    $('ag-stats').textContent = (adventure() ? `Goal: ${th.goal || '–'} · ${st.room === 'arena:0,0' ? `wave ${st.wave}/${g.totalWaves}` : g.def().name}` : `Wave ${st.wave}/${g.totalWaves}`) + ` · health ${P.hp}/${P.maxHp} · defeated ${st.stats.kills} · blocked ${st.stats.blocked} · spin-deflected ${st.stats.deflected} · diamonds ${P.rupees} · blade Lv ${P.swordLevel} · arrows ${P.arrows} · bombs ${P.bombs}`;
    const foes = st.ents.filter(e => e.enemy).map(e => `${e.k}: ${e.stun ? 'stunned' : e.st}`).join(' · ');
    $('ag-foes').textContent = foes || 'none';
  }

  // Both lane summaries remain visible; only g (the selected lane) is rendered.
  const raceText=(id,value)=>{const el=$(id);if(el.textContent!==value)el.textContent=value;};
  const raceTime=t=>{const secs=Math.floor(t/60);return String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0')+'.'+Math.floor((t%60)*10/60);};
  function renderRace(force=false){
    if(!isRace()||!race||(!force&&frame%6))return;
    const lanes=race.lanes,levels=lanes.map(l=>ValeRace.progress(l.game));
    raceText('race-clock',raceTime(race.ticks));
    const result=race.tie?'Tie · same finish tick':race.winner!==null?((race.winner===0?'1':'2')+' · '+lanes[race.winner].label+' wins in '+raceTime(lanes[race.winner].finish)):!raceRunning?(isBrawl()?'Ready · shared world':'Ready · identical worlds'):race.complete?'Competition ended':levels[0]===levels[1]?'Same quest milestone':(levels[0]>levels[1]?'1':'2')+' leads on quest milestones';
    raceText('race-result',result);
    lanes.forEach((l,i)=>{
      const P=l.game.state.player,button=$('race-camera-'+i);
      button.classList.toggle('on',camera===i);button.setAttribute('aria-pressed',String(camera===i));
      $('race-name-'+i).textContent=(i+1)+' · '+l.label;
      $('race-stage-'+i).textContent=ValeRace.milestone(l.game);
      $('race-room-'+i).textContent=l.game.def().name;
      raceText('race-vitals-'+i,'♥ '+P.hp+'/'+P.maxHp+' · deaths '+P.deaths+(l.finish!==null?' · '+raceTime(l.finish):''));
      raceText('race-status-'+i,l.finish!==null?(race.tie?'Tied':race.winner===i?'Winner':'Finished')+(camera===i?' · Watching':' · Follow'):l.failed?'Defeated':camera===i?'Watching':'Follow');
    });
    if(race.complete){raceRunning=false;$('race-start').textContent='New '+raceWord();}
  }
  // ---- loop: fixed 60 steps a second ----
  let acc = 0, last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    // The atlas is a true global pause: no agent decisions, timers, movement,
    // combat, transitions, game animation or race ticks are advanced.
    if(atlas.open||creator.open){last=now;acc=0;return;}
    acc += Math.min(100, now - last); last = now;
    while (acc >= 1000 / 60) {
      acc -= 1000 / 60;
      if(isRace()){
        const human=humanRace();
        // The human may spectate but can only control their own world. Both clocks
        // advance even while a shop/inventory menu is open in either lane.
        const inp=human&&camera===0&&raceRunning?humanInput():{};
        if(!human||camera!==0||!raceRunning)tapped.clear();
        if(raceRunning&&!race.complete){
          for(let k=0;k<(human?1:raceSpeed);k++){
            const events=race.step(inp,camera);
            for(const e of events)handle(e);
            if(race.complete)break;
          }
        }
      }else for (let k = 0; k < (agent ? speed : 1); k++) {
        if (trans) { trans.t++; if (trans.t > 18) trans = null; break; }
        if (hitStop > 0) { hitStop--; break; }   // a brief freeze sells the impact
        g.input = agent ? agent.act(g) : humanInput();
        g.step();
        for (const e of g.events) handle(e);
        g.events.length = 0;
        if (trans && trans.dir === 'warp') break;
      }
      frame++;
    }
    render(); renderShop(); renderItemMenu(); agentPanel(); renderRace();
  }
  start('quest');
  if(!hasCast||needsName)openCreator(false,true);
  requestAnimationFrame(loop);
})();



