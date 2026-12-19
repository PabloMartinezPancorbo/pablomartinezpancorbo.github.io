'use strict';

// Afterstate learning, for any game where the agent can list its options as the
// situations they would lead to (in a falling-block puzzle: every placement and the
// well it would leave). Instead of scoring each move in each situation, the agent
// learns how good a situation is, V(afterstate), and picks the option with the best
//   reward of that option + discount × V(the afterstate it leads to).
// It learns by temporal difference: V(previous afterstate) is nudged towards
//   reward of the next choice + discount × V(the afterstate chosen next).
// (Sutton & Barto, Reinforcement Learning: An Introduction, 2nd ed., section 6.8.)
//
// Options are objects {reward, done, features (network) or key (table)}.
// Works in Node and the browser; the network version needs nn.js (NN.MLP).
(function (root) {
  const NN = typeof module === 'object' && module.exports ? require('../nn.js') : root.NN;

  function pick(scores, random, exploration) {
    if (random() < exploration) return Math.floor(random() * scores.length);
    let top = -Infinity, ties = [];          // equal scores: pick one of them at random
    for (let i = 0; i < scores.length; i++) {
      if (scores[i] > top + 1e-9) { top = scores[i]; ties = [i]; } else if (scores[i] > top - 1e-9) ties.push(i);
    }
    return ties[Math.floor(random() * ties.length)];
  }

  // A lookup table of situation values, one number per bucket.
  class TableAgent {
    constructor(options = {}) {
      this.v = new Map();
      this.random = options.random || Math.random;
      this.learningRate = options.learningRate ?? 0.1;
      this.discount = options.discount ?? 0.95;
      this.exploration = options.exploration ?? 0.5;
      this.explorationDecay = options.explorationDecay ?? 0.97;
      this.minExploration = options.minExploration ?? 0.01;
      this.episodes = 0; this.steps = 0;
    }
    value(key) { return this.v.get(key) || 0; }
    score(o) { return o.reward + (o.done ? 0 : this.discount * this.value(o.key)); }
    choose(options, explore = true) { return pick(options.map(o => this.score(o)), this.random, explore ? this.exploration : 0); }
    // prev: the key of the previous afterstate (null at the start); chosen: the option just taken
    learn(prev, chosen) {
      this.steps++;
      if (prev == null) return;
      const old = this.value(prev);
      this.v.set(prev, old + this.learningRate * (this.score(chosen) - old));
    }
    endEpisode() {
      this.episodes++;
      this.exploration = Math.max(this.minExploration, this.exploration * this.explorationDecay);
    }
  }

  // A small neural network that maps afterstate features to one value, with a replay
  // memory and a slowly updated target copy, as in DQN.
  class NetAgent {
    constructor(inputs, options = {}) {
      this.random = options.random || Math.random;
      this.inputs = inputs;
      this.net = new NN.MLP([inputs, ...(options.hidden || [32, 32]), 1], this.random);
      this.target = new NN.MLP(this.net.sizes, this.random); this.target.copyFrom(this.net);
      this.discount = options.discount ?? 0.95;
      this.lr = options.lr ?? 1e-3;
      this.batch = options.batch ?? 64;
      this.warmup = options.warmup ?? 500;
      this.syncEvery = options.syncEvery ?? 500;
      this.epsStart = options.epsStart ?? 1; this.epsEnd = options.epsEnd ?? 0.001;
      this.epsSteps = options.epsSteps ?? 15000;
      this.capacity = options.capacity ?? 20000;
      this.mem = {x: new Float32Array(this.capacity * inputs), r: new Float32Array(this.capacity),
        x2: new Float32Array(this.capacity * inputs), d: new Uint8Array(this.capacity)};
      this.size = 0; this.pos = 0; this.steps = 0; this.updates = 0; this.episodes = 0;
    }
    get exploration() { return Math.max(this.epsEnd, this.epsStart - (this.epsStart - this.epsEnd) * this.steps / this.epsSteps); }
    value(features, net = this.net) { return net.forward(features)[0]; }
    score(o, net = this.net) { return o.reward + (o.done ? 0 : this.discount * this.value(o.features, net)); }
    choose(options, explore = true) { return pick(options.map(o => this.score(o)), this.random, explore ? this.exploration : 0); }
    // prev: features of the previous afterstate (null at the start); chosen: the option just taken
    learn(prev, chosen) {
      this.steps++;
      if (prev) {
        const k = this.pos, n = this.inputs;
        this.mem.x.set(prev, k * n); this.mem.x2.set(chosen.features, k * n);
        this.mem.r[k] = chosen.reward; this.mem.d[k] = chosen.done ? 1 : 0;
        this.pos = (this.pos + 1) % this.capacity; this.size = Math.min(this.size + 1, this.capacity);
      }
      if (this.size >= this.warmup) this.train();
    }
    train() {
      const n = this.inputs, batch = [];
      for (let b = 0; b < this.batch; b++) {
        const k = Math.floor(this.random() * this.size);
        const x = this.mem.x.slice(k * n, k * n + n);
        let target = this.mem.r[k];
        if (!this.mem.d[k]) target += this.discount * this.value(this.mem.x2.subarray(k * n, k * n + n), this.target);
        const err = this.value(x) - target;
        batch.push({x, grad: new Float32Array([Math.max(-1, Math.min(1, err))])});
      }
      this.net.train(batch, this.lr);
      if (++this.updates % this.syncEvery === 0) this.target.copyFrom(this.net);
    }
    endEpisode() { this.episodes++; }
  }

  // Play one attempt. env needs reset(), afterstates() and step(action).
  // Returns {reward, steps, result, env}.
  function runEpisode(env, agent, learn = true, table = agent instanceof TableAgent) {
    env.reset();
    let prev = null, total = 0, out = null;
    while (!out || !out.done) {
      const options = env.afterstates();
      if (!options.length) { out = env.step(env.actions[0]); total += out.reward; break; }
      const i = agent.choose(options, learn), o = options[i];
      if (learn) agent.learn(prev, o);
      prev = table ? o.key : o.features;
      out = env.step(o.action);
      total += out.reward;
    }
    if (learn) agent.endEpisode();
    return {reward: total, steps: env.steps, result: out.result};
  }

  const api = {TableAgent, NetAgent, runEpisode};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GymAfterstate = api;
})(this);
