// Where to begin: the place where you left the game, or one of the best known places in the city.
import { onLang } from './i18n.js';
import { START } from './t1-out.js';
import { keep } from './air.js';
const $ = i => document.getElementById(i), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e };
export const FROM = [
  ['Centre', 'Puerta del Sol', 'Plaza Mayor', 'Plaza de Cibeles', 'Puerta de Alcalá', 'Plaza de Callao', 'Plaza de España', 'Palacio Real', 'Templo de Debod', 'Museo del Prado', 'Estanque del Retiro', 'Atocha', 'Lavapiés', 'Plaza de Colón'],
  ['North', 'Plaza de Castilla', 'Cuatro Torres', 'Santiago Bernabéu', 'Nuevos Ministerios', 'Chamartín', 'Tetuán'],
  ['West', 'Moncloa', 'Ciudad Universitaria', 'Príncipe Pío', 'Casa de Campo', 'Madrid Río'],
  ['South', 'Puente de Vallecas', 'Cerro del Tío Pío', 'Usera', 'Carabanchel'],
  ['East and airport', 'Las Ventas', 'Estadio Metropolitano', 'Parque Juan Carlos I', 'IFEMA', 'Aeropuerto T1-T2-T3', 'Aeropuerto T4']];
// you may also wake up at one of the places the flights go, with the ticket home already bought. [shown as, room, airline, what ?go= calls it]
const ABROAD = [['Sentosa · Singapore', 'playa', 'bry', 'singapore'], ['Famara · Lanzarote', 'olas', 'bry', 'lanzarote'], ['London', 'londres', 'bry', 'london'], ['Kutaisi · Caucasus', 'nieve', 'wis', 'snow']];
const SQ = new Set(['Puerta del Sol', 'Plaza Mayor', 'Plaza de Callao', 'Plaza de España', 'Palacio Real', 'Templo de Debod', 'Estanque del Retiro', 'Museo del Prado', 'Cerro del Tío Pío', 'Casa de Campo']); // on foot in the square itself; the others from the pavement of the nearest street
export class From {
  constructor(G, places, saved) { // saved: [x, z, yaw] of the last visit, if there was one
    this.G = G; this.P = places; this.last = saved || null; this.at = this.last ? null : places.find(p => p.n == 'Puerta del Sol'); if (new URLSearchParams(location.search).get('go') == 't1') this.at = places.find(p => p.n == 'Aeropuerto T1-T2-T3') || this.at; const away = ABROAD.find(a => a[3] == new URLSearchParams(location.search).get('go')); if (away) this.at = this.away(away); if (this.at?.n == 'Aeropuerto T1-T2-T3' || away) this.ready = G.world.C.need(START.x, START.z); this.show(); onLang(() => this.show()); $('frb').onclick = () => this.open(); $('frx').onclick = () => $('from').close();
  }
  away([n, room]) { const p = this.P.find(q => q.n == 'Aeropuerto T1-T2-T3'); return { x: p.x, z: p.z, n, abroad: room } }
  fly(room) { // from the doors of T1 straight to the other end, so that coming home lands where it should
    const G = this.G, al = ABROAD.find(a => a[1] == room)[2]; keep(G, { al, back: 1, win: 1, to: room }); G.enter(room, { keep: 1, door: G.doorOf('Aeropuerto T1'), at: 'coach' }); setTimeout(() => G.toast('Your ticket home is in your pocket', 'Ride the bus to the airport when you want to fly to Madrid'), 2500)
  }
  near() { const [x, z] = this.last; let b = null, d = 1e9; for (const p of this.P) { const e = Math.hypot(p.x - x, p.z - z); if (e < d) { d = e; b = p } } const r = this.G.net.nearest(x, z), s = r && r.d < 90 && r.e.name; return s && s != b.n ? s + (d < 2500 ? ' · ' + b.n : '') : b.n }
  show() { const tr = this.G.tr; $('frb').hidden = false; $('frk').textContent = tr('Start from'); $('frv').textContent = this.at ? this.at.n : this.last ? tr('Where you left off') : 'Puerta de Alcalá'; if ($('from').open) this.open() }
  pick(p) { // load the streets around it at once, so that the game is ready when you press Play
    this.at = p; const G = this.G, w = G.whereTo(); this.ready = G.world.core(w.x, w.z, -80) ? null : G.world.C.need(w.x, w.z); this.show(); $('from').close(); $('go').focus()
  }
  spot() { // where to stand: on the paving, some twenty metres from the middle and looking at it
    const G = this.G, W = G.world, p = this.at; if (p?.abroad || p?.n == 'Aeropuerto T1-T2-T3') return START; if (!p || !SQ.has(p.n)) return null; if (p.n == 'Plaza de Callao') return { x: -1080, z: -65, see: [-1103, -76] }; // the cinema and the Capitol in one look
    let b = null, bd = 1e9; for (let r = 12; r < 60; r += 4) for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (W.road(x, z) || !G.space.stand(x, z) || G.space.walls([[x, z, 1.2]])) continue; const y = W.gh(x, z) + 1.7, free = Math.min(r, W.ray(x, z, -Math.sin(a), -Math.cos(a), r, y, 0)), c = Math.abs(r - 24) + (r - free) * 1.5 + (W.surface(x, z) == 'pave' ? 0 : 14); if (c < bd) { bd = c; b = { x, z } } } return b
  }
  open() {
    const G = this.G, tr = G.tr, D = $('from'), B = $('frl'); $('frt').textContent = tr('Where do you want to start?'); $('frx').textContent = tr('Close'); B.innerHTML = ''; const add = (box, t, sub, on, f) => { const b = el('button', 'fp' + (on ? ' on' : '')); b.type = 'button'; b.setAttribute('aria-pressed', on); b.append(el('b', '', t)); if (sub) b.append(el('span', '', sub)); b.onclick = f; box.append(b) };
    if (this.last) { const g = el('div', 'fg one'); add(g, tr('Where you left off'), this.near(), !this.at, () => this.pick(null)); B.append(g) }
    { B.append(el('h3', '', tr('Abroad'))); const g = el('div', 'fg'); for (const a of ABROAD) add(g, tr(a[0]), '', this.at?.n == a[0], () => this.pick(this.away(a))); B.append(g) }
    for (const [n, ...L] of FROM) { B.append(el('h3', '', tr(n))); const g = el('div', 'fg'); for (const k of L) { const p = this.P.find(q => q.n == k); if (p) add(g, k, '', this.at ? this.at === p : !this.last && k == 'Puerta de Alcalá', () => this.pick(p)) } B.append(g) }
    if (!D.open) { D.showModal(); B.scrollTop = 0 }
  }
}
