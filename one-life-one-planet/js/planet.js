// One Life, One Planet: Madrid Libre's city, plus a plan for it. Ask neighbours for support, pay with what you earn, and the change appears on the real roofs.
// A ledger counts the carbon of how you travel. Madrid Libre itself does not load this file: it is only in ../index.html of this folder.
import * as T from 'three';
import { PRICE } from '../../madrid-libre/js/fares.js';
import { tr, onLang } from '../../madrid-libre/js/i18n.js';

// [id, neighbours needed, cost in euros, name, one fact]
const PLAN = [
  ['solar', 3, 40, 'Rooftop solar', 'In 2025 renewables made 55.5% of the electricity in Spain.'],
  ['green', 5, 60, 'Green roofs and living walls', 'Planting cools a building and the street below in summer.'],
  ['heat', 6, 80, 'Heat pumps instead of gas boilers', 'EU countries must plan to end fossil boilers by 2040.'],
  ['store', 7, 90, 'Batteries and grid links', 'Sun and wind need storage and links between countries.'],
  ['transit', 10, 150, 'Free metro and buses', 'Luxembourg has had free public transport since 2020.'],
];
// grams of CO2e per passenger-kilometre: Our World in Data (UK government factors); trains from the IEA
const MODES = [['foot', 'On foot or by bike', 0], ['ev', 'Electric vehicle', 47], ['rail', 'Metro and train', 19], ['bus', 'Bus', 96], ['fly', 'Flights under 3,700 km', 151], ['far', 'Flights over 3,700 km', 147]];
const AWAY = { londres: 1260, olas: 1650, playa: 11400, nieve: 3900 }, BACK = new Set([undefined, 'barajas', 'termi', 'home']); // one way from Madrid, km
const DOUBTS = [
  ['Who pays to keep it working?', 'A repair fund is part of the price', 'Someone will sort it out'],
  ['Will my bill go up?', 'Here are the costs and savings, line by line', 'Trust me, it is free'],
  ['And when there is no wind or sun?', 'Storage, grid links and backup are in the plan', 'That never happens'],
];
const BUILD = 90; // seconds of play from paying to finished

const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t };
const leaves = (x, w, h, n, r) => { for (let i = 0; i < n; i++) { x.fillStyle = `hsl(${85 + Math.random() * 45},${38 + Math.random() * 25}%,${18 + Math.random() * 26}%)`; x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, r, r * .55, Math.random() * 3.14, 0, 7); x.fill() } };
const hash = (i, j) => { let h = Math.imul(i, 73856093) ^ Math.imul(j, 19349663); h = Math.imul(h ^ h >>> 13, 1274126177); return (h ^ h >>> 16) >>> 0 };

