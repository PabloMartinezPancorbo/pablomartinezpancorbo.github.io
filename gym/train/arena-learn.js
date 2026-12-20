'use strict';
// Train Rune Arena agents offline. Each fighter's choice is one decision: a side's round is a short chain
// of decisions (fastest fighter first), and the round's reward arrives after the last of them.
//   node train/arena-learn.js ddqn 20000     masked Double DQN against a mix of tactics, random and itself
//   node train/arena-learn.js ppo 20000      masked PPO, same opponents
//   node train/arena-learn.js data 20000     log battles for the offline learners below
//   node train/arena-learn.js jepa           JEPA-style world model from the log
//   node train/arena-learn.js dt             return-conditioned policy (decision-transformer style) from the log
// Training draws use seeds below 20000; evaluation uses 20000 and up.
const A = require('../arena/arena.js'), AG = require('../arena/agents.js'), N = require('../nn.js'), G = require('../core.js');
const E = require('./arena-eval.js');
const fs = require('fs'), path = require('path');
const out = name => path.join(__dirname, '..', 'arena', name);
const random = G.seeded(11);

// a training battle: random format, random teams, levels 1–5 (each side within one level of the other)
function newBattle(seed) {
  const r = G.seeded(seed), format = 1 + Math.floor(r() * 3), pool = A.ROSTER.map(f => f.id);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const n = 2 * format, lv = 1 + Math.floor(r() * 5), lv2 = Math.max(1, Math.min(5, lv + Math.floor(r() * 3) - 1));
  return new A.Battle({format, teams: [pool.slice(0, n).map(id => ({id, level: lv})), pool.slice(n, 2 * n).map(id => ({id, level: lv2}))], random: G.seeded(seed + 0.5)});
}
// reward for side 0 after a round: the change in the health balance (small), and ±1 at the end
const hpSum = (b, s) => b.sides[s].fighters.reduce((t, f) => t + Math.max(0, f.hp) / f.max, 0);
function roundReward(b, before) {
  const now = hpSum(b, 0) - hpSum(b, 1);
  let r = 0.1 * (now - before) / b.format;
  if (b.winner === 0) r += 1; else if (b.winner === 1) r -= 1;
  return r;
}
function pickOpponent(self) { const u = random(); return u < 0.6 ? AG.tactics : u < 0.75 ? AG.random : self; }
function evalVsTactics(agent, draws = 40) { return E.match(agent, AG.tactics, draws); }
const argmaxMasked = AG.argmaxMasked;

// ---------------------------------------------------------------------------------------------------
// Double DQN with masks
function trainDDQN(battles) {
  const net = new N.MLP([AG.D, 128, 64, AG.NA], random), target = new N.MLP([AG.D, 128, 64, AG.NA], random);
  target.copyFrom(net);
  const cap = 60000, mem = [];
  let pos = 0, steps = 0;
  const eps = () => Math.max(0.05, 1 - steps / 150000);
  const self = AG.netAgent('DDQN', net);
  const learn = () => {
    const batch = [];
    for (let k = 0; k < 64; k++) {
      const t = mem[Math.floor(random() * mem.length)];
      let y = t.r;
      if (!t.done) { const a2 = argmaxMasked(net.forward(t.x2), t.m2); y += 0.97 * target.forward(t.x2)[a2]; }
      const q = net.forward(t.x), g = new Float32Array(AG.NA);
      g[t.a] = Math.max(-1, Math.min(1, q[t.a] - y));
      batch.push({x: t.x, grad: g});
    }
    net.train(batch, 5e-4);
  };
  const remember = t => { if (mem.length < cap) mem.push(t); else mem[pos] = t; pos = (pos + 1) % cap; steps++; if (mem.length > 2000 && steps % 4 === 0) learn(); if (steps % 2000 === 0) target.copyFrom(net); };
  let pending = null, log = [];
  for (let ep = 0; ep < battles; ep++) {
    const b = newBattle(ep), opp = pickOpponent(self);
    while (b.winner == null && b.round < 60) {
      const chosen = [], decisions = [];
      for (const f of AG.bySpeed(b, 0)) {
        const x = AG.features(b, f, chosen), m = AG.mask(b, f, chosen);
        if (pending) { remember({...pending, x2: x, m2: m, done: false}); }
        let a;
        if (random() < eps()) { const legal = [...m.keys()].filter(i => m[i]); a = legal[Math.floor(random() * legal.length)]; }
        else a = argmaxMasked(net.forward(x), m);
        chosen.push({key: f.key, action: AG.decode(b, f, a)});
        pending = {x, a, r: 0}; decisions.push(pending);
      }
      const before = hpSum(b, 0) - hpSum(b, 1);
      b.playRound([chosen, opp.plan(b, 1)]);
      if (pending) pending.r = roundReward(b, before);
      if (b.winner != null || b.round >= 60) { if (pending) remember({...pending, x2: pending.x, m2: new Uint8Array(AG.NA), done: true}); pending = null; }
    }
    if ((ep + 1) % 2500 === 0) { const w = evalVsTactics(self, 30); log.push({battles: ep + 1, win: w}); console.log(`ddqn ${ep + 1}: ${(100 * w).toFixed(1)}% vs tactics (eps ${eps().toFixed(2)})`); }
  }
  return {net, log};
}

