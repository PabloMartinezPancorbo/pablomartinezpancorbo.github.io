'use strict';
// Rune Arena evaluation: agents play each other on team draws they never trained on (seeds 20000+).
// Each draw is played twice with the sides swapped, at formats 1v1, 2v2 and 3v3 in turn, all fighters level 3.
//   node train/arena-eval.js tactics,random,uct,rm 60        → win-rate table and Elo
const A = require('../arena/arena.js'), AG = require('../arena/agents.js'), G = require('../core.js');
const fs = require('fs'), path = require('path');

function draw(seed) {
  const r = G.seeded(seed), format = 1 + (seed % 3);
  const pool = A.ROSTER.map(f => f.id);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const n = 2 * format;
  return {format, teams: [pool.slice(0, n), pool.slice(n, 2 * n)].map(t => t.map(id => ({id, level: 3})))};
}
// one battle; returns 1 if agent `a` (side 0) wins, 0 if it loses, 0.5 for a draw
function play(a, b, d, seed) {
  const random = G.seeded(seed * 7 + 1);
  const battle = new A.Battle({format: d.format, teams: d.teams, random});
  while (battle.winner == null && battle.round < 60) battle.playRound([a.plan(battle, 0), b.plan(battle, 1)]);
  return battle.winner === 0 ? 1 : battle.winner === 1 ? 0 : 0.5;
}
function match(a, b, draws, start = 20000) {
  let score = 0, games = 0;
  for (let k = 0; k < draws; k++) {
    const d = draw(start + k);
    score += play(a, b, d, start + k); games++;
    const swapped = {format: d.format, teams: [d.teams[1], d.teams[0]]};
    score += play(a, b, swapped, start + k + 0.5); games++;
  }
  return score / games;
}
// Elo from a full table by Bradley–Terry fixed-point iteration, anchored so Tactics = 1000
function elo(names, table) {
  const s = names.map(() => 1);
  for (let it = 0; it < 500; it++) {
    names.forEach((_, i) => {
      let wins = 0, denom = 0;
      names.forEach((__, j) => { if (i === j || table[i][j] == null) return; wins += table[i][j]; denom += 1 / (s[i] + s[j]); });
      s[i] = Math.max(1e-6, wins / Math.max(1e-9, denom));
    });
  }
  const anchor = names.indexOf('tactics') >= 0 ? s[names.indexOf('tactics')] : s[0];
  return s.map(v => Math.round(1000 + 400 * Math.log10(v / anchor)));
}
function loadAgent(name) {
  if (name === 'random') return AG.random;
  if (name === 'tactics') return AG.tactics;
  if (name === 'uct' || name === 'rm') return AG.makeSearch(name, {random: G.seeded(5)});
  const file = path.join(__dirname, '..', 'arena', `${name}.json`);
  return AG.load(name.replace(/-.*/, ''), JSON.parse(fs.readFileSync(file)), {random: G.seeded(5)});
}
module.exports = {draw, play, match, elo, loadAgent};

if (require.main === module) {
  const names = (process.argv[2] || 'tactics,random').split(','), draws = +(process.argv[3] || 30);
  const agents = names.map(loadAgent), table = names.map(() => names.map(() => null));
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
    const t0 = Date.now(), w = match(agents[i], agents[j], draws);
    table[i][j] = w; table[j][i] = 1 - w;
    console.log(`${names[i]} vs ${names[j]}: ${(100 * w).toFixed(1)}%  (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  }
  const e = elo(names, table);
  console.log(JSON.stringify({names, table, elo: e, draws}));
}
