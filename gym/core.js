'use strict';

// Retro RL Gym: pieces shared by every game.
// Each game is an environment with the same small interface, in the spirit of
// the standard RL "gym" toolkits:
//   env.reset()        start a new attempt
//   env.observe()      a string describing what the agent can see (its state)
//   env.actions        the moves it may choose from
//   env.step(action)   -> {reward, done, result}
// Any agent written against this interface can play any game in the gym.
(function (root) {
  // Small seeded random generator, so mazes and experiments can be repeated.
  function seeded(seed) {
    let s = seed >>> 0 || 1;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  // Tabular Q-learning: a table holding a score for every (state, action) pair,
  // nudged after each step towards reward + discount × best score of the next state.
  class QAgent {
    constructor(actions, options = {}) {
      this.actions = actions;
      this.q = new Map();
      this.learningRate = options.learningRate ?? 0.5;
      this.discount = options.discount ?? 0.98;
      this.exploration = options.exploration ?? 1;
      this.explorationDecay = options.explorationDecay ?? 0.95;
      this.minExploration = options.minExploration ?? 0.02;
      this.episodes = 0;
    }
    row(state) {
      let r = this.q.get(state);
      if (!r) { r = new Float64Array(this.actions.length); this.q.set(state, r); }
      return r;
    }
    best(state) {
      const r = this.q.get(state);
      if (!r) return -1;
      let b = 0;
      for (let i = 1; i < r.length; i++) if (r[i] > r[b]) b = i;
      // no preference yet if every score is still zero
      return r[b] === 0 && r.every(v => v === 0) ? -1 : b;
    }
    value(state) {
      const r = this.q.get(state);
      return r ? Math.max(...r) : 0;
    }
    choose(state, random = Math.random, explore = true) {
      const n = this.actions.length;
      if (explore && random() < this.exploration) return Math.floor(random() * n);
      const r = this.row(state);
      let top = -Infinity, picks = [];
      for (let i = 0; i < n; i++) {
        if (r[i] > top) { top = r[i]; picks = [i]; } else if (r[i] === top) picks.push(i);
      }
      return picks[Math.floor(random() * picks.length)];
    }
    learn(state, action, reward, next, done) {
      const r = this.row(state);
      const future = done ? 0 : Math.max(...this.row(next));
      r[action] += this.learningRate * (reward + this.discount * future - r[action]);
    }
    endEpisode() {
      this.episodes++;
      this.exploration = Math.max(this.minExploration, this.exploration * this.explorationDecay);
    }
  }

  // Run one whole episode without drawing it. Returns {reward, steps, result}.
  function runEpisode(env, agent, random = Math.random, learn = true) {
    env.reset();
    let total = 0, outcome = null;
    while (!outcome || !outcome.done) {
      const state = env.observe();
      const a = agent.choose(state, random, learn);
      outcome = env.step(agent.actions[a]);
      total += outcome.reward;
      if (learn) agent.learn(state, a, outcome.reward, env.observe(), outcome.done);
    }
    if (learn) agent.endEpisode();
    return {reward: total, steps: env.steps, result: outcome.result};
  }

  const api = {seeded, QAgent, runEpisode};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Gym = api;
})(this);