// ---------------------------------------------------------------------------------------------------
// PPO with masks (the policy only ever puts probability on legal actions)
function maskedSoftmax(z, m) {
  let mx = -Infinity; for (let i = 0; i < z.length; i++) if (m[i] && z[i] > mx) mx = z[i];
  const p = new Float32Array(z.length); let s = 0;
  for (let i = 0; i < z.length; i++) if (m[i]) { p[i] = Math.exp(z[i] - mx); s += p[i]; }
  for (let i = 0; i < z.length; i++) p[i] /= s;
  return p;
}
function trainPPO(battles, init = null, lr = 3e-4) {
  const pol = init || new N.MLP([AG.D, 128, 64, AG.NA], random), val = new N.MLP([AG.D, 128, 64, 1], random);
  if (!init) pol.W[pol.W.length - 1].forEach((_, i, w) => { w[i] *= 0.01; });
  const self = AG.netAgent('PPO', pol);
  let buf = [], log = [];
  const update = () => {
    let gae = 0;
    for (let t = buf.length - 1; t >= 0; t--) {
      const s = buf[t], nextV = s.done ? 0 : t + 1 < buf.length ? buf[t + 1].v : s.v;
      const delta = s.r + 0.97 * nextV - s.v;
      gae = delta + 0.97 * 0.95 * (s.done ? 0 : gae);
      s.adv = gae; s.G = gae + s.v;
    }
    let mu = 0; for (const s of buf) mu += s.adv; mu /= buf.length;
    let sd = 0; for (const s of buf) sd += (s.adv - mu) ** 2; sd = Math.sqrt(sd / buf.length) + 1e-8;
    for (const s of buf) s.adv = (s.adv - mu) / sd;
    const idx = buf.map((_, i) => i);
    for (let e = 0; e < 4; e++) {
      for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
      for (let k = 0; k < idx.length; k += 128) {
        const part = idx.slice(k, k + 128).map(i => buf[i]);
        pol.train(part.map(s => {
          const p = maskedSoftmax(pol.forward(s.x), s.m), ratio = p[s.a] / Math.max(1e-8, s.p);
          const clipped = (s.adv > 0 && ratio > 1.2) || (s.adv < 0 && ratio < 0.8), w = clipped ? 0 : s.adv * ratio;
          let h = 0; for (const q of p) if (q > 0) h -= q * Math.log(q);
          const g = new Float32Array(AG.NA);
          for (let i = 0; i < AG.NA; i++) if (s.m[i]) { g[i] = -w * ((i === s.a ? 1 : 0) - p[i]); if (p[i] > 0) g[i] += 0.01 * p[i] * (Math.log(p[i]) + h); }
          return {x: s.x, grad: g};
        }), lr);
        val.train(part.map(s => ({x: s.x, grad: new Float32Array([Math.max(-5, Math.min(5, val.forward(s.x)[0] - s.G))])})), 1e-3);
      }
    }
    buf = [];
  };
  for (let ep = 0; ep < battles; ep++) {
    const b = newBattle(ep + 100000), opp = pickOpponent(self);
    let last = null;
    while (b.winner == null && b.round < 60) {
      const chosen = [];
      for (const f of AG.bySpeed(b, 0)) {
        const x = AG.features(b, f, chosen), m = AG.mask(b, f, chosen), p = maskedSoftmax(pol.forward(x), m);
        let u = random(), a = 0; while (a < AG.NA - 1 && (!m[a] || (u -= p[a]) > 0)) a++;
        if (!m[a]) a = AG.argmaxMasked(p, m);
        chosen.push({key: f.key, action: AG.decode(b, f, a)});
        last = {x, m, a, p: p[a], r: 0, done: false, v: val.forward(x)[0]}; buf.push(last);
      }
      const before = hpSum(b, 0) - hpSum(b, 1);
      b.playRound([chosen, opp.plan(b, 1)]);
      if (last) { last.r = roundReward(b, before); if (b.winner != null || b.round >= 60) last.done = true; }
    }
    if (buf.length >= 4096) update();
    if ((ep + 1) % 2500 === 0) { const w = evalVsTactics(self, 30); log.push({battles: ep + 1, win: w}); console.log(`ppo ${ep + 1}: ${(100 * w).toFixed(1)}% vs tactics`); }
  }
  return {pol, val, log};
}

