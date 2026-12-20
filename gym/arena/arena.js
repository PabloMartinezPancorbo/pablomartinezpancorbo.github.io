'use strict';

// Rune Arena: a turn-based team battle for the Retro RL Gym.
// Pick a team, put 1, 2 or 3 fighters on the field, and give each one an order every round:
// a move and a target, Guard, or Swap with a fighter in reserve (the newcomer loses its turn).
// Six elements form a wheel: each hits two elements for double damage and two for half.
// Everything here is original: fighters, moves, names and rules.
(function (root) {
  // ---- elements ---------------------------------------------------------------------------
  const ELEMENTS = ['flame', 'frost', 'storm', 'tide', 'stone', 'leaf'];
  // each element is strong against two (×2) and weak against the two that beat it (×0.5)
  const BEATS = {
    flame: ['frost', 'leaf'], frost: ['leaf', 'storm'], storm: ['tide', 'flame'],
    tide: ['flame', 'stone'], stone: ['storm', 'frost'], leaf: ['tide', 'stone'],
  };
  const ELEMENT_NAMES = {flame: 'Flame', frost: 'Frost', storm: 'Storm', tide: 'Tide', stone: 'Stone', leaf: 'Leaf'};
  function multiplier(attack, defend) {
    if (!attack) return 1;
    if (BEATS[attack].includes(defend)) return 2;
    if (BEATS[defend].includes(attack)) return 0.5;
    return 1;
  }

  // ---- moves ----------------------------------------------------------------------------------
  // kind: hit (one enemy), sweep (every enemy on the field, weaker), heal (one ally), focus (self:
  // next hit ×1.6), drain (hit and heal self by half the damage)
  const MOVES = {
    strike:    {name: 'Strike', element: null, power: 50, kind: 'hit', about: 'A plain hit with no element.'},
    ember:     {name: 'Ember Bite', element: 'flame', power: 72, kind: 'hit'},
    blaze:     {name: 'Blaze Wave', element: 'flame', power: 42, kind: 'sweep'},
    frostbolt: {name: 'Frost Bolt', element: 'frost', power: 72, kind: 'hit'},
    hail:      {name: 'Hailstorm', element: 'frost', power: 42, kind: 'sweep'},
    spark:     {name: 'Spark Lance', element: 'storm', power: 74, kind: 'hit'},
    gale:      {name: 'Gale Burst', element: 'storm', power: 42, kind: 'sweep'},
    surge:     {name: 'Tide Surge', element: 'tide', power: 72, kind: 'hit'},
    mist:      {name: 'Soothing Mist', element: 'tide', power: 0, kind: 'heal'},
    rockfall:  {name: 'Rockfall', element: 'stone', power: 76, kind: 'hit'},
    quake:     {name: 'Quake', element: 'stone', power: 44, kind: 'sweep'},
    vine:      {name: 'Thorn Vine', element: 'leaf', power: 70, kind: 'hit'},
    sap:       {name: 'Sap Drain', element: 'leaf', power: 50, kind: 'drain'},
    bloom:     {name: 'Bloom', element: 'leaf', power: 0, kind: 'heal'},
    focus:     {name: 'Focus', element: null, power: 0, kind: 'focus', about: 'Its next hit does 60% more.'},
  };

  // ---- fighters ----------------------------------------------------------------------------------
  // body: which sprite shape to draw (see app.js). Stats sit around 100 so damage is easy to read.
  const ROSTER = [
    {id: 'emberkit',  name: 'Emberkit',  element: 'flame', body: 'beast',  role: 'Fast striker', hp: 92,  atk: 58, def: 38, spd: 62, moves: ['ember', 'strike', 'focus']},
    {id: 'brazen',    name: 'Brazen',    element: 'flame', body: 'knight', role: 'Bruiser',      hp: 118, atk: 60, def: 48, spd: 34, moves: ['ember', 'blaze', 'strike']},
    {id: 'glaciara',  name: 'Glaciara',  element: 'frost', body: 'mage',   role: 'Caster',       hp: 90,  atk: 62, def: 36, spd: 50, moves: ['frostbolt', 'hail', 'focus']},
    {id: 'rimeback',  name: 'Rimeback',  element: 'frost', body: 'shell',  role: 'Wall',         hp: 140, atk: 42, def: 62, spd: 20, moves: ['frostbolt', 'strike', 'focus']},
    {id: 'voltwing',  name: 'Voltwing',  element: 'storm', body: 'bird',   role: 'Fast striker', hp: 86,  atk: 60, def: 34, spd: 70, moves: ['spark', 'gale', 'strike']},
    {id: 'thundra',   name: 'Thundra',   element: 'storm', body: 'knight', role: 'Bruiser',      hp: 116, atk: 62, def: 44, spd: 40, moves: ['spark', 'strike', 'focus']},
    {id: 'marelle',   name: 'Marelle',   element: 'tide',  body: 'mage',   role: 'Healer',       hp: 98,  atk: 48, def: 44, spd: 52, moves: ['surge', 'mist', 'strike']},
    {id: 'krakling',  name: 'Krakling',  element: 'tide',  body: 'blob',   role: 'Bruiser',      hp: 124, atk: 56, def: 46, spd: 32, moves: ['surge', 'strike', 'focus']},
    {id: 'boulderon', name: 'Boulderon', element: 'stone', body: 'shell',  role: 'Wall',         hp: 146, atk: 52, def: 64, spd: 16, moves: ['rockfall', 'quake', 'strike']},
    {id: 'quarra',    name: 'Quarra',    element: 'stone', body: 'beast',  role: 'Striker',      hp: 104, atk: 58, def: 50, spd: 44, moves: ['rockfall', 'strike', 'focus']},
    {id: 'thornling', name: 'Thornling', element: 'leaf',  body: 'blob',   role: 'Drainer',      hp: 108, atk: 52, def: 46, spd: 46, moves: ['vine', 'sap', 'strike']},
    {id: 'sylvaine',  name: 'Sylvaine',  element: 'leaf',  body: 'mage',   role: 'Healer',       hp: 96,  atk: 50, def: 40, spd: 54, moves: ['vine', 'bloom', 'strike']},
  ];
  const BY_ID = Object.fromEntries(ROSTER.map(f => [f.id, f]));

  // ---- levels ---------------------------------------------------------------------------------------
  // Levels run from 1 to 5. Each level adds 12% to every base stat (level 5 = ×1.48). Fighters that
  // take part in a battle earn experience, more for a win and for stronger opponents; the next level
  // needs 12 × level points, so a fighter that fights every battle keeps about level with them.
  const MAX_LEVEL = 5;
  const scale = level => 1 + 0.12 * (level - 1);
  function stats(id, level = 1) {
    const f = BY_ID[id], k = scale(level);
    return {hp: Math.round(f.hp * k), atk: Math.round(f.atk * k), def: Math.round(f.def * k), spd: Math.round(f.spd * k)};
  }
  const xpToNext = level => 12 * level;
  // fighters who took part get the full amount; the rest of the party learns by watching and gets half
  const battleXp = (won, enemyLevel, fought = true) => Math.round((won ? 15 : 5) * enemyLevel * (fought ? 1 : 0.5));
  // add experience to {level, xp}; returns how many levels were gained
  function addXp(record, xp) {
    let gained = 0;
    if (record.level >= MAX_LEVEL) return 0;
    record.xp += xp;
    while (record.level < MAX_LEVEL && record.xp >= xpToNext(record.level)) { record.xp -= xpToNext(record.level); record.level++; gained++; }
    if (record.level >= MAX_LEVEL) record.xp = 0;
    return gained;
  }

  // ---- the adventure: five opponents along the road, each stronger than the last ----------------------
  const OPPONENTS = [
    {name: 'Pip the Stable Hand', format: 1, level: 1, team: ['thornling', 'krakling'], line: 'You picked your team? Let\'s see if they can fight!'},
    {name: 'Ranger Ivo', format: 1, level: 2, team: ['quarra', 'voltwing'], line: 'Nobody crosses my meadow without a fight.'},
    {name: 'Bridge Warden Sela', format: 2, level: 3, team: ['rimeback', 'thundra', 'sylvaine', 'brazen'], line: 'The bridge is mine. Two on two, if you dare.'},
    {name: 'Highland Twins', format: 2, level: 4, team: ['glaciara', 'boulderon', 'marelle', 'emberkit'], line: 'Two of ours against two of yours!'},
    {name: 'Keeper of the Shrine', format: 3, level: 5, team: ['brazen', 'glaciara', 'thundra', 'sylvaine', 'boulderon', 'krakling'], line: 'Only a team that works as one may pass.'},
  ];

  // ---- a battle ----------------------------------------------------------------------------------
  // format: fighters on the field per side (1, 2 or 3); teams: two lists, each twice the format (the
  // rest wait in reserve), of roster ids or {id, level}. Side 0 is the player, side 1 the opponent.
  class Battle {
    constructor({format = 2, teams, random = Math.random} = {}) {
      this.format = format; this.random = random;
      this.sides = teams.map((ids, side) => {
        const fighters = ids.map((entry, i) => {
          const {id, level = 1} = typeof entry === 'string' ? {id: entry} : entry, st = stats(id, level);
          return {...BY_ID[id], ...st, level, key: `${side}-${i}`, side, max: st.hp, focus: false, guard: false};
        });
        return {fighters, active: fighters.slice(0, format).map((_, i) => i)};
      });
      this.round = 0; this.winner = null; this.log = [];
    }
    activeFighters(side) { return this.sides[side].active.map(i => this.sides[side].fighters[i]).filter(f => f && f.hp > 0); }
    bench(side) { const s = this.sides[side]; return s.fighters.filter((f, i) => f.hp > 0 && !s.active.includes(i)); }
    alive(side) { return this.sides[side].fighters.some(f => f.hp > 0); }
    // what a fighter on the field may do: each of its moves (on each sensible target), Guard, or Swap
    options(fighter) {
      const out = [], foes = this.activeFighters(1 - fighter.side), friends = this.activeFighters(fighter.side);
      for (const id of fighter.moves) {
        const m = MOVES[id];
        if (m.kind === 'hit' || m.kind === 'drain') foes.forEach(t => out.push({type: 'move', move: id, target: t.key}));
        else if (m.kind === 'sweep' || m.kind === 'focus') out.push({type: 'move', move: id, target: null});
        else if (m.kind === 'heal') friends.forEach(t => out.push({type: 'move', move: id, target: t.key}));
      }
      out.push({type: 'guard'});
      this.bench(fighter.side).forEach(b => out.push({type: 'swap', with: b.key}));
      return out;
    }
    find(key) { const [s, i] = key.split('-').map(Number); return this.sides[s].fighters[i]; }
    // damage before the random spread, used by the opponent's tactics and the page's hints
    estimate(attacker, moveId, defender) {
      const m = MOVES[moveId];
      if (!m.power) return 0;
      let d = m.power * attacker.atk / defender.def * 0.55 * multiplier(m.element, defender.element);
      if (m.element && m.element === attacker.element) d *= 1.2;          // a fighter's own element hits harder
      if (attacker.focus) d *= 1.6;
      return d;
    }

    // Play one round. orders[side] = [{key, action}] in the order that side wants its fighters to act.
    // Everyone acts by speed, fastest first; each side's own turns go to its fighters in the order given.
    // Guard takes effect at the start of the round. Returns the events, for the page to animate.
    playRound(orders) {
      if (this.winner != null) return [];
      this.round++;
      const events = [];
      const slots = [];
      for (const side of [0, 1]) {
        const mine = this.activeFighters(side).map(f => f.spd + this.random() * 0.5).sort((a, b) => b - a);
        const queue = (orders[side] || []).filter(o => { const f = this.find(o.key); return f && f.hp > 0 && this.isActive(f); });
        queue.forEach((o, i) => slots.push({speed: mine[i] ?? 0, side, ...o}));
      }
      for (const s of slots) if (s.action.type === 'guard') { const f = this.find(s.key); f.guard = true; events.push({type: 'guard', actor: f.key}); }
      slots.sort((a, b) => b.speed - a.speed);
      for (const s of slots) {
        if (this.winner != null) break;
        const actor = this.find(s.key);
        if (actor.hp <= 0 || !this.isActive(actor)) continue;     // knocked out or swapped out before its turn
        const a = s.action;
        if (a.type === 'guard') continue;
        if (a.type === 'swap') {
          const into = this.find(a.with);
          if (!into || into.hp <= 0 || this.isActive(into)) continue;
          const side = this.sides[actor.side], at = side.active.indexOf(side.fighters.indexOf(actor));
          side.active[at] = side.fighters.indexOf(into);
          actor.focus = false; actor.guard = false;
          events.push({type: 'swap', actor: actor.key, into: into.key});
          continue;
        }
        events.push(...this.useMove(actor, a.move, a.target));
        this.checkWinner();
      }
      // end of round: guards drop, knocked-out fighters are replaced from reserve for free
      for (const side of [0, 1]) {
        const s = this.sides[side];
        s.fighters.forEach(f => { f.guard = false; });
        s.active.forEach((idx, at) => {
          if (s.fighters[idx].hp > 0) return;
          const next = s.fighters.findIndex((f, i) => f.hp > 0 && !s.active.includes(i));
          if (next >= 0) { s.active[at] = next; events.push({type: 'enter', actor: s.fighters[next].key, replacing: s.fighters[idx].key}); }
        });
      }
      this.checkWinner();
      this.log.push(...events);
      return events;
    }
    isActive(f) { const s = this.sides[f.side]; return s.active.includes(s.fighters.indexOf(f)); }
    useMove(actor, moveId, targetKey) {
      const m = MOVES[moveId], events = [];
      if (m.kind === 'focus') { actor.focus = true; return [{type: 'focus', actor: actor.key, move: moveId}]; }
      if (m.kind === 'heal') {
        let t = targetKey && this.find(targetKey);
        if (!t || t.hp <= 0 || !this.isActive(t)) t = actor;
        const amount = Math.min(t.max - t.hp, Math.round(t.max * 0.35));
        t.hp += amount;
        return [{type: 'heal', actor: actor.key, target: t.key, move: moveId, amount}];
      }
      const foes = this.activeFighters(1 - actor.side);
      if (!foes.length) return events;
      let targets;
      if (m.kind === 'sweep') targets = foes;
      else {
        let t = targetKey && this.find(targetKey);
        if (!t || t.hp <= 0 || !this.isActive(t)) t = foes[Math.floor(this.random() * foes.length)];   // its target left: pick another
        targets = [t];
      }
      const focused = actor.focus;
      for (const t of targets) {
        let d = this.estimate(actor, moveId, t) * (0.85 + this.random() * 0.15);
        if (t.guard) d *= 0.5;
        const dealt = Math.max(1, Math.min(t.hp, Math.round(d)));
        t.hp -= dealt;
        const e = {type: 'hit', actor: actor.key, target: t.key, move: moveId, damage: dealt, mult: multiplier(m.element, t.element), guarded: t.guard, focused, ko: t.hp <= 0};
        events.push(e);
        if (m.kind === 'drain') { const back = Math.min(actor.max - actor.hp, Math.round(dealt / 2)); actor.hp += back; e.drained = back; }
      }
      actor.focus = false;
      return events;
    }
    checkWinner() {
      const a = this.alive(0), b = this.alive(1);
      if (!a || !b) this.winner = a ? 0 : b ? 1 : -1;
    }
  }

  // ---- the opponent's tactics ------------------------------------------------------------------------
  // For each of its fighters: knock out whoever it can, otherwise hit the target it hurts most;
  // heal a badly hurt ally; swap out a fighter that every foe beats if a better one waits in reserve.
  // Fighters with the biggest hits go first. level 0 is purely random, 1 is these tactics.
  function plan(battle, side, level = 1) {
    const orders = [];
    for (const f of battle.activeFighters(side)) {
      const opts = battle.options(f);
      if (level === 0) { orders.push({key: f.key, action: opts[Math.floor(battle.random() * opts.length)], score: 0}); continue; }
      let best = null, bestScore = -Infinity;
      for (const o of opts) {
        let s = 0;
        if (o.type === 'move') {
          const m = MOVES[o.move];
          if (m.kind === 'hit' || m.kind === 'drain') {
            const t = battle.find(o.target), d = battle.estimate(f, o.move, t);
            s = Math.min(d, t.hp) + (d >= t.hp ? 40 : 0);
          } else if (m.kind === 'sweep') {
            s = battle.activeFighters(1 - side).reduce((sum, t) => { const d = battle.estimate(f, o.move, t); return sum + Math.min(d, t.hp) + (d >= t.hp ? 30 : 0); }, 0);
          } else if (m.kind === 'heal') {
            const t = battle.find(o.target), missing = t.max - t.hp;
            s = missing > t.max * 0.45 ? Math.min(missing, t.max * 0.35) * 1.3 : 0;
          } else if (m.kind === 'focus') s = f.focus ? 0 : 18;
        } else if (o.type === 'guard') s = f.hp < f.max * 0.25 ? 14 : 2;
        else if (o.type === 'swap') {
          const into = battle.find(o.with), foes = battle.activeFighters(1 - side);
          const threat = x => foes.reduce((m, e) => Math.max(m, multiplier(e.element, x.element)), 0.5);
          s = threat(f) >= 2 && threat(into) <= 1 && into.hp > into.max * 0.5 ? 28 : 0;
        }
        s += battle.random() * 4;
        if (s > bestScore) { bestScore = s; best = o; }
      }
      orders.push({key: f.key, action: best, score: bestScore});
    }
    return orders.sort((a, b) => b.score - a.score).map(({key, action}) => ({key, action}));
  }

  // the average level of a team, for matching the opponent's strength
  const averageLevel = team => team.reduce((s, f) => s + (f.level || 1), 0) / team.length;

  // a random legal team for the opponent: no fighter twice
  function randomTeam(size, random = Math.random, exclude = []) {
    const pool = ROSTER.map(f => f.id).filter(id => !exclude.includes(id));
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    return pool.slice(0, size);
  }

  const api = {ELEMENTS, ELEMENT_NAMES, BEATS, MOVES, ROSTER, BY_ID, MAX_LEVEL, OPPONENTS, multiplier, stats, scale, xpToNext, battleXp, addXp, averageLevel, Battle, plan, randomTeam};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Arena = api;
})(this);
