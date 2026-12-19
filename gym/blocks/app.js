'use strict';

(() => {
  const {W, H, TURNS, NAMES} = Blocks;
  const COLS = 12;                                   // the canvas: the well (8 columns) plus a side panel
  const $ = id => document.getElementById(id);
  const stage = $('stage'), canvas = $('board'), ctx = canvas.getContext('2d'), overlay = $('overlay');
  const display = GymDisplay.mount(canvas, 'blocks', () => draw());
  const TABLE_OPTIONS = {learningRate: 0.1, discount: 0.95, exploration: 0.5, explorationDecay: 0.99, minExploration: 0.01};
  const NET_OPTIONS = {hidden: [32, 32], discount: 0.95, lr: 1e-3, batch: 64, warmup: 500, syncEvery: 500, epsSteps: 10000, epsEnd: 0.001, capacity: 20000};
  const BRICK = {I: '#c4473a', O: '#4a79c4', T: '#d9a03b', S: '#8a64bd', Z: '#3f9c8f', J: '#d4743a', L: '#6b9a3e'};
  const fmt = n => Math.round(n).toLocaleString('en-GB');
  const avg = a => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);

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
    readColors(); draw(); drawChart(); drawExperiment();
  });
  function fit(c) {
    const dpr = Math.min(devicePixelRatio || 1, 2), box = c.getBoundingClientRect();
    const w = Math.round(box.width * dpr), h = Math.round(box.height * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return dpr;
  }

  // ---- State ---------------------------------------------------------------------------------
  // kind: 'trained' or 'net' (neural networks), 'tidy' or 'simple' (lookup tables)
  let mode = 'agent', kind = 'trained', speed = 15;
  let network = null, judge = null;                  // judge: an agent that plays the trained network without learning
  const isNet = () => kind === 'trained' || kind === 'net';
  let env = new Blocks.BlocksEnv({view: 'tidy'});
  let agent = {episodes: 0};
  let games = [];                                     // rows cleared in each game the agent played
  let prevAfter = null;                               // the previous afterstate (features or table key)
  let placed = null;                                  // the last brick placed, briefly highlighted

  // ---- Drawing ----------------------------------------------------------------------------------
  function square(x, y, s, fill, pal, retro, alpha = 1) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = fill; ctx.fillRect(x, y, s, s);
    const e = Math.max(1, Math.round(s * .14));
    ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(x, y, s, e); ctx.fillRect(x, y, e, s);
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(x, y + s - e, s, e); ctx.fillRect(x + s - e, y, e, s);
    if (!retro) { ctx.strokeStyle = pal.paper; ctx.lineWidth = 1; ctx.strokeRect(x + .5, y + .5, s - 1, s - 1); }
    ctx.globalAlpha = 1;
  }
  function draw() {
    const retro = display.fit(COLS * 16);
    if (!retro) fit(canvas);
    const pal = display.palette(colors);
    const cw = canvas.width, ch = canvas.height, s = Math.floor(Math.min(cw / COLS, ch / H));
    const ox = Math.floor((cw - s * COLS) / 2), oy = Math.floor((ch - s * H) / 2);
    ctx.imageSmoothingEnabled = !retro;
    ctx.fillStyle = pal.paper; ctx.fillRect(0, 0, cw, ch);
    // the well
    ctx.fillStyle = pal.grid; ctx.globalAlpha = .45; ctx.fillRect(ox, oy, s * W, s * H); ctx.globalAlpha = 1;
    ctx.strokeStyle = pal.line; ctx.lineWidth = 1;
    for (let x = 1; x < W; x++) { ctx.beginPath(); ctx.moveTo(ox + x * s + .5, oy); ctx.lineTo(ox + x * s + .5, oy + H * s); ctx.globalAlpha = .35; ctx.stroke(); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = pal.ink; ctx.fillRect(ox + W * s, oy, Math.max(1, s * .08), H * s);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const v = env.board[y * W + x];
      if (v) square(ox + x * s, oy + y * s, s, BRICK[NAMES[v - 1]], pal, retro);
    }
    // the brick a person is steering, with a faint outline where it would land
    if (env.active && mode === 'play') {
      const a = env.active, cells = env.cells(), gy = env.ghostRow();
      ctx.strokeStyle = pal.ink; ctx.globalAlpha = .45; ctx.lineWidth = Math.max(1, s * .08);
      for (const [cx, cy] of cells) ctx.strokeRect(ox + (a.x + cx) * s + 2, oy + (gy + cy) * s + 2, s - 4, s - 4);
      ctx.globalAlpha = 1;
      for (const [cx, cy] of cells) if (a.y + cy >= 0) square(ox + (a.x + cx) * s, oy + (a.y + cy) * s, s, BRICK[env.piece], pal, retro);
    }
    // the brick an agent just placed
    if (placed && mode === 'agent' && speed < 100) {
      const fade = Math.max(0, 1 - (performance.now() - placed.at) / 500);
      if (fade > 0) {
        ctx.strokeStyle = pal.accent; ctx.lineWidth = Math.max(1, s * .12); ctx.globalAlpha = fade;
        for (const [x, y] of placed.cells) ctx.strokeRect(ox + x * s + 1, oy + y * s + 1, s - 2, s - 2);
        ctx.globalAlpha = 1;
      }
    }
    // side panel: next brick and counters
    const px = ox + (W + .6) * s, fs = Math.max(retro ? 7 : 9, Math.round(s * .42));
    ctx.fillStyle = pal.teal; ctx.font = `${fs}px Code, monospace`; ctx.textBaseline = 'top';
    ctx.fillText('NEXT', px, oy + s * .4);
    const nt = TURNS[env.next][0], ns = Math.floor(s * .75);
    for (const [cx, cy] of nt.cells) square(Math.round(px + cx * ns), Math.round(oy + s * 1.4 + cy * ns), ns, BRICK[env.next], pal, retro);
    const rows = [['ROWS', fmt(env.lines)], mode === 'play' ? ['SCORE', fmt(env.score)] : ['BRICKS', fmt(env.pieces)]];
    rows.forEach(([k, v], i) => {
      ctx.fillStyle = pal.teal; ctx.font = `${fs}px Code, monospace`; ctx.fillText(k, px, oy + s * (4.6 + i * 2.6));
      ctx.fillStyle = pal.ink; ctx.font = `${Math.round(fs * 1.5)}px Code, monospace`; ctx.fillText(v, px, oy + s * (5.4 + i * 2.6));
    });
    ctx.textBaseline = 'alphabetic';
  }

  // ---- Inside the agent ----------------------------------------------------------------------------
  const panel = new Viz.Panel($('inside'), {brain: 'table'});
  const netPanel = new Viz.Panel($('inside-net'), {brain: 'net', memory: true});
  const notes = {
    trained: 'A neural network trained offline with the code on this page, then loaded here. For every place the brick could land it looks at the well that would be left (rows cleared, holes, height, bumpiness, deep wells, and each column\'s height: 16 numbers) and scores it. It picks the best score.',
    net: 'A fresh neural network learning in your browser. Its first few hundred games end within a few dozen bricks while it explores; on Very fast it usually takes off after about 500 games, a few minutes in.',
    tidy: 'A lookup table that sorts each possible well into a bucket by rows cleared, holes, height and bumpiness, in coarse steps, and learns a score for each bucket.',
    simple: 'A lookup table that only knows how tall the stack would be, so all it can learn is to keep the stack low.',
  };
  const say = o => `turn ${o.turn}, column ${o.x + 1}`;
  function sees(o, n) {
    const m = o.measure;
    return [{label: 'Options', value: n}, {label: 'Rows cleared', value: m.lines, on: m.lines > 0}, {label: 'Holes', value: m.holes, on: m.holes > 0},
      {label: 'Tallest column', value: m.max}, {label: 'Bumpiness', value: m.bump}];
  }
  function curveOf(list, bin = 10) {
    const c = [];
    for (let i = 0; i + bin <= list.length; i += bin) c.push(avg(list.slice(i, i + bin)));
    return c;
  }
  function refreshPanel() {
    $('inside').hidden = isNet(); $('inside-net').hidden = !isNet();
    const curve = curveOf(games), top = Math.max(1, ...curve);
    const now = curve.length ? ` · ${curve[curve.length - 1].toFixed(1)} rows per game` : '';
    if (kind === 'trained') {
      netPanel.setStatus({live: false, text: 'Pre-trained offline',
        train: network ? `${fmt(network.bricks)} bricks · ${fmt(network.games)} games · test: ${network.test.toFixed(0)} rows per game` : 'loading…',
        curve: network ? (m => network.curve.map(p => p[2] / m))(Math.max(...network.curve.map(p => p[2]))) : []});
      netPanel.setBrainLabel('16 → 32 → 32 → 1 score');
    } else if (kind === 'net') {
      netPanel.setStatus({live: true, text: 'Learning live', train: `${fmt(agent.steps)} bricks · ${fmt(games.length)} games${now}`, curve: curve.map(v => v / top)});
      netPanel.setBrainLabel('16 → 32 → 32 → 1 score · fresh weights');
    } else {
      panel.setStatus({live: true, text: 'Learning live', train: `${fmt(agent.episodes)} games${now}`, curve: curve.map(v => v / top)});
      panel.setBrainLabel(`${fmt(agent.v.size)} kinds of well × 1 score`);
    }
    $('kind-note').textContent = notes[kind];
    $('train').hidden = isNet(); $('reset').hidden = kind === 'trained';
  }

  // ---- Watching the agent learn ---------------------------------------------------------------------
  function agentTick(render) {
    if (kind === 'trained' && !judge) return;
    const options = env.afterstates();
    const brain = kind === 'trained' ? judge : agent;
    let out, o = null;
    if (!options.length) out = env.step(env.actions[0]);
    else {
      const learning = kind !== 'trained';
      const i = brain.choose(options, learning);
      o = options[i];
      if (learning) brain.learn(prevAfter, o);
      prevAfter = isNet() ? o.features : o.key;
      placed = {cells: TURNS[env.piece][o.turn].cells.map(([cx, cy]) => [o.x + cx, o.y + cy]), at: performance.now()};
      if (render) {
        const p = isNet() ? netPanel : panel;
        p.setSees(sees(o, options.length));
        if (isNet()) {
          p.setNet(brain.net, o.features, 0, ['score']); p.seesText = '16 numbers each'; p.brainText = 'neural network';
          if (kind === 'net') p.setMemory({size: agent.size, capacity: agent.capacity, sinceSync: agent.updates % agent.syncEvery, syncEvery: agent.syncEvery, learning: agent.size >= agent.warmup});
        } else {
          p.setTable(Array.from(agent.v, ([k, v]) => [k, [v]]), ['score'], o.key, 0);
          p.seesText = kind === 'simple' ? 'stack height' : 'holes, height, bumps'; p.brainText = `${fmt(agent.v.size)} kinds of well`;
        }
      }
      const best = options.reduce((b, x, k) => (brain.score(x) > brain.score(options[b]) ? k : b), 0);
      out = env.step(o.action);
      if (render) {
        const p = isNet() ? netPanel : panel;
        p.gameText = `${env.lines} rows`;
        p.step({move: say(o), reward: out.reward, exploration: kind === 'trained' ? 0 : brain.exploration, explored: brain.score(options[best]) > brain.score(o) + 1e-9});
      }
    }
    if (kind === 'net' && agent.steps % 300 === 0) netPanel.netChanged();
    $('a-now').textContent = env.lines;
    if (out.done) {
      if (kind !== 'trained') brain.endEpisode();
      games.push(env.lines);
      if (games.length > 20000) games.splice(0, games.length - 20000);
      env.reset(); prevAfter = null; placed = null;
      updateAgentStats(); drawChart(); refreshPanel();
    }
  }
  function updateAgentStats() {
    $('a-games').textContent = fmt(games.length);
    const recent = games.slice(-20);
    $('a-lines').textContent = recent.length ? avg(recent).toFixed(1) : '–';
    $('a-now').textContent = env.lines;
  }
  function newAgent() {
    env = new Blocks.BlocksEnv({view: kind === 'simple' ? 'simple' : 'tidy'});
    agent = kind === 'net' ? new GymAfterstate.NetAgent(Blocks.FEATURES, NET_OPTIONS)
      : kind === 'trained' ? {episodes: 0} : new GymAfterstate.TableAgent(TABLE_OPTIONS);
    netPanel.netChanged();
    games = []; prevAfter = null; placed = null;
    updateAgentStats(); drawChart(); refreshPanel(); draw();
  }
  $('train').addEventListener('click', () => {
    for (let i = 0; i < 200; i++) { GymAfterstate.runEpisode(env, agent); games.push(env.lines); }
    env.reset(); prevAfter = null; updateAgentStats(); drawChart(); refreshPanel(); draw();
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
  fetch('network.json?v=1').then(r => r.json()).then(data => {
    network = {...data, net: NN.MLP.fromJSON(data.net)};
    judge = new GymAfterstate.NetAgent(Blocks.FEATURES, {hidden: data.options.hidden, discount: data.options.discount});
    judge.net = network.net;
    netPanel.netChanged(); refreshPanel(); showNetworkResults();
  }).catch(error => console.warn('Could not load the trained network', error));

  function lineChart(c, g, series, emptyText, maxX) {
    const dpr = fit(c), w = c.width, h = c.height, top = 18 * dpr, pad = 8 * dpr;
    g.clearRect(0, 0, w, h);
    g.strokeStyle = colors.line; g.lineWidth = dpr;
    g.beginPath(); g.moveTo(0, h - pad + .5); g.lineTo(w, h - pad + .5); g.stroke();
    g.font = `${11 * dpr}px Code, monospace`; g.fillStyle = colors.teal;
    if (!series.some(s => s.points.length > 1)) { g.fillText(emptyText, 0, h / 2); return; }
    const peak = Math.max(10, ...series.flatMap(s => s.points.map(p => p[1])));
    const scale = Math.pow(10, Math.floor(Math.log10(peak))), ceil = Math.ceil(peak / scale) * scale;
    const y = v => h - pad - (v / ceil) * (h - pad - top);
    for (const s of series) {
      if (s.points.length < 2) continue;
      g.strokeStyle = s.color; g.lineWidth = 2 * dpr; g.beginPath();
      s.points.forEach(([x, v], i) => g[i ? 'lineTo' : 'moveTo']((x / maxX) * w, y(v)));
      g.stroke();
    }
    g.fillStyle = colors.teal; g.fillText(`${fmt(ceil)} ROWS`, 0, 11 * dpr);
  }
  const chart = $('chart'), gc = chart.getContext('2d');
  function drawChart() {
    if (mode !== 'agent') return;
    const bins = curveOf(games);
    const color = isNet() ? colors.ink : kind === 'tidy' ? colors.teal : colors.accent;
    lineChart(chart, gc, [{color, points: bins.map((v, i) => [i, v])}], games.length ? 'PLAYING THE FIRST 20 GAMES' : 'NO GAMES YET', Math.max(1, bins.length - 1));
  }

  // ---- Playing it yourself ----------------------------------------------------------------------------
  const game = {running: false, best: 0, fallAt: 0};
  try { game.best = Number(localStorage.getItem('brick-fall-best')) || 0; } catch {}
  const fallEvery = () => Math.max(110, 650 - env.lines * 18);
  function showPlayStats() {
    $('p-lines').textContent = fmt(env.lines);
    $('p-score').textContent = fmt(env.score);
    $('p-best').textContent = fmt(game.best);
  }
  function resetMatch() {
    env = new Blocks.BlocksEnv({limit: Infinity});
    env.spawn();
    game.running = false;
    $('ov-title').textContent = 'Brick Fall';
    $('ov-text').textContent = '← → move, ↑ turns, ↓ drops faster, space drops at once. On a phone, swipe sideways to move, tap to turn, swipe down to drop.';
    $('ov-btn').textContent = 'Start'; overlay.hidden = false;
    showPlayStats(); draw();
  }
  function startMatch() {
    if (env.result) resetMatch();
    game.running = true; overlay.hidden = true; game.fallAt = performance.now() + fallEvery();
    const box = canvas.getBoundingClientRect();
    if (matchMedia('(hover: none)').matches) scrollTo({top: scrollY + box.top - 12, behavior: 'smooth'});
    loop();
  }
  $('ov-btn').addEventListener('click', startMatch);
  function afterLock(out) {
    if (!out) return;
    showPlayStats();
    if (out.done) {
      game.running = false;
      game.best = Math.max(game.best, env.lines);
      try { localStorage.setItem('brick-fall-best', game.best); } catch {}
      $('ov-title').textContent = 'The well is full';
      $('ov-text').textContent = `${fmt(env.lines)} rows cleared, ${fmt(env.score)} points, ${fmt(env.pieces)} bricks.`;
      $('ov-btn').textContent = 'Play again'; overlay.hidden = false;
    }
  }
  function act(k) {
    if (mode !== 'play') return;
    if (!game.running) { if (!env.result && overlay.hidden === false) startMatch(); return; }
    if (k === 'left') env.move(-1);
    else if (k === 'right') env.move(1);
    else if (k === 'turn') env.turn();
    else if (k === 'down') { afterLock(env.tick()); game.fallAt = performance.now() + fallEvery(); }
    else if (k === 'drop') { afterLock(env.hardDrop()); game.fallAt = performance.now() + fallEvery(); }
    draw();
  }
  const keyMap = {ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right', ArrowUp: 'turn', w: 'turn', W: 'turn', x: 'turn', X: 'turn',
    ArrowDown: 'down', s: 'down', S: 'down', ' ': 'drop'};
  addEventListener('keydown', e => {
    if (mode !== 'play' || !(e.key in keyMap)) return;
    e.preventDefault(); act(keyMap[e.key]);
  });
  let touch = null;
  canvas.addEventListener('pointerdown', e => { if (mode === 'play') { touch = {x: e.clientX, y: e.clientY, moved: false, t: performance.now()}; canvas.setPointerCapture(e.pointerId); } });
  canvas.addEventListener('pointermove', e => {
    if (!touch) return;
    const step = canvas.getBoundingClientRect().width / COLS;
    const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
    if (Math.abs(dx) >= step * .8) { act(dx < 0 ? 'left' : 'right'); touch.x = e.clientX; touch.moved = true; }
    else if (dy > step * 2.5 && !touch.dropped) { act('drop'); touch.dropped = touch.moved = true; }
  });
  canvas.addEventListener('pointerup', () => { if (touch && !touch.moved && performance.now() - touch.t < 300) act('turn'); touch = null; });
  canvas.addEventListener('pointercancel', () => { touch = null; });
  document.querySelectorAll('[data-key]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); act(b.dataset.key); }));

  // ---- Modes ------------------------------------------------------------------------------------------
  let watchState = null;
  function setMode(next) {
    mode = next; stage.dataset.mode = next;
    $('tab-play').setAttribute('aria-selected', next === 'play');
    $('tab-agent').setAttribute('aria-selected', next === 'agent');
    if (next === 'play') { watchState = {env, agent, games, prevAfter}; resetMatch(); }
    else {
      game.running = false; overlay.hidden = true;
      if (watchState) ({env, agent, games, prevAfter} = watchState);
      updateAgentStats(); drawChart(); drawExperiment(); refreshPanel();
    }
    loop();
  }
  $('tab-play').addEventListener('click', () => setMode('play'));
  $('tab-agent').addEventListener('click', () => setMode('agent'));

  // ---- Experiment: what should the agent look at? -------------------------------------------------------
  const RUNS = 3, GAMES = 600, BIN = 50;
  let experiment = null;
  const ex = $('exp-chart'), ec = ex.getContext('2d');
  function drawExperiment() {
    if (mode !== 'agent') return;
    const series = [];
    if (experiment) for (const [type, color] of [['tidy', colors.teal], ['simple', colors.accent]])
      series.push({color, points: experiment[type].curve.map((v, i) => [(i + .5) * BIN, v])});
    if (network) series.push({color: colors.ink, points: network.curve.filter(p => p[0] <= GAMES).map(p => [p[0], p[2]])});
    lineChart(ex, ec, series, 'NOT RUN YET', GAMES);
    if (series.length) {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      ec.textAlign = 'right'; ec.fillStyle = colors.teal;
      ec.fillText(`${GAMES} GAMES`, ex.width, ex.height - 12 * dpr); ec.textAlign = 'left';
    }
  }
  function showNetworkResults() {
    if (!network) return;
    const late = network.curve.filter(p => p[0] <= GAMES).slice(-2).map(p => p[2]);
    $('e-final-net').textContent = late.length ? avg(late).toFixed(1) : '–';
    $('e-test-net').textContent = network.test.toFixed(0);
    drawExperiment();
  }
  function runExperiment() {
    const button = $('run-exp'); button.disabled = true;
    const bins = GAMES / BIN, result = {};
    for (const t of ['tidy', 'simple']) result[t] = {sum: new Array(bins).fill(0), tail: 0, states: 0};
    const jobs = [];
    for (let r = 0; r < RUNS; r++) jobs.push('tidy', 'simple');
    let done = 0, current = null;
    const work = () => {
      const t0 = performance.now();
      while (done < jobs.length && performance.now() - t0 < 40) {
        if (!current) current = {type: jobs[done], e: new Blocks.BlocksEnv({view: jobs[done]}), a: new GymAfterstate.TableAgent(TABLE_OPTIONS), i: 0};
        const {type, e, a} = current, res = result[type];
        GymAfterstate.runEpisode(e, a);
        res.sum[Math.floor(current.i / BIN)] += e.lines;
        if (current.i >= GAMES - 100) res.tail += e.lines;
        if (++current.i === GAMES) { res.states += a.v.size; done++; current = null; }
      }
      $('exp-status').textContent = done < jobs.length ? `Training table ${done + 1} of ${jobs.length}…` : `Done: ${jobs.length} tables trained`;
      if (done < jobs.length) { setTimeout(work, 0); return; }
      for (const t of ['tidy', 'simple']) {
        const res = result[t];
        res.curve = res.sum.map(v => v / (RUNS * BIN));
        $('e-states-' + t).textContent = fmt(res.states / RUNS) + ' kinds of well';
        $('e-final-' + t).textContent = (res.tail / (RUNS * 100)).toFixed(1);
      }
      experiment = result; button.disabled = false; drawExperiment();
    };
    work();
  }
  $('run-exp').addEventListener('click', runExperiment);

  // ---- Loop ---------------------------------------------------------------------------------------------
  let timer = 0, last = 0, acc = 0;
  function frame(now) {
    timer = 0;
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    if (mode === 'agent') {
      acc += dt * speed;
      let n = 0;
      const t0 = performance.now();
      while (acc >= 1 && performance.now() - t0 < 30) { acc -= 1; n++; agentTick(acc < 1); }
      if (acc > 30) acc = 0;
      draw();
    } else if (game.running) {
      if (now >= game.fallAt) { afterLock(env.tick()); game.fallAt = now + fallEvery(); }
      draw();
    } else { draw(); last = 0; return; }
    if (!document.hidden) timer = requestAnimationFrame(frame);
  }
  function loop() { if (!timer) { last = 0; acc = 0; timer = requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && mode === 'play' && game.running) {
      game.running = false;
      $('ov-title').textContent = 'Paused'; $('ov-text').textContent = 'The brick is waiting.'; $('ov-btn').textContent = 'Resume'; overlay.hidden = false;
    }
    if (!document.hidden) loop();
  });
  new ResizeObserver(() => { draw(); drawChart(); drawExperiment(); }).observe(canvas);

  readColors();
  setMode('agent');
})();
