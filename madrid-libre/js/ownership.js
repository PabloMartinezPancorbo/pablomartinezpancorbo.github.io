// Vehicles that are really yours. They stay where you leave them, keep their dents, sleep in the garage of your home, and can be repaired, brought to you or sold.
import { eur, hash } from './economy.js';
export const CARS = [['bike', 'City bike', 90], ['scooter', 'Scooter', 450], ['moto', 'Naked motorbike', 1400], ['micro', 'City car', 1500], ['hatch', 'Hatchback', 2100], ['sedan', 'Saloon', 3200], ['van', 'Van', 3400], ['suv', 'SUV', 4300], ['sport', 'Sports car', 16000], ['skycar', 'Flying car', 38000], ['heli', 'Helicopter', 65000]];
export const PAINTS = [['White', '#e9e9e6'], ['Black', '#1a1b1d'], ['Grey', '#6d7276'], ['Red', '#a3141b'], ['Blue', '#1d3f78'], ['Green', '#2f4f3c']];
const SEEN = 130, GONE = 230, CALL = 12, info = t => CARS.find(c => c[0] == t), hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const valueOf = c => Math.round(info(c.type)[2] * (.72 - Math.min(.3, (c.age || 0) * .004)) * (.35 + .65 * (c.hp ?? 100) / 100)), fixOf = c => Math.max(5, Math.round(info(c.type)[2] * .22 * (1 - (c.hp ?? 100) / 100)));
export class Wheels {
  constructor(E) { this.E = E; this.G = E.G; this.t = 0 }
  get L() { return this.E.S.cars }
  value(c) { return valueOf(c) }
  add(type, col = PAINTS[hash(this.E.S.next, 5) * PAINTS.length | 0][1]) { const c = { id: this.E.S.next++, type, col, hp: 100, x: null, z: null, yaw: 0, due: 1 }; this.L.push(c); this.E.save(); return c }
  note(c) { const v = c.live; if (!v) return; c.x = +v.x.toFixed(2); c.z = +v.z.toFixed(2); c.yaw = +v.yaw.toFixed(3); c.hp = v.wreck ? 0 : Math.max(5, Math.round(v.hp)) }
  away(c) { this.note(c); c.live?.dispose(); c.live = null }
  put(c, near) { // on the street: where it was left, or the free space closest to `near`
    const G = this.G; let q = { x: c.x, z: c.z, yaw: c.yaw }; if (near) { const r = G.net.nearest(near.x, near.z), s = G.garage.types[c.type].s, n = G.net.at(r.e, Math.min(r.e.L, r.s + (s.fly ? 9 : 5)), 0); q = G.space.spot(n.x, n.z, { L: s.L, W: Math.min(s.W, r.e.w * 2 - .6) }) }
    const v = c.live = new G.Vehicle(G, c.type, c.col, q.x, q.z, q.yaw); v.keep = 1; v.own = c.id; v.hp = c.hp; G.life.cars.push(v); c.due = c.in = c.fix = 0; this.note(c); return v
  }
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = .6; const G = this.G; if (G.room || !G.Vehicle || G.pl.down > 0) return; const p = G.pl.car || G.pl;
    for (const c of this.L) { if (c.live?.dead) c.live = null; const v = c.live; if (v) { this.note(c); if (v !== G.pl.car && (!c.hp && hyp(v, p) > 60 || hyp(v, p) > GONE)) this.away(c); continue } if (c.in || !c.hp) continue; if (c.due) { if (G.pl.car || G.deck) continue; const q = this.put(c, G.pl); G.setGoal({ x: q.x, z: q.z }); G.toast('It is waiting for you', 'Follow the yellow marker'); continue } if (c.x != null && hyp(c, p) < SEEN) this.put(c, c.fix ? c : null) }
  }
  // ---------- the garage of a home
  options() { const G = this.G, v = G.pl.car, c = v?.own && this.L.find(c => c.id == v.own); if (!c || v.s.fly || Math.abs(v.v) > 3) return []; const h = this.E.S.homes.find(h => h.gar && !h.let && hyp(h, v) < 28); if (!h) return []; return [{ k: 'G', t: 'Park in the garage', f: () => { if (this.L.filter(q => q.in == h.id).length >= h.gar * 3) return G.toast('The garage is full', ''); G.getOff(); this.away(c); c.in = h.id; this.E.save(); G.snd.burst(0, .5, 160, .4); G.toast('In the garage', this.G.tr(info(c.type)[1])) } }] }
  atDoor(id) { return this.L.some(c => c.in == id) ? [{ k: 'G', t: 'Open the garage', f: () => this.G.street.ask('Open the garage', '', [...this.L.filter(c => c.in == id).map(c => ({ t: info(c.type)[1], f: () => { const v = this.put(c, this.G.pl); this.E.save(); this.G.setGoal({ x: v.x, z: v.z }) } })), { t: 'Close' }]) }] : [] }
  // ---------- the phone
  menu() { const G = this.G; G.street.ask('Vehicles', this.L.length ? 'They stay where you leave them.' : 'You have no vehicles yet.', [...this.L.map(c => ({ t: info(c.type)[1], s: !c.hp ? 'wrecked' : c.in ? 'in the garage' : c.x != null ? Math.round(hyp(c.live || c, G.pl.car || G.pl)) + ' m' : '', f: () => this.one(c) })), { t: 'Buy a vehicle', off: this.L.length >= 12, f: () => this.shop() }, { t: 'Back', f: () => this.E.menu() }], 'tall') }
  one(c) {
    const G = this.G, n = info(c.type)[1], E = this.E, used = G.pl.car === c.live && c.live, fix = fixOf(c); G.street.ask(n, c.hp ? `Condition: ${c.hp}%` : 'It is a wreck, but it can be saved.', [...(c.hp && !used ? [...(c.in ? [] : [{ t: 'Show it on the map', off: c.x == null, f: () => { const v = c.live || c; G.setGoal({ x: v.x, z: v.z }); G.toast(n, 'Follow the yellow marker') } }]), { t: 'Bring it here', s: eur(CALL), off: !!G.room || !!G.pl.car || G.funds() < CALL, f: () => { if (!G.pay(CALL)) return; if (c.live) this.away(c); c.in = 0; c.due = 1; this.t = 0; E.save() } }] : []), ...(c.hp < 96 ? [{ t: 'Repair it', s: eur(fix), off: G.funds() < fix, f: () => { if (!E.spend(fix, 'Repairs')) return; if (c.live && !used) this.away(c); if (!c.hp) c.due = 1; c.hp = 100; if (used) used.hp = 100; E.save(); G.toast('As good as new', this.G.tr(n)) } }] : []), { t: 'Sell it', s: eur(valueOf(c)), off: !!used, f: () => G.street.ask(n, 'Are you sure?', [{ t: 'Yes', f: () => { c.live?.dispose(); E.S.cars = this.L.filter(q => q !== c); E.gain(valueOf(c), 'Vehicle'); this.menu() } }, { t: 'No', f: () => this.one(c) }]) }, { t: 'Back', f: () => this.menu() }], 'tall')
  }
  shop() { const G = this.G; G.street.ask('Buy a vehicle', 'New, with papers, delivered to your street.', [...CARS.map(([t, n, p]) => ({ t: n, s: eur(p), off: G.funds() < p, f: () => t == 'bike' ? this.buy(t, p) : G.street.ask(n, 'What colour?', [...PAINTS.map(([k, c]) => ({ t: k, f: () => this.buy(t, p, c) })), { t: 'Back', f: () => this.shop() }]) })), { t: 'Back', f: () => this.menu() }], 'tall') }
  buy(t, p, c) { if (!this.E.spend(p, 'Vehicle')) return; this.add(t, c); this.t = 0; this.G.toast(this.G.tr(info(t)[1]), this.G.room ? 'It is waiting outside' : '') }
}
