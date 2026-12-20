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
      for (const sample of batch) {
        const {x, grad} = sample;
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
          if (l === 0) {
            // optional: the gradient with respect to the input, for chaining networks (an encoder feeding this one)
            if (sample.wantDx) { const dx = new Float32Array(n); for (let i = 0; i < n; i++) { let v = 0; for (let j = 0; j < m; j++) v += w[i * m + j] * delta[j]; dx[i] = v; } sample.dx = dx; }
            break;
          }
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

  // Convolutional network for grid observations: the same small pattern detectors slide over
  // the whole grid (shared weights), so a pit or a ledge is recognised wherever it appears.
  // Input: channels × h × w grid values (channel-major, row by row), then extra scalars.
  // Layers: conv (filters, kernel, stride, padding; ReLU) → fully connected hidden layers → outputs.
  // Same interface as MLP (forward, train, copyFrom, blank, toJSON), so DQN code can use either.
  class ConvNet {
    constructor(spec, random = Math.random) {
      const s = this.spec = {filters: 16, kernel: 4, stride: 2, pad: 1, hidden: [128, 64], ...spec};
      this.oh = Math.floor((s.h + 2 * s.pad - s.kernel) / s.stride) + 1;
      this.ow = Math.floor((s.w + 2 * s.pad - s.kernel) / s.stride) + 1;
      this.convOut = s.filters * this.oh * this.ow;
      this.inputs = s.channels * s.h * s.w + s.scalars;
      this.sizes = [this.inputs, ...s.hidden, s.outputs];
      const fan = s.channels * s.kernel * s.kernel, wc = new Float32Array(s.filters * fan);
      for (let i = 0; i < wc.length; i++) wc[i] = gaussian(random) * Math.sqrt(2 / fan);
      const head = new MLP([this.convOut + s.scalars, ...s.hidden, s.outputs], random);
      this.W = [wc, ...head.W]; this.b = [new Float32Array(s.filters), ...head.b];
      this.headSizes = head.sizes;
      this.adam = null;
    }
    // calls fn(z index, weight index, value) for every input square and output it touches
    scatter(x, fn) {
      const {channels: C, h: H, w: Wd, kernel: k, stride: st, pad: p, filters: F} = this.spec, oh = this.oh, ow = this.ow, N = H * Wd, P = oh * ow;
      for (let c = 0; c < C; c++) for (let j = 0; j < H; j++) for (let i = 0; i < Wd; i++) {
        const v = x[c * N + j * Wd + i];
        if (!v) continue;
        const oy0 = Math.max(0, Math.ceil((j + p - k + 1) / st)), oy1 = Math.min(oh - 1, Math.floor((j + p) / st));
        const ox0 = Math.max(0, Math.ceil((i + p - k + 1) / st)), ox1 = Math.min(ow - 1, Math.floor((i + p) / st));
        for (let oy = oy0; oy <= oy1; oy++) for (let ox = ox0; ox <= ox1; ox++) {
          const ky = j + p - oy * st, kx = i + p - ox * st, pos = oy * ow + ox;
          for (let f = 0; f < F; f++) fn(f * P + pos, ((f * C + c) * k + ky) * k + kx, v);
        }
      }
    }
    forward(x) {
      const s = this.spec, P = this.oh * this.ow, z = new Float32Array(this.convOut), wc = this.W[0], bc = this.b[0];
      for (let f = 0; f < s.filters; f++) z.fill(bc[f], f * P, (f + 1) * P);
      this.scatter(x, (zi, wi, v) => { z[zi] += v * wc[wi]; });
      const acts = [new Float32Array(this.convOut + s.scalars)];
      for (let i = 0; i < this.convOut; i++) acts[0][i] = z[i] > 0 ? z[i] : 0;
      const base = s.channels * s.h * s.w;
      for (let i = 0; i < s.scalars; i++) acts[0][this.convOut + i] = x[base + i];
      const L = this.headSizes.length - 1;
      for (let l = 0; l < L; l++) {
        const n = this.headSizes[l], m = this.headSizes[l + 1], w = this.W[l + 1], a = acts[l], out = new Float32Array(this.b[l + 1]);
        for (let i = 0; i < n; i++) { const ai = a[i]; if (!ai) continue; for (let j = 0, o = i * m; j < m; j++) out[j] += ai * w[o + j]; }
        if (l < L - 1) for (let j = 0; j < m; j++) if (out[j] < 0) out[j] = 0;
        acts.push(out);
      }
      this.lastActs = acts; this.lastZ = z;
      return acts[L];
    }
    copyFrom(other) { for (let l = 0; l < this.W.length; l++) { this.W[l].set(other.W[l]); this.b[l].set(other.b[l]); } }
    blank() { return new ConvNet(this.spec, () => 0.5); }
    // for drawing: the layers after the pattern detectors (the detectors' outputs are the inputs)
    display() { return {sizes: this.headSizes, W: this.W.slice(1), firstLabel: 'patterns'}; }
    train(batch, lr = 1e-3) {
      if (!this.adam) this.adam = {t: 0, mW: this.W.map(w => new Float32Array(w.length)), vW: this.W.map(w => new Float32Array(w.length)),
        mb: this.b.map(b => new Float32Array(b.length)), vb: this.b.map(b => new Float32Array(b.length))};
      const gW = this.W.map(w => new Float32Array(w.length)), gb = this.b.map(b => new Float32Array(b.length));
      const L = this.headSizes.length - 1, P = this.oh * this.ow, F = this.spec.filters;
      for (const {x, grad} of batch) {
        this.forward(x);
        const acts = this.lastActs, z = this.lastZ;
        let delta = grad;
        for (let l = L - 1; l >= 0; l--) {
          const n = this.headSizes[l], m = this.headSizes[l + 1], a = acts[l], w = this.W[l + 1], g = gW[l + 1];
          for (let j = 0; j < m; j++) gb[l + 1][j] += delta[j];
          for (let i = 0; i < n; i++) { const ai = a[i]; if (!ai) continue; for (let j = 0, o = i * m; j < m; j++) g[o + j] += ai * delta[j]; }
          const prev = new Float32Array(l === 0 ? this.convOut : n);
          for (let i = 0; i < prev.length; i++) {
            if (a[i] <= 0) continue;                  // ReLU gradient (conv outputs included)
            let s = 0;
            for (let j = 0; j < m; j++) s += w[i * m + j] * delta[j];
            prev[i] = s;
          }
          delta = prev;
        }
        for (let f = 0; f < F; f++) { let s = 0; for (let q = f * P; q < (f + 1) * P; q++) s += delta[q]; gb[0][f] += s; }
        const g0 = gW[0];
        this.scatter(x, (zi, wi, v) => { const d = delta[zi]; if (d) g0[wi] += v * d; });
        void z;
      }
      const A = this.adam, b1 = 0.9, b2 = 0.999, eps = 1e-8, k = 1 / batch.length;
      A.t++;
      const c1 = 1 - Math.pow(b1, A.t), c2 = 1 - Math.pow(b2, A.t);
      const update = (p, g, m, v) => {
        for (let i = 0; i < p.length; i++) {
          const gi = g[i] * k;
          m[i] = b1 * m[i] + (1 - b1) * gi; v[i] = b2 * v[i] + (1 - b2) * gi * gi;
          p[i] -= lr * (m[i] / c1) / (Math.sqrt(v[i] / c2) + eps);
        }
      };
      for (let l = 0; l < this.W.length; l++) { update(this.W[l], gW[l], A.mW[l], A.vW[l]); update(this.b[l], gb[l], A.mb[l], A.vb[l]); }
    }
    toJSON() {
      const r = a => Array.from(a, v => Math.round(v * 1e5) / 1e5);
      return {type: 'conv', spec: this.spec, sizes: this.sizes, W: this.W.map(r), b: this.b.map(r)};
    }
    static fromJSON(data) {
      const net = new ConvNet(data.spec, () => 0.5);
      data.W.forEach((w, l) => net.W[l].set(w)); data.b.forEach((b, l) => net.b[l].set(b));
      return net;
    }
  }
  MLP.prototype.blank = function () { return new MLP(this.sizes, () => 0.5); };
  // load either kind of saved network
  const netFromJSON = data => data && data.type === 'conv' ? ConvNet.fromJSON(data) : MLP.fromJSON(data);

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
      // options.conv ({channels, h, w, scalars, ...}): use a ConvNet for grid observations
      this.net = options.conv ? new ConvNet({...options.conv, hidden: options.hidden || [128, 64], outputs: actions.length}, this.random)
        : new MLP([inputs, ...(options.hidden || [64, 64]), actions.length], this.random);
      this.target = this.net.blank(); this.target.copyFrom(this.net);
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

  const api = {MLP, ConvNet, netFromJSON, DQNAgent};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.NN = api;
})(this);