// Behaviour cloning: copy the tactics policy's choices, fighter by fighter (the warm start for 'bcppo')
function cloneTactics(battles, epochs = 3) {
  const data = [];
  for (let ep = 0; ep < battles; ep++) {
    const b = newBattle(ep + 300000), opp = pickOpponent(AG.tactics);
    while (b.winner == null && b.round < 60) {
      const plan = A.plan(b, 0, 1), chosen = [];
      for (const f of AG.bySpeed(b, 0)) { const o = plan.find(q => q.key === f.key); if (!o) continue; data.push({x: AG.features(b, f, chosen), m: AG.mask(b, f, chosen), a: AG.encodeAction(b, f, o.action)}); chosen.push(o); }
      b.playRound([plan, opp.plan(b, 1)]);
    }
  }
  const net = new N.MLP([AG.D, 128, 64, AG.NA], random);
  for (let e = 0; e < epochs; e++) {
    for (let i = data.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [data[i], data[j]] = [data[j], data[i]]; }
    for (let k = 0; k + 128 <= data.length; k += 128) net.train(data.slice(k, k + 128).map(d => { const p = maskedSoftmax(net.forward(d.x), d.m), g = new Float32Array(AG.NA); for (let i = 0; i < AG.NA; i++) if (d.m[i]) g[i] = p[i] - (i === d.a ? 1 : 0); return {x: d.x, grad: g}; }), 1e-3);
    console.log(`cloning epoch ${e + 1}: ${(100 * evalVsTactics(AG.netAgent('BC', net), 30)).toFixed(1)}% vs tactics (${data.length} decisions)`);
  }
  return net;
}

// ---------------------------------------------------------------------------------------------------
// Logged battles for the offline learners: a mix of players on both sides, recorded from both points of view
function noisyTactics(eps) { return {plan: (b, side) => A.plan(b, side, random() < eps ? 0 : 1)}; }
function collect(battles) {
  const rounds = [], decisions = [];
  const players = [noisyTactics(0.1), noisyTactics(0.4), AG.random, AG.tactics];
  for (let ep = 0; ep < battles; ep++) {
    const b = newBattle(ep + 200000), pl = [players[Math.floor(random() * 4)], players[Math.floor(random() * 4)]];
    const traj = [];
    while (b.winner == null && b.round < 60) {
      const orders = [pl[0].plan(b, 0), pl[1].plan(b, 1)];
      const s = [AG.teamFeatures(b, 0), AG.teamFeatures(b, 1)];
      const codes = [0, 1].map(side => { const x = new Float32Array(AG.ADIM); AG.actionCode(b, side, orders[side], x, 0); AG.actionCode(b, 1 - side, orders[1 - side], x, 3 * AG.NA); return x; });
      // per-fighter decisions in speed order, as the network agents make them
      const dec = [0, 1].map(side => { const chosen = [], list = []; for (const f of AG.bySpeed(b, side)) { const o = orders[side].find(q => q.key === f.key); if (!o) continue; list.push({x: AG.features(b, f, chosen), m: AG.mask(b, f, chosen), a: AG.encodeAction(b, f, o.action)}); chosen.push(o); } return list; });
      b.playRound(orders);
      traj.push({s, codes, s2: [AG.teamFeatures(b, 0), AG.teamFeatures(b, 1)], dec, done: b.winner != null});
    }
    const outcome = b.winner === 0 ? 1 : b.winner === 1 ? -1 : 0;
    traj.forEach((t, k) => {
      const togo = Math.pow(0.9, traj.length - 1 - k);
      for (const side of [0, 1]) {
        const ret = (side === 0 ? outcome : -outcome) * togo;
        rounds.push({s: t.s[side], a: t.codes[side], s2: t.s2[side], done: t.done, ret});
        for (const d of t.dec[side]) decisions.push({...d, ret});
      }
    });
  }
  return {rounds, decisions};
}

