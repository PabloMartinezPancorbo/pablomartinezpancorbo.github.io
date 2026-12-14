'use strict';
// Learning from solutions: behavioural cloning plus DAgger (Ross et al., 2011).
//
// 1. Collect (observation, move) pairs from solved runs, for example Go-Explore solutions.
// 2. Train a network to pick the same move (cross-entropy on its outputs).
// 3. DAgger: let the network play; where it fails, go back a little, ask the solver how to
//    carry on from that exact spot, and add those corrections. Repeat. The network learns to
//    recover from its own mistakes, not just to copy perfect runs.
//
// Game-agnostic. Observations are stored sparsely (most grid cells are empty).
(function (root) {
  class Dataset {
    constructor(inputs) { this.inputs = inputs; this.idx = []; this.val = []; this.act = []; }
    get size() { return this.act.length; }
    add(x, action) {
      const ii = [], vv = [];
      for (let i = 0; i < x.length; i++) if (x[i]) { ii.push(i); vv.push(x[i]); }
      this.idx.push(Uint16Array.from(ii)); this.val.push(Float32Array.from(vv)); this.act.push(action);
    }
    get(k) { const x = new Float32Array(this.inputs), ii = this.idx[k], vv = this.val[k]; for (let j = 0; j < ii.length; j++) x[ii[j]] = vv[j]; return x; }
  }
  const softmax = q => { let m = -Infinity; for (const v of q) if (v > m) m = v; let s = 0; const e = Array.from(q, v => (s += Math.exp(v - m), Math.exp(v - m))); return e.map(v => v / s); };
  // cross-entropy training; returns accuracy on the data seen in the last epoch
  function train(net, data, {epochs = 4, batch = 64, lr = 5e-4, random = Math.random} = {}) {
    let correct = 0, seen = 0;
    for (let ep = 0; ep < epochs; ep++) {
      correct = 0; seen = 0;
      const order = Array.from({length: data.size}, (_, i) => i);
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      for (let b = 0; b < order.length; b += batch) {
        const items = [];
        for (const k of order.slice(b, b + batch)) {
          const x = data.get(k), q = net.forward(x), p = softmax(q), a = data.act[k];
          let arg = 0; for (let i = 1; i < q.length; i++) if (q[i] > q[arg]) arg = i;
          if (arg === a) correct++; seen++;
          const grad = new Float32Array(q.length); for (let i = 0; i < q.length; i++) grad[i] = p[i] - (i === a ? 1 : 0);
          items.push({x, grad});
        }
        net.train(items, lr);
      }
    }
    return correct / Math.max(1, seen);
  }
  const argmax = q => { let a = 0; for (let i = 1; i < q.length; i++) if (q[i] > q[a]) a = i; return a; };
  // play one run greedily; on failure, ask the solver from `back` decisions earlier and add its moves
  function correct(net, env, {actions, features, solveFrom, data, back = 25, maxDecisions = 4000}) {
    const snaps = [];
    let o = {done: false}, t = 0;
    while (!o.done && t < maxDecisions) {
      snaps.push(env.snapshot());
      o = env.step(actions[argmax(net.forward(features(env)))]); t++;
    }
    if (o.result === 'cleared') return {cleared: true, decisions: t, added: 0};
    const from = Math.max(0, snaps.length - back);
    env.restore(snaps[from]);
    const sol = solveFrom(env);
    if (!sol || !sol.solved) return {cleared: false, decisions: t, added: 0, failedAt: from};
    env.restore(snaps[from]);
    let added = 0;
    for (const m of sol.moves) {
      data.add(features(env), actions.indexOf(m)); added++;
      const r = env.step(m); if (r.done) break;
    }
    return {cleared: false, decisions: t, added, failedAt: from};
  }
  const api = {Dataset, train, correct, softmax};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GymImitation = api;
})(this);
