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
  // startLength > 3 starts the game with an already-long snake (for training on the hard,
  // late part of the game): the body is a random stretch of a zigzag through the board.
  function newGame(random = Math.random, wrap = false, startLength = 3) {
    const mid = SIZE >> 1;
    const game = {
      snake: startLength > 3 ? longBody(random, startLength) : [{x: mid, y: mid}, {x: mid - 1, y: mid}, {x: mid - 2, y: mid}],
      dir: 'RIGHT', food: null, score: 0, steps: 0, hunger: 0, alive: true, random, wrap,
    };
    if (startLength > 3) {
      const [h, n] = game.snake;
      game.dir = h.x > n.x ? 'RIGHT' : h.x < n.x ? 'LEFT' : h.y > n.y ? 'DOWN' : 'UP';
    }
    placeFood(game);
    return game;
  }

  function longBody(random, length) {
    length = Math.min(length, SIZE * SIZE - 1);
    // a zigzag through every cell (rows back and forth), randomly flipped and turned
    const path = [], flipX = random() < .5, flipY = random() < .5, turn = random() < .5;
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
      const a = r % 2 ? SIZE - 1 - c : c;
      let x = turn ? r : a, y = turn ? a : r;
      if (flipX) x = SIZE - 1 - x;
      if (flipY) y = SIZE - 1 - y;
      path.push({x, y});
    }
    const start = Math.floor(random() * (path.length - length + 1)), body = path.slice(start, start + length);
    return random() < .5 ? body : body.reverse();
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

  // ---- For the neural network ------------------------------------------------------------
  // 56 numbers: a 7×7 window around the head (1 = wall or body), the apple's
  // direction and distance, the heading, and the snake's length.
  const VIEW = 3, FEATURES = (2 * VIEW + 1) ** 2 + 7;
  function features(game, out = new Float32Array(FEATURES)) {
    const head = game.snake[0], body = new Set();
    for (let i = 0; i < game.snake.length - 1; i++) body.add(game.snake[i].y * SIZE + game.snake[i].x);
    let k = 0;
    for (let dy = -VIEW; dy <= VIEW; dy++) for (let dx = -VIEW; dx <= VIEW; dx++) {
      let x = head.x + dx, y = head.y + dy;
      if (game.wrap) { x = (x + SIZE) % SIZE; y = (y + SIZE) % SIZE; }
      const blocked = x < 0 || y < 0 || x >= SIZE || y >= SIZE || ((dx || dy) && body.has(y * SIZE + x));
      out[k++] = blocked ? 1 : 0;
    }
    const food = game.food || head;
    let fx = food.x - head.x, fy = food.y - head.y;
    if (game.wrap) {                       // shortest way round on a wrapping board
      if (fx > SIZE / 2) fx -= SIZE; else if (fx < -SIZE / 2) fx += SIZE;
      if (fy > SIZE / 2) fy -= SIZE; else if (fy < -SIZE / 2) fy += SIZE;
    }
    out[k++] = fx / SIZE; out[k++] = fy / SIZE;
    for (const d of ['UP', 'DOWN', 'LEFT', 'RIGHT']) out[k++] = game.dir === d ? 1 : 0;
    out[k++] = game.snake.length / (SIZE * SIZE);
    return out;
  }

  // ---- The wide-view network -------------------------------------------------------------
  // The 7 × 7 window cannot see a long body, so the snake walls itself in before the trap
  // shows up. This view is one window centred on the head, one square per board square, big
  // enough to always show the whole board: 39 × 39 with deadly walls (the head can be in a
  // corner), 21 × 21 with wormholes (the board wraps, so that already covers all of it).
  //   window  1 body, 0.5 the tail (it moves away next), −1 the apple, 1 the wall line
  //           (squares beyond the wall are 0: the snake can never get there)
  //   8       for each move (↑ ↓ ← →): free squares still reachable afterwards, and whether the tail is
  //   7       the apple's direction, the heading and the length, as in the 7 × 7 view
  const wideRadius = wrap => wrap ? 10 : SIZE - 1;
  const wideSize = wrap => 2 * wideRadius(wrap) + 1;
  const wideInputs = wrap => wideSize(wrap) ** 2 + 8 + 7;
  const DIRS = ['UP', 'DOWN', 'LEFT', 'RIGHT'];

  // Cells the snake will occupy after one more step without eating (the tail leaves).
  function blockedGrid(game) {
    const g = new Uint8Array(SIZE * SIZE), body = game.snake;
    for (let i = 0; i < body.length - 1; i++) g[body[i].y * SIZE + body[i].x] = 1;
    return g;
  }
  // Flood fill from a cell over free cells; returns how many were reached and whether the tail is
  // next to (or is) one of them, because a snake that can follow its tail can always escape.
  function reach(game, grid, start, tail) {
    const seen = new Uint8Array(SIZE * SIZE), stack = [start];
    seen[start] = 1;
    let count = 0, tailFound = false;
    const tx = tail % SIZE, ty = (tail / SIZE) | 0;
    while (stack.length) {
      const c = stack.pop(), x = c % SIZE, y = (c / SIZE) | 0;
      count++;
      if (Math.abs(x - tx) + Math.abs(y - ty) <= 1 || (game.wrap && (Math.min(Math.abs(x - tx), SIZE - Math.abs(x - tx)) + Math.min(Math.abs(y - ty), SIZE - Math.abs(y - ty)) <= 1))) tailFound = true;
      for (const d of DIRS) {
        let nx = x + MOVES[d][0], ny = y + MOVES[d][1];
        if (game.wrap) { nx = (nx + SIZE) % SIZE; ny = (ny + SIZE) % SIZE; }
        else if (nx < 0 || ny < 0 || nx >= SIZE || ny >= SIZE) continue;
        const k = ny * SIZE + nx;
        if (!seen[k] && !grid[k]) { seen[k] = 1; stack.push(k); }
      }
    }
    return {count, tailFound};
  }
  // For each move: the share of free cells still reachable afterwards and whether the tail is.
  function spaceAfterMoves(game) {
    const head = game.snake[0], grid = blockedGrid(game), body = game.snake;
    const free = Math.max(1, SIZE * SIZE - body.length), out = [];
    for (const d of DIRS) {
      let x = head.x + MOVES[d][0], y = head.y + MOVES[d][1];
      if (game.wrap) { x = (x + SIZE) % SIZE; y = (y + SIZE) % SIZE; }
      if (x < 0 || y < 0 || x >= SIZE || y >= SIZE || grid[y * SIZE + x]) { out.push({space: 0, tail: false}); continue; }
      // after this move the head occupies (x, y); if it eats, the tail stays where it is
      const eats = game.food && game.food.x === x && game.food.y === y;
      const g = grid.slice(), tailCell = body[body.length - 1], newTail = eats ? tailCell : body[body.length - 2];
      if (eats) g[tailCell.y * SIZE + tailCell.x] = 1;
      g[newTail.y * SIZE + newTail.x] = 0;
      g[y * SIZE + x] = 1;
      let count = 0, tailFound = false;
      for (const d2 of DIRS) {            // fill from the cells next to the new head
        let nx = x + MOVES[d2][0], ny = y + MOVES[d2][1];
        if (game.wrap) { nx = (nx + SIZE) % SIZE; ny = (ny + SIZE) % SIZE; }
        else if (nx < 0 || ny < 0 || nx >= SIZE || ny >= SIZE) continue;
        const k = ny * SIZE + nx;
        if (k === newTail.y * SIZE + newTail.x) tailFound = true;
        if (g[k]) continue;
        const r = reach(game, g, k, newTail.y * SIZE + newTail.x);
        if (r.count > count) count = r.count;
        if (r.tailFound) tailFound = true;
      }
      out.push({space: Math.min(1, count / free), tail: tailFound});
    }
    return out;
  }

  function wideFeatures(game, out = new Float32Array(wideInputs(game.wrap))) {
    out.fill(0);
    const head = game.snake[0], r = wideRadius(game.wrap), n = 2 * r + 1, body = game.snake;
    const put = (x, y, v) => {
      let dx = x - head.x, dy = y - head.y;
      if (game.wrap) {
        if (dx > r) dx -= SIZE; else if (dx < -r) dx += SIZE;
        if (dy > r) dy -= SIZE; else if (dy < -r) dy += SIZE;
      }
      if (Math.abs(dx) <= r && Math.abs(dy) <= r) out[(dy + r) * n + dx + r] = v;
    };
    if (!game.wrap) for (let i = -1; i <= SIZE; i++) { put(i, -1, 1); put(i, SIZE, 1); put(-1, i, 1); put(SIZE, i, 1); }
    for (let i = 1; i < body.length; i++) put(body[i].x, body[i].y, i === body.length - 1 ? 0.5 : 1);
    if (game.food) put(game.food.x, game.food.y, -1);
    let k = n * n;
    for (const m of spaceAfterMoves(game)) { out[k++] = m.space; out[k++] = m.tail ? 1 : 0; }
    const near = features(game);
    for (let i = FEATURES - 7; i < FEATURES; i++) out[k++] = near[i];
    return out;
  }

  // The game as an environment for the network: one game per episode.
  // Rewards: +1 for an apple, −1 for dying, ±0.02 for moving towards / away from the apple.
  // view: 'near' (the 7 × 7 window, 56 numbers) or 'wide' (one window showing the whole board).
  class SnakeEnv {
    constructor(random = Math.random, wrap = false, view = 'near') { this.random = random; this.wrap = wrap; this.view = view; this.actions = ['UP', 'DOWN', 'LEFT', 'RIGHT']; this.reset(); }
    reset(startLength = 3) { this.game = newGame(this.random, this.wrap, startLength); }
    get steps() { return this.game.steps; }
    get score() { return this.game.score; }
    get inputs() { return this.view === 'wide' ? wideInputs(this.wrap) : FEATURES; }
    features(out) { return this.view === 'wide' ? wideFeatures(this.game, out) : features(this.game, out); }
    step(action) {
      const g = this.game, head = g.snake[0], food = g.food;
      const result = step(g, action);
      if (result === 'died') return {reward: -1, done: true, result};
      if (result === 'ate') return {reward: 1, done: false, result};
      if (starving(g)) return {reward: -0.5, done: true, result: 'starved'};
      const near = (a, b) => {
        let dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
        if (g.wrap) { dx = Math.min(dx, SIZE - dx); dy = Math.min(dy, SIZE - dy); }
        return dx + dy;
      };
      return {reward: near(g.snake[0], food) < near(head, food) ? 0.02 : -0.02, done: false, result};
    }
  }

  const api = {SIZE, MOVES, OPPOSITE, newGame, step, signals, stateKey, newAgent, agentStep, choose, starving, finishGame, playGame, FEATURES, features, wideRadius, wideSize, wideInputs, wideFeatures, spaceAfterMoves, SnakeEnv};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Snake = api;
})(this);
