// Petanca under the plane trees by the Retiro: a gravel court, steel boules, the little wooden jack and a neighbour who has played here for years.
// Tap once to fix the direction and once more for the strength. Whoever is not closest throws next; a short game, first to 7.
import * as T from 'three';
import { ROOMS, Room } from './rooms.js';
import { play } from './games.js';
const R_B = .047, R_J = .03, SLOW = 2.4, Z0 = 6, WIDE = 2, END = -8, cl = (v, a, b) => Math.max(a, Math.min(b, v)), gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * .8;
export function step(B, dt) { // one step of the rolling boules on gravel: friction and knocks. Pure numbers
  for (const b of B) { if (b.air) continue; const v = Math.hypot(b.vx, b.vz); if (v <= 0) continue; const k = Math.max(0, v - SLOW * dt) / v; b.vx *= k; b.vz *= k; b.x += b.vx * dt; b.z += b.vz * dt; if (Math.abs(b.x) > WIDE - b.r) { b.x = Math.sign(b.x) * (WIDE - b.r); b.vx *= -.3 } if (b.z < END + b.r) { b.z = END + b.r; b.vz *= -.3 } }
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; if (a.air || b.air) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), m = a.r + b.r; if (d >= m || d < 1e-6) continue; const nx = dx / d, nz = dz / d, over = m - d, wa = b.m / (a.m + b.m), wb = 1 - wa; a.x -= nx * over * wa; a.z -= nz * over * wa; b.x += nx * over * wb; b.z += nz * over * wb; const rel = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (rel >= 0) continue; const p = -1.7 * rel / (1 / a.m + 1 / b.m); a.vx -= p / a.m * nx; a.vz -= p / a.m * nz; b.vx += p / b.m * nx; b.vz += p / b.m * nz }
}
export function points(B, jack) { // who is closest, and with how many boules before the other side has one
  const d = B.filter(b => b.side != null).map(b => [Math.hypot(b.x - jack.x, b.z - jack.z), b.side]).sort((a, b) => a[0] - b[0]); if (!d.length) return [0, 0]; const w = d[0][1]; let n = 0; while (n < d.length && d[n][1] == w) n++; return [w, n];
}
const canvas = (w, h, f, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t };
const steel = side => new T.MeshStandardMaterial({ color: side ? '#6d6a64' : '#c9ced4', metalness: .9, roughness: .32 });
function boules(R, rival) {
  const G = R.G, S = R.scene, own = t => (R.trash.push(t), t), geo = own(new T.SphereGeometry(R_B, 20, 14)), jg = own(new T.SphereGeometry(R_J, 14, 10)), M = [own(steel(0)), own(steel(1))], wood = own(new T.MeshStandardMaterial({ color: '#d8452e', roughness: .5 }));
  const mark = new T.Mesh(own(new T.RingGeometry(.16, .21, 28).rotateX(-Math.PI / 2)), own(new T.MeshBasicMaterial({ color: '#ffe36a', transparent: true, opacity: .9, depthWrite: false }))), arrow = new T.Group(); arrow.add(new T.Mesh(own(new T.PlaneGeometry(.06, 2.4).rotateX(-Math.PI / 2).translate(0, 0, -1.4)), mark.material)); arrow.position.set(0, .02, Z0); mark.visible = arrow.visible = false; S.add(mark, arrow);
  let B = [], jack = null, hud = null; const s = { mode: '', pts: [0, 0], left: [3, 3], turn: 0, t: 0, a: 0, d: 6, wait: 0 };
  const add = (x, z, side) => { const b = { x, z, vx: 0, vz: 0, r: side == null ? R_J : R_B, m: side == null ? .12 : .7, side, mesh: new T.Mesh(side == null ? jg : geo, side == null ? wood : M[side]) }; b.mesh.castShadow = true; b.mesh.position.set(x, b.r + .012, z); S.add(b.mesh); B.push(b); return b };
  const clear = () => { for (const b of B) S.remove(b.mesh); B = [] };
  const text = () => { hud.textContent = `${G.tr('You')} ${s.pts[0]} · ${G.tr(rival)} ${s.pts[1]} — ${G.tr(s.turn ? 'Their throw' : 'Your throw')} (${s.left[s.turn]})` };
  const round = () => { clear(); jack = add((Math.random() - .5) * 2, Z0 - 6 - Math.random() * 3.5, null); s.left = [3, 3]; turn(s.turn) };
  const turn = side => { s.turn = side; s.mode = side ? 'think' : 'dir'; s.t = 0; s.wait = side ? 1.3 : 0; text() };
  const fling = (side, ang, dist) => { // lofted two thirds of the way, then it rolls
    const b = add(0, Z0, side), dx = Math.sin(ang), dz = -Math.cos(ang); b.air = { t: 0, T: .55 + dist * .045, x: dx * dist * .66, z: Z0 + dz * dist * .66, v: Math.sqrt(2 * SLOW * dist * .34), dx, dz }; s.left[side]--; s.mode = 'roll'; G.snd.burst(0, .06, 900, .08); text();
  };
  const closer = () => { const [w] = points(B, jack); return s.left[0] && s.left[1] ? 1 - w : s.left[0] ? 0 : s.left[1] ? 1 : -1 };
  const end = () => {
    const [w, n] = points(B, jack); s.pts[w] += n; G.snd.chime(w ? [330, 262] : [523, 784]); G.toast(w ? 'Points to them' : 'Points to you', `+${n}`);
    if (s.pts[w] >= 7) { const won = !w; G.morale?.(won ? 8 : 3); stop(); return G.toast(won ? 'You win at petanca' : 'You lose at petanca', `${s.pts[0]} – ${s.pts[1]}`) }
    s.turn = w; s.mode = 'count'; s.wait = 2.2; text();
  };
  const think = () => { // the neighbour draws close to the jack, or knocks your boule away when it sits too well
    const best = B.filter(b => b.side === 0).sort((a, b) => Math.hypot(a.x - jack.x, a.z - jack.z) - Math.hypot(b.x - jack.x, b.z - jack.z))[0], shoot = best && Math.hypot(best.x - jack.x, best.z - jack.z) < .3 && Math.random() < .4, t = shoot ? best : jack, ang = Math.atan2(t.x, Z0 - t.z) + gauss() * (shoot ? .02 : .04), d = Math.hypot(t.x, Z0 - t.z) + (shoot ? 1.2 : 0) + gauss() * .55; fling(1, ang, d);
  };
  const start = () => { play(R, me); s.pts = [0, 0]; s.turn = 0; hud = document.createElement('div'); hud.style.cssText = 'position:fixed;left:50%;top:max(64px,calc(env(safe-area-inset-top) + 58px));transform:translateX(-50%);z-index:12;padding:8px 14px;border-radius:12px;background:rgba(13,20,34,.82);color:#fff;font:600 15px/1.35 system-ui,sans-serif;text-align:center;pointer-events:none;max-width:92vw'; document.body.append(hud); G.hero.g.visible = false; round(); G.toast('Petanca', 'Closest to the little ball scores. First to 7.') };
  const stop = () => { if (!s.mode) return; s.mode = ''; hud?.remove(); clear(); mark.visible = arrow.visible = false; G.hero.g.visible = true; R.only = null; R.games_.on = null };
  const me = {
    stop, extra: () => [...(s.mode == 'dir' ? [{ k: 'E', t: 'Aim', f: () => { s.mode = 'pow'; s.t = 0 } }] : s.mode == 'pow' ? [{ k: 'E', t: 'Throw', f: () => fling(0, s.a + gauss() * .012, s.d + gauss() * .18) }] : []), { k: 'F', t: 'Leave the game', f: stop }],
    drive(dt) {
      dt = Math.min(dt, .05); s.t += dt; arrow.visible = s.mode == 'dir' || s.mode == 'pow'; mark.visible = s.mode == 'pow';
      if (s.mode == 'dir') { s.a = Math.sin(s.t * 1.3) * .24; arrow.rotation.y = -s.a }
      if (s.mode == 'pow') { s.d = 7.75 + Math.sin(s.t * 1.7 - Math.PI / 2) * 3.75; mark.position.set(Math.sin(s.a) * s.d, .025, Z0 - Math.cos(s.a) * s.d) }
      if (s.mode == 'think' && (s.wait -= dt) <= 0) think();
      if (s.mode == 'count' && (s.wait -= dt) <= 0) round();
      if (s.mode != 'roll') return;
      for (const b of B) if (b.air) { const a = b.air; a.t = Math.min(1, a.t + dt / a.T); b.x = a.x * a.t; b.z = Z0 + (a.z - Z0) * a.t; b.y = 1.05 * (1 - a.t) + 5.2 * a.t * (1 - a.t) * .3 * a.T; if (a.t == 1) { b.air = null; b.y = 0; b.vx = a.dx * a.v; b.vz = a.dz * a.v; G.snd.burst(0, .07, 260, .3) } }
      let moving = false, knock = 0; const before = B.map(b => b.vx * b.vx + b.vz * b.vz); step(B, dt / 2); step(B, dt / 2);
      B.forEach((b, i) => { if (b.air || Math.hypot(b.vx, b.vz) > .02) moving = true; if (!b.air && b.vx * b.vx + b.vz * b.vz > before[i] + .2) knock = 1; b.mesh.position.set(b.x, b.r + .012 + (b.y || 0), b.z); b.mesh.rotation.x -= b.vz * dt / b.r; b.mesh.rotation.z -= b.vx * dt / b.r }); if (knock) G.snd.burst(0, .04, 2600, .35);
      if (!moving) { const n = closer(); n < 0 ? end() : turn(n) }
    },
    eye(cam) { const j = jack || { x: 0, z: -2 }, near = s.mode == 'roll' || s.mode == 'count'; if (cam.fov != 44) { cam.fov = 44; cam.updateProjectionMatrix() } if (near) { cam.position.set(j.x * .6 + .7, 2, j.z + 2.7); cam.lookAt(j.x * .7, 0, j.z - .1) } else { cam.position.set(.2, 2.25, Z0 + 2.2); cam.lookAt(j.x * .3, 0, (Z0 + j.z) / 2 - 1) } },
    get state() { return { ...s, balls: B.map(b => [+b.x.toFixed(2), +b.z.toFixed(2), b.side]), jack: jack && [+jack.x.toFixed(2), +jack.z.toFixed(2)] } }
  };
  R.use(0, Z0 + 1.1, 'Play petanca', start, 1.4); return R.petanca_ = me;
}
ROOMS.petanca = [22, 30, 30, 'tile', '#d8c8a0'];
Room.prototype.petanca = function () {
  const R = this, G = R.G, S = R.scene, trash = R.trash = [], own = t => (trash.push(t), t), ph = o => own(new T.MeshStandardMaterial(o)), add = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(own(g), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; S.add(o); return o };
  R.title = 'Petanca by the Retiro'; R.lim = [-10, -13.5, 10, 14.4]; const h = G.hour ?? 12, night = h > 20.5 || h < 7.5, sk = night ? '#1a2546' : '#b9d6ee'; S.background = new T.Color(sk); S.fog = new T.Fog(sk, 34, 90);
  const grain = (base, dots, n, rx, ry) => own(canvas(512, 512, x => { x.fillStyle = base; x.fillRect(0, 0, 512, 512); for (let i = 0; i < n; i++) { x.fillStyle = dots[i % dots.length]; const r = 1 + Math.random() * 2.4; x.fillRect(Math.random() * 512, Math.random() * 512, r, r) } }, rx, ry));
  add(new T.PlaneGeometry(22, 30).rotateX(-Math.PI / 2), ph({ map: grain('#a99a74', ['#8a7c58', '#c3b48c', '#716448'], 9000, 7, 10), roughness: 1 }), 0, .006);
  add(new T.PlaneGeometry(WIDE * 2, Z0 + 1.6 - END).rotateX(-Math.PI / 2), ph({ map: grain('#c9b892', ['#a8956c', '#e0d2ae', '#8d7c5a', '#efe6cc'], 14000, 2, 7), roughness: 1 }), 0, .012, (Z0 + 1.6 + END) / 2);
  const board = ph({ color: '#7a5534', roughness: .8 }); for (const s of [-1, 1]) add(new T.BoxGeometry(.09, .12, Z0 + 1.6 - END), board, s * (WIDE + .045), .06, (Z0 + 1.6 + END) / 2); add(new T.BoxGeometry(WIDE * 2 + .18, .12, .09), board, 0, .06, END - .045);
  add(new T.TorusGeometry(.27, .012, 6, 32).rotateX(Math.PI / 2), ph({ color: '#f4f0e0' }), 0, .02, Z0);
  const bark = ph({ map: own(canvas(256, 512, x => { x.fillStyle = '#b9b39a'; x.fillRect(0, 0, 256, 512); for (let i = 0; i < 90; i++) { x.fillStyle = ['#8f8a6c', '#d8d3bb', '#a7a57f', '#6f6a54'][i % 4]; x.beginPath(); x.ellipse(Math.random() * 256, Math.random() * 512, 6 + Math.random() * 20, 10 + Math.random() * 34, Math.random(), 0, 7); x.fill() } }, 2, 2)), roughness: .95 }), leaves = own(new T.CircleGeometry(.17, 6).scale(1, .68, 1)), green = ph({ color: '#ffffff', side: 2, roughness: .8 });
  const spots = [[-5, -9], [5.2, -7], [-5.4, -2], [5, 0], [-5.1, 5], [5.4, 7], [-3.5, -12], [3, -12.5], [-8.5, 2], [8.6, -3], [-8, 11], [8, 12]], N = G.q.post ? 900 : 420, crown = new T.InstancedMesh(leaves, green, spots.length * N), o = new T.Object3D(), c = new T.Color(); let k = 0;
  for (const [x, z] of spots) { add(new T.CylinderGeometry(.17, .27, 4.2, 12), bark, x, 2.1, z); for (const s of [-1, 1]) add(new T.CylinderGeometry(.07, .13, 1.9, 8), bark, x + s * .5, 4.6, z).rotation.z = -s * .6; for (let i = 0; i < N; i++) { const u = Math.random() * 6.283, v = Math.acos(Math.random() * 2 - 1), r = Math.cbrt(Math.random()) * 2.4; o.position.set(x + Math.sin(v) * Math.cos(u) * r, 5.7 + Math.cos(v) * r * .62, z + Math.sin(v) * Math.sin(u) * r); o.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); o.updateMatrix(); crown.setMatrixAt(k, o.matrix); crown.setColorAt(k++, c.setHSL(.22 + Math.random() * .07, .5, .24 + Math.random() * .2)) } R.cols.push([x - .3, z - .3, x + .3, z + .3]) }
  crown.castShadow = true; S.add(crown); trash.push({ dispose: () => crown.dispose() });
  const hedge = ph({ map: grain('#3e5a2c', ['#557a38', '#2c4220', '#6d9048'], 7000, 10, 1), roughness: 1 }); for (const [w, d, x, z] of [[22, .6, 0, -14.6], [.6, 30, -10.7, 0], [.6, 30, 10.7, 0]]) add(new T.BoxGeometry(w, 1.5, d), hedge, x, .75, z);
  for (const [x, a] of [[-3.4, Math.PI / 2], [3.4, -Math.PI / 2]]) for (const z of [-3, 3.4]) { for (let i = 0; i < 3; i++) add(new T.BoxGeometry(.13, .04, 1.7), board, x + Math.sign(x) * i * .15, .45, z); for (let i = 0; i < 2; i++) add(new T.BoxGeometry(.04, .13, 1.7), board, x + Math.sign(x) * .48, .68 + i * .18, z); for (const e of [-.75, .75]) add(new T.BoxGeometry(.5, .45, .07), ph({ color: '#25282c', metalness: .6, roughness: .5 }), x + Math.sign(x) * .17, .22, z + e); R.cols.push([Math.min(x - .1, x + Math.sign(x) * .55), z - .9, Math.max(x - .1, x + Math.sign(x) * .55), z + .9]) }
  S.add(new T.HemisphereLight(night ? '#8f9fd8' : '#e4f2ff', '#a4916a', night ? 1 : 1.5)); const sun = new T.DirectionalLight(night ? '#aebcff' : '#fff1d4', night ? .6 : 2.2); sun.position.set(-9, 18, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 16, bottom: -16, far: 50 }); sun.shadow.normalBias = .03; S.add(sun);
  R.who('m2', 1.72, Z0 + .1, Math.PI + .7, 'stand', { look: { top: '#5b6b4a', leg: '#3a3f48' } }); boules(R, 'Neighbour');
};
// the spot in the street: a sign and a few boules left on the ground, made when you first come near
export class Court {
  constructor(G) { this.G = G; this.t = 0; this.done = false }
  tick(dt) {
    const G = this.G; if (this.done || G.room || (this.t -= dt) > 0) return; this.t = 1; const at = this.at ||= G.world.ll(40.4189, -3.6858); if (Math.hypot(at[0] - G.pl.x, at[1] - G.pl.z) > 130) return;
    const free = (x, z) => { const q = { x, z }; G.world.collide(q, 1.2, G.world.gh(x, z) + .5); return Math.hypot(q.x - x, q.z - z) < .05 }; let p = G.space.foot(at[0], at[1]); for (let i = 0; i < 60 && !free(p.x, p.z); i++) p = { x: at[0] + Math.cos(i * 2.4) * (1 + i * .25), z: at[1] + Math.sin(i * 2.4) * (1 + i * .25) };
    const y = G.world.gh(p.x, p.z), g = new T.Group(), post = new T.MeshStandardMaterial({ color: '#25282c', metalness: .5, roughness: .5 }); g.position.set(p.x, y, p.z);
    const face = canvas(512, 256, x => { x.fillStyle = '#1f5c3a'; x.fillRect(0, 0, 512, 256); x.strokeStyle = '#f2e9c8'; x.lineWidth = 10; x.strokeRect(12, 12, 488, 232); x.fillStyle = '#f2e9c8'; x.textAlign = 'center'; x.font = '800 100px Georgia'; x.fillText('PETANCA', 256, 130); x.font = '600 40px Arial'; x.fillText('Club del barrio', 256, 200) });
    for (const x of [-.5, .5]) { const m = new T.Mesh(new T.CylinderGeometry(.03, .03, 1.7, 8), post); m.position.set(x, .85, 0); g.add(m) }
    for (const s of [1, -1]) { const m = new T.Mesh(new T.PlaneGeometry(1.15, .58), new T.MeshStandardMaterial({ map: face, roughness: .7 })); m.position.set(0, 1.45, s * .02); if (s < 0) m.rotation.y = Math.PI; g.add(m) }
    const ball = steel(0); for (const [x, z] of [[-.3, .7], [.15, .9], [.42, .62]]) { const m = new T.Mesh(new T.SphereGeometry(R_B * 1.3, 14, 10), ball); m.position.set(x, .05, z); m.castShadow = true; g.add(m) }
    G.scene.add(g); G.world.addCirc(p.x - .5, p.z, .08, 1); G.world.addCirc(p.x + .5, p.z, .08, 1); (G.spots ||= []).push({ x: p.x, z: p.z, r: 2.4, t: 'Play petanca', f: () => G.enter('petanca', { keep: 1 }) }); this.done = true; this.p = p;
  }
}
