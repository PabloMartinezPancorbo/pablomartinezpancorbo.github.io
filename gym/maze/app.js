'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const stage = $('stage'), canvas = $('board'), ctx = canvas.getContext('2d'), overlay = $('overlay');
  const store = {
    get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} },
  };

  // ---- Theme ----------------------------------------------------------------------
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

  // ---- State --------------------------------------------------------------------------
  let walls = store.get('maze-walls', 'bump'), size = store.get('maze-size', 10);
  if (!['bump', 'deadly'].includes(walls)) walls = 'bump';
  if (![7, 10, 14].includes(size)) size = 10;
  let maze, best, env, agent, attempts = [];
  let mode = 'agent', speed = 40;

  function newMaze() {
    maze = Maze.generate(size, size, Math.random);
    best = Maze.shortest(maze);
    $('p-short').textContent = $('a-short').textContent = best;
    newAgent();
    resetPlay();
    clearExperiment();
  }
  function newAgent() {
    env = new Maze.MazeEnv(maze, walls);
    agent = new Gym.QAgent(Maze.ACTIONS);
    attempts = [];
    updateAgentStats(); drawChart(); refreshPanel(); draw();
  }

  // ---- Drawing ----------------------------------------------------------------------------
  function draw() {
    if (!maze) return;
    fit(canvas);
    const W = canvas.width, cell = W / maze.w;
    ctx.clearRect(0, 0, W, W);
    const {w, h, tiles, exit, start} = maze;
    const showBrain = mode === 'agent' && $('show-brain').checked;

    // what the agent has learned: shading by value, arrows for its preferred move
    if (showBrain) {
      let lo = Infinity, hi = -Infinity;
      for (const [, r] of agent.q) { const v = Math.max(...r); if (v < lo) lo = v; if (v > hi) hi = v; }
      if (hi > lo) {
        ctx.fillStyle = colors.teal;
        for (const [key, r] of agent.q) {
          const c = +key, v = (Math.max(...r) - lo) / (hi - lo);
          ctx.globalAlpha = 0.06 + v * 0.42;
          ctx.fillRect((c % w) * cell, ((c / w) | 0) * cell, cell, cell);
        }
        ctx.globalAlpha = 1;
      }
    }
    // trail of the current attempt
    const trail = mode === 'agent' ? env.trail : play.trail;
    ctx.fillStyle = colors.accent; ctx.globalAlpha = 0.16;
    for (const c of new Set(trail)) ctx.fillRect((c % w) * cell, ((c / w) | 0) * cell, cell, cell);
    ctx.globalAlpha = 1;

    if (showBrain) {
      ctx.strokeStyle = colors.ink; ctx.globalAlpha = 0.55; ctx.lineWidth = Math.max(cell * .07, 1); ctx.lineCap = 'round';
      for (const [key] of agent.q) {
        const a = agent.best(key);
        if (a < 0) continue;
        const c = +key, cx = (c % w + .5) * cell, cy = (((c / w) | 0) + .5) * cell;
        const [dx, dy] = Maze.MOVES[Maze.ACTIONS[a]], L = cell * .26;
        ctx.beginPath();
        ctx.moveTo(cx - dx * L, cy - dy * L); ctx.lineTo(cx + dx * L, cy + dy * L);
        ctx.lineTo(cx + dx * L * .3 - dy * L * .6, cy + dy * L * .3 - dx * L * .6);
        ctx.moveTo(cx + dx * L, cy + dy * L);
        ctx.lineTo(cx + dx * L * .3 + dy * L * .6, cy + dy * L * .3 + dx * L * .6);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // walls
    ctx.fillStyle = colors.ink;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (tiles[y * w + x]) ctx.fillRect(x * cell, y * cell, cell + .5, cell + .5);

    // start, exit and the runner
    ctx.strokeStyle = colors.teal; ctx.lineWidth = Math.max(cell * .12, 1.5);
    ctx.strokeRect((start.x + .2) * cell, (start.y + .2) * cell, cell * .6, cell * .6);
    ctx.fillStyle = colors.teal;
    ctx.fillRect((exit.x + .12) * cell, (exit.y + .12) * cell, cell * .76, cell * .76);
    const pos = mode === 'agent' ? env.pos : play.pos;
    ctx.fillStyle = colors.accent;
    ctx.fillRect((pos.x + .18) * cell, (pos.y + .18) * cell, cell * .64, cell * .64);
  }

  // ---- Chart: steps per attempt ---------------------------------------------------------------
  const chart = $('chart'), cx = chart.getContext('2d');
  function drawChart() {
    if (mode !== 'agent') return;
    const dpr = fit(chart), w = chart.width, h = chart.height, pad = 6 * dpr;
    cx.clearRect(0, 0, w, h);
    cx.strokeStyle = colors.line; cx.lineWidth = dpr;
    cx.beginPath(); cx.moveTo(0, h - .5); cx.lineTo(w, h - .5); cx.stroke();
    cx.font = `${11 * dpr}px Code, monospace`; cx.fillStyle = colors.teal;
    if (!attempts.length) { cx.fillText('NO ATTEMPTS YET', 0, h / 2); return; }
    // log scale: the first attempts can take hundreds of steps, later ones only a few dozen
    const data = attempts.slice(-300), padTop = 18 * dpr;
    const top = Math.max(best * 2, ...data.map(a => a.steps)), lo = Math.log(best * 0.8), hiL = Math.log(top);
    const x = i => data.length < 2 ? w / 2 : (i / (data.length - 1)) * w;
    const y = v => h - pad - ((Math.log(Math.min(Math.max(v, 1), top)) - lo) / (hiL - lo)) * (h - pad - padTop);
    cx.strokeStyle = colors.teal; cx.setLineDash([5 * dpr, 4 * dpr]);
    cx.beginPath(); cx.moveTo(0, y(best)); cx.lineTo(w, y(best)); cx.stroke(); cx.setLineDash([]);
    data.forEach((a, i) => {
      cx.fillStyle = a.result === 'escaped' ? colors.accent : colors.line;
      cx.fillRect(x(i) - 1.5 * dpr, y(a.steps) - 1.5 * dpr, 3 * dpr, 3 * dpr);
    });
    cx.fillStyle = colors.teal; cx.fillText(`${top} STEPS (LOG SCALE)`, 0, 11 * dpr);
  }

  function updateAgentStats() {
    $('a-eps').textContent = agent.episodes;
    const last = attempts[attempts.length - 1];
    $('a-last').textContent = !last ? '–' : last.result === 'escaped' ? `${last.steps} steps` : last.result === 'crashed' ? 'crashed' : 'gave up';
  }
  function finishAttempt(result) {
    attempts.push({steps: env.steps, result});
    if (attempts.length > 2000) attempts.splice(0, attempts.length - 2000);
    agent.endEpisode();
    env.reset();
    updateAgentStats(); drawChart(); refreshPanel();
  }
  // ---- Inside the agent ------------------------------------------------------------------------
  const panel = new Viz.Panel($('inside'), {brain: 'table'});
  const fmt = n => Math.round(n).toLocaleString('en-GB');
  function refreshPanel() {
    const done = attempts.filter(a => a.result === 'escaped');
    const lastEsc = done[done.length - 1];
    panel.setStatus({live: true, text: 'Learning live',
      train: `${fmt(agent.episodes)} attempts${lastEsc ? ` · last exit in ${lastEsc.steps} steps (best ${best})` : ''}`,
      curve: attempts.slice(-200).map(a => Math.min(a.steps, best * 6))});
    panel.setBrainLabel(`${fmt(agent.q.size)} tiles visited × 4 moves`);
  }
  function agentStep(render) {
    const state = env.observe();
    const row = agent.q.get(state);
    const a = agent.choose(state);
    const explored = !!row && row[a] < Math.max(...row);
    const out = env.step(Maze.ACTIONS[a]);
    agent.learn(state, a, out.reward, env.observe(), out.done);
    if (render) {
      const c = +state, x = c % maze.w, y = (c / maze.w) | 0;
      panel.setSees([{label: 'Tile', value: `${x}, ${y}`}, {label: 'Walls', value: 'unseen'}, {label: 'Exit', value: 'unseen'}]);
      panel.setTable(Viz.rowsFromMap(agent.q), Maze.ACTIONS, state, a);
      panel.gameText = `step ${env.steps}`; panel.seesText = 'its tile only'; panel.brainText = `${fmt(agent.q.size)} tiles`;
      panel.step({move: Maze.ACTIONS[a], reward: out.reward, exploration: agent.exploration, explored});
    }
    if (out.done) finishAttempt(out.result);
  }

  $('train').addEventListener('click', () => {
    for (let i = 0; i < 50; i++) {
      const r = Gym.runEpisode(env, agent);
      attempts.push({steps: r.steps, result: r.result});
    }
    env.reset(); updateAgentStats(); drawChart(); refreshPanel(); draw();
  });
  $('reset').addEventListener('click', newAgent);
  $('a-new').addEventListener('click', newMaze);
  $('show-brain').addEventListener('change', draw);
  document.querySelectorAll('[data-speed]').forEach(b => b.addEventListener('click', () => {
    speed = Number(b.dataset.speed);
    document.querySelectorAll('[data-speed]').forEach(o => o.setAttribute('aria-pressed', o === b));
  }));

  // ---- Play ------------------------------------------------------------------------------------
  const play = {pos: {x: 1, y: 1}, trail: [], steps: 0, bumps: 0, over: false, started: false};
  function resetPlay() {
    Object.assign(play, {pos: {...maze.start}, trail: [maze.start.y * maze.w + maze.start.x], steps: 0, bumps: 0, over: false, started: false});
    $('p-steps').textContent = 0; $('p-bumps').textContent = 0;
    if (mode === 'play') { $('ov-title').textContent = 'Ready?'; $('ov-text').textContent = 'Arrow keys or WASD to move. On a phone, swipe or use the buttons.'; $('ov-btn').textContent = 'Start'; overlay.hidden = false; }
    draw();
  }
  function startPlay() {
    if (play.over) resetPlay();
    play.started = true; overlay.hidden = true;
    const box = canvas.getBoundingClientRect();
    if (matchMedia('(hover: none)').matches) scrollTo({top: scrollY + box.top - 12, behavior: 'smooth'});
  }
  $('ov-btn').addEventListener('click', startPlay);
  $('p-new').addEventListener('click', newMaze);

  function move(dir) {
    if (mode !== 'play') return;
    if (play.over) return;
    if (!play.started) startPlay();
    const [dx, dy] = Maze.MOVES[dir], nx = play.pos.x + dx, ny = play.pos.y + dy;
    play.steps++;
    if (maze.tiles[ny * maze.w + nx]) {
      play.bumps++;
      if (walls === 'deadly') {
        play.over = true;
        $('ov-title').textContent = 'You hit a wall';
        $('ov-text').textContent = 'With deadly walls, one touch ends the attempt.';
        $('ov-btn').textContent = 'Try again'; overlay.hidden = false;
      }
    } else {
      play.pos = {x: nx, y: ny};
      play.trail.push(ny * maze.w + nx);
      if (nx === maze.exit.x && ny === maze.exit.y) {
        play.over = true;
        const perfect = play.steps === best && !play.bumps;
        $('ov-title').textContent = perfect ? 'Perfect route!' : 'You escaped';
        $('ov-text').textContent = `${play.steps} steps, ${play.bumps} wall hit${play.bumps === 1 ? '' : 's'}. The shortest route is ${best} steps.`;
        $('ov-btn').textContent = 'Play again'; overlay.hidden = false;
      }
    }
    $('p-steps').textContent = play.steps; $('p-bumps').textContent = play.bumps;
    draw();
  }
  const keys = {ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT', w: 'UP', s: 'DOWN', a: 'LEFT', d: 'RIGHT', W: 'UP', S: 'DOWN', A: 'LEFT', D: 'RIGHT'};
  addEventListener('keydown', event => {
    if (mode !== 'play' || event.metaKey || event.ctrlKey || !keys[event.key]) return;
    event.preventDefault(); move(keys[event.key]);
  });
  document.querySelectorAll('.pad button').forEach(b => b.addEventListener('click', () => move(b.dataset.dir)));
  let touch = null;
  canvas.addEventListener('pointerdown', e => { touch = {x: e.clientX, y: e.clientY}; });
  canvas.addEventListener('pointermove', e => {
    if (!touch) return;
    const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
    if (Math.hypot(dx, dy) < 20) return;
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'RIGHT' : 'LEFT') : (dy > 0 ? 'DOWN' : 'UP'));
    touch = {x: e.clientX, y: e.clientY};
  });
  addEventListener('pointerup', () => { touch = null; });

  // ---- Options --------------------------------------------------------------------------------
  function setWalls(next) {
    walls = next; store.set('maze-walls', next);
    document.querySelectorAll('[data-walls]').forEach(b => b.setAttribute('aria-pressed', b.dataset.walls === next));
    $('walls-note').textContent = next === 'bump'
      ? 'With bumping walls, hitting a wall costs you a step but you stay in the game.'
      : 'With deadly walls, touching a wall ends the attempt.';
    if (maze) { newAgent(); resetPlay(); }
  }
  document.querySelectorAll('[data-walls]').forEach(b => b.addEventListener('click', () => setWalls(b.dataset.walls)));
  document.querySelectorAll('[data-size]').forEach(b => b.addEventListener('click', () => {
    size = Number(b.dataset.size); store.set('maze-size', size);
    document.querySelectorAll('[data-size]').forEach(o => o.setAttribute('aria-pressed', o === b));
    newMaze();
  }));

  function setMode(next) {
    mode = next; stage.dataset.mode = next;
    $('tab-play').setAttribute('aria-selected', next === 'play');
    $('tab-agent').setAttribute('aria-selected', next === 'agent');
    if (next === 'play') resetPlay(); else { overlay.hidden = true; updateAgentStats(); drawChart(); drawExperiment(); }
    draw(); loop();
  }
  $('tab-play').addEventListener('click', () => setMode('play'));
  $('tab-agent').addEventListener('click', () => setMode('agent'));

  // ---- Experiment: bumping vs deadly walls on this maze ------------------------------------------
  const RUNS = 10, EPISODES = 400;
  let experiment = null;
  const ex = $('exp-chart'), ec = ex.getContext('2d');
  function clearExperiment() {
    experiment = null;
    for (const id of ['e-n-bump', 'e-n-deadly', 'e-med-bump', 'e-med-deadly']) $(id).textContent = '–';
    $('exp-status').textContent = '';
    drawExperiment();
  }
  function drawExperiment() {
    if (mode !== 'agent') return;
    const dpr = fit(ex), w = ex.width, h = ex.height, padTop = 18 * dpr, pad = 18 * dpr;
    ec.clearRect(0, 0, w, h);
    ec.strokeStyle = colors.line; ec.lineWidth = dpr;
    ec.beginPath(); ec.moveTo(0, h - pad + .5); ec.lineTo(w, h - pad + .5); ec.stroke();
    ec.font = `${11 * dpr}px Code, monospace`; ec.fillStyle = colors.teal;
    if (!experiment) { ec.fillText('NOT RUN YET', 0, h / 2); return; }
    for (const [type, color] of [['bump', colors.teal], ['deadly', colors.accent]]) {
      const curve = experiment[type].curve;
      ec.strokeStyle = color; ec.lineWidth = 2 * dpr; ec.beginPath();
      curve.forEach((v, i) => ec[i ? 'lineTo' : 'moveTo']((i / (curve.length - 1)) * w, h - pad - v * (h - pad - padTop)));
      ec.stroke();
    }
    ec.fillStyle = colors.teal; ec.fillText('100% MASTERED', 0, 11 * dpr);
    ec.textAlign = 'right'; ec.fillText(`${EPISODES} ATTEMPTS`, w, h - 3 * dpr); ec.textAlign = 'left';
  }
  function runExperiment() {
    const button = $('run-exp');
    button.disabled = true;
    const result = {bump: {mastered: []}, deadly: {mastered: []}};
    const jobs = [];
    for (const type of ['bump', 'deadly']) for (let r = 0; r < RUNS; r++) jobs.push(type);
    let done = 0;
    const work = () => {
      const t0 = performance.now();
      while (done < jobs.length && performance.now() - t0 < 30) {
        const type = jobs[done];
        const e = new Maze.MazeEnv(maze, type), a = new Gym.QAgent(Maze.ACTIONS);
        let at = -1;
        for (let i = 1; i <= EPISODES; i++) {
          Gym.runEpisode(e, a);
          if (at < 0 && Maze.greedyRoute(maze, a) === best) { at = i; break; }
        }
        result[type].mastered.push(at);
        done++;
      }
      $('exp-status').textContent = done < jobs.length ? `Training agent ${done + 1} of ${jobs.length}…` : `Done: ${jobs.length} agents trained`;
      if (done < jobs.length) { setTimeout(work, 0); return; }
      for (const type of ['bump', 'deadly']) {
        const m = result[type].mastered, ok = m.filter(v => v > 0).sort((a, b) => a - b);
        result[type].curve = Array.from({length: EPISODES + 1}, (_, i) => m.filter(v => v > 0 && v <= i).length / RUNS);
        $('e-n-' + type).textContent = `${ok.length} of ${RUNS}`;
        $('e-med-' + type).textContent = ok.length > RUNS / 2 ? ok[Math.floor((RUNS - 1) / 2)] : `not within ${EPISODES}`;
      }
      experiment = result;
      button.disabled = false;
      drawExperiment();
    };
    work();
  }
  $('run-exp').addEventListener('click', runExperiment);

  // ---- Loop ----------------------------------------------------------------------------------------
  let timer = 0, last = 0, acc = 0;
  function frame(now) {
    timer = 0;
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    if (mode === 'agent') {
      acc += dt * speed;
      let n = 0;
      while (acc >= 1 && n < 2000) { acc -= 1; n++; agentStep(acc < 1); }
      draw();
      if (!document.hidden) timer = requestAnimationFrame(frame);
    }
  }
  function loop() { if (!timer && mode === 'agent') { last = 0; acc = 0; timer = requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loop(); });
  new ResizeObserver(() => { draw(); drawChart(); drawExperiment(); }).observe(canvas);

  readColors();
  document.querySelectorAll('[data-size]').forEach(o => o.setAttribute('aria-pressed', Number(o.dataset.size) === size));
  setWalls(walls);
  newMaze();
  setMode('agent');
})();
