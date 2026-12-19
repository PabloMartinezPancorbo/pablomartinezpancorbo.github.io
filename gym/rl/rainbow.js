'use strict';
// Rainbow parts for any DQNAgent (Hessel et al., 2018). The gym's DQN already has Double DQN and,
// through rl/dueling.js, dueling heads; these add three more, each switchable on its own:
//
//   nstep   n-step returns: learn from the next n rewards at once instead of one, so the credit
//           for a good move reaches it in one step rather than n (Sutton, 1988).
//   per     prioritised replay: replay the memories the network got most wrong more often, with
//           importance weights so the average stays fair (Schaul et al., 2016).
//   noisy   noisy networks: explore through learned randomness in the weights instead of random
//           moves; the network learns where to stay curious (Fortunato et al., 2018).
//   dueling separate value and advantage (Wang et al., 2016); combines with noisy here.
//
//   GymRainbow.wrap(agent, ['nstep', 'per', 'noisy'], {n: 3, betaSteps: moves})
//
// Saved networks are plain MLPs (or dueling ones): noisy layers save their mean weights, so pages
// play them with no noise. Distributional values (C51), the last Rainbow part, are not included.
(function (root) {
  const isNode = typeof module === 'object' && module.exports;
  const N = isNode ? require('../nn.js') : root.NN;
  const D = isNode ? require('./dueling.js') : root.GymDueling;

  // ---- noisy layers: W = mu + sigma × noise, with factorised Gaussian noise ---------------------
  const f = x => Math.sign(x) * Math.sqrt(Math.abs(x));
  class NoisyMLP extends N.MLP {
    constructor(sizes, random) {
      super(sizes, random);
      this.rand = random; this.noisy = false;
      this.sW = this.W.map((w, l) => new Float32Array(w.length).fill(0.5 / Math.sqrt(sizes[l])));
      this.sb = this.b.map((b, l) => new Float32Array(b.length).fill(0.5 / Math.sqrt(sizes[l])));
      this.eIn = sizes.slice(0, -1).map(n => new Float32Array(n));
      this.eOut = sizes.slice(1).map(m => new Float32Array(m));
      this.adamS = null;
    }
    resample() {
      const g = () => { let u = 0, v = 0; while (!u) u = this.rand(); while (!v) v = this.rand(); return f(Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)); };
      for (const e of this.eIn) for (let i = 0; i < e.length; i++) e[i] = g();
      for (const e of this.eOut) for (let i = 0; i < e.length; i++) e[i] = g();
    }
    weight(l, i, j, o) { return this.noisy ? this.W[l][o + j] + this.sW[l][o + j] * this.eIn[l][i] * this.eOut[l][j] : this.W[l][o + j]; }
    forward(x) {
      if (!this.noisy) return super.forward(x);
      const acts = [x];
      for (let l = 0; l < this.W.length; l++) {
        const n = this.sizes[l], m = this.sizes[l + 1], a = acts[l], out = new Float32Array(m);
        for (let j = 0; j < m; j++) out[j] = this.b[l][j] + this.sb[l][j] * this.eOut[l][j];
        for (let i = 0; i < n; i++) {
          const ai = a[i]; if (!ai) continue;
          for (let j = 0, o = i * m; j < m; j++) out[j] += ai * this.weight(l, i, j, o);
        }
        if (l < this.W.length - 1) for (let j = 0; j < m; j++) if (out[j] < 0) out[j] = 0;
        acts.push(out);
      }
      this.lastActs = acts;
      return acts[acts.length - 1];
    }
    // backprop through the noisy weights; mu and sigma each get an Adam step
    train(batch, lr = 1e-3) {
      if (!this.noisy) return super.train(batch, lr);
      const L = this.W.length;
      const zeros = arr => arr.map(a => new Float32Array(a.length));
      const gW = zeros(this.W), gb = zeros(this.b);
      for (const {x, grad} of batch) {
        const acts = (this.forward(x), this.lastActs);
        let delta = grad;
        for (let l = L - 1; l >= 0; l--) {
          const n = this.sizes[l], m = this.sizes[l + 1], a = acts[l];
          for (let j = 0; j < m; j++) gb[l][j] += delta[j];
          for (let i = 0; i < n; i++) { const ai = a[i]; if (!ai) continue; for (let j = 0, o = i * m; j < m; j++) gW[l][o + j] += ai * delta[j]; }
          if (l === 0) break;
          const prev = new Float32Array(n);
          for (let i = 0; i < n; i++) {
            if (a[i] <= 0) continue;
            let s = 0; for (let j = 0, o = i * m; j < m; j++) s += this.weight(l, i, j, o) * delta[j];
            prev[i] = s;
          }
          delta = prev;
        }
      }
      // sigma's gradient is mu's gradient times its noise
      const gsW = gW.map((g, l) => { const m = this.sizes[l + 1], out = new Float32Array(g.length); for (let k = 0; k < g.length; k++) out[k] = g[k] * this.eIn[l][(k / m) | 0] * this.eOut[l][k % m]; return out; });
      const gsb = gb.map((g, l) => g.map((v, j) => v * this.eOut[l][j]));
      this.adam = adamStep(this.adam, this.W, this.b, gW, gb, lr, batch.length);
      this.adamS = adamStep(this.adamS, this.sW, this.sb, gsW, gsb, lr, batch.length);
    }
    copyFrom(other) {
      super.copyFrom(other);
      if (other.sW) for (let l = 0; l < this.W.length; l++) { this.sW[l].set(other.sW[l]); this.sb[l].set(other.sb[l]); }
    }
  }
  function adamStep(state, W, b, gW, gb, lr, n) {
    const A = state || {t: 0, mW: W.map(w => new Float32Array(w.length)), vW: W.map(w => new Float32Array(w.length)),
      mb: b.map(x => new Float32Array(x.length)), vb: b.map(x => new Float32Array(x.length))};
    const b1 = 0.9, b2 = 0.999, eps = 1e-8, k = 1 / n;
    A.t++;
    const c1 = 1 - b1 ** A.t, c2 = 1 - b2 ** A.t;
    const up = (p, g, m, v) => { for (let i = 0; i < p.length; i++) { const gi = g[i] * k; m[i] = b1 * m[i] + (1 - b1) * gi; v[i] = b2 * v[i] + (1 - b2) * gi * gi; p[i] -= lr * (m[i] / c1) / (Math.sqrt(v[i] / c2) + eps); } };
    for (let l = 0; l < W.length; l++) { up(W[l], gW[l], A.mW[l], A.vW[l]); up(b[l], gb[l], A.mb[l], A.vb[l]); }
    return A;
  }
  // dueling on top of noisy layers: the same Q = V + A − mean(A) as rl/dueling.js
  class NoisyDuelingMLP extends NoisyMLP {
    constructor(sizes, random) { super([...sizes.slice(0, -1), sizes[sizes.length - 1] + 1], random); this.moves = sizes[sizes.length - 1]; this.dueling = true; }
    toJSON() { return {...N.MLP.prototype.toJSON.call(this), dueling: true, moves: this.moves}; }
  }
  // forward and train: rl/dueling.js's transform, wrapped around the noisy layers
  NoisyDuelingMLP.prototype.forward = function (x) {
    const raw = NoisyMLP.prototype.forward.call(this, x), n = this.moves, v = raw[n];
    let m = 0; for (let i = 0; i < n; i++) m += raw[i]; m /= n;
    const q = new Float32Array(n); for (let i = 0; i < n; i++) q[i] = v + raw[i] - m;
    return q;
  };
  NoisyDuelingMLP.prototype.train = function (batch, lr) {
    const n = this.moves;
    return NoisyMLP.prototype.train.call(this, batch.map(({x, grad}) => {
      let sum = 0; for (let i = 0; i < n; i++) sum += grad[i];
      const g = new Float32Array(n + 1); for (let i = 0; i < n; i++) g[i] = grad[i] - sum / n; g[n] = sum;
      return {x, grad: g};
    }), lr);
  };

  // ---- prioritised replay: a sum tree over the agent's memory --------------------------------------
  class SumTree {
    constructor(n) { this.n = n; this.t = new Float64Array(2 * n); }
    set(i, p) { let k = i + this.n; const d = p - this.t[k]; while (k >= 1) { this.t[k] += d; k >>= 1; } }
    get total() { return this.t[1]; }
    find(u) { let k = 1; while (k < this.n) { const l = 2 * k; if (u <= this.t[l]) k = l; else { u -= this.t[l]; k = l + 1; } } return k - this.n; }
    get(i) { return this.t[i + this.n]; }
  }
  function addPrioritised(agent, {alpha = 0.6, beta0 = 0.4, betaSteps = 1e6, epsilon = 1e-3} = {}) {
    let size = 1; while (size < agent.capacity) size <<= 1;
    const tree = new SumTree(size);
    let maxP = 1;
    const remember = agent.remember.bind(agent);
    agent.remember = (s, a, r, s2, done, ...rest) => { tree.set(agent.pos, maxP ** alpha); return remember(s, a, r, s2, done, ...rest); };
    agent.prioritised = true;
    agent.learn = function () {
      const n = this.inputs, batch = [], beta = Math.min(1, beta0 + (1 - beta0) * this.steps / betaSteps);
      const picks = [];
      for (let b = 0; b < this.batch; b++) picks.push(Math.min(this.size - 1, tree.find(this.random() * tree.total)));
      const minP = Math.min(...picks.map(k => tree.get(k))) / tree.total;
      const wMax = (this.size * minP) ** -beta;
      for (const k of picks) {
        let s = this.mem.s.subarray(k * n, k * n + n), s2 = this.mem.s2.subarray(k * n, k * n + n);
        if (this.compact) { s = Float32Array.from(s, v => v / 4096); s2 = Float32Array.from(s2, v => v / 4096); }
        let target = this.mem.r[k];
        if (!this.mem.d[k]) {
          const qn = (this.double ? this.net : this.target).forward(s2);
          let best = 0; for (let i = 1; i < qn.length; i++) if (qn[i] > qn[best]) best = i;
          target += this.gamma * this.target.forward(s2)[best];
        }
        const q = this.net.forward(s), a = this.mem.a[k], err = q[a] - target;
        const w = (this.size * tree.get(k) / tree.total) ** -beta / wMax;     // importance weight
        const grad = new Float32Array(q.length);
        grad[a] = w * Math.max(-1, Math.min(1, err));
        batch.push({x: new Float32Array(s), grad});
        const p = Math.abs(err) + epsilon;
        maxP = Math.max(maxP, p); tree.set(k, p ** alpha);
      }
      this.net.train(batch, this.lr);
    };
  }

  // ---- n-step returns: store (s, a, r + γr' + … , s after n moves) --------------------------------
  function addNStep(agent, n = 3) {
    const gamma = agent.gamma, queue = [];
    agent.gamma = gamma ** n;           // the bootstrap is now n moves ahead
    agent.nStep = n;
    const remember = agent.remember.bind(agent);
    const emit = (done, s2) => {
      let R = 0; queue.forEach((t, i) => { R += gamma ** i * t.r; });   // r + γr' + γ²r'' …
      const head = queue.shift();
      remember(head.s, head.a, R, s2, done);
    };
    agent.remember = (s, a, r, s2, done) => {
      queue.push({s: Float32Array.from(s), a, r});
      if (done) { while (queue.length) emit(true, s2); return; }
      if (queue.length === n) emit(false, Float32Array.from(s2));
    };
  }

  // ---- noisy exploration ---------------------------------------------------------------------------------
  function addNoisy(agent, dueling) {
    const sizes = [...agent.net.sizes], Net = dueling ? NoisyDuelingMLP : NoisyMLP;
    agent.net = new Net(sizes, agent.random); agent.target = new Net(sizes, agent.random); agent.target.copyFrom(agent.net);
    agent.epsStart = 0; agent.epsEnd = 0;   // the noise does the exploring
    const choose = agent.choose.bind(agent), learn = agent.learn.bind(agent);
    agent.choose = (x, explore = true) => {
      if (!explore) return choose(x, false);
      agent.net.noisy = true; agent.net.resample();
      const a = choose(x, false);
      agent.net.noisy = false;
      return a;
    };
    agent.learn = () => {
      agent.net.noisy = agent.target.noisy = true; agent.net.resample(); agent.target.resample();
      learn();
      agent.net.noisy = agent.target.noisy = false;
    };
  }

  function wrap(agent, parts, options = {}) {
    const has = p => parts.includes(p);
    if (has('noisy')) addNoisy(agent, has('dueling'));
    else if (has('dueling')) D.wrap(agent);
    if (has('per')) addPrioritised(agent, options);   // replaces learn(); noisy wraps it below
    if (has('noisy') && has('per')) {
      const learn = agent.learn.bind(agent);
      agent.learn = () => { agent.net.noisy = agent.target.noisy = true; agent.net.resample(); agent.target.resample(); learn(); agent.net.noisy = agent.target.noisy = false; };
    }
    if (has('nstep')) addNStep(agent, options.n || 3);
    agent.rainbow = parts.slice();
    return agent;
  }
  const api = {wrap, NoisyMLP, NoisyDuelingMLP, SumTree};
  if (isNode) module.exports = api;
  else root.GymRainbow = api;
})(this);
