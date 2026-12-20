'use strict';
// A small convolutional network, written from scratch like nn.js, for agents that learn from the
// screen itself instead of prepared numbers (as the original Atari DQN did; Mnih et al., 2015).
// Convolution layers slide small filters over the image, so a pattern learned in one place (a ball,
// a paddle's edge) is recognised anywhere; dense layers then turn what was found into move scores.
//
//   const net = new GymConv.ConvNet({input: [2, 16, 24], conv: [[8, 4, 2], [16, 3, 1]], dense: [64], outputs: 3});
//   net.forward(x)             // x: Float32Array of channels × height × width
//   net.train(batch, lr)       // same as MLP: [{x, grad: dLoss/dOutput}], one Adam step
//   GymConv.wrap(agent, spec)  // swap a DQNAgent's networks for convolutional ones
//
// conv entries are [filters, size, stride]; every layer but the last uses ReLU. The interface
// matches nn.js's MLP (forward, train, copyFrom, toJSON, fromJSON, lastActs), so DQN, Double DQN
// and the Rainbow parts work unchanged.
(function (root) {
  const N = typeof module === 'object' && module.exports ? require('./nn.js') : root.NN;
  function gaussian(random) { let u = 0, v = 0; while (!u) u = random(); while (!v) v = random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

  class ConvNet {
    constructor(spec, random = Math.random) {
      this.spec = spec;
      let [c, h, w] = spec.input;
      this.layers = [];
      for (const [f, k, s] of spec.conv || []) {
        const oh = Math.floor((h - k) / s) + 1, ow = Math.floor((w - k) / s) + 1;
        this.layers.push({type: 'conv', c, h, w, f, k, s, oh, ow, n: c * k * k, out: f * oh * ow});
        c = f; h = oh; w = ow;
      }
      let n = c * h * w;
      for (const m of [...(spec.dense || []), spec.outputs]) { this.layers.push({type: 'dense', n, m, out: m}); n = m; }
      // weights: conv [f][c][k][k], dense [n][m] (as nn.js); He initialisation
      this.W = this.layers.map(L => {
        const size = L.type === 'conv' ? L.f * L.n : L.n * L.m, fan = L.type === 'conv' ? L.n : L.n;
        const w = new Float32Array(size), scale = Math.sqrt(2 / fan);
        for (let i = 0; i < size; i++) w[i] = gaussian(random) * scale;
        return w;
      });
      this.b = this.layers.map(L => new Float32Array(L.type === 'conv' ? L.f : L.m));
      this.sizes = [spec.input.reduce((a, b) => a * b), ...this.layers.map(L => L.out)];
      this.adam = null;
    }
    forward(x) {
      const acts = [x];
      this.layers.forEach((L, l) => {
        const a = acts[l], w = this.W[l], b = this.b[l], last = l === this.layers.length - 1;
        let out;
        if (L.type === 'conv') {
          out = new Float32Array(L.out);
          for (let f = 0; f < L.f; f++) out.fill(b[f], f * L.oh * L.ow, (f + 1) * L.oh * L.ow);
          // scatter from each non-zero input pixel: screens are mostly empty, so this skips most work
          for (let ci = 0; ci < L.c; ci++) for (let y = 0; y < L.h; y++) for (let x0 = 0; x0 < L.w; x0++) {
            const v = a[(ci * L.h + y) * L.w + x0];
            if (!v) continue;
            for (let ky = y % L.s; ky < L.k; ky += L.s) {
              const oy = (y - ky) / L.s; if (oy < 0 || oy >= L.oh) continue;
              for (let kx = x0 % L.s; kx < L.k; kx += L.s) {
                const ox = (x0 - kx) / L.s; if (ox < 0 || ox >= L.ow) continue;
                const wo = (ci * L.k + ky) * L.k + kx, oo = oy * L.ow + ox;
                for (let f = 0; f < L.f; f++) out[f * L.oh * L.ow + oo] += v * w[f * L.n + wo];
              }
            }
          }
        } else {
          out = new Float32Array(b);
          for (let i = 0; i < L.n; i++) { const ai = a[i]; if (!ai) continue; for (let j = 0, o = i * L.m; j < L.m; j++) out[j] += ai * w[o + j]; }
        }
        if (!last) for (let j = 0; j < out.length; j++) if (out[j] < 0) out[j] = 0;
        acts.push(out);
      });
      this.lastActs = acts;
      return acts[acts.length - 1];
    }
    // summed gradients of the loss over a batch (dLoss/dOutput given per sample)
    gradients(batch) {
      const gW = this.W.map(w => new Float32Array(w.length)), gb = this.b.map(b => new Float32Array(b.length));
      for (const {x, grad} of batch) {
        const acts = (this.forward(x), this.lastActs);
        let delta = grad;
        for (let l = this.layers.length - 1; l >= 0; l--) {
          const L = this.layers[l], a = acts[l], w = this.W[l];
          const prev = l > 0 ? new Float32Array(a.length) : null;
          if (L.type === 'dense') {
            for (let j = 0; j < L.m; j++) gb[l][j] += delta[j];
            for (let i = 0; i < L.n; i++) {
              const ai = a[i], o = i * L.m;
              if (ai) for (let j = 0; j < L.m; j++) gW[l][o + j] += ai * delta[j];
              if (prev && ai > 0) { let s = 0; for (let j = 0; j < L.m; j++) s += w[o + j] * delta[j]; prev[i] = s; }
            }
          } else {
            const plane = L.oh * L.ow;
            for (let f = 0; f < L.f; f++) { let s = 0; for (let p = 0; p < plane; p++) s += delta[f * plane + p]; gb[l][f] += s; }
            for (let ci = 0; ci < L.c; ci++) for (let y = 0; y < L.h; y++) for (let x0 = 0; x0 < L.w; x0++) {
              const ii = (ci * L.h + y) * L.w + x0, v = a[ii];
              const wantPrev = prev && v > 0;
              if (!v && !wantPrev) continue;
              let back = 0;
              for (let ky = y % L.s; ky < L.k; ky += L.s) {
                const oy = (y - ky) / L.s; if (oy < 0 || oy >= L.oh) continue;
                for (let kx = x0 % L.s; kx < L.k; kx += L.s) {
                  const ox = (x0 - kx) / L.s; if (ox < 0 || ox >= L.ow) continue;
                  const wo = (ci * L.k + ky) * L.k + kx, oo = oy * L.ow + ox;
                  for (let f = 0; f < L.f; f++) {
                    const d = delta[f * plane + oo];
                    if (!d) continue;
                    if (v) gW[l][f * L.n + wo] += v * d;
                    if (wantPrev) back += w[f * L.n + wo] * d;
                  }
                }
              }
              if (wantPrev) prev[ii] = back;
            }
          }
          delta = prev;
          if (!delta) break;
        }
      }
      return {gW, gb};
    }
    train(batch, lr = 1e-3) {
      const {gW, gb} = this.gradients(batch);
      // one Adam step, as nn.js
      const A = this.adam || (this.adam = {t: 0, mW: this.W.map(w => new Float32Array(w.length)), vW: this.W.map(w => new Float32Array(w.length)),
        mb: this.b.map(b => new Float32Array(b.length)), vb: this.b.map(b => new Float32Array(b.length))});
      const b1 = 0.9, b2 = 0.999, eps = 1e-8, k = 1 / batch.length;
      A.t++;
      const c1 = 1 - b1 ** A.t, c2 = 1 - b2 ** A.t;
      const up = (p, g, m, v) => { for (let i = 0; i < p.length; i++) { const gi = g[i] * k; m[i] = b1 * m[i] + (1 - b1) * gi; v[i] = b2 * v[i] + (1 - b2) * gi * gi; p[i] -= lr * (m[i] / c1) / (Math.sqrt(v[i] / c2) + eps); } };
      for (let l = 0; l < this.W.length; l++) { up(this.W[l], gW[l], A.mW[l], A.vW[l]); up(this.b[l], gb[l], A.mb[l], A.vb[l]); }
    }
    copyFrom(other) { for (let l = 0; l < this.W.length; l++) { this.W[l].set(other.W[l]); this.b[l].set(other.b[l]); } }
    toJSON() {
      const r = a => Array.from(a, v => Math.round(v * 1e5) / 1e5);
      return {conv: true, spec: this.spec, sizes: this.sizes, W: this.W.map(r), b: this.b.map(r)};
    }
    static fromJSON(data) {
      const net = new ConvNet(data.spec, () => 0.5);
      data.W.forEach((w, l) => net.W[l].set(w)); data.b.forEach((b, l) => net.b[l].set(b));
      return net;
    }
  }
  function wrap(agent, spec) {
    agent.net = new ConvNet(spec, agent.random); agent.target = new ConvNet(spec, agent.random); agent.target.copyFrom(agent.net);
    return agent;
  }
  // load any saved network: convolutional or a plain MLP
  const load = data => (data.conv ? ConvNet.fromJSON(data) : N.MLP.fromJSON(data));
  const api = {ConvNet, wrap, load};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GymConv = api;
})(this);
