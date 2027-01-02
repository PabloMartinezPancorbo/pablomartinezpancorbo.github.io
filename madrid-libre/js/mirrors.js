// Mirrors that show who is in front of them. A room takes one still picture for its mirrors when it is built; here the wall of mirrors you are closest to is drawn live, with you and everybody else in it.
import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
const v = new T.Vector3(), n = new T.Vector3(), c = new T.Vector3(), size = new T.Vector2();
// mirrors that stand side by side on one wall are one wall of mirrors
export function walls(list) {
  const out = [];
  for (const m of list) {
    const p = m.geometry.parameters, a = m.rotation.y, nx = Math.sin(a), nz = Math.cos(a), ux = nz, uz = -nx, u = m.position.x * ux + m.position.z * uz, d = m.position.x * nx + m.position.z * nz, W = { a, d, u0: u - p.width / 2, u1: u + p.width / 2, y0: m.position.y - p.height / 2, y1: m.position.y + p.height / 2, all: [m] };
    const o = out.find(o => Math.abs(o.a - a) < .01 && Math.abs(o.d - d) < .03 && W.u0 < o.u1 + .45 && W.u1 > o.u0 - .45);
    if (o) { o.u0 = Math.min(o.u0, W.u0); o.u1 = Math.max(o.u1, W.u1); o.y0 = Math.min(o.y0, W.y0); o.y1 = Math.max(o.y1, W.y1); o.all.push(m) } else out.push(W);
  }
  for (const o of out) { const nx = Math.sin(o.a), nz = Math.cos(o.a), u = (o.u0 + o.u1) / 2; o.x = nx * o.d + nz * u; o.z = nz * o.d - nx * u; o.y = (o.y0 + o.y1) / 2; o.w = o.u1 - o.u0; o.h = o.y1 - o.y0 }
  return out;
}
export class LiveMirror {
  constructor(G) { this.G = G; this.m = null; this.on = null }
  step(R) {
    const L = R?.mirrors, p = this.G.pl; let best = null, bd = 9;
    if (L) for (const w of L) { const d = Math.hypot(p.x - w.x, p.z - w.z) - w.w / 2, front = (p.x - w.x) * Math.sin(w.a) + (p.z - w.z) * Math.cos(w.a); if (front > 0 && d < bd) { bd = d; best = w } }
    if (best === this.on && (!best || this.m.parent === R.scene)) return;
    this.on = best; if (!best) { this.m?.removeFromParent(); return }
    if (!this.m) { const k = this.G.q.hi ? 1 : this.G.q.post ? .7 : .5; this.m = new Reflector(new T.PlaneGeometry(1, 1), { clipBias: .002, color: 0x80878a, textureWidth: 16, textureHeight: 16, multisample: this.G.q.post ? 2 : 0 }); this.G.ren.getDrawingBufferSize(size); this.m.getRenderTarget().setSize(Math.round(size.x * k), Math.round(size.y * k)); this.m.castShadow = false }
    this.m.position.set(best.x + Math.sin(best.a) * .006, best.y, best.z + Math.cos(best.a) * .006); this.m.rotation.y = best.a; this.m.scale.set(best.w, best.h, 1); R.scene.add(this.m);
  }
}