class Planet {
  constructor(G) {
    this.G = G; const s = G.store.get().planet || {};
    this.S = { support: s.support || 0, asked: s.asked || [], built: s.built || {}, km: s.km || {} };
    this.last = null; this.at = null; this.rail = null; this.t = 0; this.saved = 0; this.drawn = null; this.seen = 0;
    this.pools(); this.button(); this.fares(); onLang(() => this.label());
  }
  pools() {
    const G = this.G, lite = !G.q.hi; this.R = lite ? 110 : 190;
    const pool = (geo, mat, n) => { const m = new T.InstancedMesh(geo, mat, Math.round(n * (lite ? .5 : 1))); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; G.scene.add(m); return m };
    const std = o => new T.MeshStandardMaterial(o);
    const cells = canvas(128, 64, (x, w, h) => { x.fillStyle = '#c9d2d8'; x.fillRect(0, 0, w, h); x.fillStyle = '#17294a'; for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) x.fillRect(2 + i * 15.6, 2 + j * 15.4, 14, 14) });
    const turf = canvas(128, 128, (x, w, h) => { x.fillStyle = '#4b6a34'; x.fillRect(0, 0, w, h); leaves(x, w, h, 700, 4) });
    const bed = canvas(128, 128, (x, w, h) => { for (let i = 0; i < 1100; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 58; x.fillStyle = `hsl(${70 + Math.random() * 55},${30 + Math.random() * 25}%,${22 + Math.random() * 30}%)`; x.beginPath(); x.arc(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 2 + Math.random() * 4, 0, 7); x.fill() } });
    const ivy = canvas(128, 192, (x, w, h) => { for (let i = 0; i < 9; i++) { const a = Math.random() * w, len = h * (.35 + Math.random() * .65); for (let y = 0; y < len; y += 7) { x.save(); x.translate(a + Math.sin(y / 19 + i) * 9, y); leaves(x, 14, 8, 7, 4.2); x.restore() } } leaves(x, w, 30, 170, 4.6) });
    const fan = canvas(128, 96, (x, w, h) => { x.fillStyle = '#e8ebec'; x.fillRect(0, 0, w, h); x.strokeStyle = '#59636a'; x.lineWidth = 3; for (let r = 8; r < 38; r += 7) { x.beginPath(); x.arc(46, 48, r, 0, 7); x.stroke() } x.fillStyle = '#59636a'; x.fillRect(96, 20, 22, 5) });
    const box = canvas(128, 64, (x, w, h) => { x.fillStyle = '#eef1f0'; x.fillRect(0, 0, w, h); x.fillStyle = '#1f8a5b'; x.fillRect(0, 44, w, 10); x.fillStyle = '#48555c'; for (let i = 12; i < w; i += 30) x.fillRect(i, 10, 3, 26) });
    this.P = {
      solar: pool(new T.BoxGeometry(3.2, .07, 1.6).rotateX(.5), std({ map: cells, roughness: .25, metalness: .5 }), 700),
      turf: pool(new T.PlaneGeometry(5, 5).rotateX(-Math.PI / 2), std({ map: bed, alphaTest: .5, roughness: 1 }), 420),
      bush: pool(new T.IcosahedronGeometry(.48, 1).scale(1, .75, 1), std({ map: turf, roughness: 1 }), 1000),
      ivy: pool(new T.PlaneGeometry(2.6, 4).translate(0, -2, 0), std({ map: ivy, alphaTest: .4, side: T.DoubleSide, roughness: 1 }), 500),
      heat: pool(new T.BoxGeometry(1.1, .8, .45).translate(0, .4, 0), std({ map: fan, roughness: .6 }), 260),
      store: pool(new T.BoxGeometry(2.2, 1.2, 1).translate(0, .6, 0), std({ map: box, roughness: .5 }), 90),
    };
  }
  progress(k) { return Math.min(1, (this.S.built[k] ?? 0) / BUILD) }
  // ---------- what stands on the roofs around you
  roofs(p) {
    const W = this.G.world, P = this.P, n = {}, M = new T.Matrix4(), q = new T.Quaternion(), V = new T.Vector3(), one = new T.Vector3(1, 1, 1), up = new T.Vector3(0, 1, 0), R = this.R, D = 6;
    const solar = this.progress('solar') * 100, green = this.progress('green') * 100, heat = this.progress('heat') * 100, store = this.progress('store') * 100;
    for (const k in P) n[k] = 0;
    const put = (k, x, y, z, a = 0, s = 1) => { const m = P[k]; if (n[k] >= m.instanceMatrix.count) return; m.setMatrixAt(n[k]++, M.compose(V.set(x, y, z), q.setFromAxisAngle(up, a), one.setScalar(s))) };
    // nearest first, so that when a pool is full it is the far roofs that wait
    const cells = []; for (let i = Math.floor((p.x - R) / D); i <= (p.x + R) / D; i++) for (let j = Math.floor((p.z - R) / D); j <= (p.z + R) / D; j++) { const d = Math.hypot(i * D - p.x, j * D - p.z); if (d < R) cells.push([d, i, j]) }
    cells.sort((a, b) => a[0] - b[0]);
    if (solar || green || heat || store) for (const [, i, j] of cells) {
      const x = i * D + 3, z = j * D + 3, y = W.roof(x, z); if (y < -900 || y - W.hz(x, z) < 6) continue;
      const h = hash(i, j), when = (h >>> 8) % 100, same = (a, b) => Math.abs(W.roof(a, b) - y) < .5;
      const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !same(x + a * 2.6, z + b * 2.6));
      if (edge) { // the edge of a roof: a living wall hangs down the front
        if (green && when < green && h % 3 == 0) this.hang(x, z, y, put);
        continue
      }
      const what = h % 10;
      if (what < 4) { if (when < solar) for (const o of [-1.3, 1.3]) put('solar', x, y + .55, z + o) }
      else if (what < 7) { if (when < green) { put('turf', x, y + .07, z, h % 7); for (let b = 0; b < 3; b++) { const r = hash(h, b); put('bush', x + (r % 37) / 10 - 1.8, y + .35, z + (r % 41) / 11 - 1.8, r % 6, .6 + (r % 9) / 12) } } }
      else if (what < 9) { if (when < heat) for (const o of [-.9, .9]) put('heat', x + o, y + .05, z) }
      else if (when < store) put('store', x, y + .05, z);
    }
    for (const k in P) { P[k].count = n[k]; P[k].instanceMatrix.needsUpdate = true }
    this.drawn = { x: p.x, z: p.z }; this.count = n;
  }
  hang(x, z, y, put) { // on the wall itself: the nearest of the walls the game already collides with
    const W = this.G.world, S = W.seg; let best = 4, bx, bz, dx, dz;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const k of W.sg.get((Math.floor(x / 8) + i) * 4096 + Math.floor(z / 8) + j) || []) {
      const ax = S[k], az = S[k + 1], ux = S[k + 2] - ax, uz = S[k + 3] - az, l = ux * ux + uz * uz; if (l < 9) continue; // too short a wall for a curtain of leaves
      const t = Math.max(.15, Math.min(.85, ((x - ax) * ux + (z - az) * uz) / l)), qx = ax + ux * t, qz = az + uz * t, d = Math.hypot(x - qx, z - qz); if (d < best) { best = d; bx = qx; bz = qz; dx = -uz / Math.sqrt(l); dz = ux / Math.sqrt(l) }
    }
    if (bx === undefined) return;
    if (W.roof(bx + dx * 1.5, bz + dz * 1.5) > W.roof(bx - dx * 1.5, bz - dz * 1.5)) { dx = -dx; dz = -dz } // face away from the building
    const top = W.roof(bx - dx * .7, bz - dz * .7), front = Math.max(W.hz(bx + dx * 2, bz + dz * 2), W.roof(bx + dx * 2, bz + dz * 2)), drop = top - front; if (Math.abs(top - y) > 1.5) return; /* another building's roof: the leaves would hang in the air */ if (drop > 3) put('ivy', bx + dx * .14, top + .25, bz + dz * .14, Math.atan2(dx, dz), Math.min(1.5, drop / 5));
  }
  // ---------- how you got here
  add(mode, km) { this.S.km[mode] = (this.S.km[mode] || 0) + km }
  carbon() { return MODES.reduce((a, [m, , g]) => a + (this.S.km[m] || 0) * g / 1000, 0) } // kg
  travel(dt) {
    const G = this.G, pl = G.pl, k = G.room?.kind; this.seen += dt;
    if (AWAY[k]) { if (this.at != k) { if (this.seen > 5) this.add(AWAY[k] > 3700 ? 'far' : 'fly', AWAY[k]); this.at = k } }
    else if (this.at && BACK.has(k)) { this.add(AWAY[this.at] > 3700 ? 'far' : 'fly', AWAY[this.at]); this.at = null }
    if (k == 'train' && !this.rail && this.last) this.rail = { ...this.last };
    if (k) return;
    const now = { x: pl.x, z: pl.z }, d = this.last ? Math.hypot(now.x - this.last.x, now.z - this.last.z) : 0;
    if (this.rail) { const r = Math.hypot(now.x - this.rail.x, now.z - this.rail.z); if (r > 150) this.add('rail', r / 1000); this.rail = null }
    else if (d < 40) { const c = pl.car, mode = !c ? 'foot' : /bus/.test(c.type) ? 'bus' : c.s.ped ? 'foot' : 'ev'; this.add(mode, d / 1000) }
    this.last = now;
  }
  tick(dt) {
    const G = this.G; if (!G.run) return;
    this.travel(dt);
    let growing = 0; for (const [k] of PLAN) if (this.S.built[k] != null && this.S.built[k] < BUILD) { this.S.built[k] += dt; growing = 1; if (this.S.built[k] >= BUILD) this.done(k) }
    this.t += dt;
    if (!G.room && (!this.drawn || Math.hypot(G.pl.x - this.drawn.x, G.pl.z - this.drawn.z) > 24 || this.t > (growing ? 2 : 12))) { this.t = 0; this.roofs(G.pl); this.label() }
    if ((this.saved += dt) > 5) this.save();
    if (!this.hello && this.seen > 4 && !G.room) { this.hello = 1; G.toast('One Life, One Planet', 'Leave the city a little better than you found it. Open the city plan.') }
  }
  save() { this.saved = 0; this.G.store.set({ planet: this.S }) }
  fares() { if (this.progress('transit') >= 1) for (const k of ['single', 'ten', 'adult', 'young', 'personal', 'multi']) PRICE[k] = 0 }
  done(k) { const [, , , name, fact] = PLAN.find(p => p[0] == k); this.fares(); this.G.snd.chime([523, 659, 784, 1047]); this.G.morale?.(8); this.G.toast(name, fact); this.save() }
  // ---------- neighbours
  cell() { return Math.floor(this.G.pl.x / 90) + ':' + Math.floor(this.G.pl.z / 90) }
  options() {
    const G = this.G; if (!G.run || G.room || G.pl.car || this.S.asked.includes(this.cell()) || PLAN.every(([k, need]) => this.S.built[k] != null || this.S.support >= need)) return [];
    return [{ k: 'N', t: 'Ask neighbours for support', f: () => this.ask() }];
  }
  ask() {
    const G = this.G, c = this.cell(), h = hash(c.length * 31 + Math.round(this.G.pl.x / 90), Math.round(this.G.pl.z / 90)); this.S.asked.push(c); if (this.S.asked.length > 300) this.S.asked.shift();
    const yes = () => { this.S.support++; this.save(); this.label(); G.snd.chime([659, 880]); G.toast('Count me in.', tr('Neighbours behind you') + ': ' + this.S.support) };
    if (h % 3) return yes();
    const [q, good, bad] = DOUBTS[h % DOUBTS.length], a = [{ t: good, f: yes }, { t: bad, f: () => { this.save(); G.toast('Not convinced.', 'A straight answer works better than a promise.') } }];
    G.street.ask('A neighbour has a doubt', q, h & 4 ? a : a.reverse());
  }
  // ---------- the plan
  button() {
    const css = document.createElement('style'); css.textContent = '#olop{position:fixed;right:14px;top:96px;z-index:3;border:1px solid #bfe8c8;border-radius:99px;background:rgba(9,54,36,.86);color:#fff;font:700 14px/1.2 "Hanken Grotesk",system-ui,sans-serif;padding:9px 13px;cursor:pointer}#ask.olop button em{grid-column:1/-1;flex-basis:100%;width:100%;margin:4px 0 0;text-align:start}#ask.olop button{flex-wrap:wrap;flex-shrink:0}#ask.olop #opts{grid-auto-rows:max-content}#ask.olop button em{flex:1 0 100%}#ask:not([hidden])~#olop{visibility:hidden}#ask.olop button:disabled{opacity:.72}';
    const b = this.b = document.createElement('button'); b.id = 'olop'; b.type = 'button'; b.className = 'hud'; b.onclick = () => { b.blur(); if (this.G.run) this.board() }; document.head.append(css); document.body.append(b); this.label();
  }
  label() { const built = PLAN.filter(([k]) => this.progress(k) >= 1).length; this.b.textContent = '🌱 ' + tr('City plan') + ' · ' + built + '/' + PLAN.length }
  board() {
    const G = this.G, S = this.S;
    const items = PLAN.map(([k, need, cost, name, fact]) => {
      const p = S.built[k], ready = S.support >= need, state = p == null ? tr('Neighbours') + ' ' + Math.min(S.support, need) + '/' + need + ' · €' + cost : p >= BUILD ? '✓' : Math.round(p / BUILD * 100) + '%';
      return { t: tr(name) + ' · ' + state, s: fact, off: p != null || !ready, f: () => this.start(k, cost) };
    });
    G.street.ask('City plan', tr('Neighbours behind you') + ': ' + S.support + ' · ' + tr('Carbon from your travel') + ': ' + this.carbon().toFixed(1) + ' kg CO₂e', [...items,
      { t: 'How you travel', f: () => this.ledger() }, { t: 'Nuclear and fusion', f: () => this.nuclear() }, { t: 'Cities', f: () => this.cities() }, { t: 'Later' }], 'olop');
  }
  start(k, cost) { const G = this.G; if (!G.pay(cost)) return G.toast('Not enough money', 'Take a job, then come back to the plan.'); this.S.built[k] = 0; this.save(); this.drawn = null; G.snd.chime([440, 660]); G.toast('Work has started', k == 'transit' ? 'The fares are being agreed. Soon metro and bus rides are free.' : 'Look up: it appears on the roofs around you as it is built.') }
  ledger() {
    const G = this.G, rows = MODES.map(([m, name, g]) => { const km = this.S.km[m] || 0; return { t: tr(name) + ' · ' + km.toFixed(km < 10 ? 2 : 0) + ' km · ' + (km * g / 1000).toFixed(1) + ' kg', s: g + ' g CO₂e/km', off: 1 } });
    G.street.ask('How you travel', 'Estimates for each passenger and kilometre, from Our World in Data and the IEA.', [...rows, { t: 'Back', f: () => this.board() }], 'olop');
  }
  nuclear() { this.G.street.ask('Nuclear and fusion', 'Spain plans to close its nuclear plants by 2035, and in 2026 gave Almaraz until June 2030. The ITER fusion reactor in France aims to start research in 2034, so fusion will not carry the next ten years. People disagree about nuclear power: weigh cost, waste, safety and supply.', [{ t: 'Back', f: () => this.board() }]) }
  cities() { this.G.street.ask('Cities', 'Madrid is the first. Next come London and Singapore, which you can already visit.', [{ t: 'Back', f: () => this.board() }]) }
}
window.PLANET = G => G.planet = new Planet(G);
