'use strict';
// Honest numbers for small numbers of runs (Agarwal et al., 2021): the interquartile
// mean and a bootstrap confidence interval. Works in Node and the browser (GymStats).
//
//   const S = require('../rl/stats.js');
//   S.summary([12, 15, 9, 22, 18])  // {n, mean, iqm, lo, hi}
(function (root) {
  function iqm(values) {
    const v = [...values].sort((a, b) => a - b), n = v.length;
    if (!n) return NaN;
    const lo = Math.floor(n * .25), hi = Math.ceil(n * .75), mid = v.slice(lo, Math.max(hi, lo + 1));
    return mid.reduce((a, b) => a + b, 0) / mid.length;
  }
  const mean = v => v.reduce((a, b) => a + b, 0) / v.length;
  // a deterministic generator so the same results always give the same interval
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // percentile bootstrap of a statistic (default: the interquartile mean)
  function bootstrap(values, stat = iqm, {samples = 2000, level = .95, seed = 1} = {}) {
    const r = rng(seed), n = values.length, out = new Float64Array(samples);
    for (let s = 0; s < samples; s++) { const draw = new Array(n); for (let i = 0; i < n; i++) draw[i] = values[Math.floor(r() * n)]; out[s] = stat(draw); }
    out.sort();
    const a = (1 - level) / 2;
    return [out[Math.floor(a * samples)], out[Math.min(samples - 1, Math.floor((1 - a) * samples))]];
  }
  function summary(values, opts) {
    if (!values.length) return {n: 0, mean: NaN, iqm: NaN, lo: NaN, hi: NaN};
    const [lo, hi] = bootstrap(values, iqm, opts);
    const r = x => Math.round(x * 10) / 10;
    return {n: values.length, mean: r(mean(values)), iqm: r(iqm(values)), lo: r(lo), hi: r(hi)};
  }
  const api = {iqm, mean, bootstrap, summary};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GymStats = api;
})(this);
