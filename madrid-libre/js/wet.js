// Wet clothes. Rain soaks them from the shoulders down and the sea up to where the water reached: the cloth goes dark, shines and clings, it drips for a while, and it dries slowly, faster in the sun or when you move.
import * as T from 'three';
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), V = new T.Vector3();
export class Wet {
  constructor(G) { this.G = G; this.rain = 0; this.line = 0; this.sea = 0; this.t = 0; this.D = [] }
  dip(depth) { if (depth < .08) return; this.line = Math.max(this.line, Math.min(1.9, depth)); this.sea = 1 } // standing or swimming in water this deep
  dry() { this.rain = this.line = this.sea = 0 }
  get much() { return Math.max(this.rain, this.sea * cl(this.line / 1.1, 0, 1)) }
  step(dt) {
    const G = this.G, h = G.hero, p = G.pl, R = G.room, out = !R && !p.car && !p.pass, fall = out ? G.wx?.rain || 0 : 0; if (!h?.wet) return; const was = this.rain; if (fall > .05 && !(G.world.roof?.(p.x, p.z) > p.y + 2)) this.rain = Math.min(1, this.rain + dt * fall / 40); else { const k = (R && !R.open_ ? 1 : 1.4 - (G.night || 0) * .6) * (p.v > 2 ? 1.5 : 1); this.rain = Math.max(0, this.rain - dt * k / 150); this.sea = Math.max(0, this.sea - dt * k / 130); this.line = Math.max(0, this.line - dt * k * .004); if (!this.sea) this.line = 0 } if (was < .7 && this.rain >= .7) G.toast('Soaked to the skin', 'Your clothes dry faster indoors or in the sun');
    h.wet(this.rain, this.line / (h.g.scale.y || 1), this.sea); if ((this.t -= dt) < 0) { this.t = 1.2; if (!R) for (const o of G.life.peds) if (o.wet) o.wet(o.ww = fall > .05 ? Math.min(.9, (o.ww || 0) + .03 * fall) : Math.max(0, (o.ww || 0) - .008), 0, 0) }
    // drips from the elbows, the hem and the hair
    const m = this.much, S = R ? R.scene : G.scene; if (m > .35 && h.g.visible && !G.film?.on) { if ((this.d = (this.d || 0) - dt * m) < 0) { this.d = .09 + Math.random() * .16; const b = ['L_Forearm', 'R_Forearm', 'L_Hand', 'R_Hand', 'Pelvis', 'L_Calf', 'R_Calf', 'Head'][Math.random() * 8 | 0], q = h.B[b]; if (q) { q.getWorldPosition(V); this.D.push({ x: V.x + (Math.random() - .5) * .14, y: V.y - .06, z: V.z + (Math.random() - .5) * .14, v: 0 }) } } }
    if (this.D.length || this.M?.count) { if (!this.M) { this.M = new T.InstancedMesh(new T.SphereGeometry(.0055, 5, 4).scale(1, 2.2, 1), new T.MeshStandardMaterial({ color: '#dcecf2', roughness: .05, metalness: .1, transparent: true, opacity: .75 }), 24); this.M.frustumCulled = false } if (this.M.parent !== S) S.add(this.M); const g = p.y + .01, W = new T.Matrix4(); this.D = this.D.filter(d => { d.v += 9.8 * dt; d.y -= d.v * dt; return d.y > g }).slice(-24); this.D.forEach((d, i) => this.M.setMatrixAt(i, W.makeTranslation(d.x, d.y, d.z))); this.M.count = this.D.length; this.M.instanceMatrix.needsUpdate = true }
  }
}
