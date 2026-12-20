// Rune Arena page: choose a team, walk the road with it, and win five turn-based battles.
(function () {
  'use strict';
  const A = Arena, SP = ArenaSprites, $ = id => document.getElementById(id);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const SAVE = 'rune-arena-v1';
  const EL_COLOUR = {flame: '#ffb36b', frost: '#bfe8fb', storm: '#fff1a0', tide: '#8cc8ff', stone: '#d8c4a4', leaf: '#a6dc7a'};

  // ---- theme ----------------------------------------------------------------------------------------
  const setThemeLabel = () => { $('mode-toggle').textContent = document.documentElement.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode'; };
  $('mode-toggle').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('portfolio-theme', next); } catch {}
    setThemeLabel();
  });
  setThemeLabel();

  // ---- sprites ----------------------------------------------------------------------------------------
  const spriteCache = {};
  function paint(rows, colours) {
    const c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length;
    const g = c.getContext('2d');
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') { g.fillStyle = colours[ch]; g.fillRect(x, y, 1, 1); } }));
    return c;
  }
  function flip(src) {
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    const g = c.getContext('2d'); g.translate(src.width, 0); g.scale(-1, 1); g.drawImage(src, 0, 0); return c;
  }
  function fighterSprite(id, flipped = false) {
    const key = id + (flipped ? '<' : '>');
    if (!spriteCache[key]) {
      const f = A.BY_ID[id], base = paint(SP.BODIES[f.body], {...SP.COMMON, ...SP.PALETTES[f.element]});
      spriteCache[id + '>'] = base; spriteCache[id + '<'] = flip(base);
    }
    return spriteCache[key];
  }
  function heroSprite(dir, coat = '#3b6fb6', hair = '#5a3a2a') {
    const key = `hero-${dir}-${coat}-${hair}`;
    if (!spriteCache[key]) {
      const rows = SP.HERO[dir === 'left' || dir === 'right' ? 'side' : dir];
      const s = paint(rows, {...SP.HERO_COLOURS, c: coat, h: hair});
      spriteCache[key] = dir === 'left' ? flip(s) : s;
    }
    return spriteCache[key];
  }
  function iconCanvas(id, size, flipped) {
    const c = document.createElement('canvas'); c.width = 20; c.height = 20;
    c.getContext('2d').drawImage(fighterSprite(id, flipped), 0, 0);
    c.style.width = c.style.height = size + 'px';
    return c;
  }
  const elChip = el => `<span class="el" style="background:${EL_COLOUR[el]}">${A.ELEMENT_NAMES[el]}</span>`;
  const wheelHtml = () => A.ELEMENTS.map(e => `<span>${elChip(e)} beats ${A.BEATS[e].map(b => A.ELEMENT_NAMES[b]).join(' and ')}</span>`).join('');

  // ---- saved journey ------------------------------------------------------------------------------------
  let save = null;
  function load() { try { save = JSON.parse(localStorage.getItem(SAVE)); } catch { save = null; } if (save && (!save.party || save.party.length !== 6)) save = null; }
  function store() { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch {} }

  function show(id) { for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id; }

  // ---- 1. choose the team ---------------------------------------------------------------------------------
  let chosen = [];
  function fighterCard(f, extra = '') {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'card';
    b.innerHTML = `<span class="num"></span><h3>${f.name}</h3><small>${elChip(f.element)} ${f.role}</small>${extra}`;
    b.insertBefore(iconCanvas(f.id, 60), b.querySelector('h3'));
    return b;
  }
  function statLine(id, level) {
    const s = A.stats(id, level);
    return `<small>HP ${s.hp} · Atk ${s.atk} · Def ${s.def} · Spd ${s.spd}</small><small>${A.BY_ID[id].moves.map(m => A.MOVES[m].name).join(', ')}</small>`;
  }
  function openPicker() {
    show('s-pick'); chosen = [];
    $('wheel').innerHTML = wheelHtml();
    const box = $('picker'); box.innerHTML = '';
    for (const f of A.ROSTER) {
      const card = fighterCard(f, statLine(f.id, 1));
      card.dataset.id = f.id;
      card.addEventListener('click', () => {
        const i = chosen.indexOf(f.id);
        if (i >= 0) chosen.splice(i, 1); else if (chosen.length < 6) chosen.push(f.id);
        refreshPicker();
      });
      box.appendChild(card);
    }
    refreshPicker();
  }
  function refreshPicker() {
    for (const card of $('picker').children) {
      const i = chosen.indexOf(card.dataset.id);
      card.classList.toggle('on', i >= 0); card.querySelector('.num').textContent = i >= 0 ? i + 1 : '';
    }
    $('pick-hint').textContent = `${chosen.length} of 6 chosen`;
    $('pick-go').disabled = chosen.length !== 6;
  }
  $('pick-random').addEventListener('click', () => { chosen = A.randomTeam(6); refreshPicker(); });
  $('pick-go').addEventListener('click', () => {
    save = {party: chosen.map(id => ({id, level: 1, xp: 0})), beaten: 0, pos: {...START}, done: false};
    store(); openMap(true);
  });

  // ---- 2. the road -------------------------------------------------------------------------------------------
  const T = 20, S = 3, VW = 15, VH = 9;              // tiles are 20 px, drawn 3× bigger; the view is 15 × 9 tiles
  const W = 50, H = 13;
  const START = {x: 3, y: 6};
  const GATES = [{x: 12, y: 4}, {x: 21, y: 7}, {x: 27, y: 7}, {x: 36, y: 5}, {x: 43, y: 6}];
  const ALTAR = {x: 47, y: 6};
  const COATS = [['#6b9a3a', '#c4842e'], ['#3a7a5a', '#2a2a2a'], ['#8a3a9a', '#e8d070'], ['#c4402e', '#1c1424'], ['#e8e0c8', '#9a9a9a']];
  // buildings span several tiles: x, y is the top-left tile
  const BUILDINGS = [
    {x: 1, y: 1, w: 3, h: 3, kind: 'house', roof: '#c4402e'},
    {x: 5, y: 1, w: 3, h: 3, kind: 'house', roof: '#3b6fb6'},
    {x: 1, y: 8, w: 3, h: 3, kind: 'house', roof: '#5fae4e'},
    {x: 5, y: 8, w: 4, h: 3, kind: 'house', roof: '#8a5a32'},
    {x: 46, y: 3, w: 3, h: 3, kind: 'shrine'},
  ];
  const grid = buildMap();

  function buildMap() {
    const g = Array.from({length: H}, () => Array(W).fill('.'));
    const r = Gym.seeded(7);
    const pathY = x => x < 8 ? 6 : x < 16 ? 4 : x < 31 ? 7 : x < 40 ? 5 : 6;
    for (let x = 2; x < W - 1; x++) {
      const y = pathY(x), yPrev = pathY(x - 1);
      for (let yy = Math.min(y, yPrev); yy <= Math.max(y, yPrev); yy++) g[yy][x] = '=';
      g[y][x] = '=';
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (y === 0 || y === H - 1 || x === 0 || x === W - 1) g[y][x] = 'T';
    // walls with one gap where each opponent stands; the tile above the gap is where they step aside
    const wall = (x, kind, gap) => { for (let y = 1; y < H - 1; y++) if (y !== gap.y && y !== gap.y - 1) g[y][x] = kind; g[gap.y - 1][x] = '.'; };
    wall(12, 'T', GATES[0]); wall(21, 'T', GATES[1]);
    for (let y = 1; y < H - 1; y++) for (const x of [26, 27, 28]) g[y][x] = '~';
    for (const x of [26, 27, 28]) g[7][x] = 'B';
    g[6][27] = 'B';
    wall(36, 'R', GATES[3]); wall(43, 'P', GATES[4]);
    for (let y = 1; y < H - 1; y++) for (let x = 44; x < W - 1; x++) g[y][x] = '#';
    g[ALTAR.y][ALTAR.x] = 'A';
    for (const b of BUILDINGS) for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) g[y][x] = b.kind === 'shrine' ? 'Q' : 'H';
    // scatter trees, rocks and flowers on grass, never on or beside the road
    const nearRoad = (x, y) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy] && g[y + dy][x + dx] === '=');
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      if (g[y][x] !== '.' || nearRoad(x, y)) { if (g[y][x] === '.' && r() < 0.18) g[y][x] = 'f'; continue; }
      if (GATES.some(q => q.x === x && q.y - 1 === y)) continue;
      const v = r();
      if (x > 29 && x < 36 ? v < 0.12 : v < 0.16) g[y][x] = x > 29 && x < 36 && r() < 0.5 ? 'R' : 't';
      else if (v < 0.3) g[y][x] = 'f';
    }
    return g;
  }

  // draw each kind of tile once at 20 × 20, then scale it up
  const tiles = {};
  function tile(kind, frame = 0) {
    const key = kind + frame;
    if (tiles[key]) return tiles[key];
    const c = document.createElement('canvas'); c.width = c.height = T;
    const g = c.getContext('2d'), px = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const grass = () => { px('#7cc86a', 0, 0, T, T); for (const [x, y] of [[3, 4], [13, 2], [8, 12], [16, 15], [4, 16]]) { px('#5fae4e', x, y, 1, 2); px('#5fae4e', x + 2, y + 1, 1, 1); } };
    if (kind === '.') grass();
    else if (kind === 'f') { grass(); for (const [x, y, col] of [[5, 6, '#f07aa8'], [13, 12, '#ffd34d'], [8, 15, '#ffffff']]) { px(col, x, y, 2, 2); px('#3b7a33', x, y + 2, 1, 2); } }
    else if (kind === '=') { px('#d9bf8a', 0, 0, T, T); for (const [x, y] of [[4, 5], [14, 9], [8, 15], [17, 3]]) px('#c4a46e', x, y, 2, 1); }
    else if (kind === 't' || kind === 'T') {
      grass(); px('#1c1424', 8, 13, 4, 6); px('#7a4e2e', 9, 13, 2, 6);
      g.fillStyle = '#1c1424'; g.beginPath(); g.arc(10, 8, 8, 0, 7); g.fill();
      g.fillStyle = '#3b7a33'; g.beginPath(); g.arc(10, 8, 7, 0, 7); g.fill();
      g.fillStyle = '#5fae4e'; g.beginPath(); g.arc(8, 6, 4, 0, 7); g.fill();
      px('#a6dc7a', 6, 4, 2, 1);
    }
    else if (kind === '~') { px('#3f8fd8', 0, 0, T, T); const o = frame ? 4 : 0; for (const [x, y] of [[2, 5], [11, 11], [5, 16]]) px('#8cc8ff', (x + o) % 16, y, 4, 1); }
    else if (kind === 'B') { px('#3f8fd8', 0, 0, T, T); px('#8a5a32', 0, 2, T, 16); for (let x = 0; x < T; x += 5) px('#6b4426', x, 2, 1, 16); px('#1c1424', 0, 2, T, 1); px('#1c1424', 0, 17, T, 1); }
    else if (kind === 'R') { grass(); g.fillStyle = '#1c1424'; g.beginPath(); g.ellipse(10, 12, 9, 7, 0, 0, 7); g.fill(); g.fillStyle = '#a08a6e'; g.beginPath(); g.ellipse(10, 12, 8, 6, 0, 0, 7); g.fill(); px('#d0bc9c', 6, 8, 4, 2); px('#6f5d46', 12, 14, 4, 2); }
    else if (kind === 'P') { px('#cfc6b0', 0, 0, T, T); px('#1c1424', 4, 0, 12, T); px('#e8e0c8', 5, 0, 10, T); px('#b8ae96', 12, 0, 3, T); px('#8a3a9a', 4, 2, 12, 2); }
    else if (kind === '#') { px('#cfc6b0', 0, 0, T, T); px('#b8ae96', 0, 9, T, 1); px('#b8ae96', 9, 0, 1, 9); px('#b8ae96', 3, 10, 1, 10); px('#b8ae96', 15, 10, 1, 10); }
    else if (kind === 'A') { px('#cfc6b0', 0, 0, T, T); px('#1c1424', 3, 6, 14, 12); px('#8a3a9a', 4, 7, 12, 10); px('#ffd34d', 8, 2 + frame, 4, 4); px('#fff1a0', 9, 3 + frame, 2, 2); }
    else if (kind === 'Q') { px('#cfc6b0', 0, 0, T, T); }
    else if (kind === 'H') { grass(); }
    else if (kind === 'H_old') { grass(); px('#1c1424', 2, 8, 16, 11); px('#e8d8b8', 3, 9, 14, 9); px('#8a5a32', 8, 12, 4, 6); g.fillStyle = '#1c1424'; g.beginPath(); g.moveTo(0, 9); g.lineTo(10, 1); g.lineTo(20, 9); g.fill(); g.fillStyle = '#c4402e'; g.beginPath(); g.moveTo(2, 8); g.lineTo(10, 2.5); g.lineTo(18, 8); g.fill(); }
    tiles[key] = c; return c;
  }
  // a whole building drawn once, at 20 px per tile
  const buildingArt = {};
  function building(b) {
    const key = b.kind + b.w + (b.roof || '');
    if (buildingArt[key]) return buildingArt[key];
    const c = document.createElement('canvas'); c.width = b.w * T; c.height = b.h * T;
    const g = c.getContext('2d'), px = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const W2 = c.width, H2 = c.height, O = '#1c1424';
    if (b.kind === 'house') {
      const roofH = 26, wallTop = roofH - 2;
      // chimney
      px(O, W2 - 18, 2, 8, 14); px('#8a6a5a', W2 - 17, 3, 6, 12);
      // walls
      px(O, 3, wallTop, W2 - 6, H2 - wallTop - 2); px('#efe2c4', 4, wallTop + 1, W2 - 8, H2 - wallTop - 4);
      px('#d8c8a4', 4, H2 - 10, W2 - 8, 7);
      for (let x = 4; x < W2 - 4; x += 8) px('#d8c8a4', x, wallTop + 1, 1, H2 - wallTop - 11);
      // roof: a wide gable with tile rows
      g.fillStyle = O; g.beginPath(); g.moveTo(0, roofH + 1); g.lineTo(W2 / 2, 0); g.lineTo(W2, roofH + 1); g.fill();
      g.fillStyle = b.roof; g.beginPath(); g.moveTo(3, roofH - 1); g.lineTo(W2 / 2, 3); g.lineTo(W2 - 3, roofH - 1); g.fill();
      g.save(); g.beginPath(); g.moveTo(3, roofH - 1); g.lineTo(W2 / 2, 3); g.lineTo(W2 - 3, roofH - 1); g.clip();
      g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 8; y < roofH; y += 5) g.fillRect(0, y, W2, 1);
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, 0, W2 / 2, roofH); g.restore();
      // door and windows
      const dx = Math.round(W2 / 2 - 5);
      px(O, dx - 1, H2 - 20, 12, 18); px('#8a5a32', dx, H2 - 19, 10, 17); px('#ffd34d', dx + 7, H2 - 11, 2, 2);
      for (const wx of [8, W2 - 20]) { px(O, wx - 1, wallTop + 7, 14, 12); px('#8cc8ff', wx, wallTop + 8, 12, 10); px('#d2f1ff', wx + 1, wallTop + 9, 4, 3); px(O, wx + 5, wallTop + 8, 1, 10); px(O, wx, wallTop + 12, 12, 1); px('#5fae4e', wx - 1, wallTop + 19, 14, 3); }
      px('#a08a6e', dx - 2, H2 - 3, 14, 3);
    } else {
      // shrine: stone steps, four columns, a purple roof with a gold rune
      px(O, 1, H2 - 10, W2 - 2, 10); px('#e8e0c8', 2, H2 - 9, W2 - 4, 3); px('#cfc6b0', 2, H2 - 6, W2 - 4, 3); px('#b8ae96', 2, H2 - 3, W2 - 4, 2);
      px(O, 4, 18, W2 - 8, H2 - 28); px('#5a4a7a', 5, 19, W2 - 10, H2 - 30);
      for (let k = 0; k < 4; k++) { const cx = 6 + k * Math.round((W2 - 18) / 3); px(O, cx - 1, 18, 8, H2 - 28); px('#f4efe0', cx, 18, 6, H2 - 28); px('#cfc6b0', cx + 4, 18, 2, H2 - 28); }
      g.fillStyle = O; g.beginPath(); g.moveTo(0, 20); g.lineTo(W2 / 2, 1); g.lineTo(W2, 20); g.fill();
      g.fillStyle = '#8a3a9a'; g.beginPath(); g.moveTo(3, 18); g.lineTo(W2 / 2, 4); g.lineTo(W2 - 3, 18); g.fill();
      px(O, 0, 18, W2, 4); px('#ffd34d', 1, 19, W2 - 2, 2);
      px('#ffd34d', W2 / 2 - 3, 9, 6, 6); px('#fff1a0', W2 / 2 - 1, 11, 2, 2);
    }
    buildingArt[key] = c; return c;
  }
  const blocked = (x, y) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return true;
    const k = grid[y][x];
    return 'tTR~PHQ'.includes(k);
  };

  const mapCanvas = $('map'), mg = mapCanvas.getContext('2d');
  mg.imageSmoothingEnabled = false;
  let walker = null;     // {pos, from, t, dir, trail, prevTrail, step}
  let busy = false;      // a dialogue or battle is open
  // when an opponent is challenged, his fighters run in from all sides and line up beside him
  let rally = null;      // {i, start, leaving, members: [{id, from, to, delay}]}
  const RALLY_SPOTS = [[1, 0], [1, -1], [1, 1], [2, 0], [2, -1], [2, 1]];
  const RALLY_FROM = [[0, -6], [0, 6], [8, 0], [7, -5], [7, 5], [3, -7]];
  const RUN_MS = 650, GAP_MS = 140;
  function callRally(i, then) {
    const gq = GATES[i];
    rally = {i, start: performance.now(), leaving: false, members: A.OPPONENTS[i].team.map((id, k) => ({
      id, delay: k * GAP_MS,
      to: {x: gq.x + RALLY_SPOTS[k][0], y: gq.y + RALLY_SPOTS[k][1]},
      from: {x: gq.x + RALLY_FROM[k][0], y: gq.y + RALLY_FROM[k][1]},
    }))};
    setTimeout(then, RUN_MS + GAP_MS * (rally.members.length - 1) + 250);
  }
  function dismissRally() {
    if (!rally) return;
    rally.leaving = true; rally.start = performance.now();
    const r = rally; setTimeout(() => { if (rally === r) rally = null; }, RUN_MS + GAP_MS * r.members.length);
  }

  function trainerAt(x, y) {
    for (let i = 0; i < GATES.length; i++) {
      const gq = GATES[i], beaten = i < save.beaten, p = beaten ? {x: gq.x, y: gq.y - 1} : gq;
      if (p.x === x && p.y === y) return {i, beaten};
    }
    return null;
  }
  function openMap(fresh) {
    show('s-map'); busy = false; rally = null; $('talk').hidden = true;
    const p = save.pos || START;
    const saved = save.trail && save.trail.length === 7 && save.trail.every(q => !(q.x === p.x && q.y === p.y)) ? save.trail : layoutTrail(p);
    walker = {pos: {...p}, from: {...p}, t: 1, dir: 'right', trail: saved.map(q => ({...q})), step: 0, formation: null};
    walker.prevTrail = walker.trail.map(q => ({...q}));
    refreshHud();
    if (fresh) say('Your team', `Six fighters at your side. Five opponents stand between you and the shrine to the east. Walk into someone to talk.`, [['Off we go', closeTalk]]);
  }
  // a chain of seven free tiles behind the hero, each next to the one before, preferring the road and the west
  function layoutTrail(p) {
    const used = new Set([p.x + ',' + p.y]), out = [];
    const free = (x, y) => !blocked(x, y) && !trainerAt(x, y) && grid[y][x] !== 'A' && !used.has(x + ',' + y);
    let cur = p;
    while (out.length < 7) {
      const opts = [[-1, 0], [0, -1], [0, 1], [1, 0]].map(([dx, dy]) => ({x: cur.x + dx, y: cur.y + dy, w: (dx < 0 ? 2 : 0) + (dx > 0 ? -2 : 0)}))
        .filter(q => free(q.x, q.y)).map(q => ({...q, w: q.w + (grid[q.y][q.x] === '=' ? 3 : 0)})).sort((a, b) => b.w - a.w);
      let next = opts[0];
      if (!next) {   // dead end: take the nearest free tile anywhere
        let best = null;
        for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (free(x, y)) { const d = Math.abs(x - p.x) + Math.abs(y - p.y); if (!best || d < best.d) best = {x, y, d}; }
        next = best || {...p};
      }
      used.add(next.x + ',' + next.y); out.push({x: next.x, y: next.y}); cur = next;
    }
    return out;
  }
  // when challenging someone, the party steps into a formation behind the hero, like the opponent's
  function formUp(leaving = false) {
    const [dx, dy] = DIRS[walker.dir], px = -dy, py = dx;
    const spots = [[1, 0], [1, -1], [1, 1], [2, 0], [2, -1], [2, 1]].map(([a, b]) => ({x: walker.pos.x - dx * a + px * b, y: walker.pos.y - dy * a + py * b}));
    walker.formation = {start: performance.now(), spots, leaving};
  }
  function refreshHud() {
    const box = $('party'); box.innerHTML = '';
    for (const m of save.party) {
      const s = document.createElement('span'); s.appendChild(iconCanvas(m.id, 24)); s.append(` Lv ${m.level}`); box.appendChild(s);
    }
    $('progress').textContent = save.done ? 'Journey complete' : `${save.beaten} of 5 battles won`;
  }
  function say(name, text, buttons) {
    busy = true; $('talk').hidden = false; $('talk-name').textContent = name; $('talk-text').textContent = text;
    const row = $('talk-row'); row.innerHTML = '';
    buttons.forEach(([label, fn], k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'rbtn' + (k ? ' alt' : ''); b.textContent = label; b.addEventListener('click', fn); row.appendChild(b); });
    row.querySelector('button')?.focus({preventScroll: true});
  }
  function closeTalk() { $('talk').hidden = true; busy = false; }

  const held = new Set();
  const KEYS = {ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right'};
  addEventListener('keydown', e => { if ($('s-map').hidden || !KEYS[e.key]) return; held.add(KEYS[e.key]); e.preventDefault(); });
  addEventListener('keyup', e => { if (KEYS[e.key]) held.delete(KEYS[e.key]); });
  for (const b of document.querySelectorAll('.dpad button')) {
    const d = b.dataset.dir;
    b.addEventListener('pointerdown', e => { e.preventDefault(); held.clear(); held.add(d); });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => held.delete(d));
  }
  const DIRS = {up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0]};

  function tryStep(dir) {
    const [dx, dy] = DIRS[dir], nx = walker.pos.x + dx, ny = walker.pos.y + dy;
    walker.dir = dir;
    const tr = trainerAt(nx, ny);
    if (tr) { held.clear(); return talkTo(tr); }
    if (grid[ny][nx] === 'A') { held.clear(); return reachAltar(); }
    if (blocked(nx, ny)) return;
    walker.prevTrail = walker.trail.map(q => ({...q}));
    walker.trail.unshift({...walker.pos}); walker.trail.length = 7; walker.formation = null;
    walker.from = {...walker.pos}; walker.pos = {x: nx, y: ny}; walker.t = 0; walker.step++;
    save.pos = {...walker.pos}; save.trail = walker.trail; store();
  }
  function talkTo({i, beaten}) {
    const o = A.OPPONENTS[i];
    if (beaten) return say(o.name, i === 4 ? 'The shrine is yours. Go on.' : 'Good battle. The road is open.', [['Thanks', closeTalk]]);
    if (i > save.beaten) return say(o.name, 'Not yet. Beat the others first.', [['OK', closeTalk]]);
    busy = true;
    say(o.name, 'Hey! You there!', []); formUp();
    callRally(i, () => say(o.name, `${o.line} (${o.format} on ${o.format}, level ${o.level})`,
      [['Battle!', () => { closeTalk(); rally = null; openLineup(i); }], ['Not now', () => { closeTalk(); dismissRally(); formUp(true); }]]));
  }
  function reachAltar() {
    if (save.beaten < 5) return say('The shrine', 'The altar is sealed. Five opponents still guard the road.', [['OK', closeTalk]]);
    save.done = true; store(); refreshHud();
    say('The shrine', 'The runes glow. Your team made it all the way: journey complete! Start a new journey to try another team.', [['New journey', restart], ['Stay a while', closeTalk]]);
  }
  function restart() { save = null; try { localStorage.removeItem(SAVE); } catch {} openPicker(); }
  $('restart').addEventListener('click', () => {
    if (busy) return;
    say('New journey', 'Start over with a new team? This journey and its levels will be lost.', [['Start over', restart], ['Keep going', closeTalk]]);
  });

  let lastTime = 0, waterFrame = 0;
  function mapLoop(now) {
    requestAnimationFrame(mapLoop);
    if ($('s-map').hidden || !walker) return;
    const dt = Math.min(50, now - lastTime); lastTime = now;
    waterFrame = Math.floor(now / 500) % 2;
    if (walker.t < 1) walker.t = Math.min(1, walker.t + dt / 150);
    if (walker.t >= 1 && !busy) { const d = ['up', 'down', 'left', 'right'].find(k => held.has(k)); if (d) tryStep(d); }
    drawMap();
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  function drawMap() {
    const t = walker.t, hx = lerp(walker.from.x, walker.pos.x, t), hy = lerp(walker.from.y, walker.pos.y, t);
    const cx = Math.max(0, Math.min(W - VW, hx - (VW - 1) / 2)), cy = Math.max(0, Math.min(H - VH, hy - (VH - 1) / 2));
    const P = T * S;
    mg.fillStyle = '#1c1424'; mg.fillRect(0, 0, mapCanvas.width, mapCanvas.height);
    for (let y = Math.floor(cy); y < Math.min(H, cy + VH + 1); y++) for (let x = Math.floor(cx); x < Math.min(W, cx + VW + 1); x++) {
      const k = grid[y][x], frame = k === '~' || k === 'B' ? waterFrame : k === 'A' ? waterFrame : 0;
      mg.drawImage(tile(k, frame), Math.round((x - cx) * P), Math.round((y - cy) * P), P, P);
    }
    for (const b of BUILDINGS) if (b.x < cx + VW + 1 && b.x + b.w > cx && b.y < cy + VH + 1 && b.y + b.h > cy)
      mg.drawImage(building(b), Math.round((b.x - cx) * P), Math.round((b.y - cy) * P), b.w * P, b.h * P);
    // people and fighters, back to front
    const things = [];
    const party = save.party;
    for (let k = party.length - 1; k >= 0; k--) {
      const a = walker.prevTrail[k], b = walker.trail[k];
      let x = lerp(a.x, b.x, t), y = lerp(a.y, b.y, t), facesLeft = b.x < a.x;
      const fm = walker.formation;
      if (fm) {
        let u = Math.max(0, Math.min(1, (performance.now() - fm.start - k * 60) / 400));
        if (fm.leaving) u = 1 - u;
        const e = 1 - (1 - u) * (1 - u), spot = fm.spots[k];
        x = lerp(b.x, spot.x, e); y = lerp(b.y, spot.y, e);
        facesLeft = walker.dir === 'left';
        if (fm.leaving && u === 0 && k === party.length - 1) walker.formation = null;
      }
      things.push({y, draw: () => { const img = fighterSprite(party[k].id, facesLeft); const bob = walker.t < 1 && (walker.step + k) % 2 ? -S : 0; mg.drawImage(img, Math.round((x - cx) * P), Math.round((y - cy) * P) + bob, P, P); }});
    }
    GATES.forEach((gq, i) => {
      const beaten = i < save.beaten, p = beaten ? {x: gq.x, y: gq.y - 1} : gq;
      things.push({y: p.y, draw: () => {
        const img = heroSprite(beaten ? 'down' : 'left', COATS[i][0], COATS[i][1]);
        mg.drawImage(img, Math.round((p.x - cx) * P + 2 * S), Math.round((p.y - cy) * P + 3 * S), 16 * S, 16 * S);
        if (!beaten && i === save.beaten) { mg.fillStyle = '#ffd34d'; mg.font = `bold ${8 * S}px monospace`; mg.textAlign = 'center'; mg.fillText('!', (p.x - cx + 0.5) * P, (p.y - cy) * P + 2 * S); }
      }});
    });
    if (rally) {
      const now = performance.now(), n = rally.members.length;
      rally.members.forEach((m, k) => {
        // arriving: run from off to the side to the spot; leaving: the same path backwards, last in first out
        const delay = rally.leaving ? (n - 1 - k) * GAP_MS : m.delay;
        let u = Math.max(0, Math.min(1, (now - rally.start - delay) / RUN_MS));
        if (rally.leaving) u = 1 - u;
        if (!rally.leaving && u <= 0) return;
        const e = 1 - (1 - u) * (1 - u), x = lerp(m.from.x, m.to.x, e), y = lerp(m.from.y, m.to.y, e);
        const running = u > 0 && u < 1, faceLeft = running ? (rally.leaving ? m.from.x < m.to.x : m.to.x < m.from.x) || m.to.x === m.from.x : true;
        things.push({y, draw: () => {
          const hop = running ? -Math.abs(Math.sin(u * Math.PI * 4)) * 4 * S : 0;
          mg.globalAlpha = rally.leaving ? Math.min(1, u * 3) : Math.min(1, u * 4);
          mg.drawImage(fighterSprite(m.id, faceLeft), Math.round((x - cx) * P), Math.round((y - cy) * P + hop), P, P);
          mg.globalAlpha = 1;
          if (running) { mg.fillStyle = 'rgba(255,255,255,.55)'; mg.fillRect(Math.round((x - cx) * P + P * 0.3), Math.round((y - cy + 0.95) * P), 3 * S, 2 * S); }
        }});
      });
    }
    things.push({y: hy + 0.01, draw: () => {
      const bob = walker.t < 1 && walker.step % 2 ? -S : 0;
      mg.drawImage(heroSprite(walker.dir), Math.round((hx - cx) * P + 2 * S), Math.round((hy - cy) * P + 3 * S) + bob, 16 * S, 16 * S);
    }});
    things.sort((a, b) => a.y - b.y).forEach(o => o.draw());
  }
  requestAnimationFrame(mapLoop);

  // ---- 3. choose who fights ----------------------------------------------------------------------------------
  let lineupFor = 0, lineup = [];
  function openLineup(i) {
    lineupFor = i; lineup = [];
    const o = A.OPPONENTS[i], n = 2 * o.format;
    show('s-lineup');
    $('lu-title').textContent = `${o.name} · ${o.format} on ${o.format}`;
    $('lu-text').textContent = `Pick ${n} fighters. The first ${o.format === 1 ? 'one starts' : o.format + ' start'} on the field; the rest wait in reserve. Their team, all level ${o.level}:`;
    const row = $('lu-enemy'); row.innerHTML = '';
    for (const id of o.team) { const d = document.createElement('div'); d.appendChild(iconCanvas(id, 60)); d.insertAdjacentHTML('beforeend', `${A.BY_ID[id].name}<br>${elChip(A.BY_ID[id].element)}`); row.appendChild(d); }
    $('wheel2').innerHTML = wheelHtml();
    const box = $('lu-pick'); box.innerHTML = '';
    save.party.forEach((m, k) => {
      const nextXp = m.level >= A.MAX_LEVEL ? 'max level' : `${m.xp} / ${A.xpToNext(m.level)} xp`;
      const card = fighterCard(A.BY_ID[m.id], `<small>Level ${m.level} · ${nextXp}</small>${statLine(m.id, m.level)}`);
      card.dataset.k = k;
      card.addEventListener('click', () => {
        const j = lineup.indexOf(k);
        if (j >= 0) lineup.splice(j, 1); else if (lineup.length < n) lineup.push(k);
        refreshLineup();
      });
      box.appendChild(card);
    });
    refreshLineup();
  }
  function refreshLineup() {
    const o = A.OPPONENTS[lineupFor], n = 2 * o.format;
    for (const card of $('lu-pick').children) {
      const j = lineup.indexOf(+card.dataset.k);
      card.classList.toggle('on', j >= 0);
      card.querySelector('.num').textContent = j < 0 ? '' : j < o.format ? `start ${j + 1}` : 'reserve';
    }
    $('lu-hint').textContent = `${lineup.length} of ${n} chosen`;
    $('lu-go').disabled = lineup.length !== n;
  }
  // counter-pick: favour fighters whose element beats the opponent's and isn't beaten by it, then level
  $('lu-suggest').addEventListener('click', () => {
    const o = A.OPPONENTS[lineupFor];
    const score = m => o.team.reduce((s, e) => s + Math.log2(A.multiplier(A.BY_ID[m.id].element, A.BY_ID[e].element)) - Math.log2(A.multiplier(A.BY_ID[e].element, A.BY_ID[m.id].element)), 0) + m.level * 1.5;
    lineup = save.party.map((m, k) => k).sort((a, b) => score(save.party[b]) - score(save.party[a])).slice(0, 2 * o.format);
    refreshLineup();
  });
  $('lu-back').addEventListener('click', () => openMap(false));
  $('lu-go').addEventListener('click', () => startBattle(lineupFor, lineup.slice()));

  // ---- 4. the battle ----------------------------------------------------------------------------------------
  const bc = $('battle'), bg = bc.getContext('2d');
  let battle = null, fought = [], orders = [], openKey = null, view = {}, floats = [], bursts = [], playing = false, scene = 0;
  const SCENES = [
    {sky: ['#bfe6ff', '#eef8ff'], hill: '#9ccf7a', ground: '#7cc86a', pad: '#5fae4e'},
    {sky: ['#ffd9a8', '#fff3dc'], hill: '#c4b46a', ground: '#a6c46a', pad: '#86a44e'},
    {sky: ['#a8d8ff', '#e8f6ff'], hill: '#3f8fd8', ground: '#8a5a32', pad: '#6b4426'},
    {sky: ['#c8c0e8', '#efeaff'], hill: '#8a7a6a', ground: '#b8a888', pad: '#a08a6e'},
    {sky: ['#3a2a5a', '#8a5a9a'], hill: '#5a4a7a', ground: '#cfc6b0', pad: '#a89e86'},
  ];

  function startBattle(i, picks) {
    const o = A.OPPONENTS[i];
    scene = i; fought = picks.map(k => save.party[k]);
    battle = new A.Battle({format: o.format, teams: [fought.map(m => ({id: m.id, level: m.level})), o.team.map(id => ({id, level: o.level}))]});
    view = {};
    for (const side of battle.sides) for (const f of side.fighters) view[f.key] = {hp: f.hp, alpha: 1, dx: 0, flash: 0, guard: false};
    floats = []; bursts = []; playing = false;
    show('s-battle'); $('result').hidden = true; $('plan').hidden = false;
    $('log').innerHTML = `<p>${o.name} wants to battle!</p>`;
    newRound();
  }
  function slotPositions(n, side) {
    const sets = {1: [[260, 360]], 2: [[230, 300], [330, 420]], 3: [[190, 270], [320, 350], [190, 440]]};
    return sets[n].map(([x, y]) => side === 0 ? [x, y] : [960 - x, y - 40]);
  }
  function placeOf(f) {
    const s = battle.sides[f.side], at = s.active.indexOf(s.fighters.indexOf(f));
    return at < 0 ? null : slotPositions(battle.format, f.side)[at];
  }

  function battleLoop() {
    requestAnimationFrame(battleLoop);
    if ($('s-battle').hidden || !battle) return;
    drawBattle();
  }
  function drawBattle() {
    const sc = SCENES[scene], g = bg;
    g.imageSmoothingEnabled = false;
    const sky = g.createLinearGradient(0, 0, 0, 260); sky.addColorStop(0, sc.sky[0]); sky.addColorStop(1, sc.sky[1]);
    g.fillStyle = sky; g.fillRect(0, 0, 960, 540);
    g.fillStyle = sc.hill; g.beginPath(); g.moveTo(0, 230);
    for (let x = 0; x <= 960; x += 60) g.lineTo(x, 200 + Math.sin(x / 110 + scene) * 26);
    g.lineTo(960, 270); g.lineTo(0, 270); g.fill();
    g.fillStyle = sc.ground; g.fillRect(0, 250, 960, 290);
    for (const side of [0, 1]) for (const [x, y] of slotPositions(battle.format, side)) { g.fillStyle = sc.pad; g.beginPath(); g.ellipse(x, y + 4, 70, 18, 0, 0, 7); g.fill(); }
    // fighters: on the field, and any that just left (fading)
    for (const side of [1, 0]) for (const f of battle.sides[side].fighters) {
      const v = view[f.key], pos = placeOf(f) || v.last;
      if (!pos || v.alpha <= 0.01) continue;
      if (placeOf(f)) v.last = pos;
      const [x, y] = pos, img = fighterSprite(f.id, side === 1), size = 120;
      g.globalAlpha = v.alpha;
      g.drawImage(img, Math.round(x - size / 2 + v.dx), Math.round(y - size + 6 + (1 - v.alpha) * 20), size, size);
      if (v.flash > 0) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = v.flash * 0.7; g.globalCompositeOperation = 'source-over'; v.flash = Math.max(0, v.flash - 0.08); if (Math.floor(v.flash * 10) % 2) { g.globalAlpha = 0.5; g.fillStyle = '#ffffff'; g.fillRect(x - size / 2 + v.dx, y - size + 6, size, size); } }
      g.globalAlpha = 1;
      if (v.guard) { g.strokeStyle = '#8cc8ff'; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y - 55, 72, 70, 0, 0, 7); g.stroke(); }
      // name plate
      if (placeOf(f)) {
        const pw = 150, px0 = x - pw / 2, py0 = y - size - 34;
        g.fillStyle = 'rgba(28,20,36,.82)'; g.fillRect(px0, py0, pw, 30);
        g.fillStyle = '#fbf6e6'; g.font = '600 13px monospace'; g.textAlign = 'left'; g.fillText(f.name, px0 + 6, py0 + 13);
        g.textAlign = 'right'; g.fillText('Lv' + f.level, px0 + pw - 6, py0 + 13);
        const frac = Math.max(0, v.hp / f.max);
        g.fillStyle = '#3a3040'; g.fillRect(px0 + 6, py0 + 19, pw - 12, 6);
        g.fillStyle = frac > 0.5 ? '#6fd06a' : frac > 0.2 ? '#f2c94a' : '#e8603b'; g.fillRect(px0 + 6, py0 + 19, (pw - 12) * frac, 6);
        if (openKey === f.key || pendingTarget(f)) { g.strokeStyle = '#ffd34d'; g.lineWidth = 3; g.strokeRect(px0 - 2, py0 - 2, pw + 4, 34); }
      }
      // ease the health bar towards the real value
      v.hp += (Math.max(0, f.hp) - v.hp) * 0.15;
    }
    for (const b of bursts) {
      b.t += 0.05; const r = 20 + b.t * 70;
      g.globalAlpha = Math.max(0, 1 - b.t); g.strokeStyle = b.colour; g.lineWidth = 8;
      g.beginPath(); g.arc(b.x, b.y, r, 0, 7); g.stroke();
      for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + b.t * 2; g.fillStyle = b.colour; g.fillRect(b.x + Math.cos(a) * r - 5, b.y + Math.sin(a) * r - 5, 10, 10); }
      g.globalAlpha = 1;
    }
    bursts = bursts.filter(b => b.t < 1);
    for (const fl of floats) {
      fl.t += 0.02;
      g.globalAlpha = Math.max(0, 1 - fl.t * 0.8); g.textAlign = 'center';
      g.font = `bold ${fl.big ? 34 : 24}px monospace`; g.lineWidth = 5; g.strokeStyle = '#1c1424'; g.strokeText(fl.text, fl.x, fl.y - fl.t * 50);
      g.fillStyle = fl.colour; g.fillText(fl.text, fl.x, fl.y - fl.t * 50);
      g.globalAlpha = 1;
    }
    floats = floats.filter(f => f.t < 1.2);
    g.fillStyle = 'rgba(28,20,36,.7)'; g.fillRect(0, 0, 130, 30); g.fillStyle = '#fbf6e6'; g.font = '600 14px monospace'; g.textAlign = 'left'; g.fillText('Round ' + (battle.round + (playing ? 0 : 1)), 10, 20);
  }
  requestAnimationFrame(battleLoop);

  // ---- planning a round ----
  let targetFor = null;   // {key, move} waiting for a target click
  const pendingTarget = f => targetFor && f.side === 1 && battle.isActive(f) && f.hp > 0;
  function newRound() {
    orders = battle.activeFighters(0).map(f => ({key: f.key, action: null}));
    openKey = orders[0]?.key || null; targetFor = null;
    renderOrders();
  }
  function describe(action) {
    if (!action) return 'Choose an action';
    if (action.type === 'guard') return 'Guard';
    if (action.type === 'swap') return `Swap for ${battle.find(action.with).name}`;
    const m = A.MOVES[action.move], t = action.target && battle.find(action.target);
    return m.name + (t ? ` → ${t.name}` : m.kind === 'sweep' ? ' → all foes' : '');
  }
  function speedSlots() {
    const all = [0, 1].flatMap(side => battle.activeFighters(side).map(f => ({side, spd: f.spd}))).sort((a, b) => b.spd - a.spd);
    return all.map((s, k) => ({...s, place: k + 1})).filter(s => s.side === 0);
  }
  const ordinal = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
  function renderOrders() {
    const box = $('orders'); box.innerHTML = '';
    const slots = speedSlots(), total = battle.activeFighters(0).length + battle.activeFighters(1).length;
    orders.forEach((o, k) => {
      const f = battle.find(o.key), row = document.createElement('div');
      row.className = 'order' + (openKey === o.key ? ' open' : '');
      row.appendChild(iconCanvas(f.id, 40));
      const mid = document.createElement('div');
      mid.innerHTML = `<div class="who">${f.name} <span class="slot">acts ${ordinal(slots[k]?.place ?? k + 1)} of ${total}</span></div><div class="what">${elChip(f.element)} HP ${Math.max(0, f.hp)}/${f.max} · ${describe(o.action)}</div>`;
      mid.style.cursor = 'pointer';
      mid.addEventListener('click', () => { openKey = openKey === o.key ? null : o.key; targetFor = null; renderOrders(); });
      row.appendChild(mid);
      const mv = document.createElement('div'); mv.className = 'move';
      if (orders.length > 1) {
        for (const [label, d] of [['▲', -1], ['▼', 1]]) {
          const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.setAttribute('aria-label', d < 0 ? 'Act earlier' : 'Act later');
          b.disabled = k + d < 0 || k + d >= orders.length;
          b.addEventListener('click', () => { const j = k + d; [orders[k], orders[j]] = [orders[j], orders[k]]; renderOrders(); });
          mv.appendChild(b);
        }
      }
      row.appendChild(mv);
      if (openKey === o.key && !playing) row.appendChild(choicesFor(f, o));
      box.appendChild(row);
    });
    $('slots').textContent = orders.length > 1
      ? 'Everyone acts by speed. Your turns go to your fighters from the top of this list down: use ▲▼ to choose who takes your fastest turn.'
      : 'Everyone acts by speed, fastest first.';
    $('fight').disabled = playing || orders.some(o => !o.action);
    $('auto').disabled = playing;
  }
  function multTag(mult) { return mult >= 2 ? ' <em>strong</em>' : mult <= 0.5 ? ' <em>weak</em>' : ''; }
  function choicesFor(f, o) {
    const box = document.createElement('div'); box.className = 'choices';
    const foes = battle.activeFighters(1), friends = battle.activeFighters(0);
    const set = action => { o.action = action; const next = orders.find(q => !q.action); openKey = next ? next.key : null; targetFor = null; renderOrders(); };
    for (const id of f.moves) {
      const m = A.MOVES[id];
      if (m.kind === 'hit' || m.kind === 'drain') {
        const sub = document.createElement('span'); sub.className = 'sub'; sub.textContent = m.name + (m.element ? ` (${A.ELEMENT_NAMES[m.element]})` : '') + (m.kind === 'drain' ? ', heals by half the damage' : ''); box.appendChild(sub);
        for (const t of foes) {
          const b = document.createElement('button'); b.type = 'button';
          const est = Math.round(battle.estimate(f, id, t));
          b.innerHTML = `→ ${t.name}${multTag(A.multiplier(m.element, t.element))}<i>about ${est} damage${est >= t.hp ? ', knocks out' : ''}</i>`;
          b.addEventListener('click', () => set({type: 'move', move: id, target: t.key}));
          box.appendChild(b);
        }
      } else if (m.kind === 'heal') {
        const sub = document.createElement('span'); sub.className = 'sub'; sub.textContent = `${m.name}: restores 35% health`; box.appendChild(sub);
        for (const t of friends) {
          const b = document.createElement('button'); b.type = 'button';
          b.innerHTML = `→ ${t.key === f.key ? 'itself' : t.name}<i>HP ${t.hp}/${t.max}</i>`;
          b.addEventListener('click', () => set({type: 'move', move: id, target: t.key}));
          box.appendChild(b);
        }
      } else {
        const b = document.createElement('button'); b.type = 'button';
        b.innerHTML = m.kind === 'sweep' ? `${m.name} (${A.ELEMENT_NAMES[m.element]})<i>hits every foe, weaker</i>` : `${m.name}<i>next hit does 60% more</i>`;
        b.addEventListener('click', () => set({type: 'move', move: id, target: null}));
        box.appendChild(b);
      }
    }
    const sub = document.createElement('span'); sub.className = 'sub'; sub.textContent = 'Other'; box.appendChild(sub);
    const gb = document.createElement('button'); gb.type = 'button'; gb.innerHTML = 'Guard<i>takes half damage this round</i>';
    gb.addEventListener('click', () => set({type: 'guard'})); box.appendChild(gb);
    for (const r of battle.bench(0)) {
      if (orders.some(q => q !== o && q.action && q.action.type === 'swap' && q.action.with === r.key)) continue;
      const b = document.createElement('button'); b.type = 'button';
      b.innerHTML = `Swap for ${r.name}${multTag(Math.max(...foes.map(e => A.multiplier(r.element, e.element))))}<i>${A.ELEMENT_NAMES[r.element]} · HP ${r.hp}/${r.max} · uses this turn</i>`;
      b.addEventListener('click', () => set({type: 'swap', with: r.key}));
      box.appendChild(b);
    }
    return box;
  }
  $('auto').addEventListener('click', () => {
    const mine = A.plan(battle, 0, 1);
    orders = mine.map(q => ({key: q.key, action: q.action}));
    openKey = null; renderOrders();
  });
  $('fight').addEventListener('click', playRound);

  // ---- playing a round ----
  function log(text) { const p = document.createElement('p'); p.innerHTML = text; $('log').prepend(p); while ($('log').children.length > 5) $('log').lastChild.remove(); }
  const nameOf = key => { const f = battle.find(key); return `${f.side ? 'Their' : 'Your'} ${f.name}`; };
  async function playRound() {
    playing = true; openKey = null; renderOrders();
    const before = {}, activeBefore = battle.sides.map(x => x.active.slice());
    for (const side of battle.sides) for (const f of side.fighters) before[f.key] = f.hp;
    // the engine resolves the whole round at once; we rewind health and the field, then replay its events
    const events = battle.playRound([orders.map(o => ({key: o.key, action: o.action})), A.plan(battle, 1, 1)]);
    const after = {}, activeAfter = battle.sides.map(x => x.active.slice());
    for (const side of battle.sides) for (const f of side.fighters) { after[f.key] = f.hp; f.hp = before[f.key]; }
    battle.sides.forEach((x, k) => { x.active = activeBefore[k].slice(); });
    for (const e of events) {
      if (e.type === 'guard') { view[e.actor].guard = true; log(`${nameOf(e.actor)} guards.`); await sleep(350); continue; }
      if (e.type === 'focus') { const f = battle.find(e.actor), p = placeOf(f); floats.push({text: 'Focus', x: p[0], y: p[1] - 140, colour: '#ffd34d', t: 0}); log(`${nameOf(e.actor)} focuses.`); await sleep(650); continue; }
      if (e.type === 'swap') {
        const f = battle.find(e.actor), into = battle.find(e.into), s = battle.sides[f.side];
        view[f.key].alpha = 1;
        for (let a = 1; a >= 0; a -= 0.1) { view[f.key].alpha = a; await sleep(25); }
        const at = s.active.indexOf(s.fighters.indexOf(f)); s.active[at] = s.fighters.indexOf(into);
        view[into.key].alpha = 0; for (let a = 0; a <= 1; a += 0.1) { view[into.key].alpha = a; await sleep(25); } view[into.key].alpha = 1; view[f.key].alpha = 1;
        log(`${nameOf(f.key)} swaps out for ${into.name}.`); await sleep(300); continue;
      }
      if (e.type === 'enter') {
        const f = battle.find(e.actor), gone = battle.find(e.replacing), s = battle.sides[f.side];
        const at = s.active.indexOf(s.fighters.indexOf(gone)); if (at >= 0) s.active[at] = s.fighters.indexOf(f);
        view[f.key].alpha = 0; for (let a = 0; a <= 1; a += 0.1) { view[f.key].alpha = a; await sleep(25); } view[f.key].alpha = 1;
        log(`${nameOf(f.key)} steps in.`); await sleep(300); continue;
      }
      const actor = battle.find(e.actor), m = A.MOVES[e.move], dir = actor.side === 0 ? 1 : -1;
      for (let k = 0; k <= 6; k++) { view[actor.key].dx = dir * 40 * Math.sin(k / 6 * Math.PI); await sleep(22); }
      if (e.type === 'heal') {
        const t = battle.find(e.target), p = placeOf(t);
        t.hp = Math.min(t.max, t.hp + e.amount);
        bursts.push({x: p[0], y: p[1] - 60, colour: '#8cf0a0', t: 0});
        floats.push({text: '+' + e.amount, x: p[0], y: p[1] - 70, colour: '#8cf0a0', t: 0});
        log(`${nameOf(actor.key)} uses ${m.name} on ${t.key === actor.key ? 'itself' : t.name}: +${e.amount} HP.`);
        await sleep(650); continue;
      }
      // a hit
      const t = battle.find(e.target), p = placeOf(t);
      t.hp = Math.max(0, t.hp - e.damage);
      if (e.drained) actor.hp = Math.min(actor.max, actor.hp + e.drained);
      bursts.push({x: p[0], y: p[1] - 60, colour: m.element ? SP.PALETTES[m.element].a === '#ffffff' ? '#bfe8fb' : SP.PALETTES[m.element].l : '#ffffff', t: 0});
      view[t.key].flash = 1;
      floats.push({text: String(e.damage), x: p[0], y: p[1] - 70, colour: '#ffffff', t: 0, big: e.mult >= 2});
      if (e.mult !== 1) floats.push({text: e.mult >= 2 ? 'Strong!' : 'Weak', x: p[0], y: p[1] - 105, colour: e.mult >= 2 ? '#ffd34d' : '#bfbfbf', t: 0});
      let line = `${nameOf(actor.key)} uses ${m.name} on ${t.name}: ${e.damage} damage`;
      if (e.mult >= 2) line += ', strong hit'; else if (e.mult <= 0.5) line += ', weak hit';
      if (e.guarded) line += ' (guarded)';
      if (e.drained) line += `, drains ${e.drained}`;
      log(line + '.');
      await sleep(600);
      if (e.ko) { for (let a = 1; a >= 0; a -= 0.1) { view[t.key].alpha = a; await sleep(30); } log(`${nameOf(t.key)} is knocked out!`); await sleep(250); }
      if (e.target && events.indexOf(e) === events.length - 1) await sleep(100);
    }
    // settle on the engine's final state
    for (const side of battle.sides) for (const f of side.fighters) { f.hp = after[f.key]; view[f.key].guard = false; if (f.hp > 0) view[f.key].alpha = 1; }
    battle.sides.forEach((s, k) => { s.active = activeAfter[k]; });
    playing = false;
    if (battle.winner != null) return finish(battle.winner === 0);
    newRound();
  }

  // ---- after a battle: experience and levels ----
  function finish(won) {
    const o = A.OPPONENTS[scene];
    $('plan').hidden = true;
    const rows = save.party.map(m => {
      const took = fought.includes(m), xp = m.level >= A.MAX_LEVEL ? 0 : A.battleXp(won, o.level, took), from = m.level;
      const gained = A.addXp(m, xp);
      return {m, took, xp, from, gained};
    });
    if (won) save.beaten = Math.max(save.beaten, scene + 1);
    store();
    const r = $('result'); r.hidden = false;
    r.innerHTML = `<h2 class="sc">${won ? 'Victory!' : 'Beaten…'}</h2><p class="note2">${won
      ? (scene === 4 ? 'The Keeper steps aside. Walk on to the altar at the shrine.' : `${o.name} steps aside. The road east is open.`)
      : 'Your team rests and is healed. They keep what they learned; talk to the opponent again when you are ready.'}</p>`;
    for (const x of rows) {
      const d = document.createElement('div'); d.className = 'xp';
      d.appendChild(iconCanvas(x.m.id, 44));
      const frac = x.m.level >= A.MAX_LEVEL ? 1 : x.m.xp / A.xpToNext(x.m.level);
      d.insertAdjacentHTML('beforeend', `<div><b>${A.BY_ID[x.m.id].name}</b> · Lv ${x.m.level}${x.gained ? ` <em>level up! ${x.from} → ${x.m.level}</em>` : ''}${x.m.level >= A.MAX_LEVEL && !x.gained ? ' (max)' : ''}<br>${x.xp ? `+${x.xp} xp${x.took ? '' : ' (watched)'}` : 'no xp'}<div class="bar"><i style="width:${Math.round(frac * 100)}%"></i></div></div>`);
      r.appendChild(d);
    }
    const b = document.createElement('button'); b.type = 'button'; b.className = 'rbtn'; b.textContent = 'Back to the road';
    b.addEventListener('click', () => { battle = null; openMap(false); });
    const row = document.createElement('div'); row.className = 'bactions'; row.appendChild(b); r.appendChild(row);
    log(won ? `You beat ${o.name}!` : `${o.name} wins this time.`);
  }

  // ---- start ----
  load();
  if (save) openMap(false); else openPicker();
})();
