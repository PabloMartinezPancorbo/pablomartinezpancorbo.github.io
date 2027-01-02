// The room every robot stands in: light, floor, camera, touch. Any project can use it: new Stage(canvas), stage.robot(look, n), stage.follow(x, y, z, size), stage.render().
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'
import { color } from './ui.js'
import { Distances } from './distances.js'
import { Dimensions } from './dimensions.js'
import { Around } from './labels.js'
import { Weights } from './weights.js'
export { T }
const bytes = (b, K) => new K(Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer)
const COLD = new T.Color('#2c7fb0'), WARM = new T.Color('#f2c14e'), HOT = new T.Color('#ff2e63')
export const PINK = '#ff2e7e'

export class Stage {
  constructor(canvas) {
    this.c = canvas; const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.05
    this.scene = new T.Scene(); this.G = new T.Group(); /* turned when the ground slopes */ this.scene.add(this.G); this.cam = new T.PerspectiveCamera(32, 1, .01, 80); this.cam.up.set(0, 0, 1); this.turn = .9; this.tilt = .2; this.zoom = 1; this.at = new T.Vector3(0, 0, .6); this.size = 2; this.first = true
    this.room(); this.sun = new T.DirectionalLight('#fff6ec', 2.5); const s = this.sun; s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -.0004; s.shadow.normalBias = .012; s.shadow.radius = 5; this.rim = new T.DirectionalLight('#9fdcff', 1.6); this.scene.add(s, s.target, this.rim, this.rim.target)
    this.movers = []; this.floor(); this.sizes = new Dimensions(canvas); this.weights = new Weights(canvas); this.around = new Around(canvas.parentElement); this.touch(); this.arrows = Array.from({ length: 12 }, () => { const m = new T.MeshBasicMaterial({ color: PINK }), a = new T.Group(), rod = new T.Mesh(new T.CylinderGeometry(.013, .013, .3), m), tip = new T.Mesh(new T.ConeGeometry(.04, .1), m); tip.position.y = -.05; rod.position.y = -.25; a.add(rod, tip); a.visible = false; this.G.add(a); return a })
    matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { this.paint(); this.onscheme?.() })
  }
  room() { // soft boxes around the robot, for reflections: what a photo studio does
    const S = new T.Scene(), box = (w, h, x, y, z, v, c = '#fff') => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(v), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); S.add(m) }; S.add(new T.Mesh(new T.SphereGeometry(20, 16, 8), new T.MeshBasicMaterial({ color: new T.Color('#8fb3c0').multiplyScalar(.55), side: T.BackSide }))); box(8, 8, 0, 0, 9, 5); box(4, 7, 8, -3, 2, 6, '#fff3e4'); box(3, 7, -8, 3, 2, 4, '#bfe6ff'); box(7, 2, 0, 9, 1, 2.5)
    const p = new T.PMREMGenerator(this.r); this.scene.environment = p.fromScene(S, .03).texture; this.scene.environmentIntensity = .75; p.dispose()
  }
  floor() {
    const R = 10, g = new T.RingGeometry(.001, R, 72, 24), p = g.attributes.position, c = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)) / R, k = Math.max(0, 1 - r); c.set([1, 1, 1, k * k * (3 - 2 * k)], i * 4) } g.setAttribute('color', new T.BufferAttribute(c, 4)); const u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i), p.getY(i))
    this.ground = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: .82, metalness: 0, envMapIntensity: .5 })); this.ground.receiveShadow = true; this.ground.renderOrder = -2; this.G.add(this.ground); this.distances = new Distances(this.G); this.rings = this.distances.group; this.paint()
  }
  paint() { // a tile of one metre; the rings around the place where every test begins are in distances.js
    const S = this.surface || {}, A = this.r.capabilities.getMaxAnisotropy(), tex = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = A; return t }, ink = color('--soft'); this.ground.material.map?.dispose()
    this.ground.material.roughness = S.rough ?? .82; this.ground.material.envMapIntensity = S.shine ?? .5; this.ground.material.map = tex(512, (g, n) => { g.fillStyle = S.color || color('--floor'); g.fillRect(0, 0, n, n); if (S.grain) { const im = g.getImageData(0, 0, n, n), D = im.data; let q = 7; for (let i = 0; i < D.length; i += 4) { q = q * 16807 % 2147483647; const k = 1 + S.grain * (q / 2147483647 - .5); D[i] *= k; D[i + 1] *= k; D[i + 2] *= k } g.putImageData(im, 0, 0) } g.strokeStyle = ink; g.globalAlpha = .1; g.lineWidth = 2; for (const k of [.25, .5, .75]) { g.beginPath(); g.moveTo(k * n, 0); g.lineTo(k * n, n); g.moveTo(0, k * n); g.lineTo(n, k * n); g.stroke() } g.globalAlpha = .42; g.lineWidth = 5; g.strokeRect(0, 0, n, n) }); const m = this.ground.material.map; m.wrapS = m.wrapT = T.RepeatWrapping; m.repeat.setScalar((this.spread || 1) / (this.tile || 1)); this.ground.material.needsUpdate = true
    this.distances.paint()
  }
  // other ground: surface {color, rough, shine, grain}, spread: how much bigger the floor is, tile: metres from line to line, ring: metres from ring to ring
  lay(surface = null, spread = 1, tile = 1, ring = 1) { this.distances.lay(ring, 10 * spread); this.surface = surface; this.spread = spread; this.tile = tile; this.ground.scale.set(spread, spread, 1); this.paint() }
  shape(p) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.from(bytes(p.p, Int16Array), a => a * p.scale), 3)); g.setAttribute('normal', new T.BufferAttribute(bytes(p.m, Int8Array), 3, true)); g.setIndex(new T.BufferAttribute(bytes(p.i, p.wide ? Uint32Array : Uint16Array), 1)); return g }
  paintjob([r, g, b, a = 1]) { const c = new T.Color().setRGB(r, g, b, T.SRGBColorSpace), dark = Math.max(r, g, b) < .2; if (dark) c.lerp(new T.Color('#54646c'), .22) /* black parts must not vanish in a dark room */; return new T.MeshPhysicalMaterial({ color: c, roughness: dark ? .5 : .38, metalness: dark ? .25 : .08, clearcoat: dark ? 0 : .35, clearcoatRoughness: .3, transparent: a < 1, opacity: a }) }
  robot(look, n) { const g = new T.Group(), parts = Array.from({ length: n }, (_, i) => { const o = new T.Group(); o.userData.b = i; g.add(o); return o }); for (const p of look) { const m = new T.Mesh(this.shape(p), this.paintjob(p.rgba)); m.castShadow = m.receiveShadow = true; m.userData.was = m.material.color.clone(); parts[p.body].add(m) } this.add(g); this.movers.push(...parts); return { group: g, parts } }
  tint(part, v) { part.traverse(m => { if (!m.userData.was) return; const c = m.material.color; if (v == null) c.copy(m.userData.was); else { const k = Math.max(0, Math.min(1, v)); k < .6 ? c.lerpColors(COLD, WARM, k / .6) : c.lerpColors(WARM, HOT, (k - .6) / .4) } }) }
  solid(geometry, c, o = {}) { const m = new T.Mesh(geometry, new T.MeshStandardMaterial({ color: c, roughness: .7, ...o })); m.castShadow = m.receiveShadow = true; return m }
  add(o, moves) { this.G.add(o); (this.props ||= []).push(o); if (moves) this.movers.push(o); return o }
  drop(o) { if (!o) return; o.parent?.remove(o); this.props = this.props.filter(x => x != o); o.traverse(q => { q.geometry?.dispose(); q.material?.map?.dispose(); q.material?.dispose?.(); this.movers = this.movers.filter(x => x != q) }) }
  clear() { this.sizes.clear(); this.weights.clear(); this.scene.environmentIntensity = .75; for (const o of [...this.props || []]) this.drop(o); this.movers = []; this.G.quaternion.identity(); this.arrows.forEach(a => a.visible = false); this.ground.visible = this.rings.visible = true; this.ground.position.z = 0; this.rings.position.z = .0015; this.first = true; this.lay(); this.ontap = null; this.onscheme = null; this.size0 = null }
  put(o, X, Q, b) { o.position.set(X[b * 3], X[b * 3 + 1], X[b * 3 + 2]); o.quaternion.set(Q[b * 4 + 1], Q[b * 4 + 2], Q[b * 4 + 3], Q[b * 4]) }
  arrow(i, p, dir, len = 1) { const a = this.arrows[i]; if (!a) return; a.visible = !!p; if (!p) return; const v = new T.Vector3(...dir).normalize(); a.scale.setScalar(len); a.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v); a.position.set(...p).addScaledVector(v, -.1 * len) }
  // show how high, wide and deep these parts are together; see dimensions.js
  measure(parts, lead, scale) { this.sizes.measure(parts, lead, scale) }
  // show what it weighs and carries; see weights.js
  weigh(machine) { this.weights.weigh(machine) }
  // sizes from afar, the weight of each part from close by; each can be switched off
  shows = { size: true, weight: true }
  words(width, height) {
    const now = performance.now(), passed = Math.min(.1, Math.max(0, (now - (this.wordsAt ?? now)) / 1000)), around = { width, height, now, passed, taken: this.around.at(now) }
    this.wordsAt = now
    const close = this.weights.step(this.zoom)
    this.sizes.update(this.G, this.cam, around, this.shows.size && !(close && this.shows.weight))
    this.weights.svg.style.display = this.shows.weight ? '' : 'none'
    if (this.sizes.extent && this.shows.weight) this.weights.update(this.cam, this.sizes.extent, around)
  }
  // what the camera looks at, and how much of it must fit
  follow(x, y, z, size, speed = 0) { this.to = new T.Vector3(x, y, z); this.size = size; this.pace = speed }
  render() {
    const c = this.c, w = c.clientWidth, h = c.clientHeight, q = Math.min(2, devicePixelRatio || 1); if (!w || !h) return; if (this.w != w || this.h != h || this.q != q) { this.w = w; this.h = h; this.q = q; this.r.setPixelRatio(q); this.r.setSize(w, h, false); this.cam.aspect = w / h }
    this.G.updateMatrixWorld(true); if (this.to) { const o = this.to.clone().applyMatrix4(this.G.matrixWorld); this.first ? this.at.copy(o) : this.at.lerp(o, Math.min(.6, .12 + .16 * this.pace)); this.first = false } const L = this.at, far = this.size * this.zoom * 1.95 * Math.max(1, .92 * h / w), k = Math.cos(this.tilt); this.cam.position.set(L.x + Math.cos(this.turn) * far * k, L.y - Math.sin(this.turn) * far * k, L.z + far * Math.sin(this.tilt)); if (this.cam.position.z < this.ground.position.z + .06 * this.size) this.cam.position.z = this.ground.position.z + .06 * this.size; this.cam.lookAt(L); this.cam.near = far * .02; this.cam.far = far + 30; this.cam.updateProjectionMatrix()
    const e = this.size * .95, s = this.sun; s.position.set(L.x + e * .9, L.y - e * 1.1, L.z + e * 2.6); s.target.position.copy(L); const v = s.shadow.camera; v.left = v.bottom = -e; v.right = v.top = e; v.near = .01; v.far = e * 6; v.updateProjectionMatrix(); this.rim.position.set(L.x - Math.cos(this.turn) * 3, L.y + Math.sin(this.turn) * 3, L.z + 2.4); this.rim.target.position.copy(L)
    const F = this.ground, M = this.to || L; const u = this.tile || 1; F.position.x = Math.round(M.x / u) * u; F.position.y = Math.round(M.y / u) * u; this.distances.update(M.x, M.y, this.cam.getWorldDirection(new T.Vector3())); this.r.render(this.scene, this.cam); this.words(w, h)
  }
  hit(x, y) { const b = this.c.getBoundingClientRect(), r = this.ray ||= new T.Raycaster; r.setFromCamera(new T.Vector2((x - b.x) / b.width * 2 - 1, 1 - (y - b.y) / b.height * 2), this.cam); const all = r.intersectObjects(this.props || [], true).filter(h => h.object.visible && !h.object.userData.ghost), h = all[0] || r.intersectObject(this.ground)[0]; if (!h) return null; const back = this.G.quaternion.clone().invert(), dir = r.ray.direction.clone().applyQuaternion(back), point = this.G.worldToLocal(h.point.clone()); let o = h.object; while (o && o.userData.b == null && o.userData.name == null) o = o.parent; return { body: o?.userData.b, name: o?.userData.name ?? (h.object == this.ground ? 'floor' : ''), point: point.toArray(), dir: dir.toArray() } }
  touch() { // tap: do something there. Drag: look around. Two fingers or the wheel: closer
    const c = this.c, P = new Map; let moved = 0, gap = 0; const spread = () => { const [a, b] = [...P.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) }; c.onpointerdown = e => { c.setPointerCapture(e.pointerId); if (!P.size) moved = 0; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size == 2) { gap = spread(); moved = 99 } }
    c.onpointermove = e => { const p = P.get(e.pointerId); if (!p) return; const x = e.clientX - p[0], y = e.clientY - p[1]; if (moved < 7) { moved = Math.max(moved, Math.hypot(x, y)); if (moved < 7) return } P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size == 2) { const g = spread(); this.zoom = Math.max(.35, Math.min(3, this.zoom * gap / g)); gap = g } else if (P.size == 1) { this.turn += x * .009; this.tilt = Math.max(-.02, Math.min(1.45, this.tilt + y * .007)) } }
    c.onpointerup = e => { const was = P.delete(e.pointerId); if (was && moved < 7 && !P.size) this.tap(e.clientX, e.clientY) }; c.onpointercancel = e => P.delete(e.pointerId); c.addEventListener('wheel', e => { e.preventDefault(); this.zoom = Math.max(.35, Math.min(3, this.zoom * Math.exp(e.deltaY * .001))) }, { passive: false })
  }
  tap(x, y) { const h = this.hit(x, y); if (h) this.ontap?.(h) }
}
