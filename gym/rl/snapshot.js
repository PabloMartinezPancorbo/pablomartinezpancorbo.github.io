'use strict';
// Save and restore any game's state: a deep copy that keeps classes (prototypes), Maps,
// Sets, typed arrays and shared references within the copy (cycles included). Functions
// are shared, unless they offer a clone() (for example a seeded random generator, whose
// state must be copied too). Objects listed in `share` (static data such as level
// definitions) are kept by reference.
//
//   const copy = GymSnapshot.clone(game, {share: [game.stage]});
(function (root) {
  function clone(value, {share = []} = {}) {
    const seen = new Map(), shared = new Set(share);
    const walk = v => {
      if (v === null || typeof v !== 'object' && typeof v !== 'function') return v;
      if (shared.has(v)) return v;
      if (seen.has(v)) return seen.get(v);
      if (typeof v === 'function') { const c = typeof v.clone === 'function' ? v.clone() : v; seen.set(v, c); return c; }
      if (ArrayBuffer.isView(v)) { const c = v.slice(); seen.set(v, c); return c; }
      if (Array.isArray(v)) { const c = new Array(v.length); seen.set(v, c); for (let i = 0; i < v.length; i++) c[i] = walk(v[i]); return c; }
      if (v instanceof Map) { const c = new Map(); seen.set(v, c); for (const [k, x] of v) c.set(walk(k), walk(x)); return c; }
      if (v instanceof Set) { const c = new Set(); seen.set(v, c); for (const x of v) c.add(walk(x)); return c; }
      const c = Object.create(Object.getPrototypeOf(v)); seen.set(v, c);
      for (const k of Object.keys(v)) c[k] = walk(v[k]);
      return c;
    };
    return walk(value);
  }
  const api = {clone};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GymSnapshot = api;
})(this);
