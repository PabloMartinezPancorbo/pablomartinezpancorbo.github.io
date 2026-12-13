'use strict';

// Invaders environment for the Retro RL Gym: a compact grid version of the
// arcade classic. The player moves along the bottom row and fires upwards; a
// block of aliens marches side to side, steps down at each edge and drops bombs.
(function (root) {
  const W = 17, H = 15, ROWS = 3, COLS = 6, GAP = 2, LIVES = 3;
  const ACTIONS = ['LEFT', 'STAY', 'RIGHT', 'FIRE'];
  const REWARD = {alien: 1, wave: 5, hit: -5, invaded: -10};
  const FEATURES = 36;

  class InvadersEnv {
    constructor(options = {}) {
      this.random = options.random || Math.random;
      this.actions = ACTIONS;
      this.limit = options.limit ?? 3000;
      this.reset();
    }
    reset() {
      this.player = W >> 1;
      this.lives = LIVES;
      this.score = 0;
      this.wave = 0;
      this.steps = 0;
      this.bullet = null;
      this.newWave();
    }
    newWave() {
      this.alive = Array.from({length: ROWS}, () => new Array(COLS).fill(true));
      this.ox = 1; this.oy = 1; this.dir = 1;
      this.bombs = [];
      this.tick = 0;
      this.remaining = ROWS * COLS;
    }
    alienCells() {
      const cells = [];
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++)
        if (this.alive[r][c]) cells.push({r, c, x: this.ox + c * GAP, y: this.oy + r});
      return cells;
    }
    // the march gets faster as aliens are destroyed and with each wave
    marchEvery() { return Math.max(1, Math.round(2 + this.remaining / 4) - Math.min(this.wave, 3)); }
    bombChance() { return Math.min(0.14, 0.06 + this.wave * 0.02); }

    step(action) {
      this.steps++; this.tick++;
      let reward = 0, result = 'moved';
      if (action === 'LEFT') this.player = Math.max(0, this.player - 1);
      else if (action === 'RIGHT') this.player = Math.min(W - 1, this.player + 1);
      else if (action === 'FIRE' && !this.bullet) this.bullet = {x: this.player, y: H - 2};

      // player's shot moves two rows a tick
      if (this.bullet) {
        for (let k = 0; k < 2 && this.bullet; k++) {
          const b = this.bullet;
          const hit = this.alienCells().find(a => a.x === b.x && a.y === b.y);
          if (hit) {
            this.alive[hit.r][hit.c] = false; this.remaining--; this.score++;
            reward += REWARD.alien; this.bullet = null; result = 'shot';
          } else if (--b.y < 0) this.bullet = null;
        }
      }
      if (!this.remaining) {
        reward += REWARD.wave; this.wave++; this.newWave(); this.bullet = null;
        return {reward, done: false, result: 'wave'};
      }

      // the block marches
      if (this.tick % this.marchEvery() === 0) {
        const cells = this.alienCells();
        const minX = Math.min(...cells.map(a => a.x)), maxX = Math.max(...cells.map(a => a.x));
        if ((this.dir > 0 && maxX >= W - 1) || (this.dir < 0 && minX <= 0)) { this.oy++; this.dir = -this.dir; }
        else this.ox += this.dir;
      }
      // bombs fall one row every other tick; the lowest alien of a random column drops one
      if (this.tick % 2 === 0) for (const b of this.bombs) b.y++;
      if (this.random() < this.bombChance()) {
        const shooters = new Map();
        for (const a of this.alienCells()) if (!shooters.has(a.c) || shooters.get(a.c).y < a.y) shooters.set(a.c, a);
        const list = [...shooters.values()];
        const s = list[Math.floor(this.random() * list.length)];
        this.bombs.push({x: s.x, y: s.y + 1});
      }
      this.bombs = this.bombs.filter(b => b.y < H);

      // the player is hit
      if (this.bombs.some(b => b.x === this.player && b.y === H - 1)) {
        this.lives--; reward += REWARD.hit; result = 'hit';
        this.bombs = []; this.bullet = null;
        if (!this.lives) return {reward, done: true, result: 'game over'};
      }
      // the aliens reach the player's row
      if (this.alienCells().some(a => a.y >= H - 2)) {
        return {reward: reward + REWARD.invaded, done: true, result: 'invaded'};
      }
      const done = this.steps >= this.limit;
      return {reward, done, result: done ? 'time' : result};
    }

    // What the neural network sees: 36 numbers between about -1 and 1.
    features(out = new Float32Array(FEATURES)) {
      let i = 0;
      const p = this.player;
      out[i++] = p / (W - 1) * 2 - 1;
      out[i++] = this.bullet ? 1 : 0;
      out[i++] = this.bullet ? (this.bullet.x - p) / W : 0;
      out[i++] = this.bullet ? this.bullet.y / H : 0;
      // bombs in the five columns around the player: is there one, how close
      for (let dx = -2; dx <= 2; dx++) {
        let near = 0;
        for (const b of this.bombs) if (b.x === p + dx && b.y >= H - 7) near = Math.max(near, (b.y - (H - 8)) / 7);
        out[i++] = near > 0 ? 1 : 0; out[i++] = near;
      }
      // each alien column: how many are left and where it is relative to the player
      for (let c = 0; c < COLS; c++) {
        let count = 0, low = -1;
        for (let r = 0; r < ROWS; r++) if (this.alive[r][c]) { count++; low = r; }
        out[i++] = count / ROWS;
        out[i++] = count ? (this.ox + c * GAP - p) / W : 0;
        out[i++] = count ? (this.oy + low) / H : 0;
      }
      out[i++] = this.dir;
      out[i++] = this.oy / H;
      out[i++] = this.remaining / (ROWS * COLS);
      out[i++] = (this.tick % this.marchEvery()) / this.marchEvery();
      return out;
    }

    // What the lookup table sees: a short description it can use as a key.
    // Where the nearest alien column is (clipped), whether a bomb is above
    // left / here / right, and whether the shot is in the air.
    observe() {
      const p = this.player;
      let best = null;
      for (let c = 0; c < COLS; c++) {
        if (!this.alive.some(row => row[c])) continue;
        const dx = this.ox + c * GAP - p;
        if (best === null || Math.abs(dx) < Math.abs(best)) best = dx;
      }
      const rel = Math.max(-3, Math.min(3, best ?? 0));
      const danger = [-1, 0, 1].map(d => this.bombs.some(b => b.x === p + d && b.y >= H - 5) ? 1 : 0).join('');
      return `${rel}|${danger}|${this.bullet ? 1 : 0}`;
    }
  }

  const api = {W, H, ROWS, COLS, GAP, LIVES, ACTIONS, REWARD, FEATURES, InvadersEnv};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Invaders = api;
})(this);
