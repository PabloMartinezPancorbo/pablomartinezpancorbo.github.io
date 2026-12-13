'use strict';
// Champion and challenger: a learning agent whose shown policy never gets worse.
//
// The champion is the policy that plays (greedy, no random moves). A challenger network
// learns in the background. From time to time a frozen copy of the challenger is tested,
// without randomness, on a fixed set of runs; it replaces the champion only if it is
// better, judged in strict priority order:
//   1. progress: get further (a clear counts as 100%), and never lose a run the champion cleared
//   2. speed: among equally far, fewer decisions to finish
//   3. extras (coins, Pb...): only if 1 and 2 are not compromised
//
//   const ch = new GymChampion.Champion({runs, play, actions});
//   ch.setChampion(net)            // starts by measuring the first champion
//   ch.offer(challengerNet)        // queue a frozen copy for testing (ignored while busy)
//   ch.tick(200)                   // spend up to 200 decisions on testing; returns an event or null
//   ch.net                         // the policy to show
(function (root) {
  const N = typeof module === 'object' && module.exports ? require('../nn.js') : root.NN;
  const argmax = q => { let a = 0; for (let i = 1; i < q.length; i++) if (q[i] > q[a]) a = i; return a; };
  const clone = net => { const c = Object.create(Object.getPrototypeOf(net)); Object.assign(c, net); c.W = net.W.map(w => new Float32Array(w)); c.b = net.b.map(b => new Float32Array(b)); c.adam = null; c.lastActs = null; return c; };
  const mean = v => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);

  // compare two measured policies: positive if `a` is better than `b`
  function compare(a, b, tol = 1e-6) {
    // a clear the champion had must never be lost
    for (let i = 0; i < b.runs.length; i++) if (b.runs[i].cleared && !a.runs[i].cleared) return -1;
    const keys = [x => mean(x.runs.map(r => r.progress)), x => mean(x.runs.map(r => (r.cleared ? -r.decisions : 0))), x => mean(x.runs.map(r => r.extra))];
    for (const k of keys) { const d = k(a) - k(b); if (Math.abs(d) > tol * Math.max(1, Math.abs(k(b)))) return d; }
    return 0;
  }

  class Champion {
    // runs: a list of run descriptions passed to `play.start(run)`
    // play: {start(run) -> env, step(env, action) -> {done, ...}, measure(env, outcome) -> {progress, cleared, decisions, extra}}
    constructor({runs, play, actions, features, maxDecisions = 3000}) {
      Object.assign(this, {runs, play, actions, features, maxDecisions});
      this.net = null; this.record = null; this.pending = null; this.promotions = 0; this.rejections = 0; this.history = [];
    }
    setChampion(net) { this.net = clone(net); this.record = null; this.pending = null; this.test(this.net, true); }
    offer(net) { if (this.pending || !this.record) return false; this.test(clone(net), false); return true; }
    test(net, incumbent) { this.pending = {net, incumbent, index: 0, env: null, decisions: 0, runs: []}; }
    get busy() { return !!this.pending; }
    tick(budget = 100) {
      const p = this.pending; if (!p) return null;
      while (budget-- > 0) {
        if (!p.env) { p.env = this.play.start(this.runs[p.index]); p.decisions = 0; }
        const o = this.play.step(p.env, this.actions[argmax(p.net.forward(this.features(p.env)))]);
        p.decisions++;
        if (!o.done && p.decisions < this.maxDecisions) continue;
        p.runs.push({...this.play.measure(p.env, o), decisions: p.decisions});
        p.env = null; p.index++;
        if (p.index < this.runs.length) continue;
        // all runs measured
        this.pending = null;
        const measured = {runs: p.runs};
        if (p.incumbent) { this.record = measured; this.history.push({kind: 'start', ...summary(measured)}); return {kind: 'start', ...summary(measured)}; }
        const better = compare(measured, this.record) > 0;
        if (better) { this.net = p.net; this.record = measured; this.promotions++; }
        else this.rejections++;
        const ev = {kind: better ? 'promoted' : 'rejected', ...summary(better ? measured : this.record), candidate: summary(measured)};
        this.history.push(ev);
        return ev;
      }
      return null;
    }
  }
  function summary(m) {
    return {progress: Math.round(1000 * mean(m.runs.map(r => r.progress))) / 10, cleared: m.runs.filter(r => r.cleared).length, runs: m.runs.length,
      decisions: Math.round(mean(m.runs.filter(r => r.cleared).map(r => r.decisions))) || null, extra: Math.round(mean(m.runs.map(r => r.extra)))};
  }
  const api = {Champion, compare, clone, summary};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GymChampion = api;
})(this);
