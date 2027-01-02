// A data centre on Calle de Albasanz, where Madrid's real cluster of them stands (the operator is invented). Reception and mantrap, a hall of racks with closed cold aisles,
// cooling units, the electrical room with its batteries, the generator hall and the operations centre. Staff find their rounds here (trades.js); visitors can walk it and read how it works.
import * as T from 'three';
import { ROOMS, Room } from './rooms.js';
import { ll } from './world.js';
const PI = Math.PI, RACK = .6, N = 30, X0 = -12.6, ROWS = [[-8.4, 1], [-6, -1], [-1.4, 1], [1, -1]], AISLES = [-7.2, -.2];
const tex = (w, h, f, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t };
// where each kind of work is done
const JOBS = { drive: [[-9.3, -7.2], [-3.3, -7.2], [2.7, -7.2], [-7.5, -.2], [-1.5, -.2], [3.9, -.2]], ups: [[13, -14.4], [15.4, -14.4], [17.8, -14.4], [20.2, -14.4]], cool: [[-11.5, -14.3], [-7.7, -14.3], [-3.9, -14.3], [3.7, -14.3]], noc: [[12.9, 4.5], [12.9, 12.5], [16, 8.5]], patrol: [[-14.8, 0], [8.8, -5], [8.8, 6], [0, 8], [-17.6, 3]] };
const INFO = [[-13.8, -7.2, 'Why the aisle is closed', 'Servers breathe cool air at the front. It is kept apart from the hot air at the back, so less of it needs cooling.'], [.1, -14.3, 'What the cooling does', 'Water carries the heat away. On cold Madrid nights the outside air can do most of the work: free cooling.'], [18.5, -6.2, 'What the batteries are for', 'If the grid fails, batteries carry the load for the few minutes it takes the generators to start.'], [-17.6, -8.3, 'About the generators', 'They are tested regularly. Fuel made from waste oils cuts most of the fossil carbon of diesel.'], [19.8, 8.5, 'Reading the big screen', 'PUE is all the power that comes in, divided by the power the computers use. 1.0 would be perfect.'], [6.8, 3, 'Where the heat could go', 'The warm water leaving the hall could heat homes or a swimming pool, if there is a pipe to take it there.']];
Room.prototype.cpd = function () {
  const R = this, G = R.G, S = R.scene, h = R.h, trash = R.trash ||= [], own = t => (trash.push(t), t), tr = s => G.tr(s);
  R.title = 'Data centre · Calle de Albasanz'; R.cold = '#eaf2ff';
  const plane = (w, d, map, x, y, z, o = {}) => { const m = new T.Mesh(own(new T.PlaneGeometry(w, d).rotateX(-PI / 2)), own(new T.MeshStandardMaterial({ map: own(map), roughness: .55, ...o }))); m.position.set(x, y, z); m.receiveShadow = true; S.add(m); return m };
  const sign = (s, x, y, z, a, w = 2.2, bg = '#14324a') => { const m = new T.Mesh(own(new T.PlaneGeometry(w, w / 6)), own(new T.MeshBasicMaterial({ map: own(tex(768, 128, c => { c.fillStyle = bg; c.fillRect(0, 0, 768, 128); c.fillStyle = '#fff'; c.font = '700 52px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(tr(s), 384, 66, 730) })) }))); m.position.set(x, y, z); m.rotation.y = a; S.add(m) };
  const wall = (x, z, w, d, col = '#dfe3e7') => R.b(w, h, d, x, 0, z, col);
  // ---- floors: raised tiles in the hall, grilles where the cold air comes up
  const tiles = (c, w, hh) => { c.fillStyle = '#c9cdd1'; c.fillRect(0, 0, w, hh); c.strokeStyle = '#8d949b'; c.lineWidth = 5; c.strokeRect(0, 0, w, hh); c.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 260; i++) c.fillRect(Math.random() * w, Math.random() * hh, 2, 2) };
  plane(26, 27.5, tex(128, 128, tiles, 26 / .6, 27.5 / .6), -3, .004, -3.25);
  for (const z of AISLES) plane(N * RACK, 1.2, tex(128, 128, (c, w, hh) => { tiles(c, w, hh); c.fillStyle = '#3d444b'; for (let i = 10; i < w - 8; i += 14) for (let j = 10; j < hh - 8; j += 14) { c.beginPath(); c.arc(i + 3, j + 3, 4, 0, 7); c.fill() } }, N, 2), X0 + N * RACK / 2, .008, z);
  plane(7, 34, tex(256, 256, (c, w, hh) => { c.fillStyle = '#6f757b'; c.fillRect(0, 0, w, hh); c.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 1500; i++) c.fillRect(Math.random() * w, Math.random() * hh, 2, 2) }, 3, 14), -19.5, .004, 0);
  // ---- walls between the rooms, each with its openings
  for (const [z0, z1] of [[-17, -1.5], [1.5, 17]]) wall(-16, (z0 + z1) / 2, .2, z1 - z0);
  for (const [z0, z1] of [[-17, -6], [-4, 5], [7, 17]]) wall(10, (z0 + z1) / 2, .2, z1 - z0);
  wall(16.5, 0, 13, .2); wall(-8.6, 10.5, 14.8, .2); wall(5.6, 10.5, 8.8, .2);
  for (const s of [-1, 1]) R.glass(1.7, 2.5, s * 1.2, 0, 9.65, PI / 2); R.b(2.5, .14, 1.8, 0, 2.5, 9.65, '#3a4148', 0); R.b(.12, .35, .12, 1.4, 1.05, 10.75, '#1d2126', 0); R.e(new T.BoxGeometry(.07, .05, .02), 1.4, 1.3, 10.82, '#35d46a');
  // ---- reception
  R.b(2.6, 1.05, .8, 4.6, 0, 13.4, '#2b3a4a'); R.b(2.8, .06, .95, 4.6, 1.05, 13.4, '#d9d2c4', 0); R.b(.5, .32, .04, 4.2, 1.13, 13.25, '#101418', 0); R.e(new T.PlaneGeometry(.44, .26), 4.2, 1.29, 13.22, '#4a8fd0', PI);
  R.who('m2', 4.6, 12.6, 0, 'stand', { look: { top: '#1d2430', leg: '#15181d' }, name: 'Guard' }); for (let i = 0; i < 6; i++) { R.b(.55, 1.9, .5, -7.4 + i * .6, 0, 11.1, i % 2 ? '#4b6a86' : '#557793'); R.b(.03, .14, .03, -7.2 + i * .6, 1.05, 11.37, '#c9ced2', 0) }
  sign('VISITORS SIGN IN HERE', 4.6, 2.5, 10.62, 0, 2.6); sign('NO FOOD OR DRINK BEYOND THIS DOOR', 0, 3.05, 10.62, 0, 3.4, '#8a2f24');
  // ---- the racks
  const front = own(tex(256, 1024, c => { c.fillStyle = '#0c0e11'; c.fillRect(0, 0, 256, 1024); let y = 20, i = 0; while (y < 980) { const u = [1, 1, 2, 1, 4, 1, 2][i++ % 7] * 22; c.fillStyle = i % 5 == 0 ? '#2c3138' : '#3a4048'; c.fillRect(14, y, 228, u - 4); c.fillStyle = '#14171b'; if (i % 5 == 0) for (let k = 0; k < 16; k++) c.fillRect(24 + k * 13, y + 6, 8, 8); else for (let k = 0; k < 5; k++) { c.fillRect(22 + k * 36, y + 3, 31, u - 10); c.fillStyle = '#767f89'; c.fillRect(25 + k * 36, y + 5, 4, u - 14); c.fillStyle = '#14171b' } y += u } c.fillStyle = '#4b525b'; c.fillRect(0, 0, 10, 1024); c.fillRect(246, 0, 10, 1024) }));
  const rear = own(tex(256, 1024, c => { c.fillStyle = '#15171a'; c.fillRect(0, 0, 256, 1024); for (let y = 12; y < 1012; y += 8) for (let x = 12; x < 244; x += 8) { c.fillStyle = '#050607'; c.fillRect(x, y, 4, 4) } c.lineWidth = 5; for (let i = 0; i < 46; i++) { c.strokeStyle = ['#2f6fd0', '#e0c22a', '#1c1e22', '#1c1e22'][i % 4]; const y = 40 + i * 20; c.beginPath(); c.moveTo(60 + i % 3 * 30, y); c.bezierCurveTo(220, y + 10, 230, y + 60, 222, 1024); c.stroke() } c.fillStyle = '#e0762a'; for (const x of [22, 40]) c.fillRect(x, 0, 10, 1024) }));
  const face = (map, n) => { const m = new T.InstancedMesh(own(new T.PlaneGeometry(RACK - .03, 2.1)), own(new T.MeshStandardMaterial({ map, roughness: .45, metalness: .35, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .45 })), n); S.add(m); trash.push({ dispose: () => m.dispose() }); return m };
  const F = face(front, N * 4), B = face(rear, N * 4), o = new T.Object3D(), leds = new T.InstancedMesh(own(new T.PlaneGeometry(.016, .011)), own(new T.MeshBasicMaterial({ toneMapped: false })), N * 4 * 8), col = new T.Color(); let k = 0, l = 0;
  for (const [z, dir] of ROWS) {
    R.b(N * RACK, 2.2, 1.16, X0 + N * RACK / 2, 0, z, '#30363d');
    for (let i = 0; i < N; i++) {
      const x = X0 + (i + .5) * RACK; for (const [mesh, s] of [[F, dir], [B, -dir]]) { o.position.set(x, 1.1, z + s * .585); o.rotation.set(0, s > 0 ? 0 : PI, 0); o.updateMatrix(); mesh.setMatrixAt(k, o.matrix) } k++;
      for (let j = 0; j < 8; j++) { o.position.set(x - .2 + Math.random() * .4, .2 + j * .25 + Math.random() * .1, z + dir * .592); o.rotation.set(0, dir > 0 ? 0 : PI, 0); o.updateMatrix(); leds.setMatrixAt(l, o.matrix); leds.setColorAt(l++, col.set(Math.random() < .8 ? '#35e070' : '#3aa0ff')) }
    }
    R.b(N * RACK, .07, .34, X0 + N * RACK / 2, 2.62, z - .2, '#e0b81c', 0); R.b(N * RACK, .07, .34, X0 + N * RACK / 2, 2.9, z + .2, '#2a62b8', 0); R.b(N * RACK, .14, .1, X0 + N * RACK / 2, 2.38, z - dir * .4, '#d2691e', 0);
    for (let i = 0; i <= N; i += 6) R.b(.04, h - 2.62, .04, X0 + i * RACK, 2.62, z, '#8a9097', 0);
  }
  S.add(leds); trash.push({ dispose: () => leds.dispose() });
  for (const z of AISLES) { const roof = new T.Mesh(own(new T.PlaneGeometry(N * RACK, 1.24).rotateX(PI / 2)), own(new T.MeshStandardMaterial({ color: '#cfe6ee', transparent: true, opacity: .16, roughness: .08, metalness: .3, side: 2, depthWrite: false }))); roof.position.set(X0 + N * RACK / 2, 2.34, z); S.add(roof); for (const x of [X0, X0 + N * RACK]) { for (const s of [-1, 1]) R.b(.06, 2.34, .06, x, 0, z + s * .62, '#aeb6bd', 0); R.b(.06, .1, 1.3, x, 2.28, z, '#aeb6bd', 0) } sign('COLD AISLE', X0 - .05, 2.55, z, -PI / 2, 1.2, '#1f5f8f'); sign('COLD AISLE', X0 + N * RACK + .05, 2.55, z, PI / 2, 1.2, '#1f5f8f') }
  sign('HOT AISLE', -15.88, 2.6, -3.7, PI / 2, 1.3, '#a84a1f');
  // ---- cooling units, their pipes, and the gas that puts out a fire without water
  for (let x = -11.5; x < 8; x += 3.8) { R.b(2.6, 2.3, 1.15, x, 0, -15.9, '#e8ebee'); R.b(.55, .34, .02, x - .7, 1.45, -15.31, '#123a55', 0); R.e(new T.BoxGeometry(.4, .06, .01), x - .7, 1.66, -15.29, '#54e0ff'); for (let j = 0; j < 7; j++) R.b(1.1, .05, .02, x + .55, .35 + j * .16, -15.31, '#9aa3ab', 0) }
  for (const [y, z, c] of [[3.5, -16.4, '#2a6fc9'], [3.9, -16.4, '#2f9a58'], [4.3, -15.2, '#c22f24']]) R.g(new T.CylinderGeometry(c == '#c22f24' ? .04 : .13, c == '#c22f24' ? .04 : .13, 25.6, 12).rotateZ(PI / 2), -3, y, z, c);
  for (let i = 0; i < 8; i++) { R.c(.16, 1.6, 9.5, 0, 2.6 + i * .42, '#c2281e', 1); R.c(.05, .14, 9.5, 1.6, 2.6 + i * .42, '#3a3f45') } sign('FIRE SUPPRESSION GAS', 9.86, 2.2, 4.1, -PI / 2, 2.4, '#8a2f24');
  // ---- electrical room: UPS, batteries, switchboards
  for (let i = 0; i < 5; i++) { const x = 12.4 + i * 2.2; R.b(1.7, 2.05, .95, x, 0, -15.9, '#b9c0c6'); R.b(.6, .32, .02, x, 1.45, -15.41, '#0d141a', 0); R.e(new T.BoxGeometry(.5, .05, .01), x, 1.6, -15.39, '#46e07a'); for (let j = 0; j < 6; j++) R.b(1.3, .04, .02, x, .25 + j * .13, -15.41, '#6f777f', 0) }
  for (const z of [-11.4, -8.4]) for (let i = 0; i < 4; i++) { const x = 13.2 + i * 2; for (const s of [-.88, .88]) R.b(.06, 1.9, .8, x + s, 0, z, '#454c54', 0); R.cols.push([x, z, .92, .42]); for (let j = 0; j < 4; j++) { R.b(1.8, .05, .8, x, .12 + j * .45, z, '#454c54', 0); for (let m = 0; m < 5; m++) { const u = x - .68 + m * .34; R.b(.3, .3, .66, u, .17 + j * .45, z, '#22262b', 0); R.b(.05, .04, .05, u - .08, .47 + j * .45, z + .3, '#c9322a', 0); R.b(.05, .04, .05, u + .08, .47 + j * .45, z + .3, '#101214', 0) } } }
  for (let i = 0; i < 9; i++) { const z = -13.6 + i * 1.35; R.b(.7, 2.2, 1.3, 22.6, 0, z, i % 2 ? '#9aa2a9' : '#a7aeb5'); R.b(.03, .16, .06, 22.24, 1.2, z, i % 3 ? '#e0b81c' : '#c22f24', 0); R.e(new T.BoxGeometry(.02, .05, .05), 22.24, 1.75, z + .3, i == 6 ? '#ffb02a' : '#35d46a') }
  sign('ELECTRICAL ROOM · HIGH VOLTAGE', 10.12, 2.9, -5, PI / 2, 3, '#b58a12');
  // ---- generators, their exhausts and fuel
  for (const z of [-12, -5.6, 7.4, 13.2]) {
    R.b(2.3, .35, 4.6, -19.4, 0, z, '#2a2e33'); R.b(1.35, 1.15, 2.2, -19.4, .35, z - .2, '#b7a11e', 0); for (let j = 0; j < 6; j++) R.b(1.5, .16, .22, -19.4, 1.5, z - 1.05 + j * .34, '#7d6f17', 0);
    R.g(new T.CylinderGeometry(.55, .55, 1.15, 20).rotateX(PI / 2), -19.4, .95, z + 1.5, '#2f6a4a'); R.b(1.75, 1.75, .55, -19.4, .35, z - 1.85, '#3b4148', 0); for (let j = 0; j < 10; j++) R.b(1.55, .05, .02, -19.4, .55 + j * .15, z - 2.14, '#15171a', 0);
    R.c(.2, h - 1.7, -19.4, 1.7, z + .4, '#9aa1a8'); R.g(new T.CylinderGeometry(.34, .34, 1.5, 16).rotateX(PI / 2), -19.4, 2.7, z + .4, '#aab1b8');
  }
  for (const z of [-9, 10]) { R.g(new T.CylinderGeometry(.75, .75, 3.4, 22).rotateX(PI / 2), -22.1, 1.05, z, '#dfe3e0'); R.cols.push([-22.1, z, .75, 1.7]); sign('HVO FUEL', -21.33, 1.2, z, PI / 2, 1.3, '#2f6a4a') }
  sign('GENERATORS · WEAR HEARING PROTECTION', -16.12, 2.9, 0, -PI / 2, 3.6, '#b58a12');
  // ---- operations centre
  const screen = own(tex(1536, 448, () => { })), draw = () => { const c = screen.image.getContext('2d'), t = performance.now() / 1000; c.fillStyle = '#07111c'; c.fillRect(0, 0, 1536, 448); const box = (x, title, val, sub, good) => { c.fillStyle = '#10243a'; c.fillRect(x, 20, 352, 190); c.fillStyle = '#9fc3e8'; c.font = '600 30px Arial'; c.fillText(tr(title), x + 20, 62, 312); c.fillStyle = good ? '#5ee28a' : '#ffc23a'; c.font = '800 82px Arial'; c.fillText(val, x + 20, 150); c.fillStyle = '#6f8fb0'; c.font = '500 24px Arial'; c.fillText(tr(sub), x + 20, 190, 312) };
    box(20, 'PUE', (1.31 + Math.sin(t / 13) * .02).toFixed(2), 'Total power ÷ computer power', 1); box(396, 'IT load', (2.4 + Math.sin(t / 7) * .15).toFixed(1) + ' MW', 'Of 4 MW built', 1); box(772, 'Inlet air', (22.5 + Math.sin(t / 5) * .6).toFixed(1) + ' °C', 'Recommended: 18 to 27 °C', 1); box(1148, 'Alarms', '1', 'One drive to replace', 0);
    c.strokeStyle = '#3aa0ff'; c.lineWidth = 4; c.beginPath(); for (let i = 0; i <= 150; i++) { const y = 340 - Math.sin((i + t * 3) / 11) * 46 - Math.sin((i + t * 3) / 3.7) * 12; i ? c.lineTo(20 + i * 10, y) : c.moveTo(20, y) } c.stroke(); screen.needsUpdate = true }; draw();
  const vw = new T.Mesh(own(new T.PlaneGeometry(9, 2.62)), own(new T.MeshBasicMaterial({ map: screen }))); vw.position.set(22.86, 2.35, 8.5); vw.rotation.y = -PI / 2; S.add(vw); R.b(.08, 2.8, 9.2, 22.95, .95, 8.5, '#101418', 0);
  for (const x of [14, 17]) for (const z of [4.5, 8.5, 12.5]) { R.table(x, z, .9, 2, '#3a4450'); for (const s of [-.45, .45]) { R.b(.04, .36, .62, x + .25, .84, z + s, '#101418', 0); R.e(new T.PlaneGeometry(.56, .3), x + .225, 1.02, z + s, s < 0 ? '#1f6f9a' : '#1f7a58', -PI / 2); R.b(.06, .1, .06, x + .26, .74, z + s, '#101418', 0) } R.chair(x - .75, z, PI / 2, '#22262b') }
  R.who('f2', 13.25, 8.5, PI / 2, 'sit', { y: -.12, ghost: 1, sit: 1, look: { top: '#3f6a8a', leg: '#2b2f38' } }); R.who('m4', 16.25, 4.5, PI / 2, 'sit', { y: -.12, ghost: 1, sit: 1, look: { top: '#5a5f66', leg: '#22262c' } });
  R.who('f1', -14.4, -3.7, PI / 2, 'text', { look: { top: '#c8d41c', leg: '#2a3a55' }, name: 'Technician' }); R.who('m1', 17, -13.6, PI, 'stand', { look: { top: '#d97a2a', leg: '#2a3a55' }, name: 'Electrician' });
  sign('OPERATIONS CENTRE', 10.12, 2.9, 6, PI / 2, 2.4);
  for (let x = -12; x <= 8; x += 5) for (const z of [-12, -3.7, 5.5]) R.e(new T.BoxGeometry(3, .03, .22), x, h - .06, z, '#f2f7ff');
  for (const [x, z, t, s] of INFO) { R.c(.035, 1.05, x, 0, z - .45, '#55606a'); R.b(.34, .24, .03, x, 1.05, z - .45, '#14324a', 0); R.e(new T.BoxGeometry(.05, .05, .01), x, 1.17, z - .43, '#ffe36a'); R.use(x, z, t, () => G.toast(t, s), 1.1) }
  // ---- the round of whoever works here
  const mark = new T.Mesh(own(new T.OctahedronGeometry(.14)), own(new T.MeshBasicMaterial({ color: '#ffc23a', toneMapped: false }))); mark.visible = false; S.add(mark);
  R.jobs = JOBS; R.mark = at => { mark.visible = !!at; if (at) mark.position.set(at[0], 2.05, at[1]) };
  R.extra = p => (G.careers?.on && G.careers.extra(p)) || [];
  let t = 0, u = 0; const t0 = R.tickRoom; R.tickRoom = dt => { t0?.call(R, dt); mark.rotation.y += dt * 2.4; if ((t -= dt) < 0) { t = .12; for (let i = 0; i < 60; i++) { const j = Math.random() * l | 0; leds.setColorAt(j, col.set(Math.random() < .25 ? '#0c2416' : Math.random() < .8 ? '#35e070' : '#3aa0ff')) } leds.instanceColor.needsUpdate = true } if ((u -= dt) < 0) { u = .5; draw() } };
};
ROOMS.cpd = [46, 34, 4.8, 'tile', '#e9ecef'];
// the door in the street: a totem by the pavement, made when you first come near
export class Campus {
  constructor(G) { this.G = G; this.t = 0; this.done = false }
  tick(dt) {
    const G = this.G; if (this.done || G.room || (this.t -= dt) > 0) return; this.t = 1; const at = this.at ||= ll(40.4389, -3.6237); if (Math.hypot(at[0] - G.pl.x, at[1] - G.pl.z) > 140) return;
    const p = G.space.foot(at[0], at[1]), y = G.world.gh(p.x, p.z), g = new T.Group(); g.position.set(p.x, y, p.z);
    const face = tex(256, 768, c => { c.fillStyle = '#0f2236'; c.fillRect(0, 0, 256, 768); c.fillStyle = '#3ad0ff'; c.fillRect(24, 40, 208, 10); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '800 52px Arial'; c.fillText('ALBASANZ', 128, 130, 230); c.fillText('DATA', 128, 192); c.font = '700 96px Arial'; c.fillText('CPD 1', 128, 340, 230); c.font = '600 30px Arial'; c.fillStyle = '#9fc3e8'; c.fillText(G.tr('Data centre'), 128, 420, 230); c.fillText(G.tr('Visitors and staff'), 128, 465, 230) });
    const body = new T.Mesh(new T.BoxGeometry(.9, 2.4, .18), [0, 0, 0, 0, 1, 1].map(f => new T.MeshStandardMaterial(f ? { map: face, roughness: .5 } : { color: '#55606a', metalness: .6, roughness: .45 }))); body.position.y = 1.2; body.castShadow = true; g.add(body);
    G.scene.add(g); G.world.addCirc(p.x, p.z, .4, 1); (G.spots ||= []).push({ x: p.x, z: p.z, r: 2.4, t: 'Enter the data centre', f: () => G.enter('cpd', { keep: 1 }) }); this.done = true; this.p = p;
  }
}
