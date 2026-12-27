// Three ways to see the factory: on foot, as an eagle, or flying a small drone beside the orders. The drone and its flight come from Madrid Libre.
import { Drone } from '../ml/fly.js';
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
export const VIEWS = { walk: 'Walk', orders: 'Eagle', drone: 'Drone' }; // each view and the panel it belongs to
// what the drone can bump into: the same boxes that the camera and the walker use
const air = W => ({ lim: [-45.5, -43, 50, 42], top: 22, gh: (x, z) => W.y(x, z) + .02,
  roof(x, z) { let r = -1; for (const b of W.box) if (!b[5] && b[4] > r && x > b[0] - .25 && x < b[1] + .25 && z > b[2] - .25 && z < b[3] + .25) r = b[4]; return r },
  collide(p, r) { let hit = false; for (const b of W.box) { const lo = b[5] || -1; if (p.y > b[4] - (b[5] ? 0 : .7) || p.y + .35 < lo) continue; const nx = cl(p.x, b[0], b[1]), nz = cl(p.z, b[2], b[3]), dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz); if (d >= r) continue; hit = true; if (d > 1e-4) { p.x = nx + dx / d * r; p.z = nz + dz / d * r } else if (b[5]) { if (p.y > (lo + b[4]) / 2) p.y = b[4]; else p.y = lo - .36 } else { const q = [[p.x - b[0], -1, 0], [b[1] - p.x, 1, 0], [p.z - b[2], 0, -1], [b[3] - p.z, 0, 1]].sort((a, c) => a[0] - c[0])[0]; p.x += q[1] * (q[0] + r); p.z += q[2] * (q[0] + r) } } return hit } });
export class Pilot {
  constructor(scene, W) { this.W = W; this.d = new Drone(scene, air(W)); this.d.x = null; this.look = this.tilt = 0; this.idle = 9 }
  up(x, z, yaw) { const d = this.d; d.x = x; d.z = z; d.y = this.W.y(x, z) + 1.2; d.yaw = yaw; d.sp = .6; d.vx = d.vz = d.pit = d.rol = d.st = 0; d.vy = 2.6 }
  drag(dx, dy) { this.look -= dx * .28; this.tilt = cl(this.tilt + dy * .2, -14, 50); this.idle = 0 }
  tick(dt, i) { const d = this.d; d.fly(dt, i); if ((this.idle += dt) > 1.1) { const k = Math.exp(-dt * 3); this.look = Math.atan2(Math.sin(this.look * Math.PI / 180), Math.cos(this.look * Math.PI / 180)) * 180 / Math.PI * k; this.tilt *= k } } // after a moment the picture swings back behind the drone
  get speed() { return Math.hypot(this.d.vx, this.d.vz) }
}
// a round pad under a thumb: calls move(x, y) with -1…1 both ways, and 0, 0 when let go
export function stick(el, move) {
  const kn = el.firstElementChild; let id = null; const mv = e => { const b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 2 - 1, y = (e.clientY - b.top) / b.height * 2 - 1, l = Math.max(1, Math.hypot(x, y)); move(x / l, y / l); kn.style.transform = `translate(${x / l * 34}px,${y / l * 34}px)` }, up = () => { id = null; move(0, 0); kn.style.transform = '' };
  el.onpointerdown = e => { id = e.pointerId; el.setPointerCapture(id); mv(e) }; el.onpointermove = e => { if (e.pointerId == id) mv(e) }; el.onpointerup = el.onpointercancel = el.onlostpointercapture = up; return up
}
// a button that works while the other thumb is still on a pad, or has only just left it: phones send no click then
export function press(el, f) { let d = null, last = -1e9; const at = e => e.target.closest('button'); el.addEventListener('pointerdown', e => { d = at(e) }); el.addEventListener('pointerup', e => { const b = at(e); if (b && b == d) { last = performance.now(); f(b) } d = null }); el.addEventListener('click', e => { const b = at(e); if (b && performance.now() - last > 600) f(b) }) }
