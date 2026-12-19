'use strict';

// A small neural network and a deep Q-network (DQN) agent, written from scratch
// so the same code trains offline and runs in the browser with no libraries.
(function (root) {
  // Fully connected network: inputs → hidden layers (ReLU) → one output per action.
  class MLP {
    constructor(sizes, random = Math.random) {
      this.sizes = sizes;
      this.W = []; this.b = [];
      for (let l = 0; l < sizes.length - 1; l++) {
        const n = sizes[l], m = sizes[l + 1], scale = Math.sqrt(2 / n);   // He initialisation
        const w = new Float32Array(n * m);
        for (let i = 0; i < w.length; i++) w[i] = gaussian(random) * scale;
        this.W.push(w); this.b.push(new Float32Array(m));
      }
      this.adam = null;
    }
    // forward pass for one input; keeps the activations for backprop
    forward(x) {
      const acts = [x];
      for (let l = 0; l < this.W.length; l++) {
        const n = this.sizes[l], m = this.sizes[l + 1], w = this.W[l], b = this.b[l], a = acts[l];
        const out = new Float32Array(b);
        for (let i = 0; i < n; i++) {               // inputs are often mostly zeros: skip them
          const ai = a[i];
          if (!ai) continue;
          for (let j = 0, o = i * m; j < m; j++) out[j] += ai * w[o + j];
        }
        if (l < this.W.length - 1) for (let j = 0; j < m; j++) if (out[j] < 0) out[j] = 0;
        acts.push(out);
      }
      this.lastActs = acts;
      return acts[acts.length - 1];
    }
    copyFrom(other) {
      for (let l = 0; l < this.W.length; l++) { this.W[l].set(other.W[l]); this.b[l].set(other.b[l]); }
    }
    // One Adam step on a batch. grads(outputIndex → dLoss/dOutput) is supplied per sample.
    train(batch, lr = 1e-3) {
      const L = this.W.length;
      if (!this.adam) {
        this.adam = {t: 0, mW: this.W.map(w => new Float32Array(w.length)), vW: this.W.map(w => new Float32Array(w.length)),
          mb: this.b.map(b => new Float32Array(b.length)), vb: this.b.map(b => new Float32Array(b.length))};
      }
      const gW = this.W.map(w => new Float32Array(w.length)), gb = this.b.map(b => new Float32Array(b.length));
      for (const {x, grad} of batch) {
        const acts = (this.forward(x), this.lastActs);
        let delta = grad;
        for (let l = L - 1; l >= 0; l--) {
          const n = this.sizes[l], m = this.sizes[l + 1], a = acts[l], w = this.W[l];
          for (let j = 0; j < m; j++) gb[l][j] += delta[j];
          for (let i = 0; i < n; i++) {
            const ai = a[i];
            if (!ai) continue;
            for (let j = 0, o = i * m, g = gW[l]; j < m; j++) g[o + j] += ai * delta[j];
          }
          if (l === 0) break;
          const prev = new Float32Array(n);
          for (let i = 0; i < n; i++) {
            if (a[i] <= 0) continue;                  // ReLU gradient
            let s = 0;
            for (let j = 0; j < m; j++) s += w[i * m + j] * delta[j];
            prev[i] = s;
          }
          delta = prev;
        }
      }
      const A = this.adam, b1 = 0.9, b2 = 0.999, eps = 1e-8, k = 1 / batch.length;
      A.t++;
      const c1 = 1 - Math.pow(b1, A.t), c2 = 1 - Math.pow(b2, A.t);
      const update = (p, g, m, v) => {
        for (let i = 0; i < p.length; i++) {
          const gi = g[i] * k;
          m[i] = b1 * m[i] + (1 - b1) * gi;
          v[i] = b2 * v[i] + (1 - b2) * gi * gi;
          p[i] -= lr * (m[i] / c1) / (Math.sqrt(v[i] / c2) + eps);
        }
      };
      for (let l = 0; l < L; l++) { update(this.W[l], gW[l], A.mW[l], A.vW[l]); update(this.b[l], gb[l], A.mb[l], A.vb[l]); }
    }
    toJSON() {
      const r = a => Array.from(a, v => Math.round(v * 1e5) / 1e5);
      return {sizes: this.sizes, W: this.W.map(r), b: this.b.map(r)};
    }
    static fromJSON(data) {
      const net = new MLP(data.sizes, () => 0.5);   // weights are overwritten below
      data.W.forEach((w, l) => net.W[l].set(w));
      data.b.forEach((b, l) => net.b[l].set(b));
      return net;
    }
  }

  function gaussian(random) {
    let u = 0, v = 0;
    while (!u) u = random();
    while (!v) v = random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  // DQN: learns from a memory of past moves (experience replay) and compares
  // against a slowly updated copy of itself (target network) for stable targets.
  class DQNAgent {
    constructor(inputs, actions, options = {}) {
      this.actions = actions;
      this.double = options.double !== false;
      this.random = options.random || Math.random;
      this.net = new MLP([inputs, ...(options.hidden || [64, 64]), actions.length], this.random);
      this.target = new MLP(this.net.sizes, this.random); this.target.copyFrom(this.net);
      this.gamma = options.gamma ?? 0.97;
      this.lr = options.lr ?? 5e-4;
      this.batch = options.batch ?? 32;
      this.trainEvery = options.trainEvery ?? 4;
      this.syncEvery = options.syncEvery ?? 1000;
      this.warmup = options.warmup ?? 1000;
      this.epsStart = options.epsStart ?? 1; this.epsEnd = options.epsEnd ?? 0.05;
      this.epsSteps = options.epsSteps ?? 60000;
      const cap = this.capacity = options.capacity ?? 50000;
      // compact: keep remembered moves as 16-bit numbers (steps of 1/4096, range ±8) to use
      // half the memory, which large inputs such as a whole screen need in a browser
      this.compact = !!options.compact;
      const Store = this.compact ? Int16Array : Float32Array;
      this.mem = {s: new Store(cap * inputs), a: new Uint8Array(cap), r: new Float32Array(cap),
        s2: new Store(cap * inputs), d: new Uint8Array(cap)};
      this.inputs = inputs; this.size = 0; this.pos = 0; this.steps = 0; this.episodes = 0;
    }
    get exploration() { return Math.max(this.epsEnd, this.epsStart - (this.epsStart - this.epsEnd) * this.steps / this.epsSteps); }
    q(features) { return this.net.forward(features); }
    choose(features, explore = true) {
      if (explore && this.random() < this.exploration) return Math.floor(this.random() * this.actions.length);
      const q = this.net.forward(features);
      let best = 0;
      for (let i = 1; i < q.length; i++) if (q[i] > q[best]) best = i;
      return best;
    }
    remember(s, a, r, s2, done) {
      const k = this.pos, n = this.inputs;
      if (this.compact) {
        const ms = this.mem.s, ms2 = this.mem.s2, o = k * n, q = v => Math.max(-32767, Math.min(32767, Math.round(v * 4096)));
        for (let i = 0; i < n; i++) { ms[o + i] = s[i] ? q(s[i]) : 0; ms2[o + i] = s2[i] ? q(s2[i]) : 0; }
      } else { this.mem.s.set(s, k * n); this.mem.s2.set(s2, k * n); }
      this.mem.a[k] = a; this.mem.r[k] = r; this.mem.d[k] = done ? 1 : 0;
      this.pos = (this.pos + 1) % this.capacity; this.size = Math.min(this.size + 1, this.capacity);
      this.steps++;
      if (this.size >= this.warmup && this.steps % this.trainEvery === 0) this.learn();
      if (this.steps % this.syncEvery === 0) this.target.copyFrom(this.net);
    }
    learn() {
      const n = this.inputs, batch = [];
      for (let b = 0; b < this.batch; b++) {
        const k = Math.floor(this.random() * this.size);
        let s = this.mem.s.subarray(k * n, k * n + n), s2 = this.mem.s2.subarray(k * n, k * n + n);
        if (this.compact) { s = Float32Array.from(s, v => v / 4096); s2 = Float32Array.from(s2, v => v / 4096); }
        // Double DQN: the online network picks the next move, the target network scores it
        let target = this.mem.r[k];
        if (!this.mem.d[k]) {
          const qn = (this.double ? this.net : this.target).forward(s2);
          let best = 0;
          for (let i = 1; i < qn.length; i++) if (qn[i] > qn[best]) best = i;
          target += this.gamma * this.target.forward(s2)[best];
        }
        const q = this.net.forward(s), a = this.mem.a[k];
        const grad = new Float32Array(q.length);
        const err = q[a] - target;
        grad[a] = Math.max(-1, Math.min(1, err));         // Huber loss gradient
        batch.push({x: new Float32Array(s), grad});
      }
      this.net.train(batch, this.lr);
    }
  }

  const api = {MLP, DQNAgent};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.NN = api;
})(this);
