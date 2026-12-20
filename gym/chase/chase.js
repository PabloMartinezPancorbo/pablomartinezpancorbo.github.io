'use strict';

// Lantern Maze: a maze-chase environment for the Retro RL Gym.
// The hero eats every seed in the maze while three wisps hunt it. Eating a
// lantern turns the wisps pale for a while, and pale wisps can be eaten.
// Same contract as every game in the gym: reset, observe, actions, step.
(function (root) {
  // # wall   . seed   o lantern   _ empty floor   P hero start   G wisp start
  // Row 8 is a tunnel: walking off one side brings you back on the other.
  const MAP = [
    '###################',
    '#o.......#.......o#',
    '#.##.###.#.###.##.#',
    '#.................#',
    '#.##.#.#####.#.##.#',
    '#....#...#...#....#',
    '####.###_#_###.####',
    '####.#_______#.####',
    '____.__#GGG#__.____',
    '####.#_#####_#.####',
    '####.#_______#.####',
    '#........#........#',
    '#.##.###.#.###.##.#',
    '#o.#.....P.....#.o#',
    '#..#.#..###..#.#..#',
    '#........#........#',
    '###################',
  ];
  const W = MAP[0].length, H = MAP.length, TUNNEL = 8;
  const ACTIONS = ['UP', 'DOWN', 'LEFT', 'RIGHT'];
  const DIRS = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  const OPPOSITE = [1, 0, 3, 2];
  const REWARD = {seed: 1, lantern: 3, wisp: 10, cleared: 50, caught: -30, step: -0.05};
  const PALE = 30;                 // moves a lantern keeps the wisps pale
  const FEATURES = 4 * 5 + 2;
  const NEAR = 5;                  // the table "sees" wisps this many steps away
  // The other way to see: a square window of the maze around the hero, like Snake and Maze runner.
  // Five layers (walls, seeds, lanterns, wisps, pale wisps) plus six numbers: pale timer, seeds left
  // and which way the nearest seed is (for when no seed is inside the window).
  const WIN = 9, R = (WIN - 1) / 2, LAYERS = ['wall', 'seed', 'lantern', 'wisp', 'pale'];
  const CELLS = WIN * WIN, WINDOW_FEATURES = LAYERS.length * CELLS + 6;
  const WISP_LAYER = {from: 3 * CELLS, to: 4 * CELLS};   // for GymMotion: the wisps' layer a move ago
  // Routes, second version ('routes2'): per direction a wall flag, closeness of the nearest seed and
  // lantern, how near the nearest dangerous and pale wisp are on a straight 8-step scale (so 3 steps
  // and 5 steps look clearly different), and whether that wisp got closer since the last move;
  // plus the pale timer, seeds left and the hero's last move.
  const ROUTES2_FEATURES = 4 * 6 + 2 + 4;
  // Shaping (Ng, Harada & Russell, 1999): an extra reward of discount × Φ(after) − Φ(before), which
  // speeds up learning without changing which strategy is best. Φ rewards being close to food and,
  // depending on the mode, close to pale wisps (hunter) or far from dangerous ones (prey).
  const SHAPING = {discount: 0.97, seed: 0.15, wisp: 3};

  const wall = (x, y) => y < 0 || y >= H || (x >= 0 && x < W ? MAP[y][x] === '#' : y !== TUNNEL);
  const idx = (x, y) => y * W + x;
  function neighbour(x, y, d) {
    let nx = x + DIRS[d][0], ny = y + DIRS[d][1];
    if (nx < 0) nx = W - 1; else if (nx >= W) nx = 0;
    return wall(nx, ny) ? null : {x: nx, y: ny};
  }
  // Each open cell's neighbours, worked out once.
  const LINKS = Array.from({length: W * H}, (_, i) => {
    const x = i % W, y = (i / W) | 0;
    return wall(x, y) ? [] : DIRS.map((_, d) => neighbour(x, y, d)).map(n => (n ? idx(n.x, n.y) : -1));
  });
  // Distance from every cell to the nearest source cell, walking through the maze.
  const queue = new Int16Array(W * H);
  function distances(sources, out = new Int16Array(W * H)) {
    out.fill(-1);
    let head = 0, tail = 0;
    for (const s of sources) if (out[s] < 0) { out[s] = 0; queue[tail++] = s; }
    while (head < tail) {
      const c = queue[head++];
      for (const n of LINKS[c]) if (n >= 0 && out[n] < 0) { out[n] = out[c] + 1; queue[tail++] = n; }
    }
    return out;
  }

  const START = {hero: null, wisps: []};
  MAP.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === 'P') START.hero = {x, y};
    if (ch === 'G') START.wisps.push({x, y});
  }));
  const CORNERS = [{x: W - 2, y: 1}, {x: 1, y: 1}, {x: 1, y: H - 2}];
  const WISP_NAMES = ['Ember', 'Bloom', 'Drift'];

  class ChaseEnv {
    constructor(options = {}) {
      this.view = options.view || 'near';
      this.sense = options.sense || 'routes';         // what the network sees: 'routes', 'window' or 'both'
      this.F = {window: WINDOW_FEATURES, both: WINDOW_FEATURES + FEATURES, routes2: ROUTES2_FEATURES, routesMove: FEATURES + 4, routesHunt: FEATURES + 9}[this.sense] || FEATURES;
      // shaping: false, true (the default weights) or {seed, wisp} to set the weights
      // escalate: pale wisps eaten during one lantern are worth 1×, 2×, 4×, 8× (as in the arcade original)
      this.escalate = !!options.escalate;
      this.shaping = options.shaping ? {...SHAPING, ...(options.shaping === true ? {} : options.shaping)} : null;
      this.random = options.random || Math.random;
      this.lives = options.lives ?? 1;
      this.limit = options.limit ?? 1500;
      this.actions = ACTIONS;
      this.maps = {seed: new Int16Array(W * H), lantern: new Int16Array(W * H), danger: new Int16Array(W * H), pale: new Int16Array(W * H)};
      this.reset();
    }
    reset() {
      this.food = new Uint8Array(W * H);              // 1 seed, 2 lantern
      this.total = 0;
      MAP.forEach((row, y) => [...row].forEach((ch, x) => {
        if (ch === '.') { this.food[idx(x, y)] = 1; this.total++; }
        if (ch === 'o') { this.food[idx(x, y)] = 2; this.total++; }
      }));
      this.left = this.total;
      this.livesLeft = this.lives;
      this.steps = 0; this.eaten = 0; this.wispsEaten = 0; this.score = 0;
      this.pale = 0; this.result = null; this.streak = 0;
      this.lastMove = -1; this.lastDanger = null;
      this.place();
      this.mapsDirty = true;
    }
    // Hero and wisps back to their starting cells (after a reset or a lost life).
    place() {
      this.hero = {...START.hero, dir: 2};
      this.wisps = START.wisps.map((p, i) => ({...p, dir: 0, home: true, wait: 4 + i * 12, pale: false, name: WISP_NAMES[i]}));
    }

    // ---- what the agent sees ------------------------------------------------------------
    refreshMaps() {
      if (!this.mapsDirty) return;
      const seeds = [], lanterns = [], danger = [], pale = [];
      for (let i = 0; i < this.food.length; i++) {
        if (this.food[i] === 1) seeds.push(i); else if (this.food[i] === 2) lanterns.push(i);
      }
      for (const g of this.wisps) if (!g.home) (g.pale ? pale : danger).push(idx(g.x, g.y));
      distances(seeds.length ? seeds : lanterns, this.maps.seed);
      distances(lanterns, this.maps.lantern);
      distances(danger, this.maps.danger);
      distances(pale, this.maps.pale);
      this.mapsDirty = false;
    }
    // For each direction: how far the nearest seed, lantern, wisp and pale wisp are if you go that way.
    around() {
      this.refreshMaps();
      const h = idx(this.hero.x, this.hero.y);
      return LINKS[h].map(n => n < 0 ? null : {seed: this.maps.seed[n], lantern: this.maps.lantern[n], danger: this.maps.danger[n], pale: this.maps.pale[n]});
    }
    // The route the agent is measuring when it says "the nearest seed is 4 steps away if I go up":
    // from the hero, one step in direction d, then always downhill on that distance map.
    // kind: 'seed', 'lantern', 'danger' or 'pale'. Returns cells [{x, y}], or null if there is none.
    route(d, kind) {
      this.refreshMaps();
      const map = this.maps[kind], h = idx(this.hero.x, this.hero.y);
      let c = LINKS[h][d];
      if (c < 0 || map[c] < 0) return null;
      const cells = [{x: this.hero.x, y: this.hero.y}, {x: c % W, y: (c / W) | 0}];
      while (map[c] > 0) {
        c = LINKS[c].find(n => n >= 0 && map[n] === map[c] - 1);
        cells.push({x: c % W, y: (c / W) | 0});
      }
      return cells;
    }
    // Cells within n steps of the hero (what the "sees the wisps" table can notice).
    within(n) {
      const d = distances([idx(this.hero.x, this.hero.y)]), out = [];
      for (let i = 0; i < d.length; i++) if (d[i] >= 0 && d[i] <= n) out.push({x: i % W, y: (i / W) | 0});
      return out;
    }
    // The direction that leads to the nearest seed (or lantern, once the seeds are gone).
    seedDirection(around = this.around()) {
      let best = -1;
      around.forEach((a, d) => { if (a && a.seed >= 0 && (best < 0 || a.seed < around[best].seed)) best = d; });
      return best;
    }
    // Lookup-table views, as short strings:
    //   near:   for each direction a wall, a wisp close by, a pale wisp close by or nothing,
    //           plus the direction of the nearest seed
    //   simple: only the walls and the direction of the nearest seed (it cannot see the wisps)
    observe() {
      const around = this.around(), seed = this.seedDirection(around);
      const cell = a => !a ? 'X' : this.view === 'simple' ? '-'
        : a.danger >= 0 && a.danger < NEAR ? 'D' : a.pale >= 0 && a.pale < NEAR ? 'P' : '-';
      return around.map(cell).join('') + '|' + (seed < 0 ? '?' : 'UDLR'[seed]);
    }
    // What the neural network sees: for each direction, a wall flag and closeness
    // (1 next door, falling towards 0 far away) of seeds, lanterns, wisps and pale wisps.
    features(out = new Float32Array(this.F)) {
      if (this.sense === 'routes') return this.routeFeatures(out);
      if (this.sense === 'routes2') return this.routes2Features(out);
      if (this.sense === 'routesHunt') return this.huntFeatures(out);
      if (this.sense === 'routesMove') {           // the 22 route numbers plus the last move
        this.routeFeatures(out.subarray(0, FEATURES));
        for (let d = 0; d < 4; d++) out[FEATURES + d] = d === this.lastMove ? 1 : 0;
        return out;
      }
      this.windowFeatures(out.subarray(0, WINDOW_FEATURES));
      if (this.sense === 'both') this.routeFeatures(out.subarray(WINDOW_FEATURES));   // window first, then the 22 route numbers
      return out;
    }
    // The window: cell (i, j) of each layer is the maze cell i - R across and j - R down from the hero.
    // Off the edge of the maze counts as wall, except along the tunnel, which wraps round.
    windowFeatures(out = new Float32Array(WINDOW_FEATURES)) {
      out.fill(0);
      const hx = this.hero.x, hy = this.hero.y;
      for (let j = 0; j < WIN; j++) for (let i = 0; i < WIN; i++) {
        let x = hx + i - R; const y = hy + j - R, k = j * WIN + i;
        if (y === TUNNEL) x = (x + W) % W;
        if (wall(x, y) || x < 0 || x >= W) { out[k] = 1; continue; }
        const f = this.food[idx(x, y)];
        if (f === 1) out[CELLS + k] = 1; else if (f === 2) out[2 * CELLS + k] = 1;
      }
      for (const g of this.wisps) {
        if (g.home) continue;
        let dx = g.x - hx; const dy = g.y - hy;
        if (g.y === TUNNEL && hy === TUNNEL && Math.abs(dx) > W / 2) dx -= Math.sign(dx) * W;
        if (Math.abs(dx) <= R && Math.abs(dy) <= R) out[(g.pale ? 4 : 3) * CELLS + (dy + R) * WIN + dx + R] = 1;
      }
      const o = LAYERS.length * CELLS, seed = this.seedDirection();
      out[o] = this.pale / PALE; out[o + 1] = this.left / this.total;
      if (seed >= 0) out[o + 2 + seed] = 1;
      return out;
    }
    routes2Features(out = new Float32Array(ROUTES2_FEATURES)) {
      const around = this.around(), near = v => (v < 0 ? 0 : 1 / (1 + v)), line = v => (v < 0 ? 0 : Math.max(0, 1 - v / 8));
      around.forEach((a, d) => {
        const o = d * 6;
        out[o] = a ? 0 : 1;
        out[o + 1] = a ? near(a.seed) : 0;
        out[o + 2] = a ? near(a.lantern) : 0;
        out[o + 3] = a ? line(a.danger) : 0;
        out[o + 4] = a ? line(a.pale) : 0;
        const was = this.lastDanger && this.lastDanger[d];
        out[o + 5] = a && a.danger >= 0 && was != null && was >= 0 && a.danger < was ? 1 : 0;
      });
      out[24] = this.pale / PALE; out[25] = this.left / this.total;
      for (let d = 0; d < 4; d++) out[26 + d] = d === this.lastMove ? 1 : 0;
      return out;
    }
    // 'routesHunt': the 22 route numbers, the last move, what the next pale wisp is worth (its streak:
    // 1, 2, 4 or 8 times, scaled to 0–1), and for each direction whether the nearest dangerous wisp
    // that way is heading towards the hero. 31 numbers.
    huntFeatures(out = new Float32Array(FEATURES + 9)) {
      this.routeFeatures(out.subarray(0, FEATURES));
      for (let d = 0; d < 4; d++) out[FEATURES + d] = d === this.lastMove ? 1 : 0;
      out[FEATURES + 4] = this.escalate ? 2 ** Math.min(this.streak, 3) / 8 : 1 / 8;
      const toHero = distances([idx(this.hero.x, this.hero.y)]);
      for (let d = 0; d < 4; d++) {
        const r = this.route(d, 'danger');
        let toward = 0;
        if (r && r.length <= 16) {
          const end = r[r.length - 1], g = this.wisps.find(w => !w.home && !w.pale && w.x === end.x && w.y === end.y);
          if (g) {
            const ahead = neighbour(g.x, g.y, g.dir);
            if (ahead && toHero[idx(ahead.x, ahead.y)] < toHero[idx(g.x, g.y)]) toward = 1;
          }
        }
        out[FEATURES + 5 + d] = toward;
      }
      return out;
    }
    // Φ for shaping: food close is good; in hunter mode a pale wisp close is good, in prey mode a
    // dangerous wisp close is bad.
    potential() {
      this.refreshMaps();
      const h = idx(this.hero.x, this.hero.y), seed = this.maps.seed[h], danger = this.maps.danger[h], pale = this.maps.pale[h];
      const w = this.shaping || SHAPING;
      let phi = seed >= 0 ? -w.seed * seed : 0;
      if (this.pale > 0 && pale >= 0) phi += w.wisp / (1 + pale);
      else if (danger >= 0) phi -= w.wisp / (1 + danger);
      return phi;
    }
    routeFeatures(out = new Float32Array(FEATURES)) {
      const around = this.around(), near = v => (v < 0 ? 0 : 1 / (1 + v));
      around.forEach((a, d) => {
        const o = d * 5;
        out[o] = a ? 0 : 1;
        out[o + 1] = a ? near(a.seed) : 0;
        out[o + 2] = a ? near(a.lantern) : 0;
        out[o + 3] = a ? near(a.danger) : 0;
        out[o + 4] = a ? near(a.pale) : 0;
      });
      out[20] = this.pale / PALE;
      out[21] = this.left / this.total;
      return out;
    }

    // ---- the wisps -------------------------------------------------------------------------
    target(g, i) {
      const h = this.hero;
      if (this.steps % 90 < 18) return CORNERS[i];               // every so often they retreat to their corners
      if (i === 0) return h;                                   // Ember: straight for the hero
      if (i === 1) {                                           // Bloom: aims four cells ahead of it
        const [dx, dy] = DIRS[h.dir];
        return {x: h.x + 4 * dx, y: h.y + 4 * dy};
      }
      return Math.abs(g.x - h.x) + Math.abs(g.y - h.y) > 7 ? h : CORNERS[i];   // Drift: shy when close
    }
    moveWisp(g, i) {
      if (g.home) {
        if (--g.wait > 0) return;
        g.home = false; g.y = 7; g.dir = 2 + (i % 2); this.mapsDirty = true; return;   // out through the top of the pen
      }
      const options = [];
      for (let d = 0; d < 4; d++) {
        if (d === OPPOSITE[g.dir]) continue;
        const n = neighbour(g.x, g.y, d);
        if (n && !(n.y === 8 && n.x >= 8 && n.x <= 10)) options.push({d, n});   // the pen is one-way
      }
      if (!options.length) { const n = neighbour(g.x, g.y, OPPOSITE[g.dir]); if (n) options.push({d: OPPOSITE[g.dir], n}); }
      let pick;
      if (g.pale || this.random() < 0.12) pick = options[Math.floor(this.random() * options.length)];
      else {
        const t = this.target(g, i);
        pick = options.reduce((b, o) => ((o.n.x - t.x) ** 2 + (o.n.y - t.y) ** 2 < (b.n.x - t.x) ** 2 + (b.n.y - t.y) ** 2 ? o : b));
      }
      g.x = pick.n.x; g.y = pick.n.y; g.dir = pick.d;
      this.mapsDirty = true;
    }
    // Hero and wisp in the same cell: someone gets eaten.
    meet(reward) {
      for (const g of this.wisps) {
        if (g.home || g.x !== this.hero.x || g.y !== this.hero.y) continue;
        if (g.pale) {
          const times = this.escalate ? 2 ** Math.min(this.streak, 3) : 1;
          this.streak++;
          reward.value += REWARD.wisp * times; this.wispsEaten++; this.score += 200 * times;
          Object.assign(g, START.wisps[this.wisps.indexOf(g)], {home: true, wait: 10, pale: false, dir: 0});
          this.mapsDirty = true; reward.event = 'ate a wisp';
        } else return true;
      }
      return false;
    }

    // ---- one move ----------------------------------------------------------------------------
    step(action) {
      const d = typeof action === 'number' ? action : ACTIONS.indexOf(action);
      const before = this.shaping ? this.potential() : 0;
      if (this.sense === 'routes2') this.lastDanger = this.around().map(a => (a ? a.danger : null));
      const out = this.move(d);
      this.lastMove = d;
      if (this.shaping) out.reward += out.done ? -before : this.shaping.discount * this.potential() - before;
      return out;
    }
    move(d) {
      this.steps++;
      const reward = {value: REWARD.step, event: 'moved'};
      const n = neighbour(this.hero.x, this.hero.y, d);
      if (n) { this.hero.x = n.x; this.hero.y = n.y; this.hero.dir = d; this.mapsDirty = true; }
      else reward.event = 'bumped';
      const k = idx(this.hero.x, this.hero.y), food = this.food[k];
      if (food) {
        this.food[k] = 0; this.left--; this.eaten++; this.mapsDirty = true;
        if (food === 1) { reward.value += REWARD.seed; this.score += 10; reward.event = 'ate a seed'; }
        else {
          reward.value += REWARD.lantern; this.score += 50; reward.event = 'lit a lantern';
          this.pale = PALE; this.streak = 0;
          for (const g of this.wisps) if (!g.home) { g.pale = true; g.dir = OPPOSITE[g.dir]; }
        }
      }
      let caught = this.meet(reward);
      if (!caught) {
        // wisps are a little slower than the hero, and pale wisps slower still
        for (const [i, g] of this.wisps.entries()) {
          const moves = g.pale ? this.steps % 2 === 0 : this.steps % 5 !== 0;
          if (moves) this.moveWisp(g, i);
        }
        caught = this.meet(reward);
      }
      if (this.pale > 0 && --this.pale === 0) for (const g of this.wisps) g.pale = false;
      if (caught) {
        reward.value += REWARD.caught; this.livesLeft--;
        if (this.livesLeft > 0) { this.place(); this.pale = 0; this.mapsDirty = true; return {reward: reward.value, done: false, result: 'lost a life'}; }
        this.result = 'caught';
        return {reward: reward.value, done: true, result: 'caught'};
      }
      if (this.left === 0) {
        reward.value += REWARD.cleared; this.result = 'cleared';
        return {reward: reward.value, done: true, result: 'cleared'};
      }
      if (this.steps >= this.limit) { this.result = 'timeout'; return {reward: reward.value, done: true, result: 'timeout'}; }
      return {reward: reward.value, done: false, result: reward.event};
    }
    // Share of the maze eaten: the score used to compare agents.
    progress() { return this.eaten / this.total; }
  }

  const api = {MAP, W, H, TUNNEL, ACTIONS, DIRS, REWARD, PALE, FEATURES, NEAR, WIN, LAYERS, WINDOW_FEATURES, WISP_LAYER, ROUTES2_FEATURES, SHAPING, wall, ChaseEnv};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Chase = api;
})(this);
