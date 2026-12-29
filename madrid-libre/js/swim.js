// Getting changed at the beach. You leave your clothes folded on the sand, on top of your shoes, or in a locker. What is left on the sand can be gone when you come back, and then you travel home in your swimming things.
import * as T from 'three';
const NONE = { body: 'hero', top: '', leg: '', shoe: '', hat: '', hatc: '', cut: null, eyes: '', pack: '', pc: null, pat: 0, drape: null };
const c3 = (g, c) => { g = g.index ? g.toNonIndexed() : g; const C = new T.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g };
export const SWIM = [['#1f8f9f', '#f2c21a'], ['#e8542c', '#1b2a4a'], ['#2a7a5a', '#17181c'], ['#f0eee8', '#d8302c'], ['#6a3a8a', '#e86aa0']]; // a rash vest and shorts
export class Swim {
  constructor(R, ground, locker) { // locker: [x, z] of the safe place
    const G = R.G; Object.assign(this, { R, G, ground, home: { ...NONE, ...G.look }, day: { ...NONE, ...G.look }, on: 0, k: Math.random() * SWIM.length | 0, t: 0 }); R.use(...locker, 'Lockers', () => this.lock(), 2.2)
  }
  summer(L) { this.day = { ...NONE, ...L }; this.G.wear(this.day, 1) } // what you wear on the sand
  suit() { const [a, b] = this.look || SWIM[this.k], sk = this.G.look?.me?.skin || ''; void sk; return { ...NONE, ...(this.neo ? { top: '#15171b', leg: '#15171b', pc: '#1f8f9f', cut: [0, 1, 0], shoe: '#15171b' } : { top: a, leg: b, pc: '#f4f1e6', cut: [0, 1, .56], shoe: '#c79a78' }) } }
  change(safe) { this.on = 1; this.safe = safe; this.t = 0; const G = this.G; G.wear(this.suit(), 1); if (!safe) this.pile() }
  pile() { // jeans, shirt, a towel, and the trainers beside them
    const G = this.G, p = G.pl, g = this.g = new T.Group(), M = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), L = this.day, put = (w, h, d, x, y, z, c, a = 0) => { const q = new T.Mesh(c3(new T.BoxGeometry(w, h, d, 6, 1, 5), c), M), P = q.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) + .008 * Math.sin(P.getX(i) * 41 + P.getZ(i) * 23)); q.geometry.computeVertexNormals(); q.position.set(x, y, z); q.rotation.y = a; q.castShadow = q.receiveShadow = true; g.add(q) }; put(.62, .02, 1.2, 0, .012, 0, '#e8e2d2', .05); put(.34, .055, .3, 0, .05, -.2, L.leg || '#3a4a66', .1); put(.32, .045, .28, .01, .1, -.2, L.top || '#8a9aa8', -.08); for (const s of [-1, 1]) { put(.095, .06, .27, .2 + s * .06, .05, .24, '#f0eeea', s * .06); put(.09, .035, .12, .2 + s * .06, .095, .19, '#d8d4cc', s * .06) } put(.07, .012, .14, -.16, .13, -.18, '#17181b', .3);
    const x = p.x + Math.sin(p.yaw) * .6, z = p.z + Math.cos(p.yaw) * .6; g.position.set(x, this.ground(x, z), z); this.at = { x, z }; this.R.scene.add(g)
  }
  dress() { const G = this.G; this.on = 0; this.g?.removeFromParent(); this.g = null; if (this.gone) { this.gone = 0; return } G.wear(this.day, 1); G.toast('Dressed again', 'Everything is still in the pockets') }
  lock() { const G = this.G; if (this.on && this.safe) return G.fadeTo(() => this.dress()); if (this.on) return G.toast('Lockers', 'Your clothes are on the sand'); G.street.ask('Lockers', 'Change here and leave your things behind a key.', [{ t: 'Change and lock your things away', s: '€2', off: G.funds() < 2, f: () => G.pay(2) && G.fadeTo(() => { this.change(1); G.toast('The key is on your wrist', 'Nobody can take anything') }) }, { t: 'Not now' }]) }
  options(p, near) { // near: close enough to the water to change
    if (!this.on) return near ? [{ k: 'C', t: 'Take off your clothes and leave them here', f: () => { this.change(0); this.G.toast('Your clothes stay on the sand', 'Keep an eye on them, or use the lockers') } }] : []; return this.at && !this.safe && Math.hypot(p.x - this.at.x, p.z - this.at.z) < 1.8 ? [{ k: 'C', t: 'Get dressed', f: () => this.dress() }] : []
  }
  step(dt) { // a thief needs you to be away for a while
    if (!this.on || this.safe || this.gone || !this.at) return; const G = this.G, p = G.pl, d = Math.hypot(p.x - this.at.x, p.z - this.at.z); if (d < 14) return; this.t += dt; if (this.t < 45) return; this.t = 20; if (Math.random() > .22) return; this.gone = 1; this.g?.removeFromParent(); this.g = null; const n = Math.min(35, Math.floor(G.money * .3)); if (n > 0) G.cash(-n); this.day = { ...this.suit() }; this.home = { ...this.suit() }; this.on = 0; this.at = null; this.gone = 0; G.morale(-8); G.toast('Your clothes have been stolen', n > 0 ? `€${n} ${G.tr('were in the pocket. You go home as you are')}` : 'You go home as you are')
  }
  leave() { setTimeout(() => this.G.wear(this.home, 1), 0) }
}
