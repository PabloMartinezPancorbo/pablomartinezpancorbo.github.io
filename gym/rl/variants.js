'use strict';
// Random variations of a level, for training agents that generalise (Procgen, Cobbe et al.,
// 2020): practise on many altered copies of the training levels, never on the test levels.
// Game-agnostic: a game supplies the base level, a list of mutators and a check that the
// result is still beatable.
//
//   const v = GymVariants.make(() => stage.build(), mutators, {seed: 17, check: lvl => ok});
//   // v.level, or null if no beatable variation was found in `tries` attempts
(function (root) {
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function make(build, mutators, {seed = 1, check = () => true, tries = 8, strength = 1} = {}) {
    for (let t = 0; t < tries; t++) {
      const r = rng(seed * 7919 + t), level = build();
      for (const m of mutators) m(level, r, strength);
      if (check(level)) return {level, seed, tries: t + 1};
    }
    return {level: null, seed, tries};
  }
  // a pool of variations with seeds from `first`, generated lazily and cached
  class Pool {
    constructor(build, mutators, {first = 1, size = 200, check, strength = 1} = {}) {
      Object.assign(this, {build, mutators, first, size, check, strength}); this.cache = new Map();
    }
    get(i) {
      const seed = this.first + (i % this.size);
      if (!this.cache.has(seed)) this.cache.set(seed, make(this.build, this.mutators, {seed, check: this.check, strength: this.strength}).level);
      const lvl = this.cache.get(seed);
      return lvl ? JSON.parse(JSON.stringify(lvl)) : null;     // a fresh copy: games change their level as they play
    }
    sample(random) { return this.get(Math.floor(random() * this.size)); }
  }
  const api = {make, Pool, rng};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GymVariants = api;
})(this);
