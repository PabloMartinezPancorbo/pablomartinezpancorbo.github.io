'use strict';

// Pong environment for the Retro RL Gym.
// The court is a grid so a lookup-table agent can learn it. The agent plays the
// right paddle; the left paddle is either a built-in computer player or a person.
(function (root) {
  const W = 24, H = 16, PADDLE = 4;
  const ACTIONS = ['UP', 'STAY', 'DOWN'];
  const REWARD = {hit: 1, miss: -10, point: 2};
  const FEATURES = 7;

  // What the agent sees.
  //   full:   ball column, ball row relative to its paddle, ball direction
  //   simple: only whether the ball is above, level with or below its paddle,
  //           and whether it is coming towards it
  const VIEWS = {
    full(s) {
      const rel = Math.max(-8, Math.min(8, s.ball.y - (s.right + PADDLE / 2 - .5)));
      return `${s.ball.x}|${Math.round(rel)}|${s.vx}|${s.vy}`;
    },
    simple(s) {
      const mid = s.right + PADDLE / 2 - .5, d = s.ball.y + s.vy - mid;
      return `${d < -1 ? 'above' : d > 1 ? 'below' : 'level'}|${s.vx > 0 ? 'coming' : 'going'}`;
    },
  };

  class PongEnv {
    constructor(options = {}) {
      this.view = options.view || 'full';
      this.opponentSkill = options.opponentSkill ?? 0.95;   // chance the computer moves the right way each tick
      this.random = options.random || Math.random;
      this.actions = ACTIONS;
      this.limit = options.limit ?? 600;                     // a rally this long counts as a draw
      this.reset();
    }
    reset(serveTo = this.random() < .5 ? 1 : -1) {
      this.left = this.right = (H - PADDLE) >> 1;
      this.ball = {x: W >> 1, y: 2 + Math.floor(this.random() * (H - 4))};
      this.vx = serveTo; this.vy = this.random() < .5 ? -1 : 1;
      this.steps = 0; this.hits = 0;
      this.humanMove = 0; this.human = false;
    }
    observe() { return VIEWS[this.view](this); }

    // The screen as pixels: a W × H image with paddles and ball lit (1) and the rest dark (0),
    // for networks that learn from the picture instead of prepared numbers.
    screen(out = new Float32Array(W * H)) {
      out.fill(0);
      for (let k = 0; k < PADDLE; k++) {
        if (this.right + k >= 0 && this.right + k < H) out[(this.right + k) * W + W - 1] = 1;
        if (this.left + k >= 0 && this.left + k < H) out[(this.left + k) * W] = 1;
      }
      const bx = Math.round(this.ball.x), by = Math.round(this.ball.y);
      if (bx >= 0 && bx < W && by >= 0 && by < H) out[by * W + bx] = 1;
      return out;
    }
    // What the neural network sees: exact positions and directions as numbers.
    features(out = new Float32Array(FEATURES)) {
      const mid = this.right + PADDLE / 2 - .5;
      out[0] = this.ball.x / (W - 1);
      out[1] = this.ball.y / (H - 1);
      out[2] = this.vx;
      out[3] = this.vy;
      out[4] = mid / (H - 1);
      out[5] = (this.ball.y - mid) / H;
      out[6] = (this.left + PADDLE / 2 - .5) / (H - 1);
      return out;
    }

    // The computer player follows the ball, but not perfectly.
    computer() {
      if (this.vx > 0) return Math.sign(((H - PADDLE) >> 1) - this.left) * (this.random() < .3 ? 1 : 0);
      const target = this.ball.y - (PADDLE >> 1) + (this.random() < .5 ? 0 : 1);
      if (this.random() > this.opponentSkill) return 0;
      return Math.sign(target - this.left);
    }
    movePaddle(side, dir) {
      this[side] = Math.max(0, Math.min(H - PADDLE, this[side] + dir));
    }
    // Bounce off a paddle: hitting near its ends angles the ball away.
    bounce(top) {
      const offset = this.ball.y - top;
      this.vx = -this.vx;
      if (offset === 0) this.vy = -1;
      else if (offset === PADDLE - 1) this.vy = 1;
      else if (this.vy === 0) this.vy = this.random() < .5 ? -1 : 1;
    }

    // One tick. action is the agent's move for the right paddle.
    step(action) {
      this.steps++;
      this.movePaddle('right', action === 'UP' ? -1 : action === 'DOWN' ? 1 : 0);
      this.movePaddle('left', this.human ? this.humanMove : this.computer());

      let {x, y} = this.ball;
      let ny = y + this.vy;
      if (ny < 0 || ny >= H) { this.vy = -this.vy; ny = y + this.vy; }
      let nx = x + this.vx;

      // right paddle sits in column W-1, left paddle in column 0
      if (nx === W - 1) {
        if (ny >= this.right && ny < this.right + PADDLE) {
          this.ball = {x, y: ny}; this.bounce(this.right); this.hits++;
          return {reward: REWARD.hit, done: false, result: 'hit'};
        }
        this.ball = {x: nx, y: ny};
        return {reward: REWARD.miss, done: true, result: 'missed'};
      }
      if (nx === 0) {
        if (ny >= this.left && ny < this.left + PADDLE) {
          this.ball = {x, y: ny}; this.bounce(this.left);
          return {reward: 0, done: this.steps >= this.limit, result: 'returned'};
        }
        this.ball = {x: nx, y: ny};
        return {reward: REWARD.point, done: true, result: 'scored'};
      }
      this.ball = {x: nx, y: ny};
      return {reward: 0, done: this.steps >= this.limit, result: this.steps >= this.limit ? 'draw' : 'moved'};
    }
  }

  const api = {W, H, PADDLE, ACTIONS, REWARD, VIEWS, FEATURES, PongEnv};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Pong = api;
})(this);
