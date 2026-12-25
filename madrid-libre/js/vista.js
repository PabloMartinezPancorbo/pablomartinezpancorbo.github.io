// The city behind the windows of a tower: not a picture of it but the city itself, drawn from where you stand, with its traffic, its lights and the hour of the day.
import * as T from 'three';
export class Vista {
  constructor(G, o) { // x, z, y: the middle of the room in the city; a: the way its front faces; own: where the tower itself stands, which is not drawn from inside
    Object.assign(this, o); this.G = G; this.cam = new T.PerspectiveCamera(60, 1, .12, 9000); this.q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), o.a); this.p = new T.Vector3(); this.off = new T.Vector3(o.x, o.y, o.z); this.t = 0; this.st = 0; this.own = []; for (const l of G.barrios.L) for (const m of l.g?.children || []) if (Math.hypot(m.position.x - o.own.x, m.position.z - o.own.z) < 2) this.own.push(m); this.was = G.sky.sun.shadow.autoUpdate; if (o.y - G.world.hz(o.x, o.z) > 20) { G.sky.sun.shadow.autoUpdate = false; G.sky.sun.shadow.needsUpdate = true } this.place(G.cam)
  }
  place(c) { this.p.copy(c.position).applyQuaternion(this.q).add(this.off); const v = this.cam; v.position.copy(this.p); v.quaternion.copy(this.q).multiply(c.quaternion); v.fov = c.fov; v.aspect = c.aspect; v.updateProjectionMatrix(); v.updateMatrixWorld() }
  hide(v) { for (const m of this.own) m.visible = v }
  render(ren, scene, to = null) { this.place(this.G.cam); this.hide(false); const a = ren.autoClear; ren.autoClear = true; ren.setRenderTarget(to); ren.render(scene, this.cam); ren.autoClear = a; this.hide(true) }
  update(dt) { // the world goes on: cars drive, lights change, night falls
    const G = this.G, c = G.cam.position, x = c.x, y = c.y, z = c.z; this.place(G.cam); c.copy(this.p); try { G.outside(dt, this.st += dt); if ((this.t -= dt) < 0) { this.t = .25; const L = G.life; if (L.cars.filter(v => v.ai == 'traffic').length < G.q.cars) L.spawnCar(this.off) } for (const v of G.life.cars) if (v.ai == 'traffic') { G.life.traffic(v, dt, G.now); if (Math.hypot(v.x - this.off.x, v.z - this.off.z) > G.q.spawn + 60 && !v.keep) v.dispose() } if (this.low) { for (const o of G.life.peds) G.life.ped(o, dt); G.life.peds = G.life.peds.filter(o => !o.gone) } G.life.cars = G.life.cars.filter(v => !v.dead) } finally { c.set(x, y, z) }
  }
  dispose() { this.hide(true); this.G.sky.sun.shadow.autoUpdate = this.was; this.G.world.lx = null }
}
