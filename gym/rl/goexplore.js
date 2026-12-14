'use strict';
// Go-Explore (Ecoffet et al., 2021): "first return, then explore". Keeps an archive of
// distinct situations ("cells") reached so far, each with a saved game state and the moves
// that led there. Repeatedly pick a promising cell, restore it exactly, explore a little
// with random (mostly repeated) moves, and add any new or better cells. Stops when the
// level is cleared and returns the winning move list, which replays exactly from the start.
//
// Game-agnostic. The environment needs: snapshot(), restore(s), step(action) -> {done, result}.
//   const r = GymGoExplore.solve(env, {actions, cell: env => key, score: env => number,
//                                       budget: 300000});
//   r.solved, r.moves (action names), r.steps (decisions spent), r.cells
(function (root) {
  function solve(env, {actions, cell, score, budget = 300000, explore = 40, sticky = .8, random = Math.random, isWin = o => o.result === 'cleared'}) {
    const archive = new Map();
    const add = (key, moves) => {
      const sc = score(env), old = archive.get(key);
      if (old && (old.score > sc || (old.score === sc && old.moves.length <= moves.length))) return false;
      archive.set(key, {snap: env.snapshot(), moves, score: sc, visits: old ? old.visits : 0, chosen: old ? old.chosen : 0});
      return true;
    };
    add(cell(env), []);
    let steps = 0, best = null;
    while (steps < budget) {
      // choose: favour cells chosen less often and cells that got further
      const cells = [...archive.values()];
      let top = -Infinity; for (const c of cells) if (c.score > top) top = c.score;
      let total = 0;
      const w = cells.map(c => { const v = (1 / Math.sqrt(1 + c.chosen)) * (1 + 3 * Math.max(0, 1 - (top - c.score) / Math.max(1e-9, Math.abs(top) + 1))); total += v; return v; });
      let u = random() * total, pick = cells[cells.length - 1];
      for (let i = 0; i < cells.length; i++) { u -= w[i]; if (u <= 0) { pick = cells[i]; break; } }
      pick.chosen++;
      // return, then explore
      env.restore(pick.snap);
      const moves = pick.moves.slice();
      let a = Math.floor(random() * actions.length);
      for (let k = 0; k < explore; k++) {
        if (random() > sticky) a = Math.floor(random() * actions.length);
        const o = env.step(actions[a]); steps++; moves.push(a);
        if (isWin(o)) { best = moves; return {solved: true, moves: best.map(i => actions[i]), steps, cells: archive.size}; }
        if (o.done) break;
        add(cell(env), moves.slice());
      }
    }
    return {solved: false, moves: null, steps, cells: archive.size, best: Math.max(...[...archive.values()].map(c => c.score))};
  }
  const api = {solve};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GymGoExplore = api;
})(this);
