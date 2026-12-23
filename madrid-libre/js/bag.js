// What you carry: small things can go in the backpack, anything longer than a pair of shoes stays in your hands. Also putting things down and picking them up.
import { makeProp } from './people.js';
import { BIG, ROOM, fits } from './pack.js';
export class Bag {
  constructor(G, left) { this.G = G; this.left = left || []; this.props = []; for (const g of this.left) this.show(g) }
  get hands() { return this.G.bag.filter(g => !g.in && !g.use) } get inside() { return this.G.bag.filter(g => g.in) }
  get busy() { const G = this.G, h = G.hero; return !!(h.stow || h.eat > 0 || G.pl.car || G.pl.down > 0 || h.tw > 0) }
  save() { this.G.store.set({ bag: this.G.bag, left: this.left }) }
  refresh() { // right hand: the big thing, or the last one bought. Left hand: groceries, or a bag with the rest
    const h = this.G.hero, L = this.hands, own = L.filter(g => g.prop != 'groceries'), big = own.findLast(g => BIG.has(g.prop)), r = big || own[own.length - 1]; h.stow = null; h.setCarry(L.some(g => g.prop == 'groceries') ? 'groceries' : own.length > 1 ? 'bag' : null); h.setHold(r ? r.prop : null, r?.c); this.save()
  }
  wearPack() { const G = this.G; if (G.look.pack) return; const p = G.owned.findLast(o => o.look?.pack); G.wear({ pack: p ? p.look.pack : '#24476e' }, 1) }
  move(g, out, then) { const G = this.G; if (this.busy) return; this.wearPack(); const h = G.hero; G.heroPose = 0; h.pose = null; const big = this.hands.findLast(x => x !== g && BIG.has(x.prop) && x.prop != 'groceries'); if (big) this.rest(big); g.in = out ? 0 : 1; this.save(); h.setHold(g.prop, g.c); h.stow = { t: 0, out, done: () => { if (this.lean) { this.lean.removeFromParent(); this.lean = null } this.refresh(); G.snd.burst(0, .05, 1500, .15); then ? then() : G.toast(g.n, out ? 'In your hand' : 'In your backpack') } }; G.snd.burst(0, .16, 2600, .12) }
  rest(g) { const G = this.G, p = G.pl, m = this.lean = this.stand(g); m.position.set(p.x - Math.cos(p.yaw) * .55 + Math.sin(p.yaw) * .15, p.y, p.z + Math.sin(p.yaw) * .55 + Math.cos(p.yaw) * .15); m.rotation.y = p.yaw; (G.hero.g.parent || G.scene).add(m) } // what was in the hand waits on the ground
  stand(g) { const m = makeProp(g.prop, g.c), k = g.prop, w = k == 'skateboard' || k == 'longboard'; const o = new this.G.hero.g.constructor(); o.add(m); if (w) { m.rotation.x = Math.PI / 2; m.position.set(0, k == 'longboard' ? .122 : .108, .11) } else m.position.y = { blades: .388, guitar: .16, groceries: .42, bag: .4, ball: .11, bear: .07, toolbox: .075, box: .045, book: .1 }[k] ?? .05; return o }
  store(g) { if (this.inside.length >= ROOM) return this.G.toast('The backpack is full', 'Take something out first'); this.move(g, 0) }
  take(g, then) { this.move(g, 1, then) }
  show(g) { this.pend = 1 } // things on the ground appear once there is a scene and a hero
  drop(g) { const G = this.G, p = G.pl; G.bag.splice(G.bag.indexOf(g), 1); g.in = g.use = 0; g.at = [p.x + Math.sin(p.yaw) * .7, p.y, p.z + Math.cos(p.yaw) * .7, p.yaw]; this.left.push(g); if (this.left.length > 12) this.gone(this.left[0]); this.pend = 1; this.refresh(); G.snd.burst(0, .07, 260, .3); G.toast(g.n, 'Left on the ground. Pick it up whenever you like') }
  gone(g) { this.left.splice(this.left.indexOf(g), 1); const i = this.props.findIndex(p => p.g === g); if (i >= 0) { this.props[i].m.removeFromParent(); this.props.splice(i, 1) } }
  pick(g) { const G = this.G; this.gone(g); delete g.at; G.bag.push(g); this.refresh(); G.snd.burst(0, .06, 900, .2); G.toast(g.n, 'In your hand') }
  update() { if (!this.pend) return; this.pend = 0; for (const g of this.left) if (!this.props.some(p => p.g === g)) { const m = this.stand(g); m.position.set(...g.at); m.rotation.y = g.at[3] || 0; this.G.scene.add(m); this.props.push({ g, m }) } }
  options() { // for the action bar
    const G = this.G, p = G.pl, o = []; if (p.car || p.down > 0) return o; if (!G.room) { const l = this.left.find(g => Math.hypot(g.at[0] - p.x, g.at[2] - p.z) < 1.7); if (l) o.push({ k: 'Z', t: 'Pick up: ' + l.n, f: () => this.pick(l) }) } if (!this.busy) { const g = this.hands.findLast(g => fits(g)); if (g) o.push({ k: 'B', t: 'Put it in the backpack', f: () => this.store(g) }) } return o
  }
  open() {
    const G = this.G; if (G.pl.car || G.pl.down > 0 || G.street.on || this.busy) return; const L = this.hands, I = this.inside, o = []; for (const g of L) if (fits(g)) o.push({ t: 'Put in: ' + g.n, f: () => this.store(g) }); for (const g of I) o.push({ t: 'Take out: ' + g.n, f: () => this.take(g) }); if (!G.room) for (const g of L) o.push({ t: 'Put down: ' + g.n, s: fits(g) ? '' : 'Too big for the backpack', f: () => this.drop(g) }); if (G.look.pack) o.push({ t: 'Take the backpack off', f: () => G.wear({ pack: '' }) }); else o.push({ t: 'Put the backpack on', f: () => this.wearPack() }); o.push({ t: 'Close' });
    G.street.ask('Backpack', I.length ? `${I.length} of ${ROOM} things inside` : 'It is empty. Small things fit; anything bigger than shoes stays in your hands.', o)
  }
}
