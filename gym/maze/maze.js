'use strict';

// Maze runner environment for the Retro RL Gym.
// A single square starts in the top-left corner and must reach the exit in the
// bottom-right. It sees only which tile it is on, so it has to learn the maze.
(function (root) {
  const ACTIONS = ['UP', 'DOWN', 'LEFT', 'RIGHT'];
  const MOVES = {UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0]};
  const REWARD = {step: -1, bump: -5, crash: -50, exit: 100};

  // Build a maze of cols × rows rooms with a depth-first "recursive backtracker",
  // then knock out a few extra walls so there is more than one way through.
  // Tiles: 1 = wall, 0 = floor. The grid is (2·cols+1) × (2·rows+1) tiles.
  function generate(cols, rows, random, loops = 0.08) {
    const w = cols * 2 + 1, h = rows * 2 + 1;
    const tiles = new Uint8Array(w * h).fill(1);
    const seen = new Uint8Array(cols * rows);
    const stack = [[0, 0]];
    seen[0] = 1;
    tiles[1 * w + 1] = 0;
    while (stack.length) {
      const [cx, cy] = stack[stack.length - 1];
      const options = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => {
        const nx = cx + dx, ny = cy + dy;
        return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen[ny * cols + nx];
      });
      if (!options.length) { stack.pop(); continue; }
      const [dx, dy] = options[Math.floor(random() * options.length)];
      const nx = cx + dx, ny = cy + dy;
      seen[ny * cols + nx] = 1;
      tiles[(cy * 2 + 1 + dy) * w + (cx * 2 + 1 + dx)] = 0;
      tiles[(ny * 2 + 1) * w + (nx * 2 + 1)] = 0;
      stack.push([nx, ny]);
    }
    // extra openings: interior walls that separate two floor tiles
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      if (!tiles[y * w + x] || (x % 2) === (y % 2)) continue;
      const horizontal = !tiles[y * w + x - 1] && !tiles[y * w + x + 1];
      const vertical = !tiles[(y - 1) * w + x] && !tiles[(y + 1) * w + x];
      if ((horizontal || vertical) && random() < loops) tiles[y * w + x] = 0;
    }
    return {w, h, tiles, start: {x: 1, y: 1}, exit: {x: w - 2, y: h - 2}};
  }

  // Length of the shortest route from start to exit (breadth-first search).
  function shortest(maze) {
    const {w, h, tiles, start, exit} = maze;
    const dist = new Int32Array(w * h).fill(-1);
    const queue = [start.y * w + start.x];
    dist[queue[0]] = 0;
    for (let i = 0; i < queue.length; i++) {
      const c = queue[i], x = c % w, y = (c / w) | 0;
      if (x === exit.x && y === exit.y) return dist[c];
      for (const [dx, dy] of Object.values(MOVES)) {
        const n = (y + dy) * w + (x + dx);
        if (!tiles[n] && dist[n] < 0) { dist[n] = dist[c] + 1; queue.push(n); }
      }
    }
    return -1;
  }

  // walls: 'bump' (hitting a wall costs a point and you stay put)
  //     or 'deadly' (hitting a wall ends the attempt)
  class MazeEnv {
    constructor(maze, walls = 'bump') {
      this.maze = maze;
      this.walls = walls;
      this.actions = ACTIONS;
      this.limit = maze.w * maze.h * 2;   // give up after this many steps
      this.reset();
    }
    reset() {
      this.pos = {...this.maze.start};
      this.steps = 0;
      this.bumps = 0;
      this.trail = [this.pos.y * this.maze.w + this.pos.x];
    }
    observe() { return String(this.pos.y * this.maze.w + this.pos.x); }
    step(action) {
      const [dx, dy] = MOVES[action], {w, tiles, exit} = this.maze;
      const nx = this.pos.x + dx, ny = this.pos.y + dy;
      this.steps++;
      if (tiles[ny * w + nx]) {
        this.bumps++;
        if (this.walls === 'deadly') return {reward: REWARD.crash, done: true, result: 'crashed'};
        return {reward: REWARD.bump, done: this.steps >= this.limit, result: this.steps >= this.limit ? 'gave up' : 'bumped'};
      }
      this.pos = {x: nx, y: ny};
      this.trail.push(ny * w + nx);
      if (nx === exit.x && ny === exit.y) return {reward: REWARD.exit, done: true, result: 'escaped'};
      return {reward: REWARD.step, done: this.steps >= this.limit, result: this.steps >= this.limit ? 'gave up' : 'moved'};
    }
  }

  // Follow the agent's preferred move from the start, without exploring.
  // Returns the number of steps to the exit, or -1 if it never gets there.
  function greedyRoute(maze, agent) {
    const env = new MazeEnv(maze, 'deadly');
    const seen = new Set();
    for (let i = 0; i < maze.w * maze.h; i++) {
      const state = env.observe();
      if (seen.has(state)) return -1;
      seen.add(state);
      const a = agent.best(state);
      if (a < 0) return -1;
      const out = env.step(ACTIONS[a]);
      if (out.result === 'escaped') return env.steps;
      if (out.done) return -1;
    }
    return -1;
  }

  const api = {ACTIONS, MOVES, REWARD, generate, shortest, MazeEnv, greedyRoute};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Maze = api;
})(this);