// JEPA-style world model. Online encoder E, target encoder Ē (a slow average of E, never trained directly),
// predictor P (z, orders → next z), value V (z → return). Loss: ‖P(E(s), a) − Ē(s')‖² + (V(E(s)) − return)².
// The target encoder and the value anchor keep the embedding from collapsing to a constant.
function trainJEPA(rounds, epochs = 6) {
  const Z = 32;
  const Enc = new N.MLP([AG.G, 128, Z], random), Tgt = new N.MLP([AG.G, 128, Z], random), P = new N.MLP([Z + AG.ADIM, 128, Z], random), V = new N.MLP([Z, 64, 1], random);
  Tgt.copyFrom(Enc);
  const ema = () => { for (let l = 0; l < Enc.W.length; l++) { const a = Enc.W[l], t = Tgt.W[l]; for (let i = 0; i < a.length; i++) t[i] = 0.99 * t[i] + 0.01 * a[i]; const ab = Enc.b[l], tb = Tgt.b[l]; for (let i = 0; i < ab.length; i++) tb[i] = 0.99 * tb[i] + 0.01 * ab[i]; } };
  const split = Math.floor(rounds.length * 0.9), train = rounds.slice(0, split), test = rounds.slice(split);
  const evalLoss = () => {
    let pl = 0, vl = 0, base = 0;
    const mean = new Float32Array(Z), n = Math.min(3000, test.length);
    for (let i = 0; i < n; i++) { const t = test[i], z2 = Tgt.forward(t.s2); for (let k = 0; k < Z; k++) mean[k] += z2[k] / n; }
    for (let i = 0; i < n; i++) {
      const t = test[i], z = Enc.forward(t.s), z2 = Tgt.forward(t.s2), x = new Float32Array(Z + AG.ADIM); x.set(z); x.set(t.a, Z);
      const p = P.forward(x); for (let k = 0; k < Z; k++) { pl += (p[k] - z2[k]) ** 2 / n; base += (mean[k] - z2[k]) ** 2 / n; }
      vl += (V.forward(z)[0] - t.ret) ** 2 / n;
    }
    return {pred: pl, predBaseline: base, value: vl};
  };
  const log = [];
  for (let e = 0; e < epochs; e++) {
    for (let i = train.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [train[i], train[j]] = [train[j], train[i]]; }
    for (let k = 0; k + 64 <= train.length; k += 64) {
      const part = train.slice(k, k + 64), encBatch = [], pBatch = [], vBatch = [];
      for (const t of part) {
        const z = Enc.forward(t.s), z2 = Tgt.forward(t.s2), x = new Float32Array(Z + AG.ADIM); x.set(z); x.set(t.a, Z);
        const p = P.forward(x), gp = new Float32Array(Z);
        for (let q = 0; q < Z; q++) gp[q] = 2 * (p[q] - z2[q]) / Z;
        const sp = {x, grad: gp, wantDx: true}; pBatch.push(sp);
        const sv = {x: z, grad: new Float32Array([Math.max(-2, Math.min(2, V.forward(z)[0] - t.ret))]), wantDx: true}; vBatch.push(sv);
        encBatch.push({x: t.s, sp, sv});
      }
      P.train(pBatch, 5e-4); V.train(vBatch, 5e-4);
      Enc.train(encBatch.map(e2 => { const g = new Float32Array(Z); for (let q = 0; q < Z; q++) g[q] = e2.sp.dx[q] + e2.sv.dx[q]; return {x: e2.x, grad: g}; }), 5e-4);
      ema();
    }
    const l = evalLoss(); log.push({epoch: e + 1, ...l});
    console.log(`jepa epoch ${e + 1}: prediction error ${l.pred.toFixed(4)} (predicting the average: ${l.predBaseline.toFixed(4)}), value error ${l.value.toFixed(3)}`);
  }
  return {E: Enc, P, V, log};
}

