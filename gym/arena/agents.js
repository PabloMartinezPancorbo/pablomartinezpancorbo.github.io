'use strict';
// Rune Arena agents: everything that can choose a side's orders for a round.
//
// Shared pieces
//   ACTIONS (13 per fighter): move m (0..2) on target t (0..2) → index 3m + t; 9 Guard; 10..12 Swap with reserve 0..2.
//   decode / mask       which of the 13 a fighter may use now, and the engine order each means
//   features            what a learned agent sees when choosing for one fighter (D numbers)
//   teamFeatures        the whole battle from one side (G numbers), for values and world models
//   clone               a copy of a battle that search can play forward without touching the real one
//
// Agents (each has plan(battle, side) → [{key, action}], in the order the side wants its turns used)
//   random, tactics      the baselines (tactics is the arena's built-in opponent)
//   uct                  Monte Carlo tree search for simultaneous moves: both sides choose with UCB1 at the
//                        root, independently (decoupled UCT), and each choice is scored by playing on with tactics
//   rm                   the same search, but each side chooses by regret matching, so it settles on a mixed
//                        strategy the way game-theoretic solvers do (SM-MCTS with regret matching, Lanctot et al. 2013)
//   net                  a trained network choosing one fighter at a time (DDQN, PPO or return-conditioned)
//   jepa                 a JEPA-style world model: plans by predicting the next situation's embedding and scoring it
(function (root) {
  const isNode = typeof module === 'object' && module.exports;
  const A = isNode ? require('./arena.js') : root.Arena;
  const N = isNode ? require('../nn.js') : root.NN;
  const M = A.MOVES;

  const NA = 13, GUARD = 9;
  const FDIM = 15;                                                      // numbers per fighter
  const G = 12 * FDIM + 4;                                              // team features
  const D = G + 3 + FDIM + 9 + 3 + 12;                                  // features for one fighter's choice

  // ---- fighters in a fixed layout: side's field slots, then its reserve ----
  const fieldOf = (b, side) => b.sides[side].active.map(i => b.sides[side].fighters[i]).map(f => (f && f.hp > 0 ? f : null));
  const reserveOf = (b, side) => b.bench(side).slice(0, 3);
  function fighterVec(out, o, f) {
    if (!f) return;
    out[o] = 1; out[o + 1] = f.hp / f.max; out[o + 2] = f.max / 200;
    out[o + 3 + A.ELEMENTS.indexOf(f.element)] = 1;
    out[o + 9] = f.atk / 100; out[o + 10] = f.def / 100; out[o + 11] = f.spd / 100; out[o + 12] = f.focus ? 1 : 0;
    out[o + 13] = f.moves.some(m => M[m].kind === 'heal') ? 1 : 0; out[o + 14] = f.moves.some(m => M[m].kind === 'sweep') ? 1 : 0;
  }
  function teamFeatures(b, side, out = new Float32Array(G)) {
    let o = 0;
    for (const s of [side, 1 - side]) {
      const field = fieldOf(b, s), res = reserveOf(b, s);
      for (let k = 0; k < 3; k++) { fighterVec(out, o, field[k]); o += FDIM; }
      for (let k = 0; k < 3; k++) { fighterVec(out, o, res[k]); o += FDIM; }
    }
    out[o + b.format - 1] = 1; out[o + 3] = Math.min(1, b.round / 20);
    return out;
  }

  // ---- the 13 actions of one fighter ----
  function decode(b, f, a) {
    const side = f.side;
    if (a === GUARD) return {type: 'guard'};
    if (a > GUARD) { const r = reserveOf(b, side)[a - 10]; return r ? {type: 'swap', with: r.key} : null; }
    const id = f.moves[Math.floor(a / 3)], t = a % 3;
    if (!id) return null;
    const m = M[id];
    if (m.kind === 'hit' || m.kind === 'drain') { const foe = fieldOf(b, 1 - side)[t]; return foe ? {type: 'move', move: id, target: foe.key} : null; }
    if (m.kind === 'heal') { const fr = fieldOf(b, side)[t]; return fr ? {type: 'move', move: id, target: fr.key} : null; }
    return t === 0 ? {type: 'move', move: id, target: null} : null;      // sweep and focus have no target
  }
  function mask(b, f, chosen = []) {
    const out = new Uint8Array(NA);
    for (let a = 0; a < NA; a++) {
      const act = decode(b, f, a);
      if (!act) continue;
      if (act.type === 'swap' && chosen.some(c => c.action.type === 'swap' && c.action.with === act.with)) continue;   // a teammate already brings that one in
      out[a] = 1;
    }
    return out;
  }
  // the number one fighter's choice is made from: the team, which fighter, what each action is worth now,
  // and what teammates already chose this round
  function features(b, f, chosen = []) {
    const out = new Float32Array(D);
    teamFeatures(b, f.side, out);
    let o = G;
    const field = fieldOf(b, f.side), slot = field.indexOf(f);
    out[o + Math.max(0, slot)] = 1; o += 3;
    fighterVec(out, o, f); o += FDIM;
    const foes = fieldOf(b, 1 - f.side);
    for (let a = 0; a < 9; a++) {
      const act = decode(b, f, a); if (!act) continue;
      const m = M[act.move];
      if (m.kind === 'hit' || m.kind === 'drain') { const t = b.find(act.target); out[o + a] = Math.min(1.5, b.estimate(f, act.move, t) / t.hp); }
      else if (m.kind === 'heal') { const t = b.find(act.target); out[o + a] = Math.min(t.max - t.hp, t.max * 0.35) / t.max; }
      else if (m.kind === 'sweep') { const live = foes.filter(Boolean); out[o + a] = live.reduce((s, t) => s + Math.min(1, b.estimate(f, act.move, t) / t.hp), 0) / Math.max(1, live.length); }
      else out[o + a] = f.focus ? 0 : 0.3;
    }
    o += 9;
    // how much safer each reserve fighter would be against the foes on the field
    const threat = x => { const live = foes.filter(Boolean); return live.reduce((s, e) => s + A.multiplier(e.element, x.element), 0) / Math.max(1, live.length); };
    reserveOf(b, f.side).forEach((r, k) => { out[o + k] = (threat(f) - threat(r)) / 2; }); o += 3;
    chosen.forEach((c, k) => {
      if (k > 2) return;
      const a = c.action;
      if (a.type === 'move' && a.target && b.find(a.target).side !== f.side) out[o + 4 * k + Math.max(0, foes.indexOf(b.find(a.target)))] = 1;
      else out[o + 4 * k + 3] = 1;
    });
    return out;
  }
  const encodeAction = (b, f, act) => { for (let a = 0; a < NA; a++) { const d = decode(b, f, a); if (d && JSON.stringify(d) === JSON.stringify(act)) return a; } return GUARD; };

  // ---- a copy for search ----
  function clone(b, random = b.random) {
    const c = Object.create(A.Battle.prototype);
    c.format = b.format; c.random = random; c.round = b.round; c.winner = b.winner; c.log = [];
    c.sides = b.sides.map(s => ({fighters: s.fighters.map(f => ({...f})), active: s.active.slice()}));
    return c;
  }
  // fighters act fastest first, so each keeps its own speed slot
  const bySpeed = (b, side) => b.activeFighters(side).slice().sort((x, y) => y.spd - x.spd);

  // ---- baselines ----
  const random = {name: 'Random', plan: (b, side) => A.plan(b, side, 0)};
  const tactics = {name: 'Tactics', plan: (b, side) => A.plan(b, side, 1)};

  // ---- search ----
  // candidate joint orders for a side: each fighter's best few options by the tactics score, combined
  function candidates(b, side, perFighter) {
    const lists = bySpeed(b, side).map(f => {
      const opts = b.options(f).map(o => ({o, s: score(b, f, o)})).sort((x, y) => y.s - x.s).slice(0, perFighter);
      return opts.map(x => ({key: f.key, action: x.o}));
    });
    let joints = [[]];
    for (const l of lists) { const next = []; for (const j of joints) for (const x of l) { if (x.action.type === 'swap' && j.some(y => y.action.type === 'swap' && y.action.with === x.action.with)) continue; next.push([...j, x]); } joints = next; }
    return joints.length ? joints : [[]];
  }
  // the tactics score of one option (the same judgement the built-in opponent uses, without its dice)
  function score(b, f, o) {
    if (o.type === 'guard') return f.hp < f.max * 0.25 ? 14 : 2;
    if (o.type === 'swap') { const into = b.find(o.with), foes = b.activeFighters(1 - f.side), th = x => foes.reduce((m, e) => Math.max(m, A.multiplier(e.element, x.element)), 0.5); return th(f) >= 2 && th(into) <= 1 ? 28 : 0; }
    const m = M[o.move];
    if (m.kind === 'hit' || m.kind === 'drain') { const t = b.find(o.target), d = b.estimate(f, o.move, t); return Math.min(d, t.hp) + (d >= t.hp ? 40 : 0); }
    if (m.kind === 'sweep') return b.activeFighters(1 - f.side).reduce((s, t) => { const d = b.estimate(f, o.move, t); return s + Math.min(d, t.hp) + (d >= t.hp ? 30 : 0); }, 0);
    if (m.kind === 'heal') { const t = b.find(o.target), miss = t.max - t.hp; return miss > t.max * 0.45 ? Math.min(miss, t.max * 0.35) * 1.3 : 0; }
    return f.focus ? 0 : 18;
  }
  // play on with tactics for both sides; value for `side` in [-1, 1], with health as a tie-breaker if it runs long
  function rollout(b, side, maxRounds = 30) {
    let r = 0;
    while (b.winner == null && r++ < maxRounds) b.playRound([A.plan(b, 0, 1), A.plan(b, 1, 1)]);
    if (b.winner === side) return 1;
    if (b.winner === 1 - side) return -1;
    if (b.winner === -1) return 0;
    const hp = s => b.sides[s].fighters.reduce((t, f) => t + Math.max(0, f.hp) / f.max, 0);
    return Math.tanh(hp(side) - hp(1 - side));
  }
  function makeSearch(kind, {iterations = 240, perFighter = 4, random = Math.random} = {}) {
    return {
      name: kind === 'uct' ? 'MCTS (decoupled UCT)' : 'MCTS (regret matching)',
      plan(b, side) {
        const mine = candidates(b, side, perFighter), theirs = candidates(b, 1 - side, perFighter);
        const stats = [mine, theirs].map(c => ({n: new Float64Array(c.length), w: new Float64Array(c.length), regret: new Float64Array(c.length), avg: new Float64Array(c.length)}));
        const pickUct = (st, t) => { let best = 0, bv = -Infinity; for (let i = 0; i < st.n.length; i++) { const v = st.n[i] ? st.w[i] / st.n[i] + 1.4 * Math.sqrt(Math.log(t + 1) / st.n[i]) : 1e9 + random(); if (v > bv) { bv = v; best = i; } } return best; };
        const rmStrategy = st => { const pos = Array.from(st.regret, r => Math.max(0, r)), sum = pos.reduce((a, c) => a + c, 0); return sum > 0 ? pos.map(p => p / sum) : pos.map(() => 1 / pos.length); };
        const sample = p => { let u = random(), i = 0; while (i < p.length - 1 && (u -= p[i]) > 0) i++; return i; };
        for (let t = 0; t < iterations; t++) {
          let pick, probs;
          if (kind === 'uct') pick = stats.map(st => pickUct(st, t));
          else {
            // regret matching with exploration: mix 10% uniform so every option keeps being sampled
            probs = stats.map(st => rmStrategy(st).map(p => 0.9 * p + 0.1 / st.n.length));
            pick = probs.map(sample);
          }
          const c = clone(b, random), orders = [];
          orders[side] = mine[pick[0]].map(x => ({...x})); orders[1 - side] = theirs[pick[1]].map(x => ({...x}));
          c.playRound(orders);
          const v = rollout(c, side);
          [v, -v].forEach((val, k) => {
            const st = stats[k], i = pick[k];
            st.n[i]++; st.w[i] += val;
            if (kind === 'rm') {
              // importance-weighted regrets: only the sampled option's value is seen, scaled by 1 / its probability
              const p = probs[k], est = val / p[i];
              for (let a = 0; a < p.length; a++) st.regret[a] = Math.max(0, st.regret[a] + (a === i ? est : 0) - val);   // RM+: regrets never go below zero
              rmStrategy(st).forEach((q, a) => { st.avg[a] += q; });
            }
          });
        }
        const st = stats[0];
        let best = 0;
        if (kind === 'uct') { for (let i = 1; i < st.n.length; i++) if (st.n[i] > st.n[best]) best = i; }
        else {
          // play the average strategy, ignoring options it gives under a fifth of its favourite's weight (purification)
          const top = Math.max(...st.avg), kept = Array.from(st.avg, v => (v >= top / 5 ? v : 0)), tot = kept.reduce((a, c) => a + c, 0);
          best = sample(kept.map(v => v / tot));
        }
        return mine[best].map(x => ({key: x.key, action: x.action}));
      },
    };
  }

  // ---- a trained network choosing for one fighter at a time ----
  const argmaxMasked = (q, mk) => { let best = -1; for (let a = 0; a < q.length; a++) if (mk[a] && (best < 0 || q[a] > q[best])) best = a; return best < 0 ? GUARD : best; };
  function netAgent(name, net, {extra = null} = {}) {
    return {
      name, net,
      plan(b, side) {
        const chosen = [];
        for (const f of bySpeed(b, side)) {
          let x = features(b, f, chosen);
          if (extra) x = extra(x);
          const a = argmaxMasked(net.forward(x), mask(b, f, chosen));
          chosen.push({key: f.key, action: decode(b, f, a)});
        }
        return chosen;
      },
    };
  }

  // ---- JEPA-style world model ----
  // encoder E: team features → embedding z; predictor P: (z, our orders, their orders) → the next embedding;
  // value V: z → how the battle will end for us. It plans in the embedding space: for each candidate set of
  // orders, predict where the round leads against a few likely replies and pick the best expected V.
  const ADIM = 2 * 3 * NA;
  function actionCode(b, side, orders, out, offset) {
    const field = fieldOf(b, side);
    for (const o of orders) { const f = b.find(o.key), k = field.indexOf(f); if (k >= 0) out[offset + k * NA + encodeAction(b, f, o.action)] = 1; }
  }
  function jepaInput(z, b, side, mine, theirs) {
    const x = new Float32Array(z.length + ADIM); x.set(z);
    actionCode(b, side, mine, x, z.length); actionCode(b, 1 - side, theirs, x, z.length + 3 * NA);
    return x;
  }
  function jepaAgent(model, {perFighter = 4, replies = 4, random = Math.random} = {}) {
    return {
      name: 'JEPA world model',
      plan(b, side) {
        const z = model.E.forward(teamFeatures(b, side));
        const mine = candidates(b, side, perFighter);
        // likely replies: the tactics plan plus a few of the opponent's strongest candidates
        const theirsAll = candidates(b, 1 - side, 3), theirs = [A.plan(b, 1 - side, 1)];
        for (let k = 0; k < replies - 1 && k < theirsAll.length; k++) theirs.push(theirsAll[Math.floor(random() * theirsAll.length)]);
        let best = 0, bv = -Infinity;
        mine.forEach((m, i) => {
          let v = 0;
          for (const t of theirs) v += model.V.forward(model.P.forward(jepaInput(z, b, side, m, t)))[0];
          if (v > bv) { bv = v; best = i; }
        });
        return mine[best];
      },
    };
  }

  // ---- LLM agents: prompt and answer parsing (the call itself happens in the page or a script) ----
  function describe(b, side, plans = 1) {
    const lines = [], name = f => `${f.name} (${A.ELEMENT_NAMES[f.element]}, Lv ${f.level}, HP ${Math.max(0, f.hp)}/${f.max}, Spd ${f.spd}${f.focus ? ', focused' : ''})`;
    lines.push(`Rune Arena, ${b.format} on ${b.format}, round ${b.round + 1}. Elements: ${A.ELEMENTS.map(e => `${A.ELEMENT_NAMES[e]} beats ${A.BEATS[e].map(x => A.ELEMENT_NAMES[x]).join(' and ')}`).join('; ')}. Strong hits do double damage, weak hits half; a fighter's own element hits 20% harder. Guard halves damage this round; Focus makes the next hit 60% stronger; a swapped-in fighter cannot act this round.`);
    lines.push('Your field: ' + b.activeFighters(side).map(name).join('; '));
    lines.push('Your reserve: ' + (b.bench(side).map(name).join('; ') || 'none'));
    lines.push('Opponent field: ' + b.activeFighters(1 - side).map(name).join('; '));
    lines.push('Opponent reserve: ' + (b.bench(1 - side).map(name).join('; ') || 'none'));
    const menus = bySpeed(b, side).map(f => {
      const opts = [];
      for (let a = 0; a < NA; a++) {
        const act = decode(b, f, a); if (!act) continue;
        let text;
        if (act.type === 'guard') text = 'Guard';
        else if (act.type === 'swap') text = `Swap for ${b.find(act.with).name}`;
        else { const m = M[act.move], t = act.target && b.find(act.target); text = `${m.name}${m.element ? ' [' + A.ELEMENT_NAMES[m.element] + ']' : ''}${t ? ' on ' + (t.side === side ? 'ally ' : '') + t.name + (m.kind !== 'heal' ? ` (about ${Math.round(b.estimate(f, act.move, t))} damage)` : '') : m.kind === 'sweep' ? ' on all foes' : ''}`; }
        opts.push({a, text});
      }
      return {f, opts};
    });
    lines.push('Choose one option per fighter. Options:');
    for (const {f, opts} of menus) lines.push(`${f.name}: ` + opts.map(o => `${o.a}=${o.text}`).join(', '));
    const eg = '{"orders":[{"fighter":"' + (menus[0]?.f.name || 'Name') + '","option":0}]}';
    if (plans > 1) lines.push(`Give your ${plans} best different plans, best first, as JSON only: {"plans":[${eg}, ...]}. In each plan list fighters in the order they should use your turns (first gets your fastest turn).`);
    else lines.push('Answer with JSON only, like ' + eg + '. List fighters in the order they should use your turns (first gets your fastest turn).');
    return {prompt: lines.join('\n'), menus};
  }
  function parseAnswer(b, side, text) {
    let data = null;
    try { data = JSON.parse((text.match(/\{[\s\S]*\}/) || ['{}'])[0]); } catch {}
    return parseOrders(b, side, data && data.orders);
  }
  function parsePlans(b, side, text) {
    let data = null;
    try { data = JSON.parse((text.match(/\{[\s\S]*\}/) || ['{}'])[0]); } catch {}
    const plans = ((data && data.plans) || []).map(p => parseOrders(b, side, p.orders || p));
    return plans.length ? plans : [parseOrders(b, side, data && data.orders)];
  }
  function parseOrders(b, side, list) {
    const menus = bySpeed(b, side), out = [];
    for (const o of list || []) {
      const f = menus.find(x => x.name.toLowerCase() === String(o.fighter).toLowerCase() && !out.some(y => y.key === x.key));
      if (!f) continue;
      const act = decode(b, f, +o.option);
      if (act && !(act.type === 'swap' && out.some(y => y.action.type === 'swap' && y.action.with === act.with))) out.push({key: f.key, action: act});
    }
    // anything missing or invalid: Guard, and say so
    const fixed = menus.filter(f => !out.some(y => y.key === f.key));
    for (const f of fixed) out.push({key: f.key, action: {type: 'guard'}});
    return {orders: out, repaired: fixed.length};
  }

  // ask(prompt) → Promise<text> is supplied by whoever runs the agent (the page with the user's key, or a script).
  // 'llm' plays the model's answer; 'llm-search' asks for three plans and lets the search pick among them
  // (the model proposes, search checks: the idea behind PokéChamp, Karten et al. 2025).
  function llmAgent(ask, {mode = 'llm', iterations = 240, random = Math.random} = {}) {
    const stats = {calls: 0, repaired: 0};
    return {
      name: mode === 'llm' ? 'LLM' : 'LLM + search', async: true, stats,
      async plan(b, side) {
        const {prompt} = describe(b, side, mode === 'llm' ? 1 : 3);
        let text = '';
        try { text = await ask(prompt); } catch (e) { text = ''; stats.error = String(e.message || e); }
        stats.calls++;
        if (mode === 'llm') { const r = parseAnswer(b, side, text); stats.repaired += r.repaired; return r.orders; }
        const plans = parsePlans(b, side, text); stats.repaired += plans.reduce((t, p) => t + p.repaired, 0);
        return searchAmong(b, side, plans.map(p => p.orders), iterations, random);
      },
    };
  }
  // decoupled UCT where our side may only choose among the given plans
  function searchAmong(b, side, plans, iterations, random) {
    if (plans.length === 1) return plans[0];
    const theirs = candidates(b, 1 - side, 4), n = [new Float64Array(plans.length), new Float64Array(theirs.length)], w = [new Float64Array(plans.length), new Float64Array(theirs.length)];
    const pick = (k, t) => { let best = 0, bv = -Infinity; for (let i = 0; i < n[k].length; i++) { const v = n[k][i] ? w[k][i] / n[k][i] + 1.4 * Math.sqrt(Math.log(t + 1) / n[k][i]) : 1e9 + random(); if (v > bv) { bv = v; best = i; } } return best; };
    for (let t = 0; t < iterations; t++) {
      const i = pick(0, t), j = pick(1, t), c = clone(b, random), orders = [];
      orders[side] = plans[i].map(x => ({...x})); orders[1 - side] = theirs[j].map(x => ({...x}));
      c.playRound(orders);
      const v = rollout(c, side);
      n[0][i]++; w[0][i] += v; n[1][j]++; w[1][j] -= v;
    }
    let best = 0; for (let i = 1; i < plans.length; i++) if (n[0][i] > n[0][best]) best = i;
    return plans[best];
  }

  // ---- loading saved agents ----
  function load(kind, data, opts = {}) {
    if (kind === 'jepa') return jepaAgent({E: N.MLP.fromJSON(data.E), P: N.MLP.fromJSON(data.P), V: N.MLP.fromJSON(data.V)}, opts);
    if (kind === 'dt') {
      const target = data.target ?? 1;
      return netAgent('Return-conditioned (decision-transformer style)', N.MLP.fromJSON(data.net), {extra: x => { const y = new Float32Array(x.length + 1); y.set(x); y[x.length] = target; return y; }});
    }
    return netAgent(data.label || kind, N.MLP.fromJSON(data.net || data.policy || data));
  }

  const api = {NA, GUARD, D, G, ADIM, decode, mask, features, teamFeatures, encodeAction, clone, bySpeed, candidates, rollout,
    random, tactics, makeSearch, netAgent, argmaxMasked, jepaAgent, jepaInput, actionCode, describe, parseAnswer, parsePlans, llmAgent, searchAmong, load};
  if (isNode) module.exports = api; else root.ArenaAgents = api;
})(typeof self !== 'undefined' ? self : this);
