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
    readColors(); draw(1); drawChart(); drawExperiment();
  });
  function fit(c) {
    const dpr = Math.min(devicePixelRatio || 1, 2), box = c.getBoundingClientRect();
    const w = Math.round(box.width * dpr), h = Math.round(box.height * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return dpr;
  }

  // ---- State ---------------------------------------------------------------------------------
  // kind: 'trained' or 'net' (neural networks), 'near' or 'simple' (lookup tables)
  let mode = 'agent', kind = 'trained', speed = 30;
  let network = null;
  const isNet = () => kind === 'trained' || kind === 'net';
  let env = new Chase.ChaseEnv({view: 'near'});
  let agent = {episodes: 0};
  let attempts = [];                         // {eaten, cleared} for each attempt the agent played
  let prev = snapshot(env);
  function snapshot(e) { return {hx: e.hero.x, hy: e.hero.y, w: e.wisps.map(g => ({x: g.x, y: g.y}))}; }

  // ---- Drawing ----------------------------------------------------------------------------------
  // The maze itself is drawn once into a cache: walls as blocks with an outline where they meet the floor.
  let mazeCache = null;
  function mazeImage(w, h, pal, retro) {
    const key = [w, h, pal.teal, pal.grid, pal.paper, retro].join();
    if (mazeCache && mazeCache.key === key) return mazeCache.img;
    const img = document.createElement('canvas'); img.width = w; img.height = h;
    const q = img.getContext('2d'), cx = w / W, cy = h / H, lw = Math.max(1, Math.round(Math.min(cx, cy) * .12));
    q.fillStyle = pal.paper; q.fillRect(0, 0, w, h);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!Chase.wall(x, y)) continue;
      const x0 = Math.round(x * cx), y0 = Math.round(y * cy), x1 = Math.round((x + 1) * cx), y1 = Math.round((y + 1) * cy);
      q.fillStyle = pal.grid; q.fillRect(x0, y0, x1 - x0, y1 - y0);
      q.fillStyle = pal.teal;
      if (y > 0 && !Chase.wall(x, y - 1)) q.fillRect(x0, y0, x1 - x0, lw);
      if (y < H - 1 && !Chase.wall(x, y + 1)) q.fillRect(x0, y1 - lw, x1 - x0, lw);
      if (x > 0 && !Chase.wall(x - 1, y)) q.fillRect(x0, y0, lw, y1 - y0);
      if (x < W - 1 && !Chase.wall(x + 1, y)) q.fillRect(x1 - lw, y0, lw, y1 - y0);
    }
    mazeCache = {key, img};
    return img;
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
    trained: 'A neural network trained offline with the code on this page, then loaded here. For each direction it sees how close the nearest seed, lantern, wisp and pale wisp are: 22 numbers.',
    net: 'A fresh neural network learning in your browser. It usually needs around a thousand attempts before it eats most of the maze: a few minutes on Very fast.',
    near: 'A lookup table that sees, for each direction, a wall, a wisp within 5 steps, a pale wisp within 5 steps or nothing, plus which way the nearest seed is.',
    simple: 'A lookup table that sees only the walls around it and which way the nearest seed is. It cannot see the wisps at all.',
  };
  const ARROWS = {U: '↑', D: '↓', L: '←', R: '→', '?': '–'};
  function tableSees(e) {
    const [cells, seed] = e.observe().split('|');
    const word = {X: 'wall', D: 'wisp near', P: 'pale wisp', '-': 'clear'};
    return ['Up', 'Down', 'Left', 'Right'].map((n, d) => ({label: n, value: word[cells[d]], on: cells[d] === 'D' || cells[d] === 'P'}))
      .concat([{label: 'Nearest seed', value: ARROWS[seed]}]);
  }
  function netSees(e) {
    const a = e.around(), say = v => (v < 0 ? '–' : v);
    return ['↑', '↓', '←', '→'].map((n, d) => ({label: n, value: a[d] ? `seed ${say(a[d].seed)} · wisp ${say(a[d].danger)}` : 'wall'}))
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
    if (kind === 'trained') {
      netPanel.setStatus({live: false, text: 'Pre-trained offline',
        train: network ? `${fmt(network.moves)} moves · ${fmt(network.episodes)} attempts · test: ${pct(network.evaluation.eaten)} eaten, ${pct(network.evaluation.cleared)} cleared` : 'loading…',
        curve: network ? network.curve.map(p => p.avg) : []});
      netPanel.setBrainLabel('22 → 64 → 64 → 4');
    } else if (kind === 'net') {
      netPanel.setStatus({live: true, text: 'Learning live', train: `${fmt(agent.steps)} moves · ${fmt(attempts.length)} attempts${eating}`, curve});
      netPanel.setBrainLabel('22 → 64 → 64 → 4 · fresh weights');
    } else {
      panel.setStatus({live: true, text: 'Learning live', train: `${fmt(agent.episodes)} attempts${eating}`, curve});
      panel.setBrainLabel(`${fmt(agent.q.size)} situations × 4 moves`);
    }
    $('kind-note').textContent = notes[kind];
    $('train').hidden = isNet(); $('reset').hidden = kind === 'trained';
  }

  // ---- Watching the agent learn ---------------------------------------------------------------------
  function finishAttempt() {
    attempts.push({eaten: env.progress(), cleared: env.result === 'cleared'});
    if (attempts.length > 20000) attempts.splice(0, attempts.length - 20000);
    env.reset(); prev = snapshot(env);
    updateAgentStats(); drawChart(); refreshPanel();
  }
  function netTick(render) {
    prev = snapshot(env);
    const s = env.features(new Float32Array(Chase.FEATURES));
    const net = kind === 'trained' ? network.net : agent.net;
    const greedy = argmax(net.forward(s));
    const a = kind === 'trained' ? greedy : agent.choose(s);
    if (render) { netPanel.setSees(netSees(env)); netPanel.setNet(net, s, a, ACTIONS); netPanel.seesText = '22 numbers'; netPanel.brainText = 'neural network'; }
    const out = env.step(a);
    if (kind === 'net') {
      agent.remember(s, a, out.reward, env.features(new Float32Array(Chase.FEATURES)), out.done);
      if (agent.steps % 400 === 0) netPanel.netChanged();
      netPanel.setMemory({size: agent.size, capacity: agent.capacity, sinceSync: agent.steps % agent.syncEvery, syncEvery: agent.syncEvery, learning: agent.size >= agent.warmup});
    }
    if (render) {
      netPanel.gameText = `${env.left} seeds left`;
      netPanel.step({move: ACTIONS[a], reward: out.reward, exploration: kind === 'net' ? agent.exploration : 0, explored: a !== greedy});
    }
    if (out.done) finishAttempt();
  }
  function agentTick(render) {
    if (isNet()) { if (kind === 'net' || network) netTick(render); return; }
    prev = snapshot(env);
    const state = env.observe();
    if (render) panel.setSees(tableSees(env));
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
    if (out.done) { agent.endEpisode(); finishAttempt(); }
  }
  function updateAgentStats() {
    $('a-games').textContent = fmt(attempts.length);
    const recent = attempts.slice(-100);
    $('a-eaten').textContent = recent.length ? pct(recent.reduce((s, p) => s + p.eaten, 0) / recent.length) : '–';
    $('a-cleared').textContent = recent.length ? pct(recent.filter(p => p.cleared).length / recent.length) : '–';
  }
  function newAgent() {
    env = new Chase.ChaseEnv({view: kind === 'simple' ? 'simple' : 'near'});
    agent = kind === 'net' ? new NN.DQNAgent(Chase.FEATURES, ACTIONS, NET_OPTIONS)
      : kind === 'trained' ? {episodes: 0} : new Gym.QAgent(ACTIONS, TABLE_OPTIONS);
    netPanel.netChanged();
    attempts = []; prev = snapshot(env);
    updateAgentStats(); drawChart(); refreshPanel(); draw(0);
  }
  $('train').addEventListener('click', () => {
    for (let i = 0; i < 300; i++) {
      const r = Gym.runEpisode(env, agent);
      attempts.push({eaten: env.progress(), cleared: r.result === 'cleared'});
    }
    env.reset(); prev = snapshot(env); updateAgentStats(); drawChart(); refreshPanel(); draw(0);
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
    netPanel.netChanged(); refreshPanel(); showNetworkResults();
  }).catch(error => console.warn('Could not load the trained network', error));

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
    $('h-score').textContent = $('p-score').textContent = fmt(env.score);
    $('p-left').textContent = env.left;
    $('p-best').textContent = fmt(game.best);
    $('h-lives').textContent = '♥'.repeat(Math.max(0, env.livesLeft));
  }
  function resetMatch() {
    env = new Chase.ChaseEnv({lives: 3, limit: Infinity});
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
      game.best = Math.max(game.best, env.score);
      try { localStorage.setItem('lantern-maze-best', game.best); } catch {}
      $('ov-title').textContent = out.result === 'cleared' ? 'Maze cleared!' : 'Caught';
      $('ov-text').textContent = `Score ${fmt(env.score)}. ${out.result === 'cleared' ? 'Every seed eaten.' : `${env.left} seeds were left.`}`;
      $('ov-btn').textContent = 'Play again'; overlay.hidden = false;
    }
    showPlayStats();
  }
  function envOpen(d) {
    let nx = env.hero.x + DIRS[d][0], ny = env.hero.y + DIRS[d][1];
    if (nx < 0) nx = W - 1; else if (nx >= W) nx = 0;
    return !Chase.wall(nx, ny);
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
    mode = next; stage.dataset.mode = next;
    $('tab-play').setAttribute('aria-selected', next === 'play');
    $('tab-agent').setAttribute('aria-selected', next === 'agent');
    if (next === 'play') { watchState = {env, agent, attempts}; resetMatch(); }
    else {
      game.running = false; overlay.hidden = true;
      if (watchState) ({env, agent, attempts} = watchState);
      prev = snapshot(env);
      updateAgentStats(); drawChart(); drawExperiment(); refreshPanel();
    }
    loop();
  }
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
  new ResizeObserver(() => { mazeCache = null; draw(1); drawChart(); drawExperiment(); }).observe(canvas);

  readColors();
  setMode('agent');
})();