// Return-conditioned policy: learns which action was taken given the situation and the return that followed;
// asked for a win (return 1), it imitates what winning players did. (A decision transformer does this with
// attention over the whole history; here one step of context and a small network.)
function trainDT(decisions, epochs = 4) {
  const net = new N.MLP([AG.D + 1, 128, 64, AG.NA], random), log = [];
  for (let e = 0; e < epochs; e++) {
    for (let i = decisions.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [decisions[i], decisions[j]] = [decisions[j], decisions[i]]; }
    let loss = 0;
    for (let k = 0; k + 128 <= decisions.length; k += 128) {
      net.train(decisions.slice(k, k + 128).map(d => {
        const x = new Float32Array(AG.D + 1); x.set(d.x); x[AG.D] = d.ret;
        const p = maskedSoftmax(net.forward(x), d.m), g = new Float32Array(AG.NA);
        for (let i = 0; i < AG.NA; i++) if (d.m[i]) g[i] = p[i] - (i === d.a ? 1 : 0);
        loss -= Math.log(Math.max(1e-8, p[d.a]));
        return {x, grad: g};
      }), 5e-4);
    }
    const agent = AG.load('dt', {net: net.toJSON(), target: 1});
    const w = evalVsTactics(agent, 30); log.push({epoch: e + 1, loss: loss / decisions.length, win: w});
    console.log(`dt epoch ${e + 1}: loss ${(loss / decisions.length).toFixed(3)}, ${(100 * w).toFixed(1)}% vs tactics`);
  }
  return {net, log};
}

// ---------------------------------------------------------------------------------------------------
const cmd = process.argv[2], n = +(process.argv[3] || 20000), t0 = Date.now();
if (cmd === 'ddqn') { const r = trainDDQN(n); fs.writeFileSync(out('ddqn.json'), JSON.stringify({label: 'DDQN', net: r.net.toJSON(), log: r.log})); }
if (cmd === 'ppo') { const r = trainPPO(n); fs.writeFileSync(out('ppo.json'), JSON.stringify({label: 'PPO', net: r.pol.toJSON(), log: r.log})); }
if (cmd === 'bcppo') {
  const bc = cloneTactics(6000);
  fs.writeFileSync(out('bc.json'), JSON.stringify({label: 'Behaviour cloning', net: bc.toJSON()}));
  const r = trainPPO(n, bc, 1e-4);
  fs.writeFileSync(out('bcppo.json'), JSON.stringify({label: 'PPO from cloned tactics', net: r.pol.toJSON(), log: r.log}));
}
if (cmd === 'data') {
  const d = collect(n);
  const v8 = Buffer.from(require('v8').serialize(d)); fs.writeFileSync('/tmp/arena-log.bin', v8);
  console.log(`logged ${d.rounds.length} round views and ${d.decisions.length} decisions`);
}
if (cmd === 'jepa' || cmd === 'dt') {
  const d = require('v8').deserialize(fs.readFileSync('/tmp/arena-log.bin'));
  if (cmd === 'jepa') { const r = trainJEPA(d.rounds, n > 100 ? 6 : n); fs.writeFileSync(out('jepa.json'), JSON.stringify({E: r.E.toJSON(), P: r.P.toJSON(), V: r.V.toJSON(), log: r.log})); }
  else { const r = trainDT(d.decisions, n > 100 ? 4 : n); fs.writeFileSync(out('dt.json'), JSON.stringify({net: r.net.toJSON(), target: 1, log: r.log})); }
}
console.log(`done in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
