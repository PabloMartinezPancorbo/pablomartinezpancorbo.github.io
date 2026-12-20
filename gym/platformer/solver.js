'use strict';
// Super Coin Picker's settings for the shared Go-Explore solver and look-ahead planner, used
// as a teacher: it finds runs that clear a course, which a network then learns to copy.
// A cell is Pia's position (1 × 1 tiles), whether she is on the ground, and her speed band.
(function (root) {
  const node = typeof module === 'object' && module.exports;
  const P = node ? require('./game.js') : root.CoinPicker;
  const GE = node ? require('../rl/goexplore.js') : root.GymGoExplore;
  const Look = node ? require('../rl/lookahead.js') : root.GymLookahead;
  const A = P.ACTIONS;
  const cell = env => { const p = env.game.player; return `${Math.floor(p.x)}|${Math.floor(p.y)}|${p.onGround ? 1 : 0}|${Math.round(p.vx / 3)}`; };
  const score = env => env.maxX + env.game.coins * .05;
  const solve = (env, opts = {}) => GE.solve(env, {actions: A, cell, score, budget: 300000, explore: 30, sticky: .85, ...opts});

  // a simple default policy for look-ahead rollouts: run right, jump at walls, gaps and
  // enemies ahead, keep holding jump (and forward) while rising
  function runner(env) {
    const g = env.game, p = g.player, fx = Math.floor(p.x + P.W + 1.2), fy = Math.floor(p.y + P.H + .1);
    const wall = g.solid(fx, Math.floor(p.y + P.H - .2)) || g.solid(fx, Math.floor(p.y));
    let floor = false; for (let y = fy; y < g.h; y++) if (g.solid(fx, y) || g.solid(fx + 1, y)) floor = true;
    const enemy = g.enemies.some(e => e.active && e.state !== 'dead' && e.state !== 'flipped' && e.x > p.x && e.x - p.x < 3 && Math.abs(e.y - p.y) < 1.5);
    if (!p.onGround) return p.vy < 0 ? 'RUN+JUMP' : 'RUN';
    return wall || !floor || enemy ? 'RUN+JUMP' : 'RUN';
  }
  // value of a look-ahead future: clearing first, staying alive, then progress, then coins
  const value = (env, o, t) => (o.result === 'cleared' ? 1e6 - t : 0) + (env.game.player.dead ? -1e5 + 100 * t : 0) + 10 * env.maxX + env.game.coins;
  // Look ahead with each move; keep the simple runner's move unless another one is clearly
  // better (by more than `margin`, about a tenth of a tile of progress), so the teacher's
  // choices are consistent and easy to copy instead of picking arbitrarily among ties.
  function plan(env, {horizon = 24, hold = 3, margin = 1} = {}) {
    const start = env.snapshot(), def = runner(env), vals = {};
    for (const a of A) {
      env.restore(start);
      let o = {done: false}, t = 0;
      for (; t < horizon && !o.done; t++) o = env.step(t < hold ? a : runner(env));
      vals[a] = value(env, o, t);
    }
    env.restore(start);
    let best = def;
    for (const a of A) if (vals[a] > vals[best] + margin) best = a;
    return {action: best, value: vals[best], values: vals};
  }
  void Look;

  // The teacher: plans a couple of seconds ahead every decision; when every future it can see
  // ends badly, it searches properly (Go-Explore from this exact moment) and follows that.
  // Returns the moves of a clearing run from the env's current state, or null.
  function teach(env, {maxDecisions = 3000, searchBudget = 150000, random = Math.random} = {}) {
    const moves = [];
    let o = {done: false};
    while (!o.done && moves.length < maxDecisions) {
      const r = plan(env);
      if (r.value < 0) {
        const s = env.snapshot(), sol = solve(env, {budget: searchBudget, random});
        env.restore(s);
        if (!sol.solved) return null;
        for (const m of sol.moves) { moves.push(m); o = env.step(m); if (o.done) break; }
        break;
      }
      moves.push(r.action); o = env.step(r.action);
    }
    return o.result === 'cleared' ? moves : null;
  }
  const api = {cell, score, solve, runner, value, plan, teach};
  if (node) module.exports = api; else root.CoinSolver = api;
})(this);
