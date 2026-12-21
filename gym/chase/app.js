'use strict';

(() => {
  const {W, H, ACTIONS, DIRS} = Chase;
  const $ = id => document.getElementById(id);
  const stage = $('stage'), canvas = $('board'), ctx = canvas.getContext('2d'), overlay = $('overlay');
  const display = GymDisplay.mount(canvas, 'chase', () => draw(1));
  const TABLE_OPTIONS = {learningRate: 0.05, discount: 0.8, explorationDecay: 0.995, minExploration: 0.02};
  const NET_OPTIONS = {hidden: [64, 64], gamma: 0.97, lr: 3e-4, epsSteps: 50000, epsEnd: 0.02, capacity: 100000, syncEvery: 2000};
  const WISP_COLORS = ['#e0643c', '#c25ab8', '#2f9cc9'];
  const fmt = n => Math.round(n).toLocaleString('en-GB');
  const pct = v => Math.round(v * 100) + '%';
  const argmax = q => { let b = 0; for (let i = 1; i < q.length; i++) if (q[i] > q[b]) b = i; return b; };

  // ---- Theme ------------------------------------------------------------------------------
  const colors = {};
  function readColors() {
    const css = getComputedStyle(document.documentElement);
    for (const name of ['paper', 'ink', 'teal', 'accent', 'line', 'grid', 'tint', 'body'])
      colors[name] = css.getPropertyValue('--' + name).trim();
    $('mode-toggle').textContent = document.documentElement.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode';
  }
  $('mode-toggle').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('portfolio-theme', next); } catch {}
    readColors(); draw(1); drawChart(); drawExperiment(); drawExperiment2(); drawExperiment3(); drawExperiment4();
  });
  function fit(c) {
    const dpr = Math.min(devicePixelRatio || 1, 2), box = c.getBoundingClientRect();
    const w = Math.round(box.width * dpr), h = Math.round(box.height * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return dpr;
  }

  // ---- State ---------------------------------------------------------------------------------
  // kind: 'trained' or 'net' (neural networks), 'near' or 'simple' (lookup tables)
  let mode = 'agent', kind = 'guided', speed = 30;
  let network = null, windowNet = null, bothNet = null, modesNet = null, huntNet = null, experiment2 = null, experiment3 = null, experiment4 = null;   // pre-trained route and window networks, routes-vs-window results
  let advancedModels=null, advancedAgent=null, selectedLevel=0, agentLevel=1, playLevel=1, campaignScore=0, campaignClears=0;
  const advancedKind = () => ['guided','dagger','clone'].includes(kind);
  const isNet = () => ['guided','dagger','clone','trained', 'net', 'window', 'both', 'modes', 'hunt'].includes(kind);
  const preTrained = () => ['guided','dagger','clone','trained', 'window', 'both', 'modes', 'hunt'].includes(kind);
  const seesWindow = () => kind === 'window' || kind === 'both';
  // the network to play with, or null while a pre-trained one is still loading
  const loadedNet = () => advancedKind() ? (advancedModels ? {net: kind==='clone'?advancedModels.bcNet:advancedModels.daggerNet} : null) : (preTrained() ? {window: windowNet, both: bothNet, trained: network, modes: modesNet, hunt: huntNet}[kind] : agent);
  const WIN = Chase.WIN, HALF = (WIN - 1) / 2, CELLS = WIN * WIN;
  let env = new Chase.ChaseEnv({view: 'near'});
  let agent = {episodes: 0};
  let attempts = [];                         // {eaten, cleared} for each attempt the agent played
  let prev = snapshot(env);
  function snapshot(e) { return {hx: e.hero.x, hy: e.hero.y, w: e.wisps.map(g => ({x: g.x, y: g.y}))}; }

  // ---- Drawing ----------------------------------------------------------------------------------
  // The maze itself is drawn once into a cache: walls as blocks with an outline where they meet the floor.
  let mazeCache = null;
  function mazeImage(w, h, pal, retro) {
    const key = [env.level.id, w, h, pal.teal, pal.grid, pal.paper, retro].join();
    if (mazeCache && mazeCache.key === key) return mazeCache.img;
    const img = document.createElement('canvas'); img.width = w; img.height = h;
    const q = img.getContext('2d'), cx = w / W, cy = h / H, lw = Math.max(1, Math.round(Math.min(cx, cy) * .12));
    q.fillStyle = pal.paper; q.fillRect(0, 0, w, h);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!env.wall(x, y)) continue;
      const x0 = Math.round(x * cx), y0 = Math.round(y * cy), x1 = Math.round((x + 1) * cx), y1 = Math.round((y + 1) * cy);
      q.fillStyle = pal.grid; q.fillRect(x0, y0, x1 - x0, y1 - y0);
      q.fillStyle = pal.teal;
      if (y > 0 && !env.wall(x, y - 1)) q.fillRect(x0, y0, x1 - x0, lw);
      if (y < H - 1 && !env.wall(x, y + 1)) q.fillRect(x0, y1 - lw, x1 - x0, lw);
      if (x > 0 && !env.wall(x - 1, y)) q.fillRect(x0, y0, lw, y1 - y0);
      if (x < W - 1 && !env.wall(x + 1, y)) q.fillRect(x1 - lw, y0, lw, y1 - y0);
    }
    mazeCache = {key, img};
    return img;
  }
  // ---- What the agent sees, drawn on the maze -----------------------------------------------------
  // Network: for each direction, the routes it measures to the nearest seed and the nearest wisp.
  // Tables: the cells close enough for it to notice a wisp (seeing table only), the four cells next to
  // the hero (wall, wisp or clear), and an arrow towards the nearest seed.
  function path(cells, cx, cy) {
    ctx.beginPath();
    cells.forEach((c, i) => {
      const p = cells[i - 1], x = (c.x + .5) * cx, y = (c.y + .5) * cy;
      if (i && Math.abs(c.x - p.x) > 1) ctx.moveTo(x, y); else ctx[i ? 'lineTo' : 'moveTo'](x, y);   // the tunnel
    });
    ctx.stroke();
  }
  // Taken at the moment the agent decides, so the maze, the panel and its move all match.
  let seen = null;
  function captureSees() {
    const v = {hero: {x: env.hero.x, y: env.hero.y}, routes: [], boxes: [], zone: null, arrow: -1, window: null};
    if (seesWindow()) {
      // its window, and where the wisps were a move ago (the motion layer)
      const f = env.features(new Float32Array(env.F)), was = [];
      const prevAt = env.F - CELLS;                 // GymMotion puts the wisps' previous layer last
      for (let k = 0; k < CELLS; k++) if (f[prevAt + k]) was.push({x: v.hero.x + (k % WIN) - HALF, y: v.hero.y + Math.floor(k / WIN) - HALF});
      v.window = {was};
      if (kind === 'window') v.arrow = env.seedDirection();
    }
    if (kind !== 'window' && isNet()) {
      const around = env.around();
      for (let d = 0; d < 4; d++) {
        if (!around[d]) continue;
        const seed = env.route(d, 'seed'), danger = env.route(d, 'danger'), pale = env.route(d, 'pale');
        if (seed) v.routes.push({cells: seed, kind: 'seed'});
        if (danger && danger.length <= 16) v.routes.push({cells: danger, kind: 'danger'});
        if (pale && pale.length <= 16) v.routes.push({cells: pale, kind: 'pale'});
      }
    } else if (!isNet()) {
      const [cells, seed] = env.observe().split('|');
      if (kind === 'near') v.zone = env.within(Chase.NEAR);
      DIRS.forEach(([dx, dy], d) => {
        let x = env.hero.x + dx; const y = env.hero.y + dy;
        if (x < 0) x = W - 1; else if (x >= W) x = 0;
        v.boxes.push({x, y, c: cells[d]});
      });
      v.arrow = 'UDLR'.indexOf(seed);
    }
    seen = v;
  }
  function drawSees(pal, cx, cy, r, retro) {
    if (!seen) captureSees();
    const v = seen, lw = Math.max(1, r * (retro ? .12 : .09));
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const rt of v.routes) {
      ctx.lineWidth = lw;
      ctx.setLineDash(rt.kind === 'seed' ? [] : [lw * 2.5, lw * 2]);
      ctx.strokeStyle = rt.kind === 'seed' ? pal.teal : rt.kind === 'danger' ? pal.accent : '#7f93b8';
      ctx.globalAlpha = rt.kind === 'seed' ? .55 : .7;
      path(rt.cells, cx, cy);
    }
    ctx.setLineDash([]);
    if (v.window) {
      const x0 = (v.hero.x - HALF) * cx, y0 = (v.hero.y - HALF) * cy;
      ctx.fillStyle = pal.teal; ctx.globalAlpha = .12; ctx.fillRect(x0, y0, WIN * cx, WIN * cy);
      ctx.strokeStyle = pal.teal; ctx.globalAlpha = .8; ctx.lineWidth = lw; ctx.strokeRect(x0, y0, WIN * cx, WIN * cy);
      ctx.strokeStyle = pal.accent; ctx.globalAlpha = .8; ctx.setLineDash([lw * 1.5, lw * 1.5]);
      for (const c of v.window.was) { ctx.beginPath(); ctx.arc((c.x + .5) * cx, (c.y + .5) * cy, r * .42, 0, 7); ctx.stroke(); }
      ctx.setLineDash([]);
    }
    if (v.zone) { ctx.fillStyle = pal.teal; ctx.globalAlpha = .1; for (const c of v.zone) ctx.fillRect(c.x * cx, c.y * cy, cx, cy); }
    for (const b of v.boxes) {
      ctx.globalAlpha = .9; ctx.lineWidth = lw * 1.4;
      ctx.strokeStyle = b.c === 'X' ? pal.ink : b.c === 'D' ? pal.accent : b.c === 'P' ? '#7f93b8' : pal.teal;
      ctx.strokeRect(b.x * cx + lw, b.y * cy + lw, cx - 2 * lw, cy - 2 * lw);
    }
    if (v.arrow >= 0) {
      const [dx, dy] = DIRS[v.arrow], hx = (v.hero.x + .5) * cx, hy = (v.hero.y + .5) * cy, len = r * 1.6;
      const tx = hx + dx * len, ty = hy + dy * len, hd = r * .32;
      ctx.strokeStyle = pal.teal; ctx.globalAlpha = .85; ctx.lineWidth = lw * 1.4;
      ctx.beginPath(); ctx.moveTo(hx + dx * r * .5, hy + dy * r * .5); ctx.lineTo(tx, ty);
      ctx.moveTo(tx - dx * hd - dy * hd, ty - dy * hd - dx * hd); ctx.lineTo(tx, ty); ctx.lineTo(tx - dx * hd + dy * hd, ty - dy * hd + dx * hd);
      ctx.stroke();
    }
    ctx.restore();
  }
  // The same thing as a small picture for the panel: the hero in the middle and the four cells around it.
  //   dark: wall · orange: a wisp is closest that way (within 5 steps) · yellow: the nearest seed is that way
  function compass() {
    const around = env.around(), seed = env.seedDirection(around), grid = [0, 0, 0, 0, 2, 0, 0, 0, 0];
    const at = [1, 7, 3, 5];
    let close = -1;
    around.forEach((a, d) => { if (a && a.danger >= 0 && a.danger < Chase.NEAR && (close < 0 || a.danger < around[close].danger)) close = d; });
    around.forEach((a, d) => {
      const blind = kind === 'simple';
      grid[at[d]] = !a ? 1 : !blind && d === close ? 3 : d === seed ? 4 : 0;
    });
    return {grid, size: 3, label: 'The four cells around the hero'};
  }
  function draw(t) {
    const retro = display.fit(W * 8);
    if (!retro) fit(canvas);
    const pal = display.palette(colors);
    const cw = canvas.width, ch = canvas.height, cx = cw / W, cy = ch / H, r = Math.min(cx, cy);
    ctx.imageSmoothingEnabled = !retro;
    ctx.drawImage(mazeImage(cw, ch, pal, retro), 0, 0);
    // seeds and lanterns
    const glow = .75 + .25 * Math.sin(performance.now() / 180);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const f = env.food[y * W + x];
      if (!f) continue;
      ctx.fillStyle = f === 1 ? pal.ink : pal.accent;
      const s = f === 1 ? Math.max(retro ? 2 : 2, r * .16) : r * .44 * (f === 2 ? glow : 1);
      if (retro) ctx.fillRect(Math.round((x + .5) * cx - s / 2), Math.round((y + .5) * cy - s / 2), Math.round(s), Math.round(s));
      else { ctx.beginPath(); ctx.arc((x + .5) * cx, (y + .5) * cy, s / 2, 0, 7); ctx.fill(); }
    }
    if (mode === 'agent' && loadedNet()) drawSees(pal, cx, cy, r, retro);
    const now = snapshot(env);
    const mix = (a, b) => (Math.abs(b - a) > 1.5 ? b : a + (b - a) * t);   // no sliding across the tunnel
    // wisps: a rounded body with a wavy hem and two eyes
    now.w.forEach((g, i) => {
      const p = prev.w[i] || g, w = env.wisps[i];
      const x = (mix(p.x, g.x) + .5) * cx, y = (mix(p.y, g.y) + .5) * cy, s = r * .42;
      const blink = w.pale && env.pale < 8 && Math.floor(performance.now() / 160) % 2;
      ctx.fillStyle = w.pale ? (blink ? pal.paper : '#9fb0cc') : WISP_COLORS[i];
      ctx.globalAlpha = w.home ? .55 : 1;
      ctx.beginPath();
      ctx.arc(x, y - s * .15, s, Math.PI, 0);
      const wave = Math.floor(performance.now() / 140 + i) % 2 ? .18 : -.18;
      ctx.lineTo(x + s, y + s * .85);
      for (let k = 3; k >= 0; k--) ctx.lineTo(x - s + (k / 3) * 2 * s - s * .33, y + s * (k % 2 ? .55 + wave : .85));
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = pal.paper;
      const [dx, dy] = w.pale ? [0, 0] : DIRS[w.dir] || [0, 0];
      for (const ex of [-.38, .38]) {
        ctx.beginPath(); ctx.arc(x + ex * s, y - s * .2, s * .26, 0, 7); ctx.fill();
      }
      ctx.fillStyle = pal.ink;
      for (const ex of [-.38, .38]) ctx.fillRect(x + ex * s + dx * s * .12 - s * .1, y - s * .2 + dy * s * .12 - s * .1, s * .2, s * .2);
      ctx.globalAlpha = 1;
    });
    // the hero: a round lantern-bearer with eyes looking where it is going
    const hx = (mix(prev.hx, now.hx) + .5) * cx, hy = (mix(prev.hy, now.hy) + .5) * cy, hs = r * .44;
    ctx.fillStyle = pal.teal; ctx.beginPath(); ctx.arc(hx, hy, hs, 0, 7); ctx.fill();
    ctx.fillStyle = pal.paper; ctx.beginPath(); ctx.arc(hx, hy, hs * .62, 0, 7); ctx.fill();
    const [dx, dy] = DIRS[env.hero.dir];
    ctx.fillStyle = pal.ink;
    for (const side of [-1, 1]) {
      const ox = dx ? dx * hs * .22 : side * hs * .26, oy = dy ? dy * hs * .22 : side * hs * .26;
      ctx.beginPath(); ctx.arc(hx + ox + (dy ? 0 : 0), hy + oy, Math.max(1, hs * .16), 0, 7); ctx.fill();
    }
  }

  // ---- Inside the agent ----------------------------------------------------------------------------
  const panel = new Viz.Panel($('inside'), {brain: 'table'});
  const netPanel = new Viz.Panel($('inside-net'), {brain: 'net', memory: true});
  const notes = {
    guided: 'High-performance hybrid: a deep DAgger policy combined with route safety and a five-move beam search near enemies. The network scores all four moves; the search can override unsafe choices. This is not a neural-only RL policy.',
    dagger: 'Neural-only DAgger (dataset aggregation). A 54-input deep network learns expert decisions, then learns corrections in states visited by its own policy. Only illegal moves are masked during inference.',
    clone: 'Neural-only behaviour cloning: learns the route-safety teacher’s decisions on all five layouts. This is supervised imitation learning, not reinforcement learning.',

    hunt: 'A neural network trained under the new rule, where each pale wisp eaten before the lantern wears off is worth double the last. It sees the 22 route numbers plus its last move; the panel shows whether the wisps are pale. On the maze, solid teal lines are its routes to the nearest seed, dashed orange lines to the nearest dangerous wisp and dashed blue-grey lines to the nearest pale one.',
    modes: 'A neural network with one behaviour for each mood, switched by the pale timer: one for while the wisps are pale and can be eaten (hunter), one for the rest of the time (prey). It sees the 22 route numbers plus its last move. The panel shows which mode is choosing. On the maze, solid teal lines are its routes to the nearest seed in each direction and dashed lines its routes to the nearest wisp.',
    both: 'A neural network trained offline that sees both: the 9 × 9 window with where the wisps were a move ago, and the 22 route numbers that say how far the nearest seed, lantern, wisp and pale wisp are along the corridors in each direction: 514 numbers. Its saved version was picked on mazes cleared as well as share eaten. On the maze you see both: its window, the dashed rings, and the routes it measures.',
    window: 'A neural network trained offline that sees a 9 × 9 window of the maze around the hero, like Snake and Maze runner: walls, seeds, lanterns, wisps and pale wisps, plus where each wisp was a move ago so it can tell which way they are heading, and which way the nearest seed is: 492 numbers. On the maze, the shaded square is its window, the dashed rings mark where the wisps were a move ago, and the arrow points to the nearest seed.',
    trained: 'A neural network trained offline with the code on this page, then loaded here. For each direction it sees how close the nearest seed, lantern, wisp and pale wisp are, plus the move it just made, which roughly halves how often it dithers back and forth: 26 numbers. On the maze, solid teal lines are the routes it measures to the nearest seed in each direction, and dashed orange lines the routes to the nearest wisp.',
    net: 'A fresh neural network learning in your browser. It usually needs around a thousand attempts before it eats most of the maze: a few minutes on Very fast. On the maze, solid teal lines are the routes it measures to the nearest seed in each direction, and dashed orange lines the routes to the nearest wisp.',
    near: 'A lookup table that sees, for each direction, a wall, a wisp within 5 steps, a pale wisp within 5 steps or nothing, plus which way the nearest seed is. On the maze, the shaded area is how far it can notice a wisp, the boxes are the four cells it sees (orange: a wisp is near that way), and the arrow points to the nearest seed.',
    simple: 'A lookup table that sees only the walls around it and which way the nearest seed is. It cannot see the wisps at all. On the maze, the boxes are the four cells it sees and the arrow points to the nearest seed.',
  };
  const ARROWS = {U: '↑', D: '↓', L: '←', R: '→', '?': '–'};
  function tableSees(e) {
    const [cells, seed] = e.observe().split('|');
    const word = {X: 'wall', D: 'wisp near', P: 'pale wisp', '-': 'clear'};
    return [compass()].concat(['Up', 'Down', 'Left', 'Right'].map((n, d) => ({label: n, value: word[cells[d]], on: cells[d] === 'D' || cells[d] === 'P'})))
      .concat([{label: 'Nearest seed', value: ARROWS[seed]}]);
  }
  function windowSees(e) {
    const f = e.features(new Float32Array(e.F)), grid = [], a = e.around();
    let wisps = 0, pale = 0, moved = 0;
    for (let k = 0; k < CELLS; k++) {
      const wall = f[k], seed = f[CELLS + k] || f[2 * CELLS + k], wisp = f[3 * CELLS + k], pw = f[4 * CELLS + k];
      wisps += wisp; pale += pw; if (f[e.F - CELLS + k] && !wisp) moved++;
      grid.push(k === (CELLS - 1) / 2 ? 2 : wisp ? 3 : wall ? 1 : seed || pw ? 4 : 0);
    }
    return [{grid, size: WIN, label: '9 × 9 window around the hero'}, {label: 'Wisps in view', value: wisps, on: wisps > 0},
      {label: 'Pale wisps', value: pale}, {label: 'Wisps that moved', value: moved}, {label: 'Nearest seed', value: '↑↓←→'[e.seedDirection()] || '–'}]
      .concat(kind === 'both' ? ['↑', '↓', '←', '→'].map((n, d) => ({label: n, value: a[d] ? `seed ${a[d].seed < 0 ? '–' : a[d].seed} · wisp ${a[d].danger < 0 ? '–' : a[d].danger}` : 'wall'})) : []);
  }
  function modeSees(e) {
    const hunter = e.pale > 0;
    return [{label: 'Mode', value: hunter ? 'hunter (wisps pale)' : 'prey', on: hunter}].concat(netSees(e));
  }
  function netSees(e) {
    const a = e.around(), say = v => (v < 0 ? '–' : v);
    return [compass()].concat(['↑', '↓', '←', '→'].map((n, d) => ({label: n, value: a[d] ? `seed ${say(a[d].seed)} · wisp ${say(a[d].danger)}` : 'wall'})))
      .concat([{label: 'Pale for', value: e.pale}]);
  }
  function curveOf(list) {
    const c = [];
    for (let i = 0; i + 50 <= list.length; i += 50) c.push(list.slice(i, i + 50).reduce((s, p) => s + p.eaten, 0) / 50);
    return c;
  }
  function refreshPanel() {
    $('inside').hidden = isNet(); $('inside-net').hidden = !isNet();
    const curve = curveOf(attempts);
    const eating = curve.length ? ` · eating ${pct(curve[curve.length - 1])}` : '';
    if (advancedKind()) {
      const m=advancedModels, stats=m?.[kind==='clone'?'bcTraining':'daggerTraining'];
      const row=m?.evaluation?.[kind==='clone'?'bc':kind]?.find(x=>x.level===env.level.id);
      netPanel.setStatus({live:false,text:kind==='guided'?'Neural + safety search':'Pre-trained imitation policy',train:stats?fmt(stats.samples)+' labelled states · '+(row?row.cleared+'/'+row.episodes+' held-out clears here':'trained'):'Loading…',curve:[]});
      netPanel.setBrainLabel('54 → 64 → 64 → 32 → 4');
    } else if (kind === 'modes' || kind === 'hunt') {
      const n = loadedNet();
      netPanel.setStatus({live: false, text: 'Pre-trained offline',
        train: n ? `${fmt(n.moves)} moves · ${fmt(n.episodes)} attempts · test: ${pct(n.evaluation.eaten)} eaten, ${pct(n.evaluation.cleared)} cleared` : 'loading…',
        curve: n ? n.curve.map(p => p.avg) : []});
      netPanel.setBrainLabel(!n ? '' : n.net.experts ? 'two experts, 26 → 64 → 64 → 4 each' : n.net.gate ? '26 → 64 → 64 → 4 prey + 4 hunter' : '26 → 64 → 64 → 4');
    } else if (seesWindow()) {
      const n = loadedNet();
      netPanel.setStatus({live: false, text: 'Pre-trained offline',
        train: n ? `${fmt(n.moves)} moves · ${fmt(n.episodes)} attempts · test: ${pct(n.evaluation.eaten)} eaten, ${pct(n.evaluation.cleared)} cleared` : 'loading…',
        curve: n ? n.curve.map(p => p.avg) : []});
      netPanel.setBrainLabel(`${Chase.WINDOW_FEATURES + CELLS + (kind === 'both' ? Chase.FEATURES : 0)} → 128 → 64 → 4`);
    } else if (kind === 'trained') {
      netPanel.setStatus({live: false, text: 'Pre-trained offline',
        train: network ? `${fmt(network.moves)} moves · ${fmt(network.episodes)} attempts · test: ${pct(network.evaluation.eaten)} eaten, ${pct(network.evaluation.cleared)} cleared` : 'loading…',
        curve: network ? network.curve.map(p => p.avg) : []});
      netPanel.setBrainLabel('26 → 64 → 64 → 4');
    } else if (kind === 'net') {
      netPanel.setStatus({live: true, text: 'Learning live', train: `${fmt(agent.steps)} moves · ${fmt(attempts.length)} attempts${eating}`, curve});
      netPanel.setBrainLabel('22 → 64 → 64 → 4 · fresh weights');
    } else {
      panel.setStatus({live: true, text: 'Learning live', train: `${fmt(agent.episodes)} attempts${eating}`, curve});
      panel.setBrainLabel(`${fmt(agent.q.size)} situations × 4 moves`);
    }
    $('kind-note').textContent = notes[kind];
    $('train').hidden = isNet(); $('reset').hidden = false; $('reset').textContent=preTrained()?'Restart run':'Start from scratch';
  }

  // ---- Watching the agent learn ---------------------------------------------------------------------
  function finishAttempt() {
    attempts.push({eaten: env.progress(), cleared: env.result === 'cleared'});
    if (attempts.length > 20000) attempts.splice(0, attempts.length - 20000);
    if(selectedLevel===0){
      if(env.result==='cleared'){if(agentLevel===5){campaignClears++;agentLevel=1;}else agentLevel++;}
      else agentLevel=1;
      env=watchEnv();
    } else env.reset();
    if(advancedAgent)advancedAgent.reset();
    prev=snapshot(env); seen=null; updateLevelInfo();
    updateAgentStats(); drawChart(); refreshPanel();
  }
  function netTick(render) {
    prev = snapshot(env);
    const net = loadedNet().net;
    if(advancedKind()&&!advancedAgent)advancedAgent=ChaseAdvanced.create(net,kind==='guided'?'guided':'neural');
    const decision=advancedKind()?advancedAgent.act(env):null;
    const s=decision?decision.features:env.features(new Float32Array(env.F));
    const greedy=argmax(net.forward(s));
    const a=decision?decision.action:preTrained()?greedy:agent.choose(s);
    if (render) {
      captureSees(); netPanel.setSees(seesWindow() ? windowSees(env) : kind === 'modes' || kind === 'hunt' ? modeSees(env) : netSees(env));
      if (net.moves && net.gate && !net.experts) {   // two heads: show both heads' outputs, the chosen one in its mode's half
        const m = GymModes.modeOf(net.gate, s);
        netPanel.setNet(net, s, m * 4 + a, ACTIONS.map(x => x + ' · prey').concat(ACTIONS.map(x => x + ' · hunter')));
      } else netPanel.setNet(net, s, a, ACTIONS);
      netPanel.seesText = advancedKind() ? '54 route / safety features' : kind === 'both' ? 'window + routes' : kind === 'window' ? '9 × 9 window' : kind === 'modes' ? (env.pale > 0 ? 'hunter mode' : 'prey mode') : kind === 'trained' || kind === 'hunt' ? '26 numbers' : '22 numbers'; netPanel.brainText = kind==='guided'?'network + search':'neural network';
    }
    const out = env.step(a);
    if (kind === 'net') {
      agent.remember(s, a, out.reward, env.features(new Float32Array(env.F)), out.done);
      if (agent.steps % 400 === 0) netPanel.netChanged();
      netPanel.setMemory({size: agent.size, capacity: agent.capacity, sinceSync: agent.steps % agent.syncEvery, syncEvery: agent.syncEvery, learning: agent.size >= agent.warmup});
    }
    if (render) {
      netPanel.gameText = `${env.left} seeds left`;
      netPanel.step({move: ACTIONS[a], reward: out.reward, exploration: kind === 'net' ? agent.exploration : 0, explored: !advancedKind() && a !== greedy});
    }
    if (out.done) finishAttempt(); else if(render) updateLevelInfo();
  }
  function agentTick(render) {
    if (isNet()) { if (loadedNet()) netTick(render); return; }
    prev = snapshot(env);
    const state = env.observe();
    if (render) { captureSees(); panel.setSees(tableSees(env)); }
    const row = agent.q.get(state);
    const a = agent.choose(state);
    const explored = !!row && row[a] < Math.max(...row);
    const out = env.step(ACTIONS[a]);
    agent.learn(state, a, out.reward, env.observe(), out.done);
    if (render) {
      panel.setTable(Viz.rowsFromMap(agent.q), ACTIONS, state, a);
      panel.gameText = `${env.left} seeds left`;
      panel.seesText = kind === 'simple' ? 'walls and seeds' : 'walls, wisps, seeds';
      panel.brainText = `${fmt(agent.q.size)} situations`;
      panel.step({move: ACTIONS[a], reward: out.reward, exploration: agent.exploration, explored});
    }
    if (out.done) { agent.endEpisode(); finishAttempt(); } else if(render) updateLevelInfo();
  }
  function updateAgentStats() {
    $('a-games').textContent = fmt(attempts.length);
    const recent = attempts.slice(-100);
    $('a-eaten').textContent = recent.length ? pct(recent.reduce((s, p) => s + p.eaten, 0) / recent.length) : '–';
    $('a-cleared').textContent = recent.length ? pct(recent.filter(p => p.cleared).length / recent.length) : '–';
  }
  function updateLevelInfo(){
    const l=env.level;
    $('level-info').textContent='Level '+l.id+' / 5 · '+l.name+' · '+l.style;
    $('campaign-info').textContent=(selectedLevel===0?(mode==='agent'?'Campaigns cleared: '+campaignClears:'Campaign · '+(playLevel-1)+' levels completed'):'Single level')+' · Lives: '+env.livesLeft+'/3';
  }
  function watchEnv(){
    const options={level:agentLevel,lives:3};
    return seesWindow()?GymMotion.wrap(new Chase.ChaseEnv({...options,sense:kind}),Chase.WISP_LAYER)
      : ['modes','trained','hunt'].includes(kind)?new Chase.ChaseEnv({...options,sense:'routesMove',escalate:kind==='hunt'})
      : new Chase.ChaseEnv({...options,view:kind==='simple'?'simple':'near'});
  }
  function newAgent() {
    agentLevel=selectedLevel||1;campaignClears=0;env=watchEnv();advancedAgent=null;
    updateLevelInfo();
    agent = kind === 'net' ? new NN.DQNAgent(Chase.FEATURES, ACTIONS, NET_OPTIONS)
      : preTrained() ? {episodes: 0} : new Gym.QAgent(ACTIONS, TABLE_OPTIONS);
    netPanel.netChanged();
    attempts = []; prev = snapshot(env); seen = null;
    updateAgentStats(); drawChart(); refreshPanel(); draw(0);
  }
  $('train').addEventListener('click', () => {
    for (let i = 0; i < 300; i++) {
      const r = Gym.runEpisode(env, agent);
      attempts.push({eaten: env.progress(), cleared: r.result === 'cleared'});
    }
    env.reset(); prev = snapshot(env); seen = null; updateAgentStats(); drawChart(); refreshPanel(); draw(0);
  });
  $('reset').addEventListener('click', newAgent);
  document.querySelectorAll('[data-kind]').forEach(b => b.addEventListener('click', () => {
    kind = b.dataset.kind;
    document.querySelectorAll('[data-kind]').forEach(o => o.setAttribute('aria-pressed', o === b));
    newAgent();
  }));
  document.querySelectorAll('[data-speed]').forEach(b => b.addEventListener('click', () => {
    speed = Number(b.dataset.speed);
    document.querySelectorAll('[data-speed]').forEach(o => o.setAttribute('aria-pressed', o === b));
  }));
  fetch('advanced-network.json?v=1').then(r=>{if(!r.ok)throw Error(r.status);return r.json();}).then(data=>{
    advancedModels={...data,bcNet:NN.MLP.fromJSON(data.bc),daggerNet:NN.MLP.fromJSON(data.dagger)};
    const models=['baseline','bc','dagger','guided'];
    const rows=Chase.LEVELS.map(l=>'<tr><td>'+l.id+'. '+l.name+'</td>'+models.map(k=>{const e=data.evaluation[k][l.id-1];return '<td>'+e.cleared+'/'+e.episodes+' ('+Math.round(e.eaten*100)+'%)</td>';}).join('')+'</tr>');
    $('advanced-benchmark').innerHTML=rows.join('');
    $('advanced-protocol').textContent='Each cell: three-life clears (mean seeds eaten), '+data.protocol.episodesPerLevel+' unseen seeds per level. Same 1,500-move cap and seeds for every model. One-life total clears: '+models.map(k=>k+' '+data.evaluation[k].reduce((s,r)=>s+r.oneLifeCleared,0)+'/'+(5*data.protocol.episodesPerLevel)).join(' · ')+'.';
    if(mode==='agent'&&advancedKind()){netPanel.netChanged();refreshPanel();}
  }).catch(e=>{$('advanced-protocol').textContent='Benchmark or model failed to load.';console.warn(e);});
  fetch('network.json?v=2').then(r => r.json()).then(data => {
    network = {...data, net: NN.MLP.fromJSON(data.net)};
    netPanel.netChanged(); refreshPanel(); showNetworkResults();
  }).catch(error => console.warn('Could not load the trained network', error));
  fetch('network-window.json?v=1').then(r => r.json()).then(data => {
    windowNet = {...data, net: NN.MLP.fromJSON(data.net)};
    netPanel.netChanged(); refreshPanel();
  }).catch(error => console.warn('Could not load the window network', error));
  fetch('network-both.json?v=1').then(r => r.json()).then(data => {
    bothNet = {...data, net: NN.MLP.fromJSON(data.net)};
    netPanel.netChanged(); refreshPanel();
  }).catch(error => console.warn('Could not load the routes + window network', error));
  fetch('network-modes.json?v=1').then(r => r.json()).then(data => {
    modesNet = {...data, net: GymModes.load(data.net)};
    netPanel.netChanged(); refreshPanel();
  }).catch(error => console.warn('Could not load the two-mode network', error));
  fetch('experiment-hunt.json?v=1').then(r => r.json()).then(data => { experiment4 = data; showExperiment4(); })
    .catch(error => console.warn('Could not load the hunting results', error));
  fetch('experiment-modes.json?v=1').then(r => r.json()).then(data => { experiment3 = data; showExperiment3(); })
    .catch(error => console.warn('Could not load the one-brain-or-two results', error));
  fetch('experiment.json?v=3').then(r => r.json()).then(data => { experiment2 = data; showExperiment2(); })
    .catch(error => console.warn('Could not load the routes-vs-window results', error));

  const chart = $('chart'), gc = chart.getContext('2d');
  function lineChart(c, g, series, emptyText, label) {
    const dpr = fit(c), w = c.width, h = c.height, top = 18 * dpr, pad = 8 * dpr;
    g.clearRect(0, 0, w, h);
    g.strokeStyle = colors.line; g.lineWidth = dpr;
    g.beginPath(); g.moveTo(0, h - pad + .5); g.lineTo(w, h - pad + .5); g.stroke();
    g.font = `${11 * dpr}px Code, monospace`; g.fillStyle = colors.teal;
    if (!series.some(s => s.points.length > 1)) { g.fillText(emptyText, 0, h / 2); return; }
    const y = v => h - pad - v * (h - pad - top);
    g.strokeStyle = colors.line; g.setLineDash([4 * dpr, 4 * dpr]);
    g.beginPath(); g.moveTo(0, y(.5)); g.lineTo(w, y(.5)); g.stroke(); g.setLineDash([]);
    for (const s of series) {
      if (s.points.length < 2) continue;
      g.strokeStyle = s.color; g.lineWidth = 2 * dpr; g.beginPath();
      s.points.forEach(([x, v], i) => g[i ? 'lineTo' : 'moveTo'](x * w, y(v)));
      g.stroke();
    }
    g.fillStyle = colors.teal; g.fillText(label, 0, 11 * dpr);
  }
  function drawChart() {
    if (mode !== 'agent') return;
    const bins = curveOf(attempts);
    const color = isNet() ? colors.ink : kind === 'near' ? colors.teal : colors.accent;
    lineChart(chart, gc, [{color, points: bins.map((v, i) => [i / Math.max(1, bins.length - 1), v])}],
      attempts.length ? 'PLAYING THE FIRST 100 ATTEMPTS' : 'NO ATTEMPTS YET', 'ALL OF THE MAZE');
  }

  // ---- Playing it yourself ----------------------------------------------------------------------------
  const game = {running: false, wanted: 2, pauseUntil: 0, best: 0};
  try { game.best = Number(localStorage.getItem('lantern-maze-best')) || 0; } catch {}
  function showPlayStats() {
    $('h-score').textContent = $('p-score').textContent = fmt(campaignScore+env.score);
    updateLevelInfo();
    $('p-left').textContent = env.left;
    $('p-best').textContent = fmt(game.best);
    $('h-lives').textContent = '♥'.repeat(Math.max(0, env.livesLeft));
  }
  function resetMatch() {
    playLevel=selectedLevel||1;campaignScore=0;
    env = new Chase.ChaseEnv({level:playLevel,lives:3,limit:Infinity,escalate:true});
    game.pauseUntil=0;
    game.running = false; game.wanted = 2; prev = snapshot(env);
    $('ov-title').textContent = 'Lantern Maze';
    $('ov-text').textContent = 'Arrow keys or WASD. On a phone, swipe or use the buttons. Three lives.';
    $('ov-btn').textContent = 'Start'; overlay.hidden = false;
    showPlayStats(); draw(0);
  }
  function startMatch() {
    if (env.result) resetMatch();
    game.running = true; overlay.hidden = true;
    const box = canvas.getBoundingClientRect();
    if (matchMedia('(hover: none)').matches) scrollTo({top: scrollY + box.top - 12, behavior: 'smooth'});
    loop();
  }
  $('ov-btn').addEventListener('click', startMatch);
  function playTick() {
    if (performance.now() < game.pauseUntil) return;
    prev = snapshot(env);
    const d = envOpen(game.wanted) ? game.wanted : envOpen(env.hero.dir) ? env.hero.dir : game.wanted;
    const out = env.step(d);
    if (out.result === 'lost a life') { game.pauseUntil = performance.now() + 900; prev = snapshot(env); }
    if (out.done) {
      game.running = false;
      if(out.result==='cleared'&&selectedLevel===0&&playLevel<5){
        campaignScore+=env.score;playLevel++;
        env=new Chase.ChaseEnv({level:playLevel,lives:3,limit:Infinity,escalate:true});
        game.wanted=2;game.pauseUntil=0;prev=snapshot(env);
        $('ov-title').textContent='Level '+(playLevel-1)+' cleared!';
        $('ov-text').textContent='Next: '+env.level.name+'. Three fresh lives.';
        $('ov-btn').textContent='Next level';overlay.hidden=false;showPlayStats();return;
      }
      game.best = Math.max(game.best, campaignScore+env.score);
      try { localStorage.setItem('lantern-maze-best', game.best); } catch {}
      $('ov-title').textContent = out.result === 'cleared' ? (selectedLevel===0?'Campaign complete!':'Maze cleared!') : 'Caught';
      $('ov-text').textContent = `Score ${fmt(campaignScore+env.score)}. ${out.result === 'cleared' ? 'Every seed eaten.' : `${env.left} seeds were left.`}`;
      $('ov-btn').textContent = 'Play again'; overlay.hidden = false;
    }
    showPlayStats();
  }
  function envOpen(d) {
    let nx = env.hero.x + DIRS[d][0], ny = env.hero.y + DIRS[d][1];
    if (nx < 0) nx = W - 1; else if (nx >= W) nx = 0;
    return !!env.neighbour(env.hero.x,env.hero.y,d);
  }
  const keyMap = {ArrowUp: 0, w: 0, W: 0, ArrowDown: 1, s: 1, S: 1, ArrowLeft: 2, a: 2, A: 2, ArrowRight: 3, d: 3, D: 3};
  addEventListener('keydown', e => {
    if (mode !== 'play' || !(e.key in keyMap)) return;
    e.preventDefault(); game.wanted = keyMap[e.key];
    if (!game.running && !env.result) startMatch();
  });
  let swipe = null;
  canvas.addEventListener('pointerdown', e => { if (mode === 'play') { swipe = {x: e.clientX, y: e.clientY}; canvas.setPointerCapture(e.pointerId); } });
  canvas.addEventListener('pointermove', e => {
    if (!swipe) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    game.wanted = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : (dy < 0 ? 0 : 1);
    swipe = {x: e.clientX, y: e.clientY};
  });
  for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, () => { swipe = null; });
  document.querySelectorAll('[data-dir]').forEach(b => b.addEventListener('pointerdown', e => {
    e.preventDefault(); game.wanted = Number(b.dataset.dir);
    if (!game.running && !env.result && overlay.hidden === false) startMatch();
  }));

  // ---- Modes ------------------------------------------------------------------------------------------
  let watchState = null;
  function setMode(next) {
    if(mode===next&&next==='play')return;
    if(mode===next&&next==='agent'&&env.level&&advancedAgent)return;
    mode = next; stage.dataset.mode = next;
    $('tab-play').setAttribute('aria-selected', next === 'play');
    $('tab-agent').setAttribute('aria-selected', next === 'agent');
    if (next === 'play') { watchState = {env, agent, attempts, advancedAgent, agentLevel, campaignClears}; resetMatch(); }
    else {
      game.running = false; overlay.hidden = true;
      if (watchState) ({env, agent, attempts, advancedAgent, agentLevel, campaignClears} = watchState); else newAgent();
      watchState=null;updateLevelInfo();
      prev = snapshot(env); seen = null;
      updateAgentStats(); drawChart(); drawExperiment(); drawExperiment2(); drawExperiment3(); drawExperiment4(); refreshPanel();
    }
    loop();
  }
  $('level-select').addEventListener('change',e=>{selectedLevel=Number(e.target.value);if(mode==='play'){watchState=null;resetMatch();}else newAgent();});
  $('tab-play').addEventListener('click', () => setMode('play'));
  $('tab-agent').addEventListener('click', () => setMode('agent'));

  // ---- Experiment: does the agent need to see the wisps? ---------------------------------------------------
  const RUNS = 3, ATTEMPTS = 3000, BIN = 100;
  let experiment = null;
  const ex = $('exp-chart'), ec = ex.getContext('2d');
  function drawExperiment() {
    if (mode !== 'agent') return;
    const series = [];
    if (experiment) for (const [type, color] of [['near', colors.teal], ['simple', colors.accent]])
      series.push({color, points: experiment[type].curve.map((v, i, a) => [i / (a.length - 1), v])});
    if (network) series.push({color: colors.ink, points: network.curve.filter(p => p.episodes <= ATTEMPTS)
      .map(p => [p.episodes / ATTEMPTS, p.avg])});
    lineChart(ex, ec, series, 'NOT RUN YET', 'ALL OF THE MAZE');
    if (series.length) {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      ec.textAlign = 'right'; ec.fillStyle = colors.teal;
      ec.fillText(`${fmt(ATTEMPTS)} ATTEMPTS`, ex.width, ex.height - 12 * dpr); ec.textAlign = 'left';
    }
  }
  function showNetworkResults() {
    if (!network) return;
    $('e-final-net').textContent = pct(network.evaluation.eaten);
    $('e-clear-net').textContent = pct(network.evaluation.cleared);
    $('e-test-net').textContent = pct(network.evaluation.eaten);
    drawExperiment();
  }
  // ---- Experiment: routes or a window? (offline results, two seeds per way of seeing) ---------------------
  const ex2 = $('exp2-chart'), ec2 = ex2.getContext('2d');
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  function averageCurve(runs) {
    // average the runs' curves where they all have a point (every 100 attempts)
    const n = Math.min(...runs.map(r => r.curve.length));
    return Array.from({length: n}, (_, i) => [runs[0].curve[i].episodes, mean(runs.map(r => r.curve[i].avg))]);
  }
  function drawExperiment2() {
    if (mode !== 'agent' || !ex2) return;
    if (!experiment2) { lineChart(ex2, ec2, [], 'LOADING', ''); return; }
    // 'both' is left off: its training curve was scored on eaten and cleared together, so it isn't comparable
    const arms = [['routes', colors.ink], ['window', colors.accent]].filter(([arm]) => experiment2[arm]);
    const curves = Object.fromEntries(arms.map(([arm]) => [arm, averageCurve(experiment2[arm])]));
    const maxX = Math.max(...Object.values(curves).map(c => c[c.length - 1][0]));
    lineChart(ex2, ec2, arms.map(([arm, color]) => ({color, points: curves[arm].map(([x, v]) => [x / maxX, v])})), 'LOADING', 'ALL OF THE MAZE');
  }
  function showExperiment2() {
    if (!experiment2) return;
    for (const arm of ['routes', 'window', 'both']) {
      const runs = experiment2[arm];
      if (!runs) continue;
      $('e2-eaten-' + arm).textContent = pct(mean(runs.map(r => r.evaluation.eaten))) + ` (${runs.map(r => pct(r.evaluation.eaten)).join(', ')})`;
      $('e2-cleared-' + arm).textContent = pct(mean(runs.map(r => r.evaluation.cleared))) + ` (${runs.map(r => pct(r.evaluation.cleared)).join(', ')})`;
      if (runs[0].behaviour) {
        const b = key => mean(runs.map(r => r.behaviour[key]));
        $('e2-rev-' + arm).textContent = pct(b('reversals'));
        $('e2-near-' + arm).textContent = pct(b('nearDanger'));
        $('e2-modes-' + arm).textContent = `${b('paleDistance').toFixed(1)} / ${b('dangerDistance').toFixed(1)}`;
      }
    }
    $('exp2-note').textContent = experiment2.conclusion;
    drawExperiment2();
  }
  // ---- Experiment: one brain or two? ---------------------------------------------------------------------
  const ex3 = $('exp3-chart'), ec3 = ex3.getContext('2d');
  const ARMS3 = [['lastmove', () => colors.ink], ['modes-heads', () => colors.teal], ['modes-experts', () => colors.accent]];
  function drawExperiment3() {
    if (mode !== 'agent' || !ex3) return;
    if (!experiment3) { lineChart(ex3, ec3, [], 'LOADING', ''); return; }
    const arms = ARMS3.filter(([arm]) => experiment3[arm]);
    const curves = Object.fromEntries(arms.map(([arm]) => [arm, averageCurve(experiment3[arm])]));
    const maxX = Math.max(...Object.values(curves).map(c => c[c.length - 1][0]));
    lineChart(ex3, ec3, arms.map(([arm, color]) => ({color: color(), points: curves[arm].map(([x, v]) => [x / maxX, v])})), 'LOADING', 'TOP SCORE');
  }
  function showExperiment3() {
    if (!experiment3) return;
    for (const [arm] of ARMS3) {
      const runs = experiment3[arm];
      if (!runs) continue;
      const b = key => mean(runs.map(r => r.behaviour[key]));
      const both = key => pct(mean(runs.map(r => r.evaluation[key]))) + ` (${runs.map(r => pct(r.evaluation[key])).join(', ')})`;
      $('e3-eaten-' + arm).textContent = both('eaten');
      $('e3-cleared-' + arm).textContent = both('cleared');
      $('e3-rev-' + arm).textContent = pct(b('reversals'));
      $('e3-near-' + arm).textContent = pct(b('nearDanger'));
      $('e3-modes-' + arm).textContent = `${b('paleDistance').toFixed(1)} / ${b('dangerDistance').toFixed(1)}`;
    }
    $('exp3-note').textContent = experiment3.conclusion;
    drawExperiment3();
  }
  // ---- Experiment: make hunting worth it ----------------------------------------------------------------------
  const ex4 = $('exp4-chart'), ec4 = ex4.getContext('2d');
  const ARMS4 = ['hunt-before', 'hunt-one', 'hunt-heads'];
  function drawExperiment4() {
    if (mode !== 'agent' || !ex4) return;
    if (!experiment4) { lineChart(ex4, ec4, [], 'LOADING', ''); return; }
    const arms = [['hunt-one', colors.ink], ['hunt-heads', colors.teal]].filter(([arm]) => experiment4[arm]);
    const curves = Object.fromEntries(arms.map(([arm]) => [arm, averageCurve(experiment4[arm])]));
    const maxX = Math.max(...Object.values(curves).map(c => c[c.length - 1][0]));
    lineChart(ex4, ec4, arms.map(([arm, color]) => ({color, points: curves[arm].map(([x, v]) => [x / maxX, v])})), 'LOADING', '5,000 POINTS');
  }
  function showExperiment4() {
    if (!experiment4) return;
    for (const arm of ARMS4) {
      const runs = experiment4[arm];
      if (!runs) continue;
      const b = key => mean(runs.map(r => r.behaviour[key]));
      $('e4-points-' + arm).textContent = fmt(b('points'));
      $('e4-wisps-' + arm).textContent = b('wispsEaten').toFixed(1);
      $('e4-modes-' + arm).textContent = `${b('paleDistance').toFixed(1)} / ${b('dangerDistance').toFixed(1)}`;
      $('e4-eaten-' + arm).textContent = pct(b('eaten'));
      $('e4-cleared-' + arm).textContent = pct(b('cleared'));
    }
    $('exp4-note').textContent = experiment4.conclusion;
    drawExperiment4();
  }
  function runExperiment() {
    const button = $('run-exp'); button.disabled = true;
    const bins = ATTEMPTS / BIN, result = {};
    for (const t of ['near', 'simple']) result[t] = {sum: new Array(bins).fill(0), cleared: 0, tail: 0, states: 0};
    const jobs = [];
    for (let r = 0; r < RUNS; r++) jobs.push('near', 'simple');
    let done = 0, current = null;
    const work = () => {
      const t0 = performance.now();
      while (done < jobs.length && performance.now() - t0 < 40) {
        if (!current) current = {type: jobs[done], e: new Chase.ChaseEnv({view: jobs[done]}), a: new Gym.QAgent(ACTIONS, TABLE_OPTIONS), i: 0};
        const {type, e, a} = current, res = result[type];
        const r = Gym.runEpisode(e, a);
        res.sum[Math.floor(current.i / BIN)] += e.progress();
        if (current.i >= ATTEMPTS - BIN) { res.tail += e.progress(); res.cleared += r.result === 'cleared' ? 1 : 0; }
        if (++current.i === ATTEMPTS) { res.states += a.q.size; done++; current = null; }
      }
      $('exp-status').textContent = done < jobs.length ? `Training table ${done + 1} of ${jobs.length}…` : `Done: ${jobs.length} tables trained`;
      if (done < jobs.length) { setTimeout(work, 0); return; }
      for (const t of ['near', 'simple']) {
        const res = result[t];
        res.curve = res.sum.map(v => v / (RUNS * BIN));
        $('e-states-' + t).textContent = fmt(res.states / RUNS) + ' situations';
        $('e-final-' + t).textContent = pct(res.tail / (RUNS * BIN));
        $('e-clear-' + t).textContent = pct(res.cleared / (RUNS * BIN));
      }
      experiment = result; button.disabled = false; drawExperiment();
    };
    work();
  }
  $('run-exp').addEventListener('click', runExperiment);

  // ---- Loop ---------------------------------------------------------------------------------------------
  let timer = 0, last = 0, acc = 0;
  const PLAY_RATE = 7.5;
  function frame(now) {
    timer = 0;
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    if (mode === 'agent') {
      acc += dt * speed;
      let n = 0;
      const t0 = performance.now();
      while (acc >= 1 && n < 3000 && performance.now() - t0 < 30) { acc -= 1; n++; agentTick(acc < 1); }
      if (acc > 50) acc = 0;
      draw(speed > 60 ? 1 : Math.min(acc, 1));
    } else {
      if (!game.running) { draw(1); last = 0; if (!document.hidden) timer = requestAnimationFrame(frame); return; }
      acc += dt * PLAY_RATE;
      while (acc >= 1 && game.running) { acc -= 1; playTick(); }
      draw(Math.min(acc, 1));
    }
    if (!document.hidden) timer = requestAnimationFrame(frame);
  }
  function loop() { if (!timer) { last = 0; acc = 0; timer = requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && mode === 'play' && game.running) {
      game.running = false;
      $('ov-title').textContent = 'Paused'; $('ov-text').textContent = 'The wisps are waiting.'; $('ov-btn').textContent = 'Resume'; overlay.hidden = false;
    }
    if (!document.hidden) loop();
  });
  new ResizeObserver(() => { mazeCache = null; draw(1); drawChart(); drawExperiment(); drawExperiment2(); drawExperiment3(); drawExperiment4(); }).observe(canvas);

  readColors();
  setMode('agent');
})();
