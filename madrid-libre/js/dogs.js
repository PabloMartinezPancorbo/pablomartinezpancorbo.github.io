// Your dog. Adopt one from the shelter by the Retiro and look after it for real: food, water, walks, company, poo bags and the vet. Neglect it and the shelter takes it back.
import * as T from 'three';
import { ll } from './world.js';
import { roomPlace } from './city-feel.js';
import { Dog, loadDog, BREEDS } from './dog.js';
const FEE = 60, MEAL = 2, VET = 40, SITTER = 10, FINE = 30, HOUR = 100; // seconds of play in an hour of the city
const $ = i => document.getElementById(i), hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), cl = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v)), V = () => new T.Vector3();
function board() { // the sign over the stand
  const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#1f6f4a'; g.fillRect(0, 0, 512, 160); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 60px Oswald, sans-serif'; g.fillText('REFUGIO DE PERROS', 256, 72); g.font = '36px Inter, sans-serif'; g.fillText('Adopta, no compres 🐾', 256, 128);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
export class Dogs {
  constructor(G) {
    this.G = G; this.s = G.store.get().dog || null; this.away = G.store.get().dogAway || 0; this.dog = null; this.pen = null; this.spot = null; this.at = ll(40.4197, -3.6870); this.sit = 0; this.v = 0; this.t = 0; this.eat = 0; this.bark = 0; this.tmp = V(); this.hand = V(); this.neck = V();
  }
  save() { this.G.store.set({ dog: this.s, dogAway: this.away }) }
  name() { return this.breed.n }
  get breed() { return BREEDS.find(b => b.id == this.s?.id) || BREEDS[0] }
  layers() { return this.G.q.hi ? 14 : this.G.q.post ? 10 : 6 }
  // ---- the stand in the park
  find() {
    const G = this.G, W = G.world, [x0, z0] = this.at;
    for (let r = 0; r <= 60; r += 4) for (let a = 0; a < 6.28; a += r ? 6 / r : 7) { const x = x0 + Math.sin(a) * r, z = z0 + Math.cos(a) * r; if ([[0, 0], [-2.6, -1.6], [2.6, -1.6], [-2.6, 1.6], [2.6, 1.6], [0, 3]].every(([dx, dz]) => !W.road(x + dx, z + dz) && !(W.roof(x + dx, z + dz) > W.gh(x + dx, z + dz) + 2) && G.space.stand(x + dx, z + dz, .5))) return { x, z, y: W.gh(x, z) } }
    return null;
  }
  async stand(show) {
    const G = this.G; if (!show) { if (this.pen) { for (const d of this.pen.dogs) d.dispose(); this.pen.g.removeFromParent(); this.pen.g.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose?.() }); this.pen = null } return }
    if (this.pen || this.loading) return; const at = this.spot || this.find(); if (!at) return; this.spot = at; this.loading = 1; const geo = await loadDog(); this.loading = 0; if (this.pen) return;
    const g = new T.Group(); g.position.set(at.x, at.y, at.z); const wood = new T.MeshStandardMaterial({ color: '#9a7248', roughness: .8 }), green = new T.MeshStandardMaterial({ color: '#1f6f4a', roughness: .7 });
    const box = (w, h, d, x, y, z, m) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o };
    for (const x of [-2.5, 2.5]) box(.09, 2.5, .09, x, 1.25, -1.5, green); const sign = new T.Mesh(new T.PlaneGeometry(3.4, 1.06), new T.MeshStandardMaterial({ map: board(), roughness: .6, side: 2 })); sign.position.set(0, 2.25, -1.5); g.add(sign);
    for (let i = 0; i <= 10; i++) { box(.06, .5, .06, -2.5 + i * .5, .25, -1.5, wood); box(.06, .5, .06, -2.5 + i * .5, .25, 1.1, wood) } for (const z of [-1.5, 1.1]) box(5.06, .05, .05, 0, .45, z, wood); for (const x of [-2.5, 2.5]) { box(.05, .05, 2.6, x, .45, -.2, wood); for (let i = 1; i < 5; i++) box(.06, .5, .06, x, .25, -1.5 + i * .52, wood) }
    G.scene.add(g); const dogs = BREEDS.map((b, i) => { const d = new Dog(geo, b, this.layers()); d.g.position.set(at.x - 1.8 + i * 1.2, at.y, at.z + .35); d.g.rotation.y = (i - 1.5) * -.18; d.pose('sit'); d.g.visible = b.id != this.s?.id; G.scene.add(d.g); return d });
    this.pen = { g, dogs };
  }
  near(p) { if (!this.pen) return null; let b = null, bd = 2.2; for (const d of this.pen.dogs) if (d.g.visible) { const q = Math.hypot(d.g.position.x - p.x, d.g.position.z - p.z); if (q < bd) { bd = q; b = d } } return b }
  adopt(b) {
    const G = this.G; if (this.s) return G.toast('One dog is a big enough promise', 'Look after ' + this.name()); if (this.away > 0) return G.toast('Not yet', 'The shelter wants you to think about it for a few days'); if (!G.pay(FEE)) return G.toast('Not enough money', 'Chip and vaccines cost €' + FEE);
    this.s = { id: b.id, food: 70, water: 70, walk: 45, love: 55, bad: 0, sick: 0, poo: 3, told: 0 }; for (const d of this.pen?.dogs || []) if (d.b0 === b) d.g.visible = false;
    this.spawn(); this.save(); G.morale(20); G.snd.chime?.([660, 880, 1175]); G.toast(b.n + (b.she ? ' is yours now. Look after her' : ' is yours now. Look after him'), 'Food, water, walks and company, every day. It is a real responsibility', 'big');
  }
  giveBack(why) {
    const G = this.G, n = this.name(); this.drop(); this.unpoo(); this.s = null; this.away = why ? 72 : 0; for (const d of this.pen?.dogs || []) d.g.visible = true; this.save(); $('dogp').hidden = true;
    if (why) { G.morale(-30); G.toast('The shelter has taken ' + n + ' back', 'A dog cannot be left hungry, thirsty or shut in', 'big') } else G.toast(n + ' is back at the shelter', 'They will find a good home');
  }
  // ---- your own dog
  async spawn() {
    if (this.dog || !this.s || this.spawning) return; this.spawning = 1; const geo = await loadDog(); this.spawning = 0; if (this.dog || !this.s) return;
    const G = this.G, d = this.dog = new Dog(geo, this.breed, this.layers()); this.home = null; G.scene.add(d.g); this.beside(); d.g.visible = !G.room;
    const lm = new T.MeshStandardMaterial({ color: '#c3242c', roughness: .6 }), lg = new T.CylinderGeometry(.007, .007, 1, 5).translate(0, .5, 0); this.lead = new T.Group(); for (let i = 0; i < 7; i++) this.lead.add(new T.Mesh(lg, lm)); this.lead.visible = false; G.scene.add(this.lead);
  }
  drop() { this.dog?.dispose(); this.dog = null; this.lead?.removeFromParent(); this.lead = null; this.bowl?.removeFromParent(); this.bowl = null; this.ball?.removeFromParent(); this.ball = null; this.fetch = null }
  beside() { const p = this.G.pl, d = this.dog; if (!d) return; const W = this.G.room || this.G.world, q = { x: p.x + Math.cos(p.yaw) * .8 - Math.sin(p.yaw) * .4, z: p.z - Math.sin(p.yaw) * .8 - Math.cos(p.yaw) * .4 }; W.collide(q, .22); d.g.position.set(q.x, W.gh(q.x, q.z), q.z); d.g.rotation.y = p.yaw; this.v = 0 }
  // hours gone by at once: asleep or at work
  passed(h) { this.away = Math.max(0, this.away - h); const s = this.s; if (!s) return this.save(); s.food = cl(s.food - h * 5, 15); s.water = cl(s.water - h * 7, 15); s.walk = cl(s.walk - h * 6, 10); s.love = cl(s.love - h * 2, 20); s.poo = Math.min(s.poo, .3); this.save() }
  needs(h, moved) {
    const s = this.s, G = this.G; if (this.sitting) { s.food = Math.max(s.food, 70); s.water = Math.max(s.water, 70); s.walk = Math.max(s.walk, 60); return }
    s.food = cl(s.food - h * 6); s.water = cl(s.water - h * 9); s.walk = cl(s.walk - h * 7 + moved * .14); s.love = cl(s.love - h * 3); s.poo -= h;
    const empty = !s.food || !s.water || !s.walk; s.bad = empty ? s.bad + h : Math.max(0, s.bad - h); if ((!s.food || !s.water) && s.bad > 5 && !s.sick) { s.sick = 1; G.toast(this.name() + ' is ill', 'Call the vet') }
    if (s.bad > 14) this.giveBack(1); else if (s.bad > 8 && s.told < 2) { s.told = 2; G.toast('The shelter has heard about ' + this.name(), 'Look after the dog today or they will take it back', 'big') } else if (!s.bad) s.told = 0;
    if (!this.s) return; const low = (k, t) => { if (s[k] < 25 && !this['w' + k]) { this['w' + k] = 1; G.toast(t[0] + this.name(), t[1]) } else if (s[k] > 40) this['w' + k] = 0 };
    low('water', ['Water for ', 'A dog needs fresh water often']); low('food', ['Dinner time for ', 'Feed your dog']); low('walk', ['A walk for ', 'Dogs need to get out and move']); low('love', ['Some company for ', 'Stroke your dog or throw the ball']);
  }
  unpoo() { this.poo?.removeFromParent(); this.poo = null }
  doPoo() {
    const G = this.G, d = this.dog, g = new T.Group(), m = new T.MeshStandardMaterial({ color: '#4a2f1a', roughness: .7 }); for (const [r, y] of [[.055, .02], [.04, .05], [.026, .075]]) { const o = new T.Mesh(new T.SphereGeometry(r, 10, 8), m); o.scale.y = .6; o.position.y = y; g.add(o) }
    const yaw = d.g.rotation.y, x = d.g.position.x - Math.sin(yaw) * .35, z = d.g.position.z - Math.cos(yaw) * .35; g.position.set(x, G.world.gh(x, z), z); G.scene.add(g); this.poo = g; this.s.poo = 5 + Math.random() * 4; G.toast(this.name() + ' has done a poo', 'Pick it up: the street is everyone’s');
  }
  options(p) {
    const G = this.G, o = [], s = this.s; if (p.down > 0 || p.car) return o;
    if (!G.room && this.pen) { const q = this.near(p); if (q && !s) o.push({ k: 'E', t: 'Adopt ' + q.b0.n + ' (€' + FEE + ')', f: () => this.adopt(q.b0) }); else if (s && hyp(p, this.spot) < 3.4) o.push({ k: 'Z', t: 'Give back to the shelter', f: () => this.asked ? (this.asked = 0, this.giveBack()) : (this.asked = 1, G.toast('Are you sure?', 'Press again to leave ' + this.name() + ' at the shelter')) }) }
    if (!s || !this.dog || !this.dog.g.visible) return o;
    if (this.poo && !G.room && Math.hypot(this.poo.position.x - p.x, this.poo.position.z - p.z) < 2.2) o.push({ k: 'G', t: 'Pick up the poo', f: () => { this.unpoo(); G.morale(3); G.toast('Bagged and binned', 'Well done') } });
    if (Math.hypot(this.dog.g.position.x - p.x, this.dog.g.position.z - p.z) < 2.4) {
      if (s.sick) o.push({ k: 'V', t: 'Call the vet (€' + VET + ')', f: () => { if (!G.pay(VET)) return G.toast('Not enough money', 'The vet costs €' + VET); s.sick = 0; s.bad = 0; s.food = Math.max(s.food, 50); s.water = Math.max(s.water, 60); this.save(); G.toast('The vet has seen ' + this.name(), 'Better already') } });
      if (s.water < 75) o.push({ k: 'V', t: 'Give water to ' + this.name(), f: () => this.serve('water') });
      if (s.food < 70) o.push({ k: 'C', t: 'Feed ' + this.name() + ' (€' + MEAL + ')', f: () => this.serve('food') });
      o.push({ k: 'Z', t: 'Stroke ' + this.name(), f: () => { s.love = cl(s.love + 14); this.happy = 4; G.heroPose = 1.4; G.morale(3); this.save() } });
      if (!G.room && !this.fetch && s.love < 85) o.push({ k: 'X', t: 'Throw the ball', f: () => this.throw() });
    }
    return o.slice(0, 3);
  }
  serve(what) {
    const G = this.G, d = this.dog, s = this.s; if (what == 'food' && !G.pay(MEAL)) return G.toast('Not enough money', 'A meal costs €' + MEAL);
    this.bowl?.removeFromParent(); const b = this.bowl = new T.Group(), steel = new T.MeshStandardMaterial({ color: '#b9bec6', metalness: .8, roughness: .3 }); const rim = new T.Mesh(new T.CylinderGeometry(.13, .1, .07, 20, 1, true), steel); rim.position.y = .035; rim.material.side = 2; b.add(rim);
    const fill = new T.Mesh(new T.CircleGeometry(.115, 20).rotateX(-Math.PI / 2), new T.MeshStandardMaterial(what == 'water' ? { color: '#4aa9d6', roughness: .05, metalness: .2 } : { color: '#7a4c26', roughness: .9 })); fill.position.y = .045; b.add(fill);
    const yaw = d.g.rotation.y, r = .42 * this.breed.size, x = d.g.position.x + Math.sin(yaw) * r, z = d.g.position.z + Math.cos(yaw) * r; b.position.set(x, (G.room || G.world).gh(x, z), z); (G.room?.scene || G.scene).add(b);
    this.eat = 3.5; s[what] = cl(s[what] + (what == 'water' ? 60 : 50)); s.love = cl(s.love + 4); this.save();
  }
  throw() {
    const G = this.G, p = G.pl; const ball = this.ball = new T.Mesh(new T.SphereGeometry(.045, 14, 10), new T.MeshStandardMaterial({ color: '#c8e62e', roughness: .8 })); ball.castShadow = true; G.scene.add(ball);
    let x = p.x, z = p.z; for (let i = 1; i <= 16; i++) { const X = p.x + Math.sin(p.yaw) * i * .5, Z = p.z + Math.cos(p.yaw) * i * .5; if (G.world.road(X, Z) || !G.space.stand(X, Z, .22)) break; x = X; z = Z } // never into the road
    this.fetch = { t: 0, x0: p.x, z0: p.z, x, z, y: G.world.gh(x, z) + .05, got: 0 }; G.heroPose = 1;
  }
  update(dt) {
    const G = this.G, p = G.pl, h = dt / HOUR, room = G.room; if (!G.run) return;
    if (!room && (this.t -= dt) < 0) { this.t = 1; const d = Math.hypot(p.x - this.at[0], p.z - this.at[1]); if (d < 110) this.stand(1); else if (d > 160) this.stand(0); if (this.s) this.save(); else if (!G.store.get().dogHint && G.now > 90000) { G.store.set({ dogHint: 1 }); G.toast('A dog needs a home', 'The shelter is by the Retiro gate, near Puerta de Alcalá') } }
    if (this.pen && !room) for (const d of this.pen.dogs) if (d.g.visible) d.update(dt, 0, Math.hypot(d.g.position.x - p.x, d.g.position.z - p.z) < 5 ? this.tmp.set(p.x, p.y + 1.4, p.z) : null, { wag: Math.hypot(d.g.position.x - p.x, d.g.position.z - p.z) < 3 ? 1 : .2 });
    if (!this.s) { this.away = Math.max(0, this.away - h); return }
    if (!this.dog) return void this.spawn(); const d = this.dog, s = this.s;
    const kind = room && roomPlace(room.kind);
    if (kind == 'plane' && !this.sitting) { this.sitting = 1; G.pay(SITTER); G.toast('A neighbour is looking after ' + this.name(), 'Dog sitting: €' + SITTER) } else if (!room) this.sitting = 0;
    // which place the dog is in: with you at home, outside the door of anywhere else
    const inside = kind == 'home' ? room : null;
    if (inside !== this.home) { this.home = inside; (inside?.scene || G.scene).add(d.g); this.bowl?.removeFromParent(); if (inside) this.beside(); else if (!room) this.beside() }
    const present = !this.sitting && (inside ? true : !room) && !p.car && !p.pass; d.g.visible = present; let moved = 0;
    if (present) {
      const W = room || G.world, P = d.g.position; let tx = p.x + Math.cos(p.yaw) * .75 - Math.sin(p.yaw) * .35, tz = p.z - Math.sin(p.yaw) * .75 - Math.cos(p.yaw) * .35, stop = .35, max = 7.5;
      const f = this.fetch;
      if (f && !room) {
        f.t += dt; const u = Math.min(1, f.t / .8); if (!f.got) { this.ball.position.set(f.x0 + (f.x - f.x0) * u, f.y + (1 - u) * 1.2 + Math.sin(u * 3.14) * 1.1, f.z0 + (f.z - f.z0) * u); tx = f.x; tz = f.z; stop = .25; if (u >= 1 && Math.hypot(P.x - f.x, P.z - f.z) < .5) f.got = 1 }
        else { tx = p.x; tz = p.z; stop = .9; if (Math.hypot(P.x - p.x, P.z - p.z) < 1.15 || f.t > 14) { s.love = cl(s.love + 20); s.walk = cl(s.walk + 12); this.ball.removeFromParent(); this.ball = null; this.fetch = null; this.happy = 3; G.morale(5); this.save() } }
      }
      let dx = tx - P.x, dz = tz - P.z, q = Math.hypot(dx, dz);
      if (q > (room ? 12 : 30)) { this.beside(); q = 0 }
      const want = this.eat > 0 || s.sick && q < 3 ? 0 : q > stop ? Math.min(max * (s.sick ? .3 : 1), (q - stop) * 2.6 + .5) : 0; this.v += (want - this.v) * Math.min(1, dt * 6);
      if (this.v > .08 && q > .05) { const nx = { x: P.x + dx / q * this.v * dt, z: P.z + dz / q * this.v * dt }; W.collide(nx, .2); moved = Math.hypot(nx.x - P.x, nx.z - P.z); P.x = nx.x; P.z = nx.z; const a = Math.atan2(dx, dz) - d.g.rotation.y; d.g.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 9) } else moved = 0;
      // never through your legs
      const ax = P.x - p.x, az = P.z - p.z, ar = Math.hypot(ax, az), R = .42 * this.breed.size + .12; if (ar < R && ar > .001) { P.x = p.x + ax / ar * R; P.z = p.z + az / ar * R }
      P.y = W.gh(P.x, P.z); if (this.fetch?.got) { d.collar(this.tmp); this.ball.position.set(P.x + Math.sin(d.g.rotation.y) * .42 * this.breed.size, P.y + .6 * this.breed.size, P.z + Math.cos(d.g.rotation.y) * .42 * this.breed.size) }
      this.sit = this.v < .15 ? this.sit + dt : 0; d.pose(this.sit > 2.2 && this.eat <= 0 ? 'sit' : 'stand'); if (this.eat > 0) { this.eat -= dt; if (this.eat <= 0) { this.bowl?.removeFromParent(); this.bowl = null } }
      this.happy -= dt; d.update(dt, this.v, this.tmp.set(p.x, p.y + 1.35, p.z), { wag: s.sick ? .05 : this.happy > 0 ? 1.4 : .25 + s.love / 150, pant: !s.sick && this.eat <= 0 && (this.v > 2.5 || s.water < 30), sad: s.sick || s.love < 15, eat: this.eat > 0 });
      if (!room && s.poo <= 0 && !this.poo && this.v < .4 && this.sit > .4) this.doPoo();
    } else if (p.car && !this.rode) { this.rode = 1; G.toast(this.name() + ' comes with you', 'Riding along') }
    if (!p.car) this.rode = 0;
    if (this.poo && !room && Math.hypot(this.poo.position.x - p.x, this.poo.position.z - p.z) > 22) { this.unpoo(); G.pay(Math.min(FINE, Math.floor(G.money))); G.morale(-6); G.toast('Fined for leaving dog mess', '€' + FINE) }
    // the lead, from your hand to the collar
    const L = this.lead, on = present && !room && !this.fetch && G.hero?.g.visible; L.visible = !!on;
    if (on) { const hand = this.bone?.parent && this.boneOf === G.hero ? this.bone : (this.boneOf = G.hero, this.bone = G.hero.g.getObjectByName('L_Hand')); if (hand) hand.getWorldPosition(this.hand); else this.hand.set(p.x, p.y + .9, p.z); d.g.updateMatrixWorld(); d.collar(this.neck);
      const A = this.hand, B = this.neck, sag = Math.max(.02, .5 - A.distanceTo(B) * .25); let px = A.x, py = A.y, pz = A.z; L.children.forEach((m, i) => { const u = (i + 1) / 7, x = A.x + (B.x - A.x) * u, y = A.y + (B.y - A.y) * u - Math.sin(u * 3.14) * sag, z = A.z + (B.z - A.z) * u; m.position.set(px, py, pz); this.tmp.set(x - px, y - py, z - pz); const len = this.tmp.length(); m.scale.y = len; if (len > 1e-4) m.quaternion.setFromUnitVectors(UP, this.tmp.divideScalar(len)); px = x; py = y; pz = z }) }
    this.needs(h, moved); this.hud(dt);
  }
  hud(dt) {
    if ((this.ht = (this.ht || 0) - dt) > 0 || !this.s) return; this.ht = .5; const s = this.s, el = $('dogp'); el.hidden = false;
    el.innerHTML = '<b>' + this.name() + '</b>' + [['🍖', s.food], ['💧', s.water], ['🦮', s.walk], ['❤️', s.love]].map(([i, v]) => `<span>${i}<i><u class="${v < 25 ? 'low' : ''}" style="width:${v | 0}%"></u></i></span>`).join('');
  }
}
const UP = new T.Vector3(0, 1, 0);
