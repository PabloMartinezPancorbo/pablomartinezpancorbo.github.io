'use strict';

// Brick Fall: a falling-block puzzle for the Retro RL Gym.
// Bricks of four squares fall into an 8 × 16 well. A full row disappears.
// The game ends when a new brick has no room to appear.
//
// Agents choose a whole placement at once (which way round, which column), so
// the gym contract still holds: reset, observe, actions, step. People play the
// same game a square at a time with move, turn, drop and tick.
(function (root) {
  const W = 8, H = 16;
  // The seven shapes of four squares, each listed once; turns are worked out below.
  const SHAPES = {
    I: [[0, 0], [1, 0], [2, 0], [3, 0]],
    O: [[0, 0], [1, 0], [0, 1], [1, 1]],
    T: [[0, 0], [1, 0], [2, 0], [1, 1]],
    S: [[1, 0], [2, 0], [0, 1], [1, 1]],
    Z: [[0, 0], [1, 0], [1, 1], [2, 1]],
    J: [[0, 0], [0, 1], [1, 1], [2, 1]],
    L: [[2, 0], [0, 1], [1, 1], [2, 1]],
  };
  const NAMES = Object.keys(SHAPES);
  const norm = cells => {
    const mx = Math.min(...cells.map(c => c[0])), my = Math.min(...cells.map(c => c[1]));
    return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  };
  // Every distinct way round for each shape, turning clockwise.
  const TURNS = {};
  for (const n of NAMES) {
    const list = [];
    let cells = norm(SHAPES[n]);
    for (let r = 0; r < 4; r++) {
      const key = JSON.stringify(cells);
      if (!list.some(c => JSON.stringify(c) === key)) list.push(cells);
      cells = norm(cells.map(([x, y]) => [-y, x]));
    }
    TURNS[n] = list.map(c => ({cells: c, w: Math.max(...c.map(p => p[0])) + 1, h: Math.max(...c.map(p => p[1])) + 1}));
  }
  // Agents' moves: every (turn, column) pair. Only the ones that fit are offered each time.
  const ACTIONS = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < W; c++) ACTIONS.push(`T${r}C${c}`);
  const LINE_REWARD = [0, 1, 3, 5, 8];
  const REWARD = {piece: 0.1, lines: LINE_REWARD, toppedOut: -10};
  const POINTS = [0, 100, 300, 500, 800];
  const FEATURES = 8 + W;

  // ---- measuring a well ----------------------------------------------------------------
  function heights(board, out = new Int8Array(W)) {
    for (let x = 0; x < W; x++) {
      let y = 0;
      while (y < H && !board[y * W + x]) y++;
      out[x] = H - y;
    }
    return out;
  }
  // Numbers that describe how tidy a well is.
  function measure(board, lines) {
    const h = heights(board);
    let holes = 0, bump = 0, agg = 0, max = 0, wells = 0, rowT = 0, colT = 0;
    for (let x = 0; x < W; x++) {
      agg += h[x]; max = Math.max(max, h[x]);
      if (x) bump += Math.abs(h[x] - h[x - 1]);
      for (let y = H - h[x] + 1; y < H; y++) if (!board[y * W + x]) holes++;
      const l = x ? h[x - 1] : H, r = x < W - 1 ? h[x + 1] : H;
      if (l > h[x] && r > h[x]) wells += Math.min(l, r) - h[x];
      let prev = 1;
      for (let y = 0; y < H; y++) { const f = board[y * W + x] ? 1 : 0; if (y && f !== prev) colT++; prev = f; }
    }
    for (let y = 0; y < H; y++) {
      let prev = 1;
      for (let x = 0; x < W; x++) { const f = board[y * W + x] ? 1 : 0; if (f !== prev) rowT++; prev = f; }
      if (!prev) rowT++;
    }
    return {lines, holes, bump, agg, max, wells, rowT, colT, h};
  }
  // What the neural network sees about a well: eight tidiness numbers and the column heights.
  function featurise(m, out = new Float32Array(FEATURES)) {
    out[0] = m.lines / 4; out[1] = m.holes / 20; out[2] = m.agg / (W * H); out[3] = m.bump / 40;
    out[4] = m.max / H; out[5] = m.wells / 20; out[6] = m.rowT / 60; out[7] = m.colT / 40;
    for (let x = 0; x < W; x++) out[8 + x] = m.h[x] / H;
    return out;
  }
  // What a lookup table sees: a handful of buckets.
  //   tidy:   lines cleared, holes, height and bumpiness, in coarse steps
  //   simple: only the height of the stack
  function bucket(m, view) {
    if (view === 'simple') return `m${m.max}`;
    return `${m.lines}|o${Math.min(m.holes, 4)}|m${Math.floor(m.max / 2)}|b${Math.min(6, Math.floor(m.bump / 2))}`;
  }

  // ---- the game ---------------------------------------------------------------------------
  class BlocksEnv {
    constructor(options = {}) {
      this.view = options.view || 'tidy';
      this.random = options.random || Math.random;
      this.limit = options.limit ?? 500;            // bricks per attempt (agents); people set Infinity
      this.actions = ACTIONS;
      this.reset();
    }
    reset() {
      this.board = new Uint8Array(W * H);           // 0 empty, otherwise 1 + shape index
      this.bag = [];
      this.pieces = 0; this.lines = 0; this.score = 0; this.steps = 0;
      this.piece = this.draw(); this.next = this.draw();
      this.result = null;
      this.active = null; this.lastClear = null;
    }
    // Shapes come in shuffled bags of seven, so no shape is starved for long.
    draw() {
      if (!this.bag.length) {
        this.bag = NAMES.slice();
        for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(this.random() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; }
      }
      return this.bag.pop();
    }
    fits(board, cells, x, y) {
      for (const [cx, cy] of cells) {
        const px = x + cx, py = y + cy;
        if (px < 0 || px >= W || py >= H) return false;
        if (py >= 0 && board[py * W + px]) return false;
      }
      return true;
    }
    spawnColumn(name, turn = 0) { return Math.floor((W - TURNS[name][turn].w) / 2); }
    canSpawn(board, name) { return this.fits(board, TURNS[name][0].cells, this.spawnColumn(name), 0); }
    // Drop a shape straight down from the top in a column; returns the row it lands on, or -1.
    landing(board, cells, x) {
      if (!this.fits(board, cells, x, 0)) return -1;
      let y = 0;
      while (this.fits(board, cells, x, y + 1)) y++;
      return y;
    }
    // Put a shape into a copy of the board and clear full rows.
    settle(board, name, turn, x, y) {
      const b = board.slice(), id = NAMES.indexOf(name) + 1;
      for (const [cx, cy] of TURNS[name][turn].cells) b[(y + cy) * W + x + cx] = id;
      const full = [];
      for (let r = 0; r < H; r++) {
        let ok = true;
        for (let c = 0; c < W; c++) if (!b[r * W + c]) { ok = false; break; }
        if (ok) full.push(r);
      }
      if (full.length) {
        const keep = [];
        for (let r = 0; r < H; r++) if (!full.includes(r)) keep.push(b.slice(r * W, r * W + W));
        b.fill(0);
        keep.forEach((row, i) => b.set(row, (H - keep.length + i) * W));
      }
      return {board: b, lines: full.length, rows: full};
    }

    // Every placement that fits right now, with the well it would leave behind
    // (an "afterstate"). Agents judge placements by the well they leave.
    afterstates(view = this.view) {
      const list = [];
      TURNS[this.piece].forEach((t, turn) => {
        for (let x = 0; x + t.w <= W; x++) {
          const y = this.landing(this.board, t.cells, x);
          if (y < 0) continue;
          const s = this.settle(this.board, this.piece, turn, x, y);
          const m = measure(s.board, s.lines);
          const done = !this.canSpawn(s.board, this.next);
          list.push({action: `T${turn}C${x}`, turn, x, y, lines: s.lines, done,
            reward: REWARD.piece + LINE_REWARD[s.lines] + (done ? REWARD.toppedOut : 0),
            features: featurise(m), key: bucket(m, view), measure: m});
        }
      });
      return list;
    }
    // The gym's observe(): a description of the current well, as a lookup table sees it.
    observe() { return this.piece + '|' + bucket(measure(this.board, 0), this.view); }
    features(out) { return featurise(measure(this.board, 0), out); }

    // Lock a brick into the well and bring in the next one.
    lock(turn, x, y) {
      const s = this.settle(this.board, this.piece, turn, x, y);
      this.board = s.board; this.pieces++; this.steps++;
      this.lines += s.lines; this.score += POINTS[s.lines];
      this.lastClear = s.lines ? {rows: s.rows, at: this.pieces} : this.lastClear;
      let reward = REWARD.piece + LINE_REWARD[s.lines];
      this.piece = this.next; this.next = this.draw();
      if (!this.canSpawn(this.board, this.piece)) {
        this.result = 'topped out';
        return {reward: reward + REWARD.toppedOut, done: true, result: 'topped out', lines: s.lines};
      }
      if (this.pieces >= this.limit) { this.result = 'limit'; return {reward, done: true, result: 'limit', lines: s.lines}; }
      return {reward, done: false, result: s.lines ? `cleared ${s.lines}` : 'placed', lines: s.lines};
    }
    // Agents: place the current brick with one of ACTIONS. A placement that does not fit
    // falls back to the nearest one that does.
    step(action) {
      const m = /^T(\d)C(\d+)$/.exec(action) || [0, 0, 0];
      const turns = TURNS[this.piece];
      const turn = Math.min(+m[1], turns.length - 1);
      let best = null;
      for (let x = 0; x + turns[turn].w <= W; x++) {
        const y = this.landing(this.board, turns[turn].cells, x);
        if (y >= 0 && (!best || Math.abs(x - m[2]) < Math.abs(best.x - m[2]))) best = {x, y};
      }
      if (!best) { this.result = 'topped out'; return {reward: REWARD.toppedOut, done: true, result: 'topped out', lines: 0}; }
      return this.lock(turn, best.x, best.y);
    }

    // ---- people play it a square at a time -----------------------------------------------
    spawn() {
      this.active = {turn: 0, x: this.spawnColumn(this.piece), y: 0};
      return this.active;
    }
    cells() { return TURNS[this.piece][this.active.turn].cells; }
    move(dx) {
      const a = this.active;
      if (a && this.fits(this.board, this.cells(), a.x + dx, a.y)) { a.x += dx; return true; }
      return false;
    }
    turn() {
      const a = this.active; if (!a) return false;
      const turns = TURNS[this.piece], t = (a.turn + 1) % turns.length;
      for (const kick of [0, -1, 1, -2, 2]) {               // nudge sideways if turning hits a wall
        if (this.fits(this.board, turns[t].cells, a.x + kick, a.y)) { a.turn = t; a.x += kick; return true; }
      }
      return false;
    }
    // Move the brick down one row; when it cannot move, lock it. Returns the lock outcome or null.
    tick() {
      const a = this.active; if (!a) return null;
      if (this.fits(this.board, this.cells(), a.x, a.y + 1)) { a.y++; return null; }
      const out = this.lock(a.turn, a.x, a.y);
      this.active = out.done ? null : this.spawn();
      return out;
    }
    ghostRow() {
      const a = this.active; let y = a.y;
      while (this.fits(this.board, this.cells(), a.x, y + 1)) y++;
      return y;
    }
    hardDrop() {
      const a = this.active; if (!a) return null;
      a.y = this.ghostRow();
      return this.tick();
    }
  }

  const api = {W, H, SHAPES, NAMES, TURNS, ACTIONS, REWARD, POINTS, FEATURES, measure, featurise, bucket, heights, BlocksEnv};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Blocks = api;
})(this);
