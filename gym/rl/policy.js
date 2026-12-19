'use strict';
// Policy-gradient learners: the other main family of deep reinforcement learning, next to DQN.
// A DQN scores every move ("how good is up here?") and picks the best score. These learn the
// move probabilities directly (the policy), and nudge up the probability of moves that turned
// out better than expected. A second small network, the critic, estimates how good a situation
// is, so "better than expected" can be measured.
//
//   reinforce  REINFORCE with a baseline (Williams, 1992): learns at the end of each attempt from
//              the whole score that followed each move.
//   a2c        Advantage actor-critic (Mnih et al., 2016): learns every few moves, using the critic
//              to estimate what the rest of the attempt is worth.
//   ppo        Proximal policy optimisation (Schulman et al., 2017): collects a batch of moves, then
//              learns from it several times over, clipping each step so the policy can't change too
//              much at once. The common general-purpose default.
//
//   const agent = GymPolicy.make('ppo', inputs, moves, {random});
//   const a = agent.act(features);            // samples a move while learning
//   agent.observe(reward, nextFeatures, done);
//   agent.greedy(features);                   // the most likely move, for testing and the page
//   agent.policy                              // an MLP whose outputs are move preferences (logits)
//
// The policy network's outputs work like a DQN's for display and play: the largest one is the move.
// Same small MLP and Adam code as nn.js, so it runs offline and in the browser.
(function (root) {
  const N = typeof module === 'object' && module.exports ? require('../nn.js') : root.NN;

  function softmax(z) {
    let m = -Infinity; for (const v of z) if (v > m) m = v;
    const p = new Float32Array(z.length); let s = 0;
    for (let i = 0; i < z.length; i++) { p[i] = Math.exp(z[i] - m); s += p[i]; }
    for (let i = 0; i < z.length; i++) p[i] /= s;
    return p;
  }
  const argmax = q => { let b = 0; for (let i = 1; i < q.length; i++) if (q[i] > q[b]) b = i; return b; };

  class PolicyAgent {
    constructor(inputs, moves, options = {}) {
      this.random = options.random || Math.random;
      this.inputs = inputs; this.moves = moves;
      const hidden = options.hidden || [64, 64];
      this.policy = new N.MLP([inputs, ...hidden, moves], this.random);
      this.value = new N.MLP([inputs, ...hidden, 1], this.random);
      // a small last layer keeps the first policy close to uniform (everything gets tried)
      this.policy.W[this.policy.W.length - 1].forEach((_, i, w) => { w[i] *= 0.01; });
      this.gamma = options.gamma ?? 0.97;
      this.lr = options.lr ?? 3e-4;
      this.valueLr = options.valueLr ?? 1e-3;
      this.entropy = options.entropy ?? 0.01;           // bonus for keeping options open
      this.rewardScale = options.rewardScale ?? 0.1;    // keeps the critic's targets small
      this.steps = 0; this.episodes = 0; this.updates = 0;
    }
    probabilities(x) { return softmax(this.policy.forward(x)); }
    greedy(x) { return argmax(this.policy.forward(x)); }
    sample(p) {
      let u = this.random(), a = 0;
      while (a < p.length - 1 && (u -= p[a]) > 0) a++;
      return a;
    }
    act(x) {
      const p = this.probabilities(x), a = this.sample(p);
      this.pending = {x: Float32Array.from(x), a, p: p[a]};
      return a;
    }
    // dLoss/dlogits for "raise the log-probability of move a by weight w", plus the entropy bonus
    policyGrad(x, a, w) {
      const p = this.probabilities(x), g = new Float32Array(this.moves);
      let h = 0; for (const pi of p) if (pi > 0) h -= pi * Math.log(pi);
      for (let k = 0; k < this.moves; k++) {
        g[k] = -w * ((k === a ? 1 : 0) - p[k]);
        if (p[k] > 0) g[k] += this.entropy * p[k] * (Math.log(p[k]) + h);
      }
      return g;
    }
    criticGrad(x, target) {
      const err = this.value.forward(x)[0] - target;
      return new Float32Array([Math.max(-5, Math.min(5, err))]);
    }
    V(x) { return this.value.forward(x)[0]; }
    // what to save for the page: the policy (to play) and the critic (to show its estimate)
    toJSON() { return {algorithm: this.algorithm, policy: this.policy.toJSON(), value: this.value.toJSON()}; }
  }

  // REINFORCE with a learned baseline: wait until the attempt ends, then credit each move with
  // everything that came after it, minus what the critic expected.
  class Reinforce extends PolicyAgent {
    constructor(...args) { super(...args); this.algorithm = 'reinforce'; this.episode = []; }
    observe(reward, next, done) {
      this.steps++;
      this.episode.push({...this.pending, r: reward * this.rewardScale});
      if (!done) return;
      let G = 0;
      const items = [];
      for (let t = this.episode.length - 1; t >= 0; t--) {
        G = this.episode[t].r + this.gamma * G;
        items.push({x: this.episode[t].x, a: this.episode[t].a, G, adv: G - this.V(this.episode[t].x)});
      }
      normalise(items);
      for (let i = 0; i < items.length; i += 256) {
        const part = items.slice(i, i + 256);
        this.policy.train(part.map(s => ({x: s.x, grad: this.policyGrad(s.x, s.a, s.adv)})), this.lr);
        this.value.train(part.map(s => ({x: s.x, grad: this.criticGrad(s.x, s.G)})), this.valueLr);
      }
      this.episode = []; this.episodes++; this.updates++;
    }
  }

  // A2C: every n moves (or at the end of an attempt), credit each move with the rewards that
  // followed plus the critic's estimate of the situation reached.
  class A2C extends PolicyAgent {
    constructor(inputs, moves, options = {}) { super(inputs, moves, options); this.algorithm = 'a2c'; this.n = options.nSteps ?? 16; this.buffer = []; }
    observe(reward, next, done) {
      this.steps++;
      this.buffer.push({...this.pending, r: reward * this.rewardScale});
      if (!done && this.buffer.length < this.n) return;
      let R = done ? 0 : this.V(next);
      const items = [];
      for (let t = this.buffer.length - 1; t >= 0; t--) {
        R = this.buffer[t].r + this.gamma * R;
        items.push({x: this.buffer[t].x, a: this.buffer[t].a, G: R, adv: R - this.V(this.buffer[t].x)});
      }
      this.policy.train(items.map(s => ({x: s.x, grad: this.policyGrad(s.x, s.a, s.adv)})), this.lr);
      this.value.train(items.map(s => ({x: s.x, grad: this.criticGrad(s.x, s.G)})), this.valueLr);
      this.buffer = []; this.updates++;
      if (done) this.episodes++;
    }
  }

  // PPO: collect a batch of moves, work out each move's advantage with GAE (Schulman et al., 2016),
  // then learn from the batch several times, ignoring any move whose probability has already moved
  // more than the clip range away from what it was when the move was made.
  class PPO extends PolicyAgent {
    constructor(inputs, moves, options = {}) {
      super(inputs, moves, options); this.algorithm = 'ppo';
      this.horizon = options.horizon ?? 2048; this.epochs = options.epochs ?? 4; this.batch = options.batch ?? 64;
      this.clip = options.clip ?? 0.2; this.lambda = options.lambda ?? 0.95; this.buffer = [];
    }
    observe(reward, next, done) {
      this.steps++;
      this.buffer.push({...this.pending, r: reward * this.rewardScale, done, v: this.V(this.pending.x), next: done ? null : Float32Array.from(next)});
      if (done) this.episodes++;
      if (this.buffer.length < this.horizon) return;
      // advantages by GAE, walking backwards through the batch
      let gae = 0;
      for (let t = this.buffer.length - 1; t >= 0; t--) {
        const s = this.buffer[t];
        const nextV = s.done ? 0 : t + 1 < this.buffer.length && !this.buffer[t].done ? this.buffer[t + 1].v : this.V(s.next);
        const delta = s.r + this.gamma * nextV - s.v;
        gae = delta + this.gamma * this.lambda * (s.done ? 0 : gae);
        s.adv = gae; s.G = gae + s.v;
      }
      normalise(this.buffer);
      const idx = this.buffer.map((_, i) => i);
      for (let e = 0; e < this.epochs; e++) {
        for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(this.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
        for (let b = 0; b < idx.length; b += this.batch) {
          const part = idx.slice(b, b + this.batch).map(i => this.buffer[i]);
          this.policy.train(part.map(s => {
            const p = this.probabilities(s.x), ratio = p[s.a] / Math.max(1e-8, s.p);
            const clipped = (s.adv > 0 && ratio > 1 + this.clip) || (s.adv < 0 && ratio < 1 - this.clip);
            return {x: s.x, grad: clipped ? this.policyGrad(s.x, s.a, 0) : this.policyGrad(s.x, s.a, s.adv * ratio)};
          }), this.lr);
          this.value.train(part.map(s => ({x: s.x, grad: this.criticGrad(s.x, s.G)})), this.valueLr);
        }
      }
      this.buffer = []; this.updates++;
    }
  }

  function normalise(items) {
    if (items.length < 2) return;
    let m = 0; for (const s of items) m += s.adv; m /= items.length;
    let v = 0; for (const s of items) v += (s.adv - m) ** 2; v = Math.sqrt(v / items.length) + 1e-8;
    for (const s of items) s.adv = (s.adv - m) / v;
  }

  const KINDS = {reinforce: Reinforce, a2c: A2C, ppo: PPO};
  const make = (kind, inputs, moves, options) => new KINDS[kind](inputs, moves, options);
  // load a saved agent's policy (to play) and critic; a plain saved MLP loads as just a policy
  const load = data => (data.policy ? {policy: N.MLP.fromJSON(data.policy), value: data.value ? N.MLP.fromJSON(data.value) : null, algorithm: data.algorithm} : {policy: N.MLP.fromJSON(data)});
  const api = {Reinforce, A2C, PPO, make, load, softmax};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GymPolicy = api;
})(this);
