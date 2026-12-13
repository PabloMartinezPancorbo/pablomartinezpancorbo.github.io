'use strict';

// Snake game and the tabular Q-learning agent, shared by the page and by the
// offline training script. It mirrors the Python agent in the snakeproject repo:
// the same 11 yes/no signals, the same moves and the same kinds of reward.
(function (root) {
  const SIZE = 20;
  const MOVES = {UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0]};
  const OPPOSITE = {UP: 'DOWN', DOWN: 'UP', LEFT: 'RIGHT', RIGHT: 'LEFT'};
  const LEFT_OF = {UP: 'LEFT', LEFT: 'DOWN', DOWN: 'RIGHT', RIGHT: 'UP'};
  const RIGHT_OF = {UP: 'RIGHT', RIGHT: 'DOWN', DOWN: 'LEFT', LEFT: 'UP'};

  // Two variants: with solid walls the border kills, as in the original Python
  // game; with wrap the borders act as wormholes to the opposite side.
  function newGame(random = Math.random, wrap = false) {
    const mid = SIZE >> 1;
    const game = {
      snake: [{x: mid, y: mid}, {x: mid - 1, y: mid}, {x: mid - 2, y: mid}],
      dir: 'RIGHT', food: null, score: 0, steps: 0, hunger: 0, alive: true, random, wrap,
    };
    placeFood(game);
    return game;
  }

  function placeFood(game) {
    const taken = new Set(game.snake.map(p => p.y * SIZE + p.x));
    if (taken.size >= SIZE * SIZE) { game.food = null; return; }
    let cell;
    do cell = Math.floor(game.random() * SIZE * SIZE); while (taken.has(cell));
    game.food = {x: cell % SIZE, y: Math.floor(cell / SIZE)};
  }

  // A cell is deadly if it is on the body, or off the board when the walls are
  // solid. The tail cell is safe because the tail moves away on the same step.
  function deadly(game, x, y) {
    if (game.wrap) { x = (x + SIZE) % SIZE; y = (y + SIZE) % SIZE; }
    else if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return true;
    const body = game.snake;
    for (let i = 0; i < body.length - 1; i++) if (body[i].x === x && body[i].y === y) return true;
    return false;
  }

  function dangerTowards(game, dir) {
    const [dx, dy] = MOVES[dir], head = game.snake[0];
    return deadly(game, head.x + dx, head.y + dy);
  }

  // The 11 signals the agent sees, exactly as in rl_agent.get_state.
  function signals(game) {
    const head = game.snake[0], food = game.food || head, d = game.dir;
    return [
      dangerTowards(game, d), dangerTowards(game, LEFT_OF[d]), dangerTowards(game, RIGHT_OF[d]),
      d === 'LEFT', d === 'RIGHT', d === 'UP', d === 'DOWN',
      food.x < head.x, food.x > head.x, food.y < head.y, food.y > head.y,
    ];
  }
  const stateKey = s => s.map(b => (b ? 1 : 0)).join('');

  // Advance one step. Returns 'ate', 'moved' or 'died'.
  function step(game, dir) {
    if (!game.alive) return 'died';
    if (dir && dir !== OPPOSITE[game.dir]) game.dir = dir;
    const [dx, dy] = MOVES[game.dir], head = game.snake[0];
    const next = {x: head.x + dx, y: head.y + dy};
    if (game.wrap) { next.x = (next.x + SIZE) % SIZE; next.y = (next.y + SIZE) % SIZE; }
    game.steps++;
    if (deadly(game, next.x, next.y)) { game.alive = false; return 'died'; }
    game.snake.unshift(next);
    if (game.food && next.x === game.food.x && next.y === game.food.y) {
      game.score++;
      game.hunger = 0;
      placeFood(game);
      return 'ate';
    }
    game.snake.pop();
    game.hunger++;
    return 'moved';
  }

  // ---- Q-learning agent (learning rate 0.15 and discount 0.9, as in optimus.json) ----
  function newAgent(options = {}) {
    return {
      q: Object.create(null),
      learningRate: options.learningRate ?? 0.15,
      discount: options.discount ?? 0.9,
      exploration: options.exploration ?? 1,
      explorationDecay: options.explorationDecay ?? 0.985,
      minExploration: options.minExploration ?? 0.01,
      games: 0, history: [],
    };
  }

  const validMoves = game => Object.keys(MOVES).filter(m => m !== OPPOSITE[game.dir]);
  const qRow = (agent, key) => agent.q[key] || (agent.q[key] = {UP: 0, DOWN: 0, LEFT: 0, RIGHT: 0});

  function choose(agent, game, explore = true, random = Math.random) {
    const moves = validMoves(game);
    if (explore && random() < agent.exploration) return moves[Math.floor(random() * moves.length)];
    const row = agent.q[stateKey(signals(game))];
    if (!row) return moves[Math.floor(random() * moves.length)];
    let best = moves[0];
    for (const m of moves) if (row[m] > row[best]) best = m;
    return best;
  }

  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // One move by the agent, learning from what happens. Rewards follow the Python
  // agent: +10 for an apple, -100 for crashing, +1 / -1 for moving closer to /
  // further from the apple, -0.1 per step, +0.1 for surviving and -5 for looping.
  function agentStep(agent, game, learn = true, random = Math.random) {
    const before = stateKey(signals(game));
    const move = choose(agent, game, true, random);
    const head = game.snake[0], food = game.food;
    const result = step(game, move);
    if (!learn) return result;

    let reward;
    if (result === 'died') reward = -100;
    else {
      reward = result === 'ate' ? 10 : -0.1;
      if (agent.history.slice(-5).filter(k => k === before).length > 1) reward -= 5;
      const gain = distance(head, food) - distance(game.snake[0], food);
      reward += gain > 0 ? 1 : gain < 0 ? -1 : 0;
      reward += 0.1;
    }
    agent.lastReward = reward;
    agent.history.push(before);
    if (agent.history.length > 5) agent.history.shift();

    const row = qRow(agent, before);
    const future = result === 'died' ? 0 : Math.max(...Object.values(qRow(agent, stateKey(signals(game)))));
    row[move] += agent.learningRate * (reward + agent.discount * future - row[move]);
    return result;
  }

  // End a game that has gone too long without food, so a looping agent cannot run forever.
  const starving = game => game.hunger > 120 + game.snake.length * 4;

  function finishGame(agent) {
    agent.games++;
    agent.history = [];
    agent.exploration = Math.max(agent.minExploration, agent.exploration * agent.explorationDecay);
  }

  // Play one whole game without drawing it. Returns the score.
  function playGame(agent, learn = true, random = Math.random, wrap = false) {
    const game = newGame(random, wrap);
    while (game.alive && !starving(game)) agentStep(agent, game, learn, random);
    if (learn) finishGame(agent);
    return game.score;
  }

  const api = {SIZE, MOVES, OPPOSITE, newGame, step, signals, stateKey, newAgent, agentStep, choose, starving, finishGame, playGame};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Snake = api;
})(this);
