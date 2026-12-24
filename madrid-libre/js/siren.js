// Emergency lights and sirens for police cars and ambulances, and the way other drivers pull over for them.
import * as T from 'three';
export const URGENT = { police: 1, ambulance: 1 };
const RED = [7, .12, .08], BLUE = [.35, .7, 7], SKY = [.3, 1.1, 7], cl = (v, a, b) => Math.max(a, Math.min(b, v)); const POOL = new T.PlaneGeometry(9, 9).rotateX(-Math.PI / 2); let tex;
const glow = () => tex ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.42)'); g.addColorStop(.5, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c) })();
// how bright each side is at a moment. Police: three quick blue flashes on one side, then three red ones on the other. Ambulance: blue on both sides, as they are in Spain since 2018, in quick pairs that jump from one side to the other
function level(type, side, t) { if (type == 'police') { const u = t * 1.9 % 1, me = side ? u >= .5 : u < .5, f = (u % .5) * 2; return me && f < .72 && f * 100 / 24 % 1 < .55 ? 1 : 0 } const u = t * 2.4 % 1, f = (side ? u + .5 : u) % 1; return f < .42 && f * 100 / 14 % 1 < .5 ? 1 : 0 }
export function flash(c, on, t, night) { // called each frame for every car with a light bar
  if (!c.bar) return; if (!on && c.lit === 0) return; const p = c.type == 'police', K = i => p ? i ? RED : BLUE : SKY; if (on && !c.halo) c.halo = c.bar.map((b, i) => { const col = new T.Color(...K(i)).multiplyScalar(1 / 7), m = o => new T.MeshBasicMaterial({ map: glow(), color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, ...o }), s = new T.Sprite(new T.SpriteMaterial({ map: glow(), color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); s.position.copy(b.position); s.position.y += .04; const g = new T.Mesh(POOL, m({ polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); g.position.set(b.position.x * 6, .06, b.position.z); g.renderOrder = 4; c.b.add(s); c.g.add(g); return { s, g } });
  c.bar.forEach((b, i) => { const v = on ? level(c.type, i, t) : 0, k = K(i); b.material.color.setRGB(...k.map(x => x * (.07 + v * .93))); const h = c.halo?.[i]; if (h) { h.s.visible = h.g.visible = v > .02; h.s.scale.setScalar((.9 + night * 1.5) * (.6 + v * .5)); h.s.material.opacity = v * (.55 + night * .45); h.g.material.opacity = v * (.04 + night * .4) } }); c.lit = on ? 1 : 0
}
export class Siren {
  constructor(G) { this.G = G; this.mode = 0; this.list = [] } // 0 off, 1 lights, 2 lights and siren
  get mine() { const p = this.G.pl; return p.car && !p.pass && URGENT[p.car.type] ? p.car : null }
  next() { this.mode = (this.mode + 1) % 3; const G = this.G; G.snd.burst(0, .03, 2100, .6); G.toast(['Lights and siren off', 'Emergency lights on', 'Siren on'][this.mode], this.mode ? 'Drivers will let you through' : '') }
  options() { return this.mine ? [{ k: 'Z', t: ['Turn on the emergency lights', 'Turn on the siren', 'Turn everything off'][this.mode], f: () => this.next() }] : [] }
  update(dt) {
    const G = this.G, me = this.mine; if (!me) this.mode = 0; this.list.length = 0; for (const c of G.life.cars) { if (!c.bar) continue; const m = c === me ? this.mode : c.ai == 'cop' && G.stars ? 2 : c.ai == 'aid' ? c.arrived ? 1 : 2 : 0; flash(c, m > 0, G.now / 1000 + c.g.id * .37, G.night); if (m && !(c.ai == 'aid' && c.arrived)) { c.loud = m; this.list.push(c) } }
  }
  sound(x, z) { let v = 0, hilo = 0; for (const c of this.list) if (c.loud == 2) { const d = Math.hypot(c.x - x, c.z - z), k = c === this.G.pl.car ? .8 : cl(1 - d / 170, 0, 1); if (k > v) { v = k; hilo = c.type == 'ambulance' ? 1 : 0 } } return [v, hilo] }
  // for a driver in traffic: pull to the side and slow down while someone in a hurry comes up behind
  yield(c, S, C, dt) { // returns the top speed, or nothing
    let near = 0; for (const e of this.list) { const dx = c.x - e.x, dz = c.z - e.z; if (Math.abs(dx) > 75 || Math.abs(dz) > 75) continue; const ES = Math.sin(e.yaw), EC = Math.cos(e.yaw), f = dx * ES + dz * EC, l = Math.abs(dx * EC - dz * ES), same = ES * S + EC * C, reach = e.loud == 2 ? 62 : 32; if (f > -7 && f < reach && l < 9 + f * .1 && Math.abs(same) > .55) near = Math.max(near, 1 - Math.max(0, f) / 75) }
    c.give = near ? 1.6 : Math.max(0, (c.give || 0) - dt); const go = c.give > 0, off = this.G.net.off(c.e, c.lane), left = c.e.ow && c.lane < (c.e.nl - 1) / 2, room = left ? off + c.e.w - 1.1 : c.e.w - 1.1 - off, want = go && !c.bus ? (left ? -1 : 1) * cl(room, 0, 1.9) : c.pass > 1.5 ? c.aside : 0; c.side = (c.side || 0) + cl(want - (c.side || 0), -1.3 * dt, 1.3 * dt); if (go) return Math.abs(want - c.side) > .25 ? 3.4 : near > .55 ? .0 : 2.4
  }
}
