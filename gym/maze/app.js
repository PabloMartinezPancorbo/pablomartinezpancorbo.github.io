'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const stage = $('stage'), canvas = $('board'), ctx = canvas.getContext('2d'), overlay = $('overlay');
  const display = GymDisplay.mount(canvas, 'maze', () => draw());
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
    readColors(); draw(); drawChart(); drawExperiment(); drawGeneralisation();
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
  // brain: 'table' (lookup table, learns this maze) or 'net' (network trained offline on thousands of mazes)
  let brain = 'table', network = null;
  const policyMode = () => ['reinforce','ppo','a2c','dqn','ddqn','dueling'].includes(brain);
  let trainingStrategy = 'direct';
  let curriculumSize = 3, stageAttempts = 0, stageWins = 0;
  const argmax = q => { let b = 0; for (let i = 1; i < q.length; i++) if (q[i] > q[b]) b = i; return b; };

  function checkedMaze(n, random = Math.random) {
    for (let i=0;i<32;i++) { const m=Maze.generate(n,n,random); if(Maze.shortest(m)>0)return m; }
    throw new Error('Could not generate a solvable maze');
  }
  function newMaze() {
    maze = checkedMaze(size);
    best = Maze.shortest(maze);
    $('p-short').textContent = $('a-short').textContent = best;
    newAgent();
    resetPlay();
    clearExperiment();
  }
  function newAgent() {
    if (brain === 'net') { env = new Maze.NetMazeEnv(maze, walls); agent = {episodes: 0, q: new Map()}; }
    else if (policyMode()) { curriculumSize=trainingStrategy==='direct'?size:3; stageAttempts=stageWins=0; maze=checkedMaze(curriculumSize); best=Maze.shortest(maze); $('p-short').textContent=$('a-short').textContent=best; env = new Maze.NetMazeEnv(maze, walls); agent = GymLearners.create(brain, Maze.FEATURES, Maze.ACTIONS, {baseline:true, entropy:0.03, gamma:0.995, lr:0.001}); }
    else { env = new Maze.MazeEnv(maze, walls); agent = new Gym.QAgent(Maze.ACTIONS); }
    attempts = [];
    updateAgentStats(); drawChart(); refreshPanel(); draw();
  }

  // ---- Drawing ----------------------------------------------------------------------------
  // Keep the maze skin self-contained so a stale or missing shared art script
  // cannot stop the game loop. Cache only static tiles, not live agent overlays.
  let dungeonLayer = null, dungeonMaze = null, warnedRetro = false;
  const dungeonInks = {k:'#17243b',w:'#fff5d4',W:'#ffffff',r:'#e34e49',R:'#9f3045',o:'#f8a74b',y:'#ffe078',b:'#4c83c3',B:'#2d487e',c:'#82d9e7',C:'#bdf4ed',s:'#f3bd83',S:'#b77b57',a:'#d0c2a0'};
  const dungeonSprites = {
    explorer:['....kkkk....','...koooak...','..kooyyyak..','..kkkkkkkk..','...ksWksk...','...ksssSk...','..krrRRkk...','.kbbrrbbkk..','.kbBbbBbk...','..kBBkBBk...','..kS...Sk...','.kkk...kkk..'],
    gate:['...kkkkkk...','..kyyyyyyk..','.kyowwwoyk..','.kyoCCCoyk..','kyoCccCcooyk','kyocWcccooyk','kyoccCccooyk','kyocccCcooyk','kyocCcccooyk','kyooooooooyk','kkkkkkkkkkkk','............']
  };
  function pixel(c,x,y,w,h,col) {
    c.fillStyle=col; c.fillRect(x,y,w,h);
  }
  function paintDungeon(c) {
    const wall=(x,y)=>x>=0&&y>=0&&x<maze.w&&y<maze.h&&maze.tiles[y*maze.w+x];
    for(let y=0;y<maze.h;y++) for(let x=0;x<maze.w;x++) {
      const a=x*12,b=y*12,v=((x*73856093^y*19349663)>>>0)%101;
      if(wall(x,y)) {
        pixel(c,a,b,12,12,'#46516c'); pixel(c,a,b,12,1,'#27384f');
        pixel(c,a+1,b+1,10,3,'#9ba7b6'); pixel(c,a+1,b+4,10,1,'#788aa0');
        pixel(c,a+1,b+5,10,6,'#63768d'); pixel(c,a,b+8,12,1,'#3e506a');
        pixel(c,a+(x+y)%2*5+3,b+5,1,3,'#3e506a');
        if(!wall(x-1,y))pixel(c,a,b,1,12,'#26374f');
        if(!wall(x+1,y))pixel(c,a+11,b,1,12,'#26374f');
        if(!wall(x,y+1)){pixel(c,a,b+9,12,2,'#34435d');pixel(c,a,b+11,12,1,'#26334b');}
        if(v>89){pixel(c,a+3,b+2,3,1,'#729a83');pixel(c,a+4,b+3,1,1,'#729a83');}
      } else {
        pixel(c,a,b,12,12,(x+y)%2?'#d2bd93':'#dfcba2');
        pixel(c,a,b,12,1,'#e9d8b3'); pixel(c,a,b+11,12,1,'#baa47f');
        if(v<40){pixel(c,a+3,b+4,2,1,'#c3ad89');pixel(c,a+7,b+8,1,1,'#bcaa8c');}
      }
    }
  }
  function drawDungeon() {
    try {
      if(dungeonMaze!==maze || !dungeonLayer) {
        const layer=document.createElement('canvas');
        layer.width=maze.w*12; layer.height=maze.h*12;
        const c=layer.getContext('2d'); if(!c)throw new Error('No tile canvas context');
        paintDungeon(c); dungeonLayer=layer; dungeonMaze=maze;
      }
      ctx.imageSmoothingEnabled=false; ctx.drawImage(dungeonLayer,0,0);
    } catch(err) {
      // If offscreen canvas allocation or compositing fails, paint directly.
      dungeonLayer=null; dungeonMaze=null; paintDungeon(ctx);
    }
  }
  function drawDungeonActors(pos) {
    const a=maze.start.x*12,b=maze.start.y*12;
    pixel(ctx,a+1,b+1,10,10,'#648d81');pixel(ctx,a+2,b+2,8,8,'#9dd0b1');pixel(ctx,a+4,b+4,4,4,'#648d81');
    const stamp=(name,p)=>{
      const rows=dungeonSprites[name];
      for(let y=0;y<12;y++)for(let x=0;x<12;x++){
        const col=dungeonInks[rows[y][x]];
        if(col)pixel(ctx,p.x*12+x,p.y*12+y,1,1,col);
      }
    };
    stamp('gate',maze.exit); if(pos)stamp('explorer',pos);
  }
  function draw() {
    if(!maze || (mode==='agent' ? !env : !play)) return;
    if(display.retro) {
      try { drawBoard(true); return; }
      catch(err) {
        if(!warnedRetro){console.warn('Maze retro display failed; using classic renderer',err);warnedRetro=true;}
        ctx.globalAlpha=1;
      }
    }
    drawBoard(false);
  }

  function drawBoard(retro) {
    if (retro) {
      const width = maze.w * 12, height = maze.h * 12;
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    } else fit(canvas);
    ctx.globalAlpha = 1;
    const W = canvas.width, cell = W / maze.w;
    ctx.clearRect(0, 0, W, W);
    if (retro) drawDungeon();
    const {w, h, tiles, exit, start} = maze;
    const showBrain = mode === 'agent' && brain === 'table' && $('show-brain').checked;

    // what the agent has learned: shading by value, arrows for its preferred move
    if (showBrain) {
      let lo = Infinity, hi = -Infinity;
      for (const [, r] of agent.q) { const v = Math.max(...r); if (v < lo) lo = v; if (v > hi) hi = v; }
      if (hi > lo) {
        ctx.fillStyle = retro ? '#126b5b' : colors.teal;
        for (const [key, r] of agent.q) {
          const c = +key, v = (Math.max(...r) - lo) / (hi - lo);
          if (retro && tiles[c]) continue;
          ctx.globalAlpha = 0.06 + v * 0.42;
          ctx.fillRect((c % w) * cell, ((c / w) | 0) * cell, cell, cell);
        }
        ctx.globalAlpha = 1;
      }
    }
    // trail of the current attempt
    const trail = mode === 'agent' ? env.trail : play.trail;
    ctx.fillStyle = retro ? '#e9813d' : colors.accent; ctx.globalAlpha = 0.16;
    for (const c of new Set(trail || [])) if (!retro || !tiles[c]) ctx.fillRect((c % w) * cell, ((c / w) | 0) * cell, cell, cell);
    ctx.globalAlpha = 1;

    if (showBrain) {
      ctx.strokeStyle = retro ? '#283950' : colors.ink; ctx.globalAlpha = 0.55; ctx.lineWidth = Math.max(cell * .07, 1); ctx.lineCap = 'round';
      for (const [key] of agent.q) {
        const a = agent.best(key);
        if (a < 0) continue;
        const c = +key, cx = (c % w + .5) * cell, cy = (((c / w) | 0) + .5) * cell;
        if (retro && tiles[c]) continue;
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

    if (retro) {
      drawDungeonActors(mode === 'agent' ? env.pos : play.pos);
      return;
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
    if (brain === 'net') agent.episodes++; else if (brain === 'table') agent.endEpisode();
    if (policyMode()) {
      stageAttempts++; stageWins += +(result === 'escaped');
      if(stageAttempts>=20){
        if(trainingStrategy==='curriculum' && stageWins>=18 && curriculumSize<size){
          let wins=0;
          for(let i=0;i<20;i++){
            const e=new Maze.NetMazeEnv(checkedMaze(curriculumSize),walls);
            let o;do{o=e.step(Maze.ACTIONS[agent.choose(e.features(),false)]);}while(!o.done);
            wins+=+(o.result==='escaped');
          }
          if(wins>=18) curriculumSize=Math.min(size,curriculumSize===3?5:curriculumSize===5?7:curriculumSize===7?10:14);
        }
        stageAttempts=stageWins=0;
      }
      maze = checkedMaze(curriculumSize); best = Maze.shortest(maze);
      $('p-short').textContent = $('a-short').textContent = best;
      env.setMaze(maze,walls); resetPlay(); clearExperiment();
    } else env.reset();
    updateAgentStats(); drawChart(); refreshPanel();
  }
  // ---- Inside the agent ------------------------------------------------------------------------
  const panel = new Viz.Panel($('inside'), {brain: 'table'});
  const netPanel = new Viz.Panel($('inside-net'), {brain: 'net'});
  const notes = {
    table: 'Lookup table. Rewards: −1 per step, −5 for hitting a wall (or the end of the attempt when walls are deadly), +100 for the exit. On the maze, shading shows how close to the exit it thinks each tile is and arrows show its preferred move.',
    ppo: 'Experimental PPO with GAE, short rollouts and random solvable mazes. Curriculum advances after 18 of 20 training escapes and 18 of 20 fresh greedy validation escapes.',
    reinforce: 'Experimental REINFORCE policy gradient. Learns from scratch across a new solvable random maze every episode, retaining its policy and learned baseline. Entropy regularisation encourages exploration. The displayed percentages show actual action probabilities, not Q-values. Learning is not guaranteed to improve every attempt.',
    net: 'Neural network trained offline on thousands of random small and medium mazes. It sees the walls in a 7 × 7 window around it, breadcrumbs (how often it has stood on the tiles next to it), its last move and the direction of the exit. It does not learn here: every new maze is new to it.',
  };
  const fmt = n => Math.round(n).toLocaleString('en-GB');
  function refreshPanel() {
    $('inside').hidden = brain !== 'table'; $('inside-net').hidden = brain !== 'net';
    $('inside-policy').hidden = !policyMode();
    $('policy-title').textContent = ({ppo:'PPO',reinforce:'REINFORCE',a2c:'A2C',dqn:'DQN',ddqn:'Double DQN',dueling:'Dueling Double DQN'}[brain]||'Policy') + (agent && agent.probabilities ? ' · action probabilities' : ' · Q-values');
    $('neural-algorithm').hidden = brain === 'table';
    $('training-strategy').hidden = !policyMode();
    $('architecture-neural').setAttribute('aria-pressed', brain !== 'table');
    $('train').hidden = brain !== 'table'; $('reset').hidden = brain === 'net';
    $('show-brain-row').hidden = brain !== 'table';
    $('brain-note').textContent = notes[brain] || 'Live learning from random solvable mazes.';
    if (policyMode()) { renderPolicy(env.features()); return; }
    if (brain === 'net') {
      netPanel.setStatus({live: false, text: 'Pre-trained offline',
        train: network ? `${fmt(network.moves)} moves · ${fmt(network.episodes)} random mazes` : 'loading…',
        curve: network ? network.curve.map(p => p[1]) : []});
      netPanel.setBrainLabel(`${Maze.FEATURES} → 64 → 64 → 4`);
      return;
    }
    const done = attempts.filter(a => a.result === 'escaped');
    const lastEsc = done[done.length - 1];
    panel.setStatus({live: true, text: 'Learning live',
      train: `${fmt(agent.episodes)} attempts${lastEsc ? ` · last exit in ${lastEsc.steps} steps (best ${best})` : ''}`,
      curve: attempts.slice(-200).map(a => Math.min(a.steps, best * 6))});
    panel.setBrainLabel(`${fmt(agent.q.size)} tiles visited × 4 moves`);
  }
  function netSees(e) {
    const f = e.features(), grid = [];
    for (let i = 0; i < 49; i++) grid.push(i === 24 ? 2 : f[i] ? 1 : 0);
    const {x, y} = e.pos, ex = maze.exit.x - x, ey = maze.exit.y - y;
    if (Math.abs(ex) <= 3 && Math.abs(ey) <= 3) grid[(ey + 3) * 7 + ex + 3] = 3;
    const crumbs = [f[50], f[51], f[52], f[53]].filter(v => v > 0).length;
    return [{grid, size: 7, label: 'Walls in a 7 × 7 window'},
      {label: 'Exit', value: `${ex > 0 ? '→' : ex < 0 ? '←' : ''}${ey > 0 ? '↓' : ey < 0 ? '↑' : ''} ${Math.abs(ex) + Math.abs(ey)} away`},
      {label: 'Visited neighbours', value: crumbs}];
  }
  function netStep(render) {
    if (!network) return;
    const s = env.features(new Float32Array(Maze.FEATURES));
    const a = argmax(network.net.forward(s));
    if (render) { netPanel.setSees(netSees(env)); netPanel.setNet(network.net, s, a, Maze.ACTIONS); netPanel.seesText = 'its surroundings'; netPanel.brainText = 'neural network'; }
    const out = env.step(Maze.ACTIONS[a]);
    if (render) {
      netPanel.gameText = `step ${env.steps}`;
      netPanel.step({move: Maze.ACTIONS[a], reward: out.reward, exploration: 0, explored: false});
    }
    if (out.done) finishAttempt(out.result);
  }
  if ($('policy-decimals')) {
    $('policy-decimals').checked = store.get('maze-policy-decimals', false);
    $('policy-decimals').addEventListener('change', () => {
      store.set('maze-policy-decimals', $('policy-decimals').checked);
      if (policyMode()) renderPolicy(env.features());
    });
  }
  function renderPolicy(s) {
    const isPolicy=typeof agent.probabilities==='function';
    const p = isPolicy?agent.probabilities(s):agent.q(s);
    Maze.ACTIONS.forEach((a,i) => { const cell = $('policy-' + a.toLowerCase()); const value = isPolicy?`${(100*p[i]).toFixed($('policy-decimals')?.checked ? 1 : 0)}%`:p[i].toFixed($('policy-decimals')?.checked?2:0); if (cell.textContent !== value) cell.textContent = value; });
    $('policy-status').textContent = `${agent.episodes} episodes · ${agent.steps} decisions`;
    $('policy-curriculum').textContent = `${trainingStrategy==='direct'?'Direct':'Curriculum'}: ${curriculumSize} × ${curriculumSize} rooms · ${stageWins}/${stageAttempts} escapes`;
  }
  function agentStep(render) {
    if (policyMode()) {
      const s = env.features(new Float32Array(Maze.FEATURES));
      const a = agent.choose(s), out = env.step(Maze.ACTIONS[a]);
      agent.remember(s,a,out.reward,env.features(new Float32Array(Maze.FEATURES)),out.done,out.done && out.result !== 'gave up');
      if (render) renderPolicy(env.features());
      if (out.done) finishAttempt(out.result);
      return;
    }
    if (brain === 'net') { netStep(render); return; }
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

  document.querySelectorAll('[data-strategy]').forEach(b => b.addEventListener('click', () => {
    if(!policyMode() || trainingStrategy===b.dataset.strategy)return;
    trainingStrategy=b.dataset.strategy;
    document.querySelectorAll('[data-strategy]').forEach(o=>o.setAttribute('aria-pressed',o===b));
    newMaze();
  }));
  function setMode(next) {
    mode = next; stage.dataset.mode = next;
    $('tab-play').setAttribute('aria-selected', next === 'play');
    $('tab-agent').setAttribute('aria-selected', next === 'agent');
    if (next === 'play') resetPlay(); else { overlay.hidden = true; updateAgentStats(); drawChart(); drawExperiment(); drawGeneralisation(); }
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

  // ---- Brain switch ------------------------------------------------------------------------------
  function setBrain(next) {
    if (['reinforce','ppo','a2c','dqn','ddqn','dueling'].includes(next) && !window.GymLearners) return;
    brain = next;
    document.querySelectorAll('[data-brain]').forEach(b => b.setAttribute('aria-pressed', b.dataset.brain === next));
    if(next==='table'||next==='net') { maze=checkedMaze(size); best=Maze.shortest(maze); $('p-short').textContent=$('a-short').textContent=best; }
    newAgent(); resetPlay();
  }
  $('architecture-neural').addEventListener('click',()=>setBrain('net'));
  document.querySelectorAll('[data-brain]').forEach(b => b.addEventListener('click', () => setBrain(b.dataset.brain)));
  fetch('network.json?v=1').then(r => r.json()).then(d => {
    network = {...d, net: NN.MLP.fromJSON(d.net)};
    netPanel.netChanged(); refreshPanel();
  }).catch(error => console.warn('Could not load the trained network', error));

  // ---- Experiment: escaping mazes it has never seen -----------------------------------------------
  let generalisation = null;
  const gc2 = $('gen-chart'), gx = gc2.getContext('2d');
  function attempt(envObj, choose) {
    envObj.reset();
    let o;
    do o = envObj.step(Maze.ACTIONS[choose(envObj)]); while (!o.done);
    return {escaped: o.result === 'escaped', steps: envObj.steps};
  }
  function runGeneralisation() {
    if (!network) return;
    const results = [], N = 20;
    for (let i = 0; i < N; i++) {
      const m = checkedMaze(size), shortestRoute = Maze.shortest(m);
      const ne = new Maze.NetMazeEnv(m, walls), f = new Float32Array(Maze.FEATURES);
      const net = attempt(ne, e => argmax(network.net.forward(e.features(f))));
      const te = new Maze.MazeEnv(m, walls), fresh = new Gym.QAgent(Maze.ACTIONS);
      const table = attempt(te, e => fresh.choose(e.observe()));
      results.push({shortest: shortestRoute, net, table, limit: te.limit});
    }
    generalisation = results;
    const median = list => { const v = [...list].sort((a, b) => a - b); return v.length ? v[Math.floor((v.length - 1) / 2)] : null; };
    for (const k of ['net', 'table']) {
      const ok = results.filter(r => r[k].escaped);
      $(`g-esc-${k}`).textContent = `${ok.length} of ${N}`;
      const m = median(ok.map(r => r[k].steps / r.shortest));
      $(`g-ratio-${k}`).textContent = m ? `${m.toFixed(1)}×` : '–';
    }
    const netOk = results.filter(r => r.net.escaped).length;
    $('gen-status').textContent = `${size} × ${size} mazes, ${walls === 'bump' ? 'bumping' : 'deadly'} walls`;
    $('gen-note').textContent = netOk >= N * .75
      ? `The network escaped ${netOk} of 20 mazes it had never seen, on its first attempt. A fresh lookup table can only wander at random until it has learned each maze, which takes around a hundred attempts.`
      : `The network escaped ${netOk} of 20 unseen mazes on its first attempt. It does better on the small and medium sizes it trained on than on large mazes.`;
    drawGeneralisation();
  }
  $('run-gen').addEventListener('click', runGeneralisation);
  function drawGeneralisation() {
    if (mode !== 'agent') return;
    const dpr = fit(gc2), w = gc2.width, h = gc2.height, top = 18 * dpr, pad = 18 * dpr;
    gx.clearRect(0, 0, w, h);
    gx.font = `${11 * dpr}px Code, monospace`; gx.fillStyle = colors.teal;
    if (!generalisation) { gx.fillText(network ? 'NOT RUN YET' : 'LOADING THE NETWORK', 0, h / 2); return; }
    const n = generalisation.length, bw = w / n;
    const topV = Math.max(...generalisation.map(r => Math.max(r.net.steps, r.table.steps)));
    const y = v => h - pad - (Math.log(Math.max(v, 1)) / Math.log(topV)) * (h - pad - top);
    generalisation.forEach((r, i) => {
      const x = i * bw;
      gx.fillStyle = r.table.escaped ? colors.accent : rgba(colors.accent, .35);
      gx.fillRect(x + bw * .52, y(r.table.steps), bw * .3, h - pad - y(r.table.steps));
      gx.fillStyle = r.net.escaped ? colors.ink : rgba(colors.ink, .3);
      gx.fillRect(x + bw * .18, y(r.net.steps), bw * .3, h - pad - y(r.net.steps));
      gx.strokeStyle = colors.teal; gx.lineWidth = 2 * dpr; gx.setLineDash([3 * dpr, 2 * dpr]);
      gx.beginPath(); gx.moveTo(x + bw * .1, y(r.shortest)); gx.lineTo(x + bw * .9, y(r.shortest)); gx.stroke(); gx.setLineDash([]);
    });
    gx.fillStyle = colors.teal; gx.fillText(`${topV} STEPS (LOG SCALE)`, 0, 11 * dpr);
    gx.textAlign = 'right'; gx.fillText('20 NEW MAZES · FADED = DID NOT ESCAPE', w, h - 3 * dpr); gx.textAlign = 'left';
  }
  function rgba(hex, a) {
    const m = hex.replace('#', ''), n = m.length === 3 ? m.split('').map(c => parseInt(c + c, 16)) : [0, 2, 4].map(i => parseInt(m.slice(i, i + 2), 16));
    return `rgba(${n[0]},${n[1]},${n[2]},${a})`;
  }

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
  new ResizeObserver(() => { draw(); drawChart(); drawExperiment(); drawGeneralisation(); }).observe(canvas);

  readColors();
  document.querySelectorAll('[data-size]').forEach(o => o.setAttribute('aria-pressed', Number(o.dataset.size) === size));
  setWalls(walls);
  newMaze();
  setMode('agent');
})();
