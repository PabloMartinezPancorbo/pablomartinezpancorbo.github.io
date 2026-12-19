'use strict';

(() => {
  const {SIZE} = Snake;
  const $ = id => document.getElementById(id);
  const stage = $('stage'), canvas = $('board'), ctx = canvas.getContext('2d');
  const display = GymDisplay.mount(canvas, 'snake', () => draw());
  const overlay = $('overlay');
  const store = {
    get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} },
  };

  // ---- Theme ------------------------------------------------------------------
  const themeButton = $('mode-toggle');
  let colors = {};
  function readColors() {
    const css = getComputedStyle(document.documentElement);
    for (const name of ['paper', 'ink', 'teal', 'accent', 'line', 'grid', 'tint', 'body'])
      colors[name] = css.getPropertyValue('--' + name).trim();
    themeButton.textContent = document.documentElement.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode';
  }
  themeButton.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('portfolio-theme', next); } catch {}
    readColors(); draw(); drawChart(); drawCompare();
  });

  // ---- Drawing ------------------------------------------------------------------
  function fit(c) {
    const dpr = Math.min(devicePixelRatio || 1, 2), box = c.getBoundingClientRect();
    const w = Math.round(box.width * dpr), h = Math.round(box.height * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return dpr;
  }

  // ---- Game type: deadly walls or wormholes ---------------------------------------
  let edges = store.get('snake-edges', 'wrap');
  if (edges !== 'walls' && edges !== 'wrap') edges = 'wrap';
  const fresh = () => Snake.newGame(Math.random, edges === 'wrap');

  let game = fresh();
  function draw() {
    if (display.fit(SIZE * 12)) { GymArt.snake(ctx, game, SIZE); return; }
    fit(canvas);
    const w = canvas.width, cell = w / SIZE;
    ctx.clearRect(0, 0, w, w);
    ctx.fillStyle = colors.grid;
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      ctx.beginPath(); ctx.arc((x + .5) * cell, (y + .5) * cell, Math.max(cell * .045, 1), 0, 7); ctx.fill();
    }
    if (game.food) {
      ctx.fillStyle = colors.accent;
      ctx.beginPath(); ctx.arc((game.food.x + .5) * cell, (game.food.y + .5) * cell, cell * .34, 0, 7); ctx.fill();
    }
    // body as one rounded stroke, head as a darker disc
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.strokeStyle = colors.teal; ctx.lineWidth = cell * .72;
    // Lift the pen where the body passes through an edge, and draw half a cell
    // on each side so it visibly leaves one edge and enters the opposite one.
    ctx.beginPath();
    game.snake.forEach((p, i) => {
      const px = (p.x + .5) * cell, py = (p.y + .5) * cell, prev = game.snake[i - 1];
      if (!prev) { ctx.moveTo(px, py); return; }
      const dx = p.x - prev.x, dy = p.y - prev.y;
      if (Math.abs(dx) + Math.abs(dy) === 1) { ctx.lineTo(px, py); return; }
      const ox = -Math.sign(dx) * cell, oy = -Math.sign(dy) * cell;   // direction of travel
      ctx.lineTo((prev.x + .5) * cell + ox * .5, (prev.y + .5) * cell + oy * .5);
      ctx.moveTo(px - ox * .5, py - oy * .5);
      ctx.lineTo(px, py);
    });
    if (game.snake.length === 1) ctx.lineTo((game.snake[0].x + .5) * cell + .1, (game.snake[0].y + .5) * cell);
    ctx.stroke();
    const head = game.snake[0];
    ctx.fillStyle = colors.ink;
    ctx.beginPath(); ctx.arc((head.x + .5) * cell, (head.y + .5) * cell, cell * .42, 0, 7); ctx.fill();
    if (!game.alive) {
      ctx.strokeStyle = colors.accent; ctx.lineWidth = Math.max(cell * .08, 2);
      ctx.beginPath(); ctx.arc((head.x + .5) * cell, (head.y + .5) * cell, cell * .6, 0, 7); ctx.stroke();
    }
  }

  // ---- Modes ------------------------------------------------------------------------
  let mode = 'play', timer = 0, last = 0, acc = 0;
  function setMode(next) {
    mode = next;
    stage.dataset.mode = next;
    $('tab-play').setAttribute('aria-selected', next === 'play');
    $('tab-agent').setAttribute('aria-selected', next === 'agent');
    paused = false;
    game = fresh();
    if (next === 'play') { playing = false; showOverlay('Ready?', 'Arrow keys or WASD to steer. On a phone, swipe or use the buttons.', 'Start', 'Space to pause'); }
    else {
      overlay.hidden = true;
      if (isNet(brain)) { if (!netRuns[brain][edges].agent) useNetTrained(edges).catch(() => {}); startNetGame(); }
      updateAgentStats(); drawChart(); drawCompare(); refreshPanel();
    }
    draw();
    loop();
  }
  $('tab-play').addEventListener('click', () => setMode('play'));
  $('tab-agent').addEventListener('click', () => setMode('agent'));

  function showOverlay(title, text, button, hint) {
    $('ov-title').textContent = title; $('ov-text').textContent = text;
    $('ov-btn').textContent = button; $('ov-hint').textContent = hint || '';
    overlay.hidden = false;
  }

  // ---- Play -------------------------------------------------------------------------
  let playing = false, paused = false, queue = [];
  const bestKey = () => 'snake-best-' + edges;
  let best = store.get(bestKey(), 0);
  $('p-best').textContent = best;
  const playSpeed = () => Math.min(7 + game.score * 0.35, 16);   // steps per second

  function startPlay() {
    game = fresh(); queue = []; playing = true; paused = false;
    overlay.hidden = true; $('p-score').textContent = 0; draw(); loop();
    // On touch screens bring the board and the direction buttons into view together
    const box = canvas.getBoundingClientRect();
    if (matchMedia('(hover: none)').matches) scrollTo({top: scrollY + box.top - 12, behavior: 'smooth'});
    else if (box.top < 0 || box.bottom > innerHeight) canvas.scrollIntoView({behavior: 'smooth', block: 'center'});
  }
  $('ov-btn').addEventListener('click', () => { if (mode === 'play') { paused && playing ? resume() : startPlay(); } });
  function resume() { paused = false; overlay.hidden = true; loop(); }

  function turn(dir) {
    if (mode !== 'play') return;
    if (!playing) { startPlay(); }
    const lastDir = queue.length ? queue[queue.length - 1] : game.dir;
    if (dir !== lastDir && dir !== Snake.OPPOSITE[lastDir] && queue.length < 3) queue.push(dir);
  }
  const keys = {ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT', w: 'UP', s: 'DOWN', a: 'LEFT', d: 'RIGHT', W: 'UP', S: 'DOWN', A: 'LEFT', D: 'RIGHT'};
  addEventListener('keydown', event => {
    if (mode !== 'play' || event.metaKey || event.ctrlKey) return;
    if (keys[event.key]) { event.preventDefault(); if (paused) resume(); turn(keys[event.key]); }
    else if (event.key === ' ' || event.key === 'Enter') {
      if (event.target.closest('button') && event.key === 'Enter') return;
      event.preventDefault();
      if (!playing) startPlay();
      else if (paused) resume();
      else { paused = true; showOverlay('Paused', 'Your snake is waiting.', 'Resume', 'Space to carry on'); }
    }
  });
  document.querySelectorAll('.pad button').forEach(b => b.addEventListener('click', () => turn(b.dataset.dir)));

  let touch = null;
  canvas.addEventListener('pointerdown', e => { touch = {x: e.clientX, y: e.clientY}; });
  canvas.addEventListener('pointermove', e => {
    if (!touch) return;
    const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
    if (Math.hypot(dx, dy) < 22) return;
    turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'RIGHT' : 'LEFT') : (dy > 0 ? 'DOWN' : 'UP'));
    touch = {x: e.clientX, y: e.clientY};
  });
  addEventListener('pointerup', () => { touch = null; });

  function playStep() {
    const result = Snake.step(game, queue.shift());
    $('p-score').textContent = game.score;
    if (result === 'died') {
      playing = false;
      const record = game.score > best;
      if (record) { best = game.score; store.set(bestKey(), best); $('p-best').textContent = best; }
      showOverlay(record ? 'New best!' : 'Game over', `${game.score} apple${game.score === 1 ? '' : 's'}.`, 'Play again', 'Space to restart');
    }
  }

  // ---- Agent -------------------------------------------------------------------------
  // Each game type keeps its own agent and its own scores.
  const runs = {walls: {agent: Snake.newAgent(), scores: []}, wrap: {agent: Snake.newAgent(), scores: []}};
  let agent = runs[edges].agent, scores = runs[edges].scores, speed = 30;
  // The neural-network brains: one per game type, pre-trained (loaded) or learning live.
  // 'net' sees a 7 × 7 window around its head; 'wide' sees the whole board (sharp near the
  // head, coarse further out) plus how much room each move leaves.
  let brain = store.get('snake-brain', 'table');
  if (!['table', 'net', 'wide'].includes(brain)) brain = 'table';
  const isNet = b => b === 'net' || b === 'wide';
  const NETS = {
    net: {inputs: Snake.FEATURES, view: 'near', hidden: [64, 64], file: type => `network-${type}.json?v=1`},
    wide: {inputs: Snake.WIDE_FEATURES, view: 'wide', hidden: [128, 64], file: type => `network-wide-${type}.json?v=1`},
  };
  const netOptions = b => ({hidden: NETS[b].hidden, gamma: 0.95, lr: 3e-4, epsSteps: 180000, epsEnd: 0.02, capacity: 100000, syncEvery: 2000});
  const emptyRun = () => ({agent: null, scores: [], games: 0, source: 'trained'});
  const netRuns = {net: {walls: emptyRun(), wrap: emptyRun()}, wide: {walls: emptyRun(), wrap: emptyRun()}};
  const networks = {};
  const loadNetwork = (type, b = brain) => networks[b + type] || (networks[b + type] = fetch(NETS[b].file(type)).then(r => r.json()).then(d => ({...d, net: NN.MLP.fromJSON(d.net)})));
  let netEnv = null;
  const argmax = q => { let b = 0; for (let i = 1; i < q.length; i++) if (q[i] > q[b]) b = i; return b; };
  function useNetTrained(type, b = brain) {
    return loadNetwork(type, b).then(d => {
      netRuns[b][type] = {agent: {net: d.net}, scores: [], games: 0, source: 'trained'};
      if (type === edges && brain === b) { scores = netRuns[b][type].scores; startNetGame(); netPanel.netChanged(); updateAgentStats(); drawChart(); refreshPanel(); }
    });
  }
  function startNetGame() { netEnv = new Snake.SnakeEnv(Math.random, edges === 'wrap', NETS[isNet(brain) ? brain : 'net'].view); game = netEnv.game; }
  const trained = {};
  const loadTrained = type => trained[type] || (trained[type] = fetch(`trained-${type}.json?v=1`).then(r => r.json()));
  const agentBest = () => scores.length ? Math.max(...scores) : 0;
  function average(n = 50) {
    const recent = scores.slice(-n);
    return recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : 0;
  }
  function updateAgentStats() {
    $('a-games').textContent = isNet(brain) ? netRuns[brain][edges].games : agent.games;
    for (const type of ['walls', 'wrap']) {
      const r = runs[type], recent = r.scores.slice(-50);
      $('c-you-' + type).textContent = r.scores.length
        ? `${r.agent.games}, ${(recent.reduce((a, b) => a + b, 0) / recent.length).toFixed(1)}` : '–';
    }
    $('a-avg').textContent = scores.length ? average().toFixed(1) : '—';
    $('a-best').textContent = scores.length ? agentBest() : '—';
  }
  // ---- Inside the agent ------------------------------------------------------------------------
  const panel = new Viz.Panel($('inside'), {brain: 'table'});
  const netPanel = new Viz.Panel($('inside-net'), {brain: 'net', memory: true});
  const MOVES = ['UP', 'DOWN', 'LEFT', 'RIGHT'];
  const fmt = n => Math.round(n).toLocaleString('en-GB');
  const source = {walls: 'live', wrap: 'live'};          // where each game type's brain came from
  function smooth(list, k = 25) {
    const out = [];
    for (let i = 0; i < list.length; i++) { const w = list.slice(Math.max(0, i - k + 1), i + 1); out.push(w.reduce((a, b) => a + b, 0) / w.length); }
    return out;
  }
  const notes = {
    table: 'A lookup table: for each combination of its 11 yes/no signals it keeps a score for every move. Rewards: +10 for an apple, −100 for crashing, ±1 for moving closer to or away from the apple, −5 for circling. It only sees one step around its head, so it eventually traps itself in its own body.',
    net: 'A neural network that sees a 7 × 7 window around its head, where the apple is and which way it is going: 56 numbers. Rewards: +1 for an apple, −1 for dying, ±0.02 for moving closer or away. Seeing further lets it steer around its own body.',
    wide: 'A neural network that sees the whole board: an 11 × 11 window around its head, the rest of the board in coarser 3 × 3 blocks, where its tail is, and for each move how much room would be left and whether it could still reach its tail: 307 numbers. Same rewards as the 7 × 7 network. A long body no longer hides outside its view, so it can tell when it is about to wall itself in.',
  };
  function refreshPanel() {
    $('inside').hidden = isNet(brain); $('inside-net').hidden = !isNet(brain);
    $('brain-note').textContent = notes[brain];
    $('train').hidden = isNet(brain);
    $('pretrained').textContent = isNet(brain) ? 'Load trained network' : 'Load trained agent';
    if (isNet(brain)) {
      const r = netRuns[brain][edges], shown = brain;
      if (r.source === 'trained' && networks[brain + edges]) {
        networks[brain + edges].then(d => brain === shown && netPanel.setStatus({live: false, text: 'Pre-trained offline',
          train: `${fmt(d.moves)} moves · ${fmt(d.episodes)} games offline · averages ${d.test.toFixed(0)} apples`,
          curve: d.curve.map(p => p[1])}));
        netPanel.mem = null;
      } else {
        netPanel.setStatus({live: true, text: 'Learning live', train: `${fmt(r.agent ? r.agent.steps || 0 : 0)} moves · ${fmt(r.games)} games${scores.length ? ` · last 50 average ${average().toFixed(1)}` : ''}`, curve: smooth(scores.slice(-400))});
      }
      netPanel.setBrainLabel(`${[NETS[brain].inputs, ...NETS[brain].hidden, 4].join(' → ')}${r.source === 'live' ? ' · fresh weights' : ''}`);
      return;
    }
    const n = Object.keys(agent.q).length;
    if (source[edges] === 'trained' && trained[edges]) {
      trained[edges].then(t => {
        panel.setStatus({live: false, text: 'Pre-trained offline',
          train: `${fmt(t.games)} games offline · averages ${Math.round(t.avg)} apples${scores.length ? ` · ${fmt(scores.length)} more here` : ''}`,
          curve: curves ? curves[edges] : []});
      });
    } else {
      panel.setStatus({live: true, text: 'Learning live', train: `${fmt(agent.games)} games${scores.length ? ` · last 50 average ${average().toFixed(1)}` : ''}`, curve: smooth(scores.slice(-400))});
    }
    panel.setBrainLabel(`${fmt(n)} situations × 4 moves`);
  }
  function seesFrom(g) {
    const [ahead, left, right, dl, dr, du, dd, fl, fr, fu, fd] = Snake.signals(g);
    return [
      {label: 'Danger ahead', on: ahead}, {label: 'Danger left', on: left}, {label: 'Danger right', on: right},
      {label: 'Heading ←', on: dl}, {label: 'Heading →', on: dr}, {label: 'Heading ↑', on: du}, {label: 'Heading ↓', on: dd},
      {label: 'Apple ←', on: fl}, {label: 'Apple →', on: fr}, {label: 'Apple ↑', on: fu}, {label: 'Apple ↓', on: fd},
    ];
  }
  function endAgentGame() {
    scores.push(game.score);
    if (scores.length > 5000) scores.splice(0, scores.length - 5000);
    Snake.finishGame(agent);
    game = fresh();
    updateAgentStats(); drawChart(); refreshPanel();
  }
  function netSees(g) {
    const f = Snake.features(g), grid = [];
    for (let i = 0; i < 49; i++) grid.push(i === 24 ? 2 : f[i] ? 1 : 0);
    // mark the apple if it is inside the window
    const head = g.snake[0], food = g.food;
    if (food) {
      let dx = food.x - head.x, dy = food.y - head.y;
      if (g.wrap) { if (dx > 10) dx -= 20; else if (dx < -10) dx += 20; if (dy > 10) dy -= 20; else if (dy < -10) dy += 20; }
      if (Math.abs(dx) <= 3 && Math.abs(dy) <= 3) grid[(dy + 3) * 7 + dx + 3] = 3;
    }
    const dir = {UP: '↑', DOWN: '↓', LEFT: '←', RIGHT: '→'}[g.dir];
    const ax = f[49], ay = f[50];
    return [{grid, size: 7, label: '7 × 7 window around the head'},
      {label: 'Apple', value: `${ax < 0 ? '←' : ax > 0 ? '→' : ''}${ay < 0 ? '↑' : ay > 0 ? '↓' : ''} ${Math.round((Math.abs(ax) + Math.abs(ay)) * 20)} away`},
      {label: 'Heading', value: dir}, {label: 'Length', value: g.snake.length}];
  }
  // What the wide-view network sees: the sharp window, the coarse whole board and the room left.
  function wideSees(g) {
    const f = Snake.wideFeatures(g), L = Snake.WIDE_LAYOUT, n = L.nearSize, near = [];
    for (let i = 0; i < n * n; i++) near.push(i === (n * n - 1) / 2 ? 2 : f[i] ? 1 : 0);
    const head = g.snake[0], food = g.food;
    if (food) {
      let dx = food.x - head.x, dy = food.y - head.y;
      if (g.wrap) { if (dx > 10) dx -= 20; else if (dx < -10) dx += 20; if (dy > 10) dy -= 20; else if (dy < -10) dy += 20; }
      if (Math.abs(dx) <= L.near && Math.abs(dy) <= L.near) near[(dy + L.near) * n + dx + L.near] = 3;
    }
    // The whole board as it is on screen, with the sharp window highlighted. (The network gets
    // the same board centred on its head, in 3 × 3 blocks; drawn this way it matches the game.)
    const board = new Array(400).fill(0), inWindow = (x, y) => {
      let dx = x - head.x, dy = y - head.y;
      if (g.wrap) { if (dx > 10) dx -= 20; else if (dx < -10) dx += 20; if (dy > 10) dy -= 20; else if (dy < -10) dy += 20; }
      return Math.abs(dx) <= L.near && Math.abs(dy) <= L.near;
    };
    for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) if (inWindow(x, y)) board[y * 20 + x] = 5;
    g.snake.forEach((p, i) => { board[p.y * 20 + p.x] = i ? 1 : 2; });
    if (food) board[food.y * 20 + food.x] = 3;
    const arrows = ['↑', '↓', '←', '→'], room = [];
    for (let d = 0; d < 4; d++) {
      const space = f[L.spaceStart + 2 * d], tail = f[L.spaceStart + 2 * d + 1];
      if (space > 0) room.push(`${arrows[d]} ${Math.round(space * 100)}%${tail ? '' : ' ✗tail'}`);
    }
    const ax = f[L.appleStart], ay = f[L.appleStart + 1];
    return [{grid: near, size: n, cell: 9, label: '11 × 11 window around the head', caption: 'Sharp view, 11 × 11 around the head (dark: body or wall)'},
      {grid: board, size: 20, cell: 6, label: 'The whole board', caption: 'Whole board, seen coarsely (shaded: the sharp view)'},
      {label: 'Room after each move', value: room.join(' · ') || 'none'},
      {label: 'Apple', value: `${ax < 0 ? '←' : ax > 0 ? '→' : ''}${ay < 0 ? '↑' : ay > 0 ? '↓' : ''} ${Math.round((Math.abs(ax) + Math.abs(ay)) * 20)} away`},
      {label: 'Length', value: g.snake.length}];
  }
  function netStep(render) {
    const r = netRuns[brain][edges], spec = NETS[brain];
    if (!r.agent || !netEnv) return;
    const s = netEnv.features(new Float32Array(spec.inputs));
    const net = r.agent.net, greedy = argmax(net.forward(s));
    const a = r.source === 'trained' ? greedy : r.agent.choose(s);
    if (render) {
      netPanel.setSees(brain === 'wide' ? wideSees(game) : netSees(game)); netPanel.setNet(net, s, a, MOVES);
      netPanel.seesText = `${spec.inputs} numbers`; netPanel.brainText = 'neural network';
    }
    const out = netEnv.step(MOVES[a]);
    if (r.source === 'live') {
      r.agent.remember(s, a, out.reward, netEnv.features(new Float32Array(spec.inputs)), out.done);
      if (r.agent.steps % 400 === 0) netPanel.netChanged();
      netPanel.setMemory({size: r.agent.size, capacity: r.agent.capacity, sinceSync: r.agent.steps % r.agent.syncEvery, syncEvery: r.agent.syncEvery, learning: r.agent.size >= r.agent.warmup});
    }
    if (render) {
      netPanel.gameText = `${game.score} apple${game.score === 1 ? '' : 's'}`;
      netPanel.step({move: MOVES[a], reward: out.reward, exploration: r.source === 'live' ? r.agent.exploration : 0, explored: a !== greedy});
    }
    if (out.done) {
      scores.push(game.score); r.games++;
      if (scores.length > 5000) scores.splice(0, scores.length - 5000);
      netEnv.reset(); game = netEnv.game;
      updateAgentStats(); drawChart(); refreshPanel();
    }
  }
  function agentStep(render) {
    if (isNet(brain)) { netStep(render); return; }
    const key = Snake.stateKey(Snake.signals(game)), row = agent.q[key];
    if (render) panel.setSees(seesFrom(game));
    const result = Snake.agentStep(agent, game);
    if (render) {
      const move = game.dir, a = MOVES.indexOf(move);
      const best = row ? MOVES.filter(m => m !== Snake.OPPOSITE[move]).reduce((b, m) => row[m] > row[b] ? m : b, move) : move;
      panel.setTable(Viz.rowsFromObject(agent.q, MOVES), MOVES, key, a);
      panel.gameText = `${game.score} apple${game.score === 1 ? '' : 's'}`;
      panel.seesText = '11 yes/no signals'; panel.brainText = `${fmt(Object.keys(agent.q).length)} situations`;
      panel.step({move, reward: agent.lastReward, exploration: agent.exploration, explored: !!row && row[best] > row[move]});
    }
    if (result === 'died' || Snake.starving(game)) endAgentGame();
  }

  document.querySelectorAll('[data-speed]').forEach(b => b.addEventListener('click', () => {
    speed = Number(b.dataset.speed);
    document.querySelectorAll('[data-speed]').forEach(o => o.setAttribute('aria-pressed', o === b));
  }));
  $('train').addEventListener('click', () => {
    for (let i = 0; i < 500; i++) scores.push(Snake.playGame(agent, true, Math.random, edges === 'wrap'));
    game = fresh(); updateAgentStats(); drawChart(); refreshPanel(); draw();
  });
  $('reset').addEventListener('click', () => {
    if (isNet(brain)) {
      netRuns[brain][edges] = {agent: new NN.DQNAgent(NETS[brain].inputs, MOVES, netOptions(brain)), scores: [], games: 0, source: 'live'};
      scores = netRuns[brain][edges].scores; startNetGame(); netPanel.netChanged();
      updateAgentStats(); drawChart(); refreshPanel(); draw();
      return;
    }
    agent = runs[edges].agent = Snake.newAgent(); scores = runs[edges].scores = []; game = fresh();
    source[edges] = 'live';
    updateAgentStats(); drawChart(); refreshPanel(); draw();
  });
  $('pretrained').addEventListener('click', async () => {
    if (isNet(brain)) { useNetTrained(edges).catch(error => console.warn('Could not load the trained network', error)); return; }
    try {
      const type = edges, brain = await loadTrained(type);
      const next = Snake.newAgent({exploration: 0.01});
      next.q = JSON.parse(JSON.stringify(brain.q));
      next.games = brain.games;
      runs[type] = {agent: next, scores: []};
      source[type] = 'trained';
      if (type !== edges) return;
      agent = next; scores = runs[type].scores; game = fresh();
      updateAgentStats(); drawChart(); refreshPanel(); draw();
    } catch (error) { console.warn('Could not load the trained agent', error); }
  });

  // ---- Chart -------------------------------------------------------------------------
  const chart = $('chart'), cx = chart.getContext('2d');
  function drawChart() {
    if (mode !== 'agent') return;
    const dpr = fit(chart), w = chart.width, h = chart.height, pad = 6 * dpr;
    cx.clearRect(0, 0, w, h);
    cx.strokeStyle = colors.line; cx.lineWidth = dpr;
    cx.beginPath(); cx.moveTo(0, h - .5); cx.lineTo(w, h - .5); cx.stroke();
    const data = scores.slice(-400);
    if (!data.length) {
      cx.fillStyle = colors.teal; cx.font = `${12 * dpr}px Code, monospace`;
      cx.fillText('NO GAMES YET', 0, h / 2);
      return;
    }
    const top = Math.max(10, ...data), x = i => data.length < 2 ? w / 2 : (i / (data.length - 1)) * w;
    const y = v => h - pad - (v / top) * (h - pad * 2);
    cx.fillStyle = colors.line;
    data.forEach((v, i) => { cx.fillRect(x(i) - dpr, y(v) - dpr, 2 * dpr, 2 * dpr); });
    cx.strokeStyle = colors.accent; cx.lineWidth = 2 * dpr;
    cx.beginPath();
    let sum = 0;
    data.forEach((v, i) => {
      sum += v; if (i >= 50) sum -= data[i - 50];
      const avg = sum / Math.min(i + 1, 50);
      cx[i ? 'lineTo' : 'moveTo'](x(i), y(avg));
    });
    cx.stroke();
    cx.fillStyle = colors.teal; cx.font = `${11 * dpr}px Code, monospace`;
    cx.fillText(String(top), 0, 11 * dpr);
  }

  // ---- Main loop ------------------------------------------------------------------------
  function frame(now) {
    timer = 0;
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    if (mode === 'play') {
      if (!playing || paused) { last = 0; return; }
      acc += dt * playSpeed();
      while (acc >= 1 && playing) { acc -= 1; playStep(); }
    } else {
      acc += dt * speed;
      let n = 0;
      while (acc >= 1 && n < 400) { acc -= 1; n++; agentStep(acc < 1); }
    }
    draw();
    if (!document.hidden) timer = requestAnimationFrame(frame);
  }
  function loop() { if (!timer) { last = 0; acc = 0; timer = requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (mode === 'play' && playing && !paused) { paused = true; showOverlay('Paused', 'Your snake is waiting.', 'Resume', 'Space to carry on'); } }
    else loop();
  });
  new ResizeObserver(() => { draw(); drawChart(); drawCompare(); }).observe(canvas);

  // ---- Switching game type ---------------------------------------------------------
  function setEdges(next) {
    edges = next;
    store.set('snake-edges', next);
    document.querySelectorAll('[data-edges]').forEach(b => b.setAttribute('aria-pressed', b.dataset.edges === next));
    $('edges-note').textContent = next === 'wrap'
      ? 'With wormholes, leaving one edge brings you back on the opposite side; only running into yourself ends the game.'
      : 'With deadly walls, touching the border ends the game, just like running into yourself.';
    best = store.get(bestKey(), 0); $('p-best').textContent = best;
    agent = runs[next].agent; scores = isNet(brain) ? netRuns[brain][next].scores : runs[next].scores;
    loadTrained(next).then(t => {
      if (edges !== next) return;
      $('p-agent').textContent = t.best;
      $('agent-claim').textContent = `The pre-trained agent averages about ${Math.round(t.avg)} apples a game with ${next === 'wrap' ? 'wormholes' : 'deadly walls'}.`;
    }).catch(() => {});
    setMode(mode);
  }
  document.querySelectorAll('[data-edges]').forEach(b => b.addEventListener('click', () => setEdges(b.dataset.edges)));
  function setBrain(next) {
    brain = next; store.set('snake-brain', next);
    document.querySelectorAll('[data-brain]').forEach(b => b.setAttribute('aria-pressed', b.dataset.brain === next));
    scores = isNet(next) ? netRuns[next][edges].scores : runs[edges].scores;
    setMode(mode);
  }
  document.querySelectorAll('[data-brain]').forEach(b => b.addEventListener('click', () => setBrain(b.dataset.brain)));

  // ---- Experiment: which game type is learned better ---------------------------------
  let curves = null;
  const cmp = $('cmp-chart'), cc = cmp.getContext('2d');
  function drawCompare() {
    if (mode !== 'agent' || !curves) return;
    const dpr = fit(cmp), w = cmp.width, h = cmp.height, pad = 8 * dpr;
    cc.clearRect(0, 0, w, h);
    cc.strokeStyle = colors.line; cc.lineWidth = dpr;
    cc.beginPath(); cc.moveTo(0, h - .5); cc.lineTo(w, h - .5); cc.stroke();
    // tables (solid) over their 1,000 games; networks (dashed) over their offline training run
    const nets = netCurves || {}, wides = wideCurves || {}, all = [...Object.values(nets), ...Object.values(wides)];
    const maxGames = Math.max(curves.games, ...all.map(c => c[c.length - 1][0]));
    const top = Math.ceil(Math.max(...curves.walls, ...curves.wrap, ...all.flatMap(c => c.map(p => p[1]))) / 10) * 10;
    const n = curves.walls.length, y = v => h - pad - (v / top) * (h - pad * 2 - 12 * dpr);
    for (const [type, color] of [['walls', colors.teal], ['wrap', colors.accent]]) {
      cc.strokeStyle = color; cc.lineWidth = 2 * dpr; cc.beginPath();
      curves[type].forEach((v, i) => cc[i ? 'lineTo' : 'moveTo'](((i + 1) / n) * (curves.games / maxGames) * w, y(v)));
      cc.stroke();
      if (nets[type]) {
        cc.setLineDash([6 * dpr, 4 * dpr]); cc.beginPath();
        nets[type].forEach(([g, v], i) => cc[i ? 'lineTo' : 'moveTo']((g / maxGames) * w, y(v)));
        cc.stroke(); cc.setLineDash([]);
      }
      if (wides[type]) {
        cc.setLineDash([1.5 * dpr, 3 * dpr]); cc.lineWidth = 2.5 * dpr; cc.lineCap = 'round'; cc.beginPath();
        wides[type].forEach(([g, v], i) => cc[i ? 'lineTo' : 'moveTo']((g / maxGames) * w, y(v)));
        cc.stroke(); cc.setLineDash([]); cc.lineCap = 'butt';
      }
    }
    cc.fillStyle = colors.teal; cc.font = `${11 * dpr}px Code, monospace`;
    cc.fillText(`${top} APPLES`, 0, 11 * dpr);
    cc.textAlign = 'right'; cc.fillText(`${maxGames.toLocaleString('en-GB')} GAMES`, w, h - 4 * dpr); cc.textAlign = 'left';
  }
  let netCurves = null, wideCurves = null;
  Promise.all([loadNetwork('walls', 'wide'), loadNetwork('wrap', 'wide')]).then(([walls, wrap]) => {
    wideCurves = {walls: walls.curve, wrap: wrap.curve};
    for (const [type, d] of [['walls', walls], ['wrap', wrap]]) { $('c-wide-' + type).textContent = d.test.toFixed(1); $('c-widebest-' + type).textContent = d.best; }
    drawCompare(); refreshPanel();
  }).catch(error => console.warn('Could not load the wide-view networks', error));
  Promise.all([loadNetwork('walls', 'net'), loadNetwork('wrap', 'net')]).then(([walls, wrap]) => {
    netCurves = {walls: walls.curve, wrap: wrap.curve};
    for (const [type, d] of [['walls', walls], ['wrap', wrap]]) { $('c-net-' + type).textContent = d.test.toFixed(1); $('c-netbest-' + type).textContent = d.best; }
    drawCompare(); refreshPanel();
  }).catch(error => console.warn('Could not load the networks', error));
    Promise.all([fetch('curves.json?v=1').then(r => r.json()), loadTrained('walls'), loadTrained('wrap')]).then(([c, walls, wrap]) => {
    curves = c; refreshPanel();
    $('cmp-runs').textContent = c.runs; $('cmp-games').textContent = c.games.toLocaleString('en-GB');
    for (const [type, t] of [['walls', walls], ['wrap', wrap]]) {
      const late = c[type].slice(c[type].length / 2);
      $('c-learn-' + type).textContent = (late.reduce((a, b) => a + b, 0) / late.length).toFixed(1);
      $('c-avg-' + type).textContent = t.avg.toFixed(1);
      $('c-best-' + type).textContent = t.best;
    }
    drawCompare();
  }).catch(error => console.warn('Could not load the comparison', error));

  readColors();
  document.querySelectorAll('[data-brain]').forEach(b => b.setAttribute('aria-pressed', b.dataset.brain === brain));
  setEdges(edges);
})();
