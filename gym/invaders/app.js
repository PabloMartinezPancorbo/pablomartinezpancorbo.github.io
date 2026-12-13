'use strict';

(() => {
  const {W, H} = Invaders;
  const $ = id => document.getElementById(id);
  const stage = $('stage'), canvas = $('board'), ctx = canvas.getContext('2d'), overlay = $('overlay');
  const display = GymDisplay.mount(canvas, 'invaders', () => draw());
  const store = {
    get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} },
  };
  const TABLE_OPTIONS = {learningRate: 0.2, discount: 0.95, explorationDecay: 0.995, minExploration: 0.02};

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
    readColors(); draw(); drawExperiment();
  });
  function fit(c) {
    const dpr = Math.min(devicePixelRatio || 1, 2), box = c.getBoundingClientRect();
    const w = Math.round(box.width * dpr), h = Math.round(box.height * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return dpr;
  }

  // ---- Drawing ----------------------------------------------------------------------
  const ALIEN = ['01110', '10101', '11111', '01010'];          // tiny pixel-art invader
  let env = new Invaders.InvadersEnv();
  function draw() {
    if (!display.fit()) fit(canvas);
    const paint = display.palette(colors);
    const cw = canvas.width, ch = canvas.height, cx = cw / W, cy = ch / H;
    ctx.clearRect(0, 0, cw, ch);
    ctx.strokeStyle = paint.line; ctx.lineWidth = Math.max(cy * .04, 1);
    ctx.beginPath(); ctx.moveTo(0, (H - 1) * cy - .5); ctx.lineTo(cw, (H - 1) * cy - .5); ctx.stroke();
    // aliens
    ctx.fillStyle = paint.teal;
    const px = cx * .8 / 5, py = cy * .7 / 4;
    for (const a of env.alienCells()) {
      const x0 = a.x * cx + cx * .1, y0 = a.y * cy + cy * .15;
      ALIEN.forEach((row, r) => [...row].forEach((bit, c) => { if (bit === '1') ctx.fillRect(x0 + c * px, y0 + r * py, px + .5, py + .5); }));
    }
    // bombs and the player's shot
    ctx.fillStyle = paint.accent;
    for (const b of env.bombs) ctx.fillRect((b.x + .42) * cx, (b.y + .15) * cy, cx * .16, cy * .7);
    if (env.bullet) { ctx.fillStyle = paint.ink; ctx.fillRect((env.bullet.x + .44) * cx, (env.bullet.y + .1) * cy, cx * .12, cy * .8); }
    // player cannon
    ctx.fillStyle = paint.ink;
    const p = env.player * cx, y = (H - 1) * cy;
    ctx.fillRect(p + cx * .1, y + cy * .45, cx * .8, cy * .4);
    ctx.fillRect(p + cx * .4, y + cy * .15, cx * .2, cy * .35);
    if (display.retro) { ctx.fillStyle = paint.highlight; ctx.fillRect(Math.round(p+cx*.4),Math.round(y+cy*.5),Math.max(1,Math.round(cx*.2)),Math.max(1,Math.round(cy*.18))); }
    $('hud-score').textContent = `Score ${env.score}`;
    $('hud-wave').textContent = `Wave ${env.wave + 1}`;
    $('hud-lives').textContent = `Lives ${env.lives}`;
  }

  // ---- Agents ---------------------------------------------------------------------------
  let mode = 'agent', which = 'trained', speed = 12;
  let trained = null, trainedData = null;
  const agents = {trained: null, dqn: null, table: null};
  const history = {trained: [], dqn: [], table: []};
  const feats = new Float32Array(Invaders.FEATURES);

  function freshAgent(kind) {
    if (kind === 'table') return new Gym.QAgent(Invaders.ACTIONS, TABLE_OPTIONS);
    if (kind === 'dqn') return new NN.DQNAgent(Invaders.FEATURES, Invaders.ACTIONS, {hidden: [64, 64], epsSteps: 150000});
    return trained;
  }
  async function loadTrained() {
    trainedData = await (await fetch('trained.json?v=1')).json();
    trained = {net: NN.MLP.fromJSON(trainedData.net), episodes: 0};
    agents.trained = trained;
    $('p-agent').textContent = trainedData.eval.toFixed(1);
    if (which === 'trained') { env.reset(); updateStats(); refreshPanel(); }
  }

  const notes = {
    trained: 'Trained offline with the code on this page, then loaded here. It no longer explores: every move is its best guess.',
    dqn: 'A fresh network learning from scratch in your browser. It starts by exploring at random; on Very fast it beats random play after a few hundred games.',
    table: 'A lookup table that only sees where the nearest aliens are, whether a bomb is overhead and whether its shot is in the air: about 110 situations. It learns fast, then stops improving.',
  };
  function selectAgent(kind) {
    which = kind;
    document.querySelectorAll('[data-agent]').forEach(b => b.setAttribute('aria-pressed', b.dataset.agent === kind));
    if (!agents[kind]) agents[kind] = freshAgent(kind);
    $('agent-note').textContent = notes[kind];
    $('reset').hidden = kind === 'trained';
    if (kind === 'trained') panels.net.netChanged();
    if (kind !== 'dqn') panels.net.mem = null;
    env = new Invaders.InvadersEnv(); prevState = null;
    updateStats(); refreshPanel(); draw();
  }
  document.querySelectorAll('[data-agent]').forEach(b => b.addEventListener('click', () => selectAgent(b.dataset.agent)));
  $('reset').addEventListener('click', () => { agents[which] = freshAgent(which); history[which] = []; env.reset(); prevState = null; panels.net.netChanged(); updateStats(); refreshPanel(); });
  document.querySelectorAll('[data-speed]').forEach(b => b.addEventListener('click', () => {
    speed = Number(b.dataset.speed);
    document.querySelectorAll('[data-speed]').forEach(o => o.setAttribute('aria-pressed', o === b));
  }));

  function updateStats() {
    const h = history[which], recent = h.slice(-20);
    $('a-games').textContent = h.length.toLocaleString('en-GB');
    $('a-avg').textContent = recent.length ? (recent.reduce((a, b) => a + b, 0) / recent.length).toFixed(1) : '–';
    $('a-best').textContent = h.length ? Math.max(...h) : '–';
  }

  // ---- Inside the agent ------------------------------------------------------------------
  const panels = {
    net: new Viz.Panel($('inside-net'), {brain: 'net', memory: true}),
    table: new Viz.Panel($('inside-table'), {brain: 'table'}),
  };
  const argmax = q => { let b = 0; for (let i = 1; i < q.length; i++) if (q[i] > q[b]) b = i; return b; };
  function smooth(list, k = 10) {
    const out = [];
    for (let i = 0; i < list.length; i++) { const w = list.slice(Math.max(0, i - k + 1), i + 1); out.push(w.reduce((a, b) => a + b, 0) / w.length); }
    return out;
  }
  function seesFrom(e) {
    const f = e.features(new Float32Array(Invaders.FEATURES));
    // f[4..13]: bombs in the five columns around the player (flag, closeness)
    const bomb = dx => f[4 + (dx + 2) * 2] > 0;
    let nearest = null;
    for (let c = 0; c < Invaders.COLS; c++) if (f[14 + c * 3] > 0 && (nearest === null || Math.abs(f[15 + c * 3]) < Math.abs(nearest))) nearest = f[15 + c * 3];
    return [
      {label: 'Bomb left', on: bomb(-1)}, {label: 'Bomb above', on: bomb(0)}, {label: 'Bomb right', on: bomb(1)},
      {label: 'Shot in the air', on: !!e.bullet},
      {label: 'Nearest aliens', value: nearest === null ? '–' : Math.abs(nearest) < .04 ? 'above' : nearest < 0 ? 'left' : 'right'},
      {label: 'Aliens left', value: e.remaining},
      {label: 'March', value: e.dir > 0 ? '→' : '←'},
    ];
  }
  function refreshPanel() {
    const isTable = which === 'table', p = isTable ? panels.table : panels.net;
    $('inside-net').hidden = isTable; $('inside-table').hidden = !isTable;
    const h = history[which], agent = agents[which];
    if (which === 'trained') {
      p.setStatus({live: false, text: 'Pre-trained offline',
        train: trainedData ? `1,000,000 moves · ~2,000 games · now averages ${trainedData.eval.toFixed(0)}` : 'loading…',
        curve: experiment ? experiment.dqn.map(q => q.avg) : []});
      p.setBrainLabel('36 → 64 → 64 → 4');
      p.mem = null;
    } else if (which === 'dqn') {
      p.setStatus({live: true, text: 'Learning live', train: `${fmt(agent.steps)} moves · ${fmt(h.length)} games`, curve: smooth(h)});
      p.setBrainLabel('36 → 64 → 64 → 4 · fresh weights');
    } else {
      p.setStatus({live: true, text: 'Learning live', train: `${fmt(agent.episodes)} games`, curve: smooth(h)});
      p.setBrainLabel(`${fmt(agent.q.size)} situations × 4 moves`);
    }
  }
  const fmt = n => Math.round(n).toLocaleString('en-GB');

  let prevState = null;
  function agentTick(render) {
    const agent = agents[which];
    if (!agent) return;
    let out, move, explored = false, exploration = 0;
    if (which === 'table') {
      const s = env.observe(), a = agent.choose(s);
      const row = agent.q.get(s); explored = !!row && row[a] < Math.max(...row);
      if (render) panels.table.setSees(seesFrom(env));
      move = Invaders.ACTIONS[a];
      out = env.step(move);
      agent.learn(s, a, out.reward, env.observe(), out.done);
      exploration = agent.exploration;
      if (render) {
        panels.table.setTable(Viz.rowsFromMap(agent.q), Invaders.ACTIONS, s, a);
        panels.table.brainText = `${fmt(agent.q.size)} situations`; panels.table.seesText = 'a short summary';
      }
    } else if (which === 'dqn') {
      const s = env.features(new Float32Array(Invaders.FEATURES)), a = agent.choose(s);
      if (render) {
        explored = a !== argmax(agent.net.forward(s));
        panels.net.setSees(seesFrom(env)); panels.net.setNet(agent.net, s, a, Invaders.ACTIONS);
        panels.net.brainText = 'neural network'; panels.net.seesText = '36 numbers';
      }
      move = Invaders.ACTIONS[a];
      out = env.step(move);
      agent.remember(s, a, out.reward, env.features(new Float32Array(Invaders.FEATURES)), out.done);
      exploration = agent.exploration;
      if (agent.steps % 400 === 0) panels.net.netChanged();
      panels.net.setMemory({size: agent.size, capacity: agent.capacity, sinceSync: agent.steps % agent.syncEvery, syncEvery: agent.syncEvery, learning: agent.size >= agent.warmup});
    } else {
      env.features(feats);
      const q = agent.net.forward(feats);
      const a = argmax(q);
      if (render) {
        panels.net.setSees(seesFrom(env)); panels.net.setNet(agent.net, new Float32Array(feats), a, Invaders.ACTIONS);
        panels.net.brainText = 'neural network'; panels.net.seesText = '36 numbers';
      }
      move = Invaders.ACTIONS[a];
      out = env.step(move);
    }
    if (render) {
      const p = which === 'table' ? panels.table : panels.net;
      p.gameText = `wave ${env.wave + 1} · ${env.score} pts`;
      p.step({move, reward: out.reward || (out.result === 'moved' ? 0 : null), exploration, explored});
    }
    if (out.done) {
      history[which].push(env.score);
      if (which === 'table') agent.endEpisode();
      else agent.episodes++;
      env.reset();
      updateStats();
      refreshPanel();
    }
  }

  // ---- Play -----------------------------------------------------------------------------------
  const play = {running: false, held: {LEFT: false, RIGHT: false}, fire: false};
  let best = store.get('invaders-best', 0);
  $('p-best').textContent = best;
  function resetPlay() {
    env = new Invaders.InvadersEnv(); play.running = false;
    $('p-score').textContent = 0;
    $('ov-title').textContent = 'Defend the bottom row';
    $('ov-text').textContent = 'Left and right arrows to move, space to fire. On a phone, use the buttons.';
    $('ov-btn').textContent = 'Start'; overlay.hidden = false;
    draw();
  }
  function startPlay() {
    if (!play.running && env.lives <= 0) resetPlay();
    play.running = true; overlay.hidden = true;
    const box = canvas.getBoundingClientRect();
    if (matchMedia('(hover: none)').matches) scrollTo({top: scrollY + box.top - 12, behavior: 'smooth'});
    loop();
  }
  $('ov-btn').addEventListener('click', () => {
    if (overlay.dataset.over) { delete overlay.dataset.over; resetPlay(); }
    startPlay();
  });
  function playTick() {
    const act = play.fire ? 'FIRE' : play.held.LEFT && !play.held.RIGHT ? 'LEFT' : play.held.RIGHT && !play.held.LEFT ? 'RIGHT' : 'STAY';
    play.fire = false;
    const out = env.step(act);
    $('p-score').textContent = env.score;
    if (out.done) {
      play.running = false;
      const record = env.score > best;
      if (record) { best = env.score; store.set('invaders-best', best); $('p-best').textContent = best; }
      $('ov-title').textContent = record ? 'New best!' : out.result === 'invaded' ? 'They landed' : 'Game over';
      $('ov-text').textContent = `${env.score} aliens, wave ${env.wave + 1}.${trainedData ? ` The trained network averages ${trainedData.eval.toFixed(1)}.` : ''}`;
      $('ov-btn').textContent = 'Play again'; overlay.hidden = false; overlay.dataset.over = '1';
    }
  }
  const keyMap = {ArrowLeft: 'LEFT', a: 'LEFT', A: 'LEFT', ArrowRight: 'RIGHT', d: 'RIGHT', D: 'RIGHT'};
  addEventListener('keydown', e => {
    if (mode !== 'play') return;
    if (keyMap[e.key]) { e.preventDefault(); play.held[keyMap[e.key]] = true; if (!play.running && !overlay.dataset.over) startPlay(); }
    else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      if (!play.running) { if (overlay.dataset.over) { delete overlay.dataset.over; resetPlay(); } startPlay(); }
      else play.fire = true;
    }
  });
  addEventListener('keyup', e => { if (keyMap[e.key]) play.held[keyMap[e.key]] = false; });
  document.querySelectorAll('[data-act]').forEach(b => {
    const act = b.dataset.act;
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (!play.running && !overlay.dataset.over) startPlay();
      if (act === 'FIRE') play.fire = true; else play.held[act] = true;
    });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { if (act !== 'FIRE') play.held[act] = false; });
  });

  // ---- Modes ----------------------------------------------------------------------------------
  function setMode(next) {
    mode = next; stage.dataset.mode = next;
    $('tab-play').setAttribute('aria-selected', next === 'play');
    $('tab-agent').setAttribute('aria-selected', next === 'agent');
    if (next === 'play') resetPlay();
    else { play.running = false; overlay.hidden = true; delete overlay.dataset.over; selectAgent(which); drawExperiment(); }
    loop();
  }
  $('tab-play').addEventListener('click', () => setMode('play'));
  $('tab-agent').addEventListener('click', () => setMode('agent'));

  // ---- Experiment (offline training runs) ------------------------------------------------------------
  let experiment = null;
  const ex = $('exp-chart'), ec = ex.getContext('2d');
  function drawExperiment() {
    if (mode !== 'agent') return;
    const dpr = fit(ex), w = ex.width, h = ex.height, top = 18 * dpr, pad = 18 * dpr;
    ec.clearRect(0, 0, w, h);
    ec.strokeStyle = colors.line; ec.lineWidth = dpr;
    ec.beginPath(); ec.moveTo(0, h - pad + .5); ec.lineTo(w, h - pad + .5); ec.stroke();
    ec.font = `${11 * dpr}px Code, monospace`; ec.fillStyle = colors.teal;
    if (!experiment) { ec.fillText('LOADING', 0, h / 2); return; }
    const maxGames = Math.max(...experiment.dqn.map(p => p.games), ...experiment.table.map(p => p.games));
    const topScore = Math.ceil(Math.max(experiment.heuristic, ...experiment.dqn.map(p => p.avg), ...experiment.table.map(p => p.avg)) / 10) * 10;
    const x = g => (g / maxGames) * w, y = v => h - pad - (v / topScore) * (h - pad - top);
    ec.setLineDash([5 * dpr, 4 * dpr]); ec.strokeStyle = colors.line; ec.lineWidth = 1.5 * dpr;
    for (const v of [experiment.random, experiment.heuristic]) { ec.beginPath(); ec.moveTo(0, y(v)); ec.lineTo(w, y(v)); ec.stroke(); }
    ec.setLineDash([]);
    for (const [key, color] of [['table', colors.accent], ['dqn', colors.teal]]) {
      ec.strokeStyle = color; ec.lineWidth = 2 * dpr; ec.beginPath();
      experiment[key].forEach((p, i) => ec[i ? 'lineTo' : 'moveTo'](x(p.games), y(p.avg)));
      ec.stroke();
    }
    ec.fillStyle = colors.teal; ec.fillText(`${topScore} POINTS PER GAME`, 0, 11 * dpr);
    ec.textAlign = 'right'; ec.fillText(`${maxGames.toLocaleString('en-GB')} GAMES`, w, h - 3 * dpr); ec.textAlign = 'left';
  }
  fetch('experiment.json?v=1').then(r => r.json()).then(data => {
    experiment = data;
    const rows = [
      ['Playing at random', data.random], ['Hand-written strategy', data.heuristic],
      ['Lookup table, after training', data.tableFinal], ['Neural network, after training', data.dqnFinal],
    ];
    $('exp-table').innerHTML = rows.map(([k, v]) => `<tr><td>${k}</td><td><b>${v.toFixed(1)}</b></td></tr>`).join('');
    $('exp-note').textContent = data.note;
    drawExperiment(); refreshPanel();
  }).catch(error => console.warn('Could not load the experiment', error));

  // ---- Loop ---------------------------------------------------------------------------------------
  let timer = 0, last = 0, acc = 0;
  function frame(now) {
    timer = 0;
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    if (mode === 'agent') {
      acc += dt * speed;
      const t0 = performance.now();
      let n = 0;
      while (acc >= 1 && performance.now() - t0 < 14) { acc -= 1; n++; agentTick(acc < 1); }
      if (acc > speed) acc = 0;                 // could not keep up: drop the backlog
      draw();
    } else {
      if (!play.running) { last = 0; draw(); return; }
      acc += dt * Math.min(9 + env.wave, 13);
      while (acc >= 1 && play.running) { acc -= 1; playTick(); }
      draw();
    }
    if (!document.hidden) timer = requestAnimationFrame(frame);
  }
  function loop() { if (!timer) { last = 0; acc = 0; timer = requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && mode === 'play' && play.running) {
      play.running = false;
      $('ov-title').textContent = 'Paused'; $('ov-text').textContent = 'The invaders will wait.'; $('ov-btn').textContent = 'Resume'; overlay.hidden = false;
    }
    if (!document.hidden) loop();
  });
  new ResizeObserver(() => { draw(); drawExperiment(); }).observe(canvas);

  readColors();
  loadTrained().catch(error => console.warn('Could not load the trained network', error));
  setMode('agent');
})();
