'use strict';
// Lead for All's settings for the shared Go-Explore solver: how to tell situations apart
// (cells) and how to rank them (score). A cell is the hero's position (2 × 3 tiles), whether
// it carries a special weapon, and how much health the boss has left.
(function (root) {
  const node = typeof module === 'object' && module.exports;
  const Lead = node ? require('./game.js') : root.Lead;
  const GE = node ? require('../rl/goexplore.js') : root.GymGoExplore;
  const T = Lead.T;
  function bossLeft(g) {
    const b = g.boss;
    if (!b || b.dead) return 0;
    if (b.type === 'hydra') return b.hp / 180;
    return b.maxHp && isFinite(b.maxHp) ? Math.max(0, b.hp) / b.maxHp : 1;
  }
  const cell = env => { const g = env.game, p = g.player; return `${Math.floor(p.x / 16)}|${Math.floor(p.y / 24)}|${p.gun === 'pistol' ? 0 : 1}|${g.boss ? Math.ceil(20 * bossLeft(g)) : -1}`; };
  const score = env => env.maxX / T + (env.game.boss ? 40 * (1 - bossLeft(env.game)) : 0);
  const solve = (env, opts = {}) => GE.solve(env, {actions: Lead.ACTIONS2, cell, score, budget: 600000, ...opts});
  // a simple default policy for look-ahead rollouts: run right, jump at walls, gaps and
  // incoming fire, aim up at anything overhead
  function runner(env) {
    const g = env.game, p = g.player, ahead = p.x + p.w;
    const danger = g.hostile.some(h => h.x > p.x - 4 && h.x - ahead < 28 && Math.abs(h.y - (p.y + 8)) < 14);
    const fx = Math.floor((ahead + 6) / T), feet = Math.floor((p.y + p.h + 1) / T);
    const wall = g.solid(fx, Math.floor((p.y + p.h - 2) / T)) || g.solid(fx, Math.floor((p.y + 2) / T));
    const pit = ![feet, feet + 1, feet + 2].some(r => g.solid(fx, r) || g.oneway(fx, r)) && !g.solid(fx, Lead.GROUND);
    const flyer = g.enemies.some(e => e.active && !e.dead && e.y + e.h < p.y && Math.abs(e.x + e.w / 2 - p.x - 4) < 26);
    return danger || wall || pit ? 'RIGHT+JUMP' : flyer ? 'RIGHT+UP' : 'RIGHT';
  }
  // value of a look-ahead future: staying alive first, then progress, boss damage, then Pb
  const value = (env, o, t) => (o.result === 'cleared' ? 1e6 - t : 0) + (env.game.player.dead ? -1e5 + 100 * t : 0) + 10 * score(env) + env.game.player.x / T + env.game.score / 100;
  // a planner over the hero's 13 moves; moves that go right are tried more often
  const PRIOR = Lead.ACTIONS2.map(a => (a.startsWith('RIGHT') ? 3 : a === 'LEFT' || a === 'LEFT+JUMP' ? .7 : 1));
  const norm = PRIOR.reduce((x, y) => x + y, 0);
  const planner = (opts = {}) => new Look.Planner({actions: Lead.ACTIONS2, value, prior: PRIOR.map(x => x / norm), ...opts});
  const Look = node ? require('../rl/lookahead.js') : root.GymLookahead;
  const plan = (env, opts = {}) => Look.plan(env, {actions: Lead.ACTIONS2, horizon: 30, hold: 4, rollout: runner, value, ...opts});
  // The look-ahead agent: plans a couple of seconds ahead each move; at a boss, or when every
  // plan it can see ends in death, it searches the simulator properly (Go-Explore from this
  // exact moment) and follows the solution it finds.
  class Agent {
    constructor({horizon = 40, samples = 24, searchBudget = 1500000, random = Math.random} = {}) {
      this.mpc = planner({horizon, samples, random}); this.searchBudget = searchBudget; this.random = random; this.script = []; this.searched = 0; this.bossSearch = false;
    }
    act(env) {
      if (this.script.length) return {action: this.script.shift(), source: 'search'};
      const atBoss = env.game.bossLocked && !this.bossSearch;
      let plan = null;
      if (!atBoss) { plan = this.mpc.act(env); if (plan.value > -5e4) return {action: plan.action, source: 'plan'}; }
      if (atBoss) this.bossSearch = true;
      const start = env.snapshot(), r = solve(env, {budget: this.searchBudget, random: this.random});
      env.restore(start); this.searched++;
      if (r.solved) { this.script = r.moves.slice(); this.mpc.reset(); return {action: this.script.shift(), source: 'search'}; }
      return {action: (plan || this.mpc.act(env)).action, source: 'plan'};
    }
  }
  const api = {cell, score, solve, bossLeft, runner, value, plan, planner, Agent};
  if (node) module.exports = api;
  else root.LeadSolver = api;
})(this);
