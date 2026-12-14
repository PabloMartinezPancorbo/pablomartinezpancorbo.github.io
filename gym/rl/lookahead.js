'use strict';
// Look-ahead planning with the game's own simulator: at each decision, try every move,
// play each a few seconds into the future (the move held briefly, then a simple default
// policy), and pick the move whose future scores best. Because the simulator is exact
// (state and random numbers restored), the prediction is exact too.
//
// Game-agnostic. The environment needs snapshot(), restore(s), step(action).
//   const a = GymLookahead.plan(env, {actions, horizon: 30, hold: 4, rollout, value});
//   rollout(env) -> an action for the default policy; value(env, outcome) -> number
(function (root) {
  function plan(env, {actions, horizon = 30, hold = 4, rollout, value, candidates = actions}) {
    const start = env.snapshot();
    let best = null, bestV = -Infinity;
    for (const a of candidates) {
      env.restore(start);
      let o = {done: false}, t = 0;
      for (; t < horizon && !o.done; t++) o = env.step(t < hold ? a : rollout(env));
      const v = value(env, o, t);
      if (v > bestV) { bestV = v; best = a; }
    }
    env.restore(start);
    return {action: best, value: bestV};
  }
  // Receding-horizon planning (model-predictive control by random shooting): each decision,
  // score the previous best plan (shifted by one) plus `samples` fresh random sequences of
  // mostly repeated moves, act on the first move of the best, and keep the rest as the plan.
  class Planner {
    constructor({actions, horizon = 40, samples = 24, sticky = .85, value, prior = null, random = Math.random}) {
      Object.assign(this, {actions, horizon, samples, sticky, value, prior, random}); this.best = null;
    }
    draw() { if (!this.prior) return Math.floor(this.random() * this.actions.length); let u = this.random(); for (let i = 0; i < this.prior.length; i++) { u -= this.prior[i]; if (u <= 0) return i; } return this.prior.length - 1; }
    sequence() { const q = []; let a = this.draw(); for (let t = 0; t < this.horizon; t++) { if (this.random() > this.sticky) a = this.draw(); q.push(a); } return q; }
    act(env, extra = []) {
      const start = env.snapshot(), seqs = [];
      if (this.best) { const kept = this.best.slice(1); while (kept.length < this.horizon) kept.push(kept.length ? kept[kept.length - 1] : this.draw()); seqs.push(kept); }
      for (const q of extra) seqs.push(q);
      for (let k = 0; k < this.samples; k++) seqs.push(this.sequence());
      let best = null, bestV = -Infinity;
      for (const q of seqs) {
        env.restore(start);
        let o = {done: false}, t = 0;
        for (; t < q.length && !o.done; t++) o = env.step(this.actions[q[t]]);
        const v = this.value(env, o, t);
        if (v > bestV) { bestV = v; best = q; }
      }
      env.restore(start);
      this.best = best;
      return {action: this.actions[best[0]], value: bestV};
    }
    reset() { this.best = null; }
  }
  const api = {plan, Planner};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GymLookahead = api;
})(this);
