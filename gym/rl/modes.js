'use strict';
// Modes: one behaviour per situation, chosen by a gate on one input. For games where the right
// response flips with a power-up (eat the wisps while they are pale, run from them otherwise),
// one set of weights would have to learn opposite answers to the same inputs; here each mode
// gets its own. Two ways to split (mixture-of-experts gating, Jacobs et al., 1991):
//
//   heads    one shared network body, one output layer per mode. The body learns from every
//            move; each head only from moves in its mode.
//   experts  a whole separate network per mode. Nothing is shared.
//
//   GymModes.wrap(agent, {kind: 'heads', gate: {feature: 20, above: 0}})   // DQNAgent, in place
//   GymModes.load(json)                                                  // any saved network
//
// gate: mode 1 when input[feature] > above, otherwise mode 0. Works in Node and the browser.
(function (root) {
  const N = typeof module === 'object' && module.exports ? require('../nn.js') : root.NN;
  const modeOf = (gate, x) => (x[gate.feature] > gate.above ? 1 : 0);
  const MODES = 2;

  // Shared body, separate heads: an MLP with moves × 2 outputs; each mode reads and trains its slice.
  class HeadsMLP extends N.MLP {
    constructor(sizes, random, gate) {
      const moves = sizes[sizes.length - 1];
      super([...sizes.slice(0, -1), moves * MODES], random);
      this.moves = moves; this.gate = gate; this.lastMode = 0;
    }
    forward(x) {
      const raw = super.forward(x), m = (this.lastMode = modeOf(this.gate, x));
      return raw.slice(m * this.moves, (m + 1) * this.moves);
    }
    train(batch, lr) {
      super.train(batch.map(({x, grad}) => {
        const g = new Float32Array(this.moves * MODES);
        g.set(grad, modeOf(this.gate, x) * this.moves);
        return {x, grad: g};
      }), lr);
    }
    toJSON() { return {...super.toJSON(), modes: 'heads', gate: this.gate, moves: this.moves}; }
    static fromJSON(data) {
      const net = new HeadsMLP([...data.sizes.slice(0, -1), data.moves], () => .5, data.gate);
      data.W.forEach((w, l) => net.W[l].set(w)); data.b.forEach((b, l) => net.b[l].set(b));
      return net;
    }
  }

  // Separate experts: two MLPs; the gate picks which one answers and which one learns.
  // W, b and lastActs show the expert that answered last, so the page can draw "its brain".
  class ExpertsMLP {
    constructor(sizes, random, gate, experts) {
      this.sizes = sizes; this.gate = gate; this.lastMode = 0;
      this.experts = experts || Array.from({length: MODES}, () => new N.MLP(sizes, random));
    }
    get W() { return this.experts[this.lastMode].W; }
    get b() { return this.experts[this.lastMode].b; }
    get lastActs() { return this.experts[this.lastMode].lastActs; }
    forward(x) { this.lastMode = modeOf(this.gate, x); return this.experts[this.lastMode].forward(x); }
    train(batch, lr) {
      for (let m = 0; m < MODES; m++) {
        const part = batch.filter(({x}) => modeOf(this.gate, x) === m);
        if (part.length) this.experts[m].train(part, lr);
      }
    }
    copyFrom(other) { this.experts.forEach((e, m) => e.copyFrom(other.experts[m])); }
    toJSON() { return {modes: 'experts', gate: this.gate, sizes: this.sizes, experts: this.experts.map(e => e.toJSON())}; }
    static fromJSON(data) { return new ExpertsMLP(data.sizes, null, data.gate, data.experts.map(e => N.MLP.fromJSON(e))); }
  }

  function make(kind, sizes, random, gate) {
    return kind === 'experts' ? new ExpertsMLP(sizes, random, gate) : new HeadsMLP(sizes, random, gate);
  }
  function wrap(agent, {kind = 'heads', gate}) {
    const sizes = [...agent.net.sizes];
    agent.net = make(kind, sizes, agent.random, gate);
    agent.target = make(kind, sizes, agent.random, gate);
    agent.target.copyFrom(agent.net);
    return agent;
  }
  // load any saved network: plain, dueling, two heads or two experts
  const load = data => {
    if (data.modes === 'experts') return ExpertsMLP.fromJSON(data);
    if (data.modes === 'heads') return HeadsMLP.fromJSON(data);
    if (data.dueling) return (typeof module === 'object' && module.exports ? require('./dueling.js') : root.GymDueling).load(data);
    return N.MLP.fromJSON(data);
  };
  const api = {HeadsMLP, ExpertsMLP, wrap, load, modeOf};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GymModes = api;
})(this);
