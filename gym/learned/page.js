'use strict';
const $ = i => document.getElementById(i), NF = n => n.toLocaleString('en-GB'), bin = async u => { const r = await fetch(u); if (!r.ok) throw Error(u); return r.arrayBuffer(); }, json = async u => { const r = await fetch(u); if (!r.ok) throw Error(u); return r.json(); };
const pauser = (b, clock) => { const say = () => { b.textContent = clock.on ? 'Pause' : 'Play'; }; b.onclick = () => { clock.on = !clock.on; say(); window.StoryBrain?.sync(); }; clock.say = say; say(); };

// ---------- twelve ages of one snake
(async () => {
  const [d, other, buf] = await Promise.all([json('data/snake-7.json'), json('data/snake-11.json'), bin('data/snake.bin')]), nets = GymPack.unpack(buf, () => new NN.MLP(d.sizes)), S = Snake.SIZE, view = 3;
  const big = $('big').getContext('2d'), bars = [...document.querySelectorAll('#moves i')], names = ['UP', 'DOWN', 'LEFT', 'RIGHT'];
  const wall = AgentWall.mount($('wall'), {
    nets, stages: d.stages, actions: names, size: S * 12, ms: 70, inspect: $('inside'),
    make: () => new Snake.SnakeEnv(Math.random, true), features: (e, f) => e.features(f), draw: (c, e) => GymArt.snake(c, e.game, S),
    label: s => `<b>${s.moves ? NF(s.moves) : 'Newborn'}</b> <small>${s.mean} a game</small>`,
    onPick: i => { const s = d.stages[i]; $('age').textContent = s.moves ? `After ${NF(s.moves)} moves` : 'Before any training'; $('fact').textContent = `${s.moves ? `It has played ${NF(s.games)} practice games. ` : ''}In ${d.testGames} test games it ate ${s.mean} apples on average, and ${s.best} in its best game. ${s.stuck > .9 ? 'Almost every game ended because it went round and round without eating.' : s.stuck > .02 ? `It still got stuck going round in circles in ${Math.round(s.stuck * 100)}% of games.` : 'It no longer gets stuck in circles.'}`; },
    onTick: p => {
      p.draw(big); const h = p.env.game.snake[0]; big.save(); big.fillStyle = 'rgba(20,40,34,.5)'; const seen = new Set(); for (let y = -view; y <= view; y++) for (let x = -view; x <= view; x++) seen.add(((h.y + y + S) % S) * S + (h.x + x + S) % S); for (let k = 0; k < S * S; k++) if (!seen.has(k)) big.fillRect(k % S * 12, (k / S | 0) * 12, 12, 12); big.restore(); if (p.env.game.food) { const f = p.env.game.food; big.strokeStyle = '#ffe45c'; big.lineWidth = 1; big.strokeRect(f.x * 12 + .5, f.y * 12 + .5, 11, 11); }
      if (p.q) { const lo = Math.min(...p.q), hi = Math.max(...p.q); bars.forEach((b, i) => { b.style.width = 6 + 94 * (p.q[i] - lo) / (hi - lo || 1) + '%'; b.parentNode.classList.toggle('on', i === p.a); }); } $('now').textContent = p.env.score; window.StoryBrain?.draw(p);
    }
  });
  pauser($('pause'), wall.clock); window.StoryBrain?.bind(wall.clock); wall.pick(nets.length - 1); for (const b of wall.boards) b.b.addEventListener('click', () => { if (innerWidth < 900) $('inside').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center'}); });
  const pts = r => r.stages.map(s => [s.moves, s.mean]);
  AgentCharts.lines($('takeoff'), {alt: 'Apples per game during training, for two runs. Both stay near zero for about 200,000 moves, then climb to about 57.', xMax: 600000, yMax: 60, xTicks: [0, 200000, 400000, 600000], yTicks: [0, 20, 40, 60], xName: 'Practice moves', band: {to: 200000, text: innerWidth < 600 ? 'Learning, unseen' : 'Learning, but you can’t see it'}, runs: [{name: 'run one', cls: 'a', points: pts(d)}, {name: 'run two', cls: 'b', points: pts(other)}]});
  $('table').innerHTML = '<tr><th>Moves</th><th>Run one</th><th>Run two</th></tr>' + d.stages.map((s, i) => `<tr><td>${NF(s.moves)}</td><td>${s.mean}</td><td>${other.stages[i].mean}</td></tr>`).join('');
})().catch(e => { console.warn(e); $('wall').textContent = 'The boards couldn’t load. Try refreshing the page.'; });

// ---------- one in 285
$('tries').innerHTML = Array.from({length: 285}, (_, i) => `<i${i === 180 ? ' class="hit"' : ''}></i>`).join('');

// ---------- Pong through the network's eyes
(async () => {
  const meta = await json('data/pong-pixels.json'), [net] = GymPack.unpack(await bin('data/pong-pixels.bin'), () => new GymConv.ConvNet(meta.spec)), {W, H, PADDLE} = Pong, n = W * H; let prev = null, tally = [0, 0];
  const make = () => { prev = null; return new Pong.PongEnv(); }, features = (e, f) => { const s = e.screen(); f.set(s, 0); f.set(prev || s, n); prev = s; return f; };
  const p = new AgentWall.Player(net, {make, features, actions: Pong.ACTIONS, draw: (c, e) => GymArt.pong(c, W, H, PADDLE, e.left, e.right, e.ball.x, e.ball.y)}), c = $('court').getContext('2d'), eyes = $('eyes').getContext('2d'), im = eyes.createImageData(W, H);
  const clock = AgentWall.run($('court'), () => [p], 75, () => { p.draw(c); for (let i = 0; i < n; i++) { const a = p.f[i], b = p.f[n + i]; im.data.set(a ? [255, 228, 92, 255] : b ? [79, 137, 122, 255] : [20, 40, 34, 255], i * 4); } eyes.putImageData(im, 0, 0); if (p.last && p.last.done && p.rest === 14) { if (p.last.result === 'scored') tally[0]++; else if (p.last.result === 'missed') tally[1]++; $('score').textContent = `Agent ${tally[0]}, computer ${tally[1]}`; } });
  pauser($('pause2'), clock);
})().catch(e => console.warn(e));

// ---------- the same upgrades in two games: one dot for each training run
{ const N = ['Plain DQN', 'Longer rewards', 'Replay the surprises', 'Noisy exploration', 'Split value and advantage', 'All four together'], R = V => V.map((values, i) => ({name: N[i], values, hot: i === 5}));
  AgentCharts.dots($('fast'), {min: 60000, max: 250000, ticks: [100000, 150000, 200000], rows: R([[168563, 139288], [179978, 180825], [113439, 99253], [240156, 183667], [105619, 150513], [78361, 74629]])});
  AgentCharts.dots($('points'), {min: 1600, max: 2700, ticks: [1750, 2000, 2250, 2500], rows: R([[2384, 2107], [2232, 1903], [2404, 2564], [2266, 2162], [2584, 2405], [2143, 1685]])}); }
