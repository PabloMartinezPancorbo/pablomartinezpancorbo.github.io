'use strict';
// Dueling heads (Wang et al., 2016; part of Rainbow): the network outputs one state value
// V and an advantage A for each move, and Q = V + A − mean(A). It learns how good a
// situation is separately from which move is best in it.
//
//   GymDueling.wrap(agent)   // swaps a DQNAgent's network and target for dueling ones
(function (root) {
  const N = typeof module === 'object' && module.exports ? require('../nn.js') : root.NN;
  class DuelingMLP extends N.MLP {
    // sizes as for an MLP whose last layer is the number of moves; one extra output holds V
    constructor(sizes, random) { super([...sizes.slice(0, -1), sizes[sizes.length - 1] + 1], random); this.moves = sizes[sizes.length - 1]; this.dueling = true; }
    forward(x) {
      const raw = super.forward(x), n = this.moves, v = raw[n];
      let m = 0; for (let i = 0; i < n; i++) m += raw[i]; m /= n;
      const q = new Float32Array(n); for (let i = 0; i < n; i++) q[i] = v + raw[i] - m;
      return q;
    }
    // gradients arrive per move (dLoss/dQ); turn them into gradients for A and V
    train(batch, lr) {
      const n = this.moves;
      super.train(batch.map(({x, grad}) => {
        let sum = 0; for (let i = 0; i < n; i++) sum += grad[i];
        const g = new Float32Array(n + 1);
        for (let i = 0; i < n; i++) g[i] = grad[i] - sum / n;
        g[n] = sum;
        return {x, grad: g};
      }), lr);
    }
    toJSON() { return {...super.toJSON(), dueling: true, moves: this.moves}; }
    static fromJSON(data) {
      const net = new DuelingMLP([...data.sizes.slice(0, -1), data.moves], () => .5);
      data.W.forEach((w, l) => net.W[l].set(w)); data.b.forEach((b, l) => net.b[l].set(b));
      return net;
    }
  }
  function wrap(agent) {
    const sizes = [...agent.net.sizes];
    agent.net = new DuelingMLP(sizes, agent.random); agent.target = new DuelingMLP(sizes, agent.random); agent.target.copyFrom(agent.net);
    return agent;
  }
  // load either kind of saved network
  const load = data => (data.dueling ? DuelingMLP.fromJSON(data) : N.MLP.fromJSON(data));
  const api = {DuelingMLP, wrap, load};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GymDueling = api;
})(this);
