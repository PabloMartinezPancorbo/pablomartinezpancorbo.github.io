'use strict';

(() => {
  const {W, H, PADDLE} = Pong;
  const $ = id => document.getElementById(id);
  const stage = $('stage'), canvas = $('board'), ctx = canvas.getContext('2d'), overlay = $('overlay');
  const AGENT_OPTIONS = {learningRate: 0.3, discount: 0.95, explorationDecay: 0.995, minExploration: 0.02};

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
    readColors(); draw(0); drawChart(); drawExperiment();
  });
  function fit(c) {
    const dpr = Math.min(devicePixelRatio || 1, 2), box = c.getBoundingClientRect();
    const w = Math.round(box.width * dpr), h = Math.round(box.height * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return dpr;
  }

  // ---- State --------------------------------------------------------------------------
  let mode = 'agent', view = 'full', speed = 30;
  let env = new Pong.PongEnv({view});
  let agent = new Gym.QAgent(Pong.ACTIONS, AGENT_OPTIONS);
  let points = [];                       // {won, hits} for each point the learning agent played
  let prev = snapshot(env);

  function snapshot(e) { return {bx: e.ball.x, by: e.ball.y, l: e.left, r: e.right}; }

  // ---- Drawing (positions are blended between ticks so motion looks smooth) -----------------
  function draw(t) {
    fit(canvas);
    const cw = canvas.width, ch = canvas.height, cx = cw / W, cy = ch / H;
    const now = snapshot(env), mix = (a, b) => a + (b - a) * t;
    const jump = Math.abs(now.bx - prev.bx) > 1.5;          // after a point the ball is re-served
    const bx = jump ? now.bx : mix(prev.bx, now.bx), by = jump ? now.by : mix(prev.by, now.by);
    ctx.clearRect(0, 0, cw, ch);
    ctx.strokeStyle = colors.line; ctx.lineWidth = Math.max(cx * .1, 1);
    ctx.setLineDash([cy * .5, cy * .5]);
    ctx.beginPath(); ctx.moveTo(cw / 2, 0); ctx.lineTo(cw / 2, ch); ctx.stroke(); ctx.setLineDash([]);
    const paddle = (col, row, color) => {
      ctx.fillStyle = color;
      ctx.fillRect((col + .25) * cx, row * cy + cy * .1, cx * .5, PADDLE * cy - cy * .2);
    };
    paddle(0, mix(prev.l, now.l), colors.ink);
    paddle(W - 1, mix(prev.r, now.r), colors.teal);
    ctx.fillStyle = colors.accent;
    ctx.beginPath(); ctx.arc((bx + .5) * cx, (by + .5) * cy, Math.min(cx, cy) * .42, 0, 7); ctx.fill();
  }

  // ---- Inside the agent ------------------------------------------------------------------------
  const panel = new Viz.Panel($('inside'), {brain: 'table'});
  const fmt = n => Math.round(n).toLocaleString('en-GB');
  function seesFrom(e) {
    if (view === 'simple') {
      const [where, dir] = e.observe().split('|');
      return [{label: 'Ball above', on: where === 'above'}, {label: 'Level', on: where === 'level'}, {label: 'Ball below', on: where === 'below'},
        {label: 'Coming towards me', on: dir === 'coming'}];
    }
    const [col, rel, vx, vy] = e.observe().split('|').map(Number);
    return [{label: 'Ball column', value: col}, {label: 'Height vs my paddle', value: rel > 0 ? `${rel} below` : rel < 0 ? `${-rel} above` : 'level'},
      {label: 'Ball heading', value: `${vx > 0 ? '→' : '←'}${vy > 0 ? '↓' : vy < 0 ? '↑' : ''}`}];
  }
  function refreshPanel() {
    const curve = [];
    for (let i = 0; i + 50 <= points.length; i += 50) curve.push(points.slice(i, i + 50).filter(p => p.won).length / 50);
    panel.setStatus({live: true, text: 'Learning live', train: `${fmt(agent.episodes)} points played${curve.length ? ` · winning ${Math.round(curve[curve.length - 1] * 100)}%` : ''}`, curve});
    panel.setBrainLabel(`${fmt(agent.q.size)} situations × 3 moves`);
  }

  // ---- Watching the agent learn --------------------------------------------------------------
  function agentTick(render) {
    prev = snapshot(env);
    const state = env.observe();
    if (render) panel.setSees(seesFrom(env));
    const row = agent.q.get(state);
    const a = agent.choose(state);
    const explored = !!row && row[a] < Math.max(...row);
    const out = env.step(Pong.ACTIONS[a]);
    agent.learn(state, a, out.reward, env.observe(), out.done);
    if (render) {
      panel.setTable(Viz.rowsFromMap(agent.q), Pong.ACTIONS, state, a);
      panel.gameText = `${env.hits} return${env.hits === 1 ? '' : 's'}`;
      panel.seesText = view === 'simple' ? 'above or below' : 'ball position';
      panel.brainText = `${fmt(agent.q.size)} situations`;
      panel.step({move: Pong.ACTIONS[a], reward: out.reward, exploration: agent.exploration, explored});
    }
    if (out.done) {
      points.push({won: out.result === 'scored', hits: env.hits});
      if (points.length > 20000) points.splice(0, points.length - 20000);
      agent.endEpisode();
      env.reset();
      prev = snapshot(env);
      updateAgentStats(); drawChart(); refreshPanel();
    }
  }
  function updateAgentStats() {
    $('a-points').textContent = agent.episodes.toLocaleString('en-GB');
    const recent = points.slice(-100);
    $('a-win').textContent = recent.length ? Math.round(100 * recent.filter(p => p.won).length / recent.length) + '%' : '–';
    $('a-ret').textContent = recent.length ? (recent.reduce((s, p) => s + p.hits, 0) / recent.length).toFixed(1) : '–';
  }
  function newAgent() {
    env = new Pong.PongEnv({view});
    agent = new Gym.QAgent(Pong.ACTIONS, AGENT_OPTIONS);
    points = []; prev = snapshot(env);
    updateAgentStats(); drawChart(); refreshPanel(); draw(0);
  }
  $('train').addEventListener('click', () => {
    for (let i = 0; i < 500; i++) {
      const r = Gym.runEpisode(env, agent);
      points.push({won: r.result === 'scored', hits: env.hits});
    }
    env.reset(); prev = snapshot(env); updateAgentStats(); drawChart(); refreshPanel(); draw(0);
  });
  $('reset').addEventListener('click', newAgent);
  document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => {
    view = b.dataset.view;
    document.querySelectorAll('[data-view]').forEach(o => o.setAttribute('aria-pressed', o === b));
    newAgent();
  }));
  document.querySelectorAll('[data-speed]').forEach(b => b.addEventListener('click', () => {
    speed = Number(b.dataset.speed);
    document.querySelectorAll('[data-speed]').forEach(o => o.setAttribute('aria-pressed', o === b));
  }));

  const chart = $('chart'), gc = chart.getContext('2d');
  function drawChart() {
    if (mode !== 'agent') return;
    const dpr = fit(chart), w = chart.width, h = chart.height, top = 18 * dpr, pad = 6 * dpr;
    gc.clearRect(0, 0, w, h);
    gc.strokeStyle = colors.line; gc.lineWidth = dpr;
    gc.beginPath(); gc.moveTo(0, h - .5); gc.lineTo(w, h - .5); gc.stroke();
    gc.font = `${11 * dpr}px Code, monospace`; gc.fillStyle = colors.teal;
    const bins = [];
    for (let i = 0; i + 50 <= points.length; i += 50) bins.push(points.slice(i, i + 50).filter(p => p.won).length / 50);
    if (bins.length < 2) { gc.fillText(points.length ? 'PLAYING THE FIRST 100 POINTS' : 'NO POINTS YET', 0, h / 2); return; }
    const y = v => h - pad - v * (h - pad - top);
    gc.strokeStyle = colors.line; gc.setLineDash([4 * dpr, 4 * dpr]);
    gc.beginPath(); gc.moveTo(0, y(.5)); gc.lineTo(w, y(.5)); gc.stroke(); gc.setLineDash([]);
    gc.strokeStyle = view === 'full' ? colors.teal : colors.accent; gc.lineWidth = 2 * dpr; gc.beginPath();
    bins.forEach((v, i) => gc[i ? 'lineTo' : 'moveTo']((i / (bins.length - 1)) * w, y(v)));
    gc.stroke();
    gc.fillStyle = colors.teal; gc.fillText('100%', 0, 11 * dpr);
  }

  // ---- Playing against the agent -------------------------------------------------------------
  const game = {you: 0, agent: 0, rally: 0, longest: 0, running: false, opponent: null, ticks: 0};
  const keysHeld = {up: false, down: false};
  let touchY = null, padMove = 0;

  function trainedOpponent() {
    // a fresh agent trained here and now on 3,000 points, seeing everything
    const e = new Pong.PongEnv({view: 'full'}), a = new Gym.QAgent(Pong.ACTIONS, AGENT_OPTIONS);
    for (let i = 0; i < 3000; i++) Gym.runEpisode(e, a);
    return a;
  }
  function resetMatch() {
    Object.assign(game, {you: 0, agent: 0, rally: 0, longest: 0, running: false});
    env = new Pong.PongEnv({view: 'full'});
    env.human = true; prev = snapshot(env);
    showScore();
    $('ov-title').textContent = 'You are on the left';
    $('ov-text').textContent = 'Up and down arrows or W and S. On a phone, drag on the court. First to 5 wins.';
    $('ov-btn').textContent = 'Start'; overlay.hidden = false;
    draw(0);
  }
  function showScore() {
    $('s-you').textContent = $('p-you').textContent = game.you;
    $('s-agent').textContent = $('p-agent').textContent = game.agent;
    $('p-rally').textContent = game.longest;
  }
  function startMatch() {
    if (!game.opponent) game.opponent = trainedOpponent();
    if (game.you >= 5 || game.agent >= 5) { resetMatch(); }
    game.running = true; overlay.hidden = true;
    const box = canvas.getBoundingClientRect();
    if (matchMedia('(hover: none)').matches) scrollTo({top: scrollY + box.top - 12, behavior: 'smooth'});
    loop();
  }
  $('ov-btn').addEventListener('click', () => {
    if (game.you >= 5 || game.agent >= 5) resetMatch();
    startMatch();
  });
  const playRate = () => Math.min(11 + game.rally * 0.7, 22);   // ticks per second

  function playTick() {
    prev = snapshot(env);
    // the person's paddle: keys, held buttons, or following a finger
    let move = (keysHeld.down ? 1 : 0) - (keysHeld.up ? 1 : 0) || padMove;
    if (touchY !== null) move = Math.sign(Math.round(touchY - (env.left + PADDLE / 2 - .5)));
    env.humanMove = move;
    const a = game.opponent.choose(env.observe(), Math.random, false);
    const before = env.hits;
    const out = env.step(Pong.ACTIONS[a]);
    if (out.result === 'hit' || out.result === 'returned') { game.rally++; game.longest = Math.max(game.longest, game.rally); }
    if (env.hits !== before) { /* agent hit */ }
    if (out.done && out.result !== 'draw') {
      if (out.result === 'missed') game.you++; else game.agent++;
      game.rally = 0;
      showScore();
      env.reset(out.result === 'missed' ? 1 : -1); env.human = true; prev = snapshot(env);
      if (game.you >= 5 || game.agent >= 5) {
        game.running = false;
        $('ov-title').textContent = game.you >= 5 ? 'You beat the agent!' : 'The agent wins';
        $('ov-text').textContent = `${game.you} – ${game.agent}. Longest rally: ${game.longest} returns.`;
        $('ov-btn').textContent = 'Play again'; overlay.hidden = false;
      }
    } else if (out.done) { env.reset(); env.human = true; prev = snapshot(env); }
  }

  const keyMap = {ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down'};
  addEventListener('keydown', e => {
    if (mode !== 'play' || !keyMap[e.key]) return;
    e.preventDefault(); keysHeld[keyMap[e.key]] = true;
    if (!game.running && overlay.hidden === false && game.you < 5 && game.agent < 5) startMatch();
  });
  addEventListener('keyup', e => { if (keyMap[e.key]) keysHeld[keyMap[e.key]] = false; });
  const toRow = e => { const box = canvas.getBoundingClientRect(); return ((e.clientY - box.top) / box.height) * H - .5; };
  canvas.addEventListener('pointerdown', e => { if (mode === 'play') { touchY = toRow(e); canvas.setPointerCapture(e.pointerId); } });
  canvas.addEventListener('pointermove', e => { if (mode === 'play' && touchY !== null) touchY = toRow(e); });
  const release = () => { touchY = null; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  document.querySelectorAll('[data-move]').forEach(b => {
    const v = Number(b.dataset.move);
    b.addEventListener('pointerdown', () => { padMove = v; });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { if (padMove === v) padMove = 0; });
  });

  // ---- Modes -----------------------------------------------------------------------------------
  function setMode(next) {
    mode = next; stage.dataset.mode = next;
    $('tab-play').setAttribute('aria-selected', next === 'play');
    $('tab-agent').setAttribute('aria-selected', next === 'agent');
    if (next === 'play') {
      watchState = {env, agent, points};
      resetMatch();
    } else {
      game.running = false; overlay.hidden = true;
      if (watchState) ({env, agent, points} = watchState);
      prev = snapshot(env);
      updateAgentStats(); drawChart(); drawExperiment(); refreshPanel();
    }
    loop();
  }
  let watchState = null;
  $('tab-play').addEventListener('click', () => setMode('play'));
  $('tab-agent').addEventListener('click', () => setMode('agent'));

  // ---- Experiment: how much does the agent need to see? -----------------------------------------------
  const RUNS = 5, POINTS = 3000, BIN = 100;
  let experiment = null;
  const ex = $('exp-chart'), ec = ex.getContext('2d');
  function drawExperiment() {
    if (mode !== 'agent') return;
    const dpr = fit(ex), w = ex.width, h = ex.height, top = 18 * dpr, pad = 18 * dpr;
    ec.clearRect(0, 0, w, h);
    ec.strokeStyle = colors.line; ec.lineWidth = dpr;
    ec.beginPath(); ec.moveTo(0, h - pad + .5); ec.lineTo(w, h - pad + .5); ec.stroke();
    ec.font = `${11 * dpr}px Code, monospace`; ec.fillStyle = colors.teal;
    if (!experiment) { ec.fillText('NOT RUN YET', 0, h / 2); return; }
    const y = v => h - pad - v * (h - pad - top);
    for (const [type, color] of [['full', colors.teal], ['simple', colors.accent]]) {
      const curve = experiment[type].curve;
      ec.strokeStyle = color; ec.lineWidth = 2 * dpr; ec.beginPath();
      curve.forEach((v, i) => ec[i ? 'lineTo' : 'moveTo']((i / (curve.length - 1)) * w, y(v)));
      ec.stroke();
    }
    ec.fillStyle = colors.teal; ec.fillText('100% OF POINTS WON', 0, 11 * dpr);
    ec.textAlign = 'right'; ec.fillText(`${POINTS.toLocaleString('en-GB')} POINTS`, w, h - 3 * dpr); ec.textAlign = 'left';
  }
  function runExperiment() {
    const button = $('run-exp'); button.disabled = true;
    const bins = POINTS / BIN;
    const result = {full: {sum: new Array(bins).fill(0), states: 0}, simple: {sum: new Array(bins).fill(0), states: 0}};
    const jobs = [];
    for (let r = 0; r < RUNS; r++) jobs.push('full', 'simple');
    let done = 0;
    const work = () => {
      const t0 = performance.now();
      while (done < jobs.length && performance.now() - t0 < 40) {
        const type = jobs[done], e = new Pong.PongEnv({view: type}), a = new Gym.QAgent(Pong.ACTIONS, AGENT_OPTIONS);
        for (let i = 0; i < POINTS; i++) {
          const r = Gym.runEpisode(e, a);
          if (r.result === 'scored') result[type].sum[Math.floor(i / BIN)]++;
        }
        result[type].states += a.q.size;
        done++;
      }
      $('exp-status').textContent = done < jobs.length ? `Training agent ${done + 1} of ${jobs.length}…` : `Done: ${jobs.length} agents trained`;
      if (done < jobs.length) { setTimeout(work, 0); return; }
      for (const type of ['full', 'simple']) {
        const curve = result[type].sum.map(v => v / (RUNS * BIN));
        result[type].curve = curve;
        const reach = curve.findIndex(v => v >= .6);
        const last = curve.slice(-5);
        $('e-states-' + type).textContent = Math.round(result[type].states / RUNS).toLocaleString('en-GB');
        $('e-reach-' + type).textContent = reach < 0 ? `not within ${POINTS.toLocaleString('en-GB')}` : ((reach + 1) * BIN).toLocaleString('en-GB');
        $('e-final-' + type).textContent = Math.round(100 * last.reduce((a, b) => a + b, 0) / last.length) + '%';
      }
      experiment = result; button.disabled = false; drawExperiment();
    };
    work();
  }
  $('run-exp').addEventListener('click', runExperiment);

  // ---- Loop -------------------------------------------------------------------------------------
  let timer = 0, last = 0, acc = 0;
  function frame(now) {
    timer = 0;
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    if (mode === 'agent') {
      acc += dt * speed;
      let n = 0;
      while (acc >= 1 && n < 3000) { acc -= 1; n++; agentTick(acc < 1); }
      draw(speed > 60 ? 1 : acc);
    } else {
      if (!game.running) { draw(1); last = 0; return; }
      acc += dt * playRate();
      while (acc >= 1 && game.running) { acc -= 1; playTick(); }
      draw(Math.min(acc, 1));
    }
    if (!document.hidden) timer = requestAnimationFrame(frame);
  }
  function loop() { if (!timer) { last = 0; acc = 0; timer = requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && mode === 'play' && game.running) {
      game.running = false;
      $('ov-title').textContent = 'Paused'; $('ov-text').textContent = 'The ball is waiting.'; $('ov-btn').textContent = 'Resume'; overlay.hidden = false;
    }
    if (!document.hidden) loop();
  });
  new ResizeObserver(() => { draw(1); drawChart(); drawExperiment(); }).observe(canvas);

  readColors();
  setMode('agent');
})();
