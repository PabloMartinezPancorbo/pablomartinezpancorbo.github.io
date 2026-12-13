'use strict';

(() => {
  const {SIZE} = Snake;
  const $ = id => document.getElementById(id);
  const stage = $('stage'), canvas = $('board'), ctx = canvas.getContext('2d');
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
    readColors(); draw(); drawChart();
  });

  // ---- Drawing ------------------------------------------------------------------
  function fit(c) {
    const dpr = Math.min(devicePixelRatio || 1, 2), box = c.getBoundingClientRect();
    const w = Math.round(box.width * dpr), h = Math.round(box.height * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return dpr;
  }

  let game = Snake.newGame();
  function draw() {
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
    ctx.beginPath();
    game.snake.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo']((p.x + .5) * cell, (p.y + .5) * cell));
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
    game = Snake.newGame();
    if (next === 'play') { playing = false; showOverlay('Ready?', 'Arrow keys or WASD to steer. On a phone, swipe or use the buttons.', 'Start', 'Space to pause'); }
    else { overlay.hidden = true; updateAgentStats(); drawChart(); }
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
  let best = store.get('snake-best', 0);
  $('p-best').textContent = best;
  const playSpeed = () => Math.min(7 + game.score * 0.35, 16);   // steps per second

  function startPlay() {
    game = Snake.newGame(); queue = []; playing = true; paused = false;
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
      if (record) { best = game.score; store.set('snake-best', best); $('p-best').textContent = best; }
      showOverlay(record ? 'New best!' : 'Game over', `${game.score} apple${game.score === 1 ? '' : 's'}.`, 'Play again', 'Space to restart');
    }
  }

  // ---- Agent -------------------------------------------------------------------------
  let agent = Snake.newAgent(), scores = [], speed = 30, trainedQ = null;
  const agentBest = () => scores.length ? Math.max(...scores) : 0;
  function average(n = 50) {
    const recent = scores.slice(-n);
    return recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : 0;
  }
  function updateAgentStats() {
    $('a-games').textContent = agent.games;
    $('a-avg').textContent = scores.length ? average().toFixed(1) : '—';
    $('a-best').textContent = scores.length ? agentBest() : '—';
  }
  function endAgentGame() {
    scores.push(game.score);
    if (scores.length > 5000) scores.splice(0, scores.length - 5000);
    Snake.finishGame(agent);
    game = Snake.newGame();
    updateAgentStats(); drawChart();
  }
  function agentStep() {
    const result = Snake.agentStep(agent, game);
    if (result === 'died' || Snake.starving(game)) endAgentGame();
  }

  document.querySelectorAll('[data-speed]').forEach(b => b.addEventListener('click', () => {
    speed = Number(b.dataset.speed);
    document.querySelectorAll('[data-speed]').forEach(o => o.setAttribute('aria-pressed', o === b));
  }));
  $('train').addEventListener('click', () => {
    for (let i = 0; i < 500; i++) scores.push(Snake.playGame(agent));
    game = Snake.newGame(); updateAgentStats(); drawChart(); draw();
  });
  $('reset').addEventListener('click', () => {
    agent = Snake.newAgent(); scores = []; game = Snake.newGame();
    updateAgentStats(); drawChart(); draw();
  });
  $('pretrained').addEventListener('click', async () => {
    try {
      trainedQ = trainedQ || await (await fetch('trained.json?v=1')).json();
      agent = Snake.newAgent({exploration: 0.01});
      agent.q = JSON.parse(JSON.stringify(trainedQ.q));
      agent.games = trainedQ.games;
      scores = []; game = Snake.newGame();
      updateAgentStats(); drawChart(); draw();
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
      while (acc >= 1 && n < 400) { acc -= 1; n++; agentStep(); }
    }
    draw();
    if (!document.hidden) timer = requestAnimationFrame(frame);
  }
  function loop() { if (!timer) { last = 0; acc = 0; timer = requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (mode === 'play' && playing && !paused) { paused = true; showOverlay('Paused', 'Your snake is waiting.', 'Resume', 'Space to carry on'); } }
    else loop();
  });
  new ResizeObserver(() => { draw(); drawChart(); }).observe(canvas);

  readColors();
  setMode('play');
})();
