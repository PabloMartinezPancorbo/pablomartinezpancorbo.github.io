// Motorbike clothes: a full-face helmet, a padded jacket and trousers. They go on before you get on, never while riding, and take most of the harm out of a fall.
const KIT = { body: 'hero', top: '#1b1d21', leg: '#22252a', shoe: '#101113', pat: 0, pack: '', eyes: '' }, HELM = { hat: 'moto', hatc: '#d8dde0' };
export const PROTECT = { bare: 2.5, helmet: 1.7, full: 1.15 }; // how much a crash hurts on two wheels (1 is what it does to a belted driver)
export class Gear {
  constructor(G) { this.G = G; const S = G.eco.S; if (S.geared) { G.look = { ...S.geared }; S.geared = null; this.redo = 1 } }
  get k() { return PROTECT[this.on || 'bare'] }
  needs(c) { return c && /^(moto|scooter)$/.test(c.type) }
  ask(c, go) { const G = this.G; if (!this.needs(c) || this.on) return go(); const put = (k, l) => () => { const S = G.eco.S; S.geared = { ...G.look }; G.eco.save(); this.on = k; G.wear(l, 1); G.snd.burst(0, .12, 900, .3); go() }; G.street.ask('Before you ride', 'You cannot put them on once you are moving. Without a helmet, a fall can end your life.', [{ t: 'Helmet, padded jacket and trousers', f: put('full', { ...KIT, ...HELM }) }, { t: 'Only the helmet', f: put('helmet', { ...HELM, eyes: '' }) }, { t: 'Ride without them', f: go }]) }
  update() { const G = this.G; if (this.on && !G.pl.car && !(G.pl.down > 0) && !G.drv.ej && !G.going) this.off() }
  off() { const G = this.G, S = G.eco.S, c = S.geared; this.on = null; S.geared = null; if (c) G.wear({ top: '', leg: '', shoe: '', pat: 0, hat: '', eyes: '', pack: '', ...c }, 1); G.eco.save() }
}
