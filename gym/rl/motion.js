'use strict';
// Motion for any environment: appends the previous decision's copy of a slice of the
// observation (for example the robot and incoming-fire layers), so the network can tell
// which way things are moving. A single snapshot can't show velocity (Mnih et al., 2015).
//
//   const env = GymMotion.wrap(new LeadEnv2({...}), {from: N, to: 3 * N});
//   env.F            // original inputs + (to - from)
//   env.features()   // [current observation, previous slice]
// Everything else (step, reset, game, distance...) passes straight through.
(function (root) {
  function wrap(env, {from, to}) {
    const base = env.F || env.features().length, extra = to - from;
    let prev = new Float32Array(extra), cur = null;
    const w = {
      F: base + extra,
      features(out = new Float32Array(base + extra)) {
        cur = env.features(new Float32Array(base));
        out.set(cur, 0); out.set(prev, base);
        return out;
      },
      step(action) {
        const now = cur ? cur.subarray(from, to) : env.features(new Float32Array(base)).subarray(from, to);
        const o = env.step(action);
        prev = Float32Array.from(now); cur = null;
        return o;
      },
      reset(...args) { const r = env.reset(...args); prev = new Float32Array(extra); cur = null; return r === env ? proxy : r; },
    };
    const proxy = new Proxy(w, {get: (t, k) => (k in t ? t[k] : typeof env[k] === 'function' ? env[k].bind(env) : env[k]), set: (t, k, v) => ((k in t ? t : env)[k] = v, true)});
    return proxy;
  }
  const api = {wrap};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GymMotion = api;
})(this);
