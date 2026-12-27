// Show each lesson until completed or skipped. The map can replay the relevant one.
import { scr } from './screen.js';
const $ = i => document.getElementById(i), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), DEG = Math.PI / 180;
// pic: which thumb or keys to show. need: what counts, 0 to 1 for each arrow or bar
const WALK = [
  { t: 'Walk', touch: 'Put your left thumb on the left side and push the way you want to go.', keys: 'W walks forward. A, S and D go left, back and right.', pic: 'move', cap: 'W A S D', bars: [''], need: s => [s.dist / 4] },
  { t: 'Turn left and right', touch: 'Slide your right thumb sideways on the right side. You walk towards what you see.', keys: 'Move the mouse sideways. Click the city first if nothing turns.', pic: 'turn', cap: '← ⌖ →', bars: ['←', '→'], need: s => [s.left / 50, s.right / 50] },
  { t: 'Look up and down', touch: 'Slide the same thumb up and down.', keys: 'Move the mouse up and down.', pic: 'tilt', cap: '↑ ⌖ ↓', bars: ['↑', '↓'], need: s => [s.up / 12, s.down / 12] },
  { t: 'Go round a corner', touch: 'Keep walking with your left thumb and slide the right one sideways at the same time.', keys: 'Hold W and move the mouse sideways at the same time.', pic: 'both', cap: 'W + ⌖', bars: [''], need: s => [Math.min(s.curve / 60, s.dist / 4)] },
  { t: 'Run', touch: 'Hold the Run button while you walk.', keys: 'Hold Shift while you walk.', pic: 'run', cap: 'Shift + W', bars: [''], need: s => [s.ran / 6] },
  { t: 'That is all you need', touch: 'White buttons appear when there is something to do: a car, a shop, a person.', keys: 'Buttons with a letter appear when there is something to do: press that key.', pic: '', cap: '', bars: [], end: 1 },
];
const CAR = [
  { t: 'Drive', touch: 'Hold Gas to go. Hold Brake to stop, and to reverse.', keys: 'W is gas. S is the brake, and reverse.', pic: 'gas', cap: 'W  S', bars: [''], need: s => [s.drove / 12] },
  { t: 'Steer', touch: 'Push your left thumb left or right. A small push is a gentle curve.', keys: 'A steers left and D steers right.', pic: 'steer', cap: 'A  D', bars: ['←', '→'], need: s => [s.cl / 14, s.cr / 14] },
];
export class Teach {
  constructor(G, view, inp) { Object.assign(this, { G, view, inp, on: 0, car: !!G.store.get().droveLesson }); $('tskip').onclick = () => this.stop() }
  driving() { const p = this.G.pl; return !!(p.car && !p.pass && !p.car.s.fly && !p.car.s.two) }
  replay() { this.start(this.driving() ? CAR : WALK) }
  start(L = WALK) { this.L = L; this.i = -1; this.on = 1; this.next() }
  next() { this.i++; const s = this.L[this.i]; if (!s) return this.stop(); const p = this.G.pl; this.s = { dist: 0, left: 0, right: 0, up: 0, down: 0, curve: 0, ran: 0, drove: 0, cl: 0, cr: 0 }; this.p = { x: p.x, z: p.z, yaw: this.view.yaw, pitch: this.view.pitch, cy: p.car?.yaw || 0 }; this.ok = 0; this.t = 0; this.show() }
  show() { const s = this.L?.[this.i], tr = this.G.tr; if (!this.on || !s) return; $('teach').hidden = false; $('tn').textContent = `${this.i + 1} / ${this.L.length}`; $('tt').textContent = tr(s.t); $('tp').textContent = tr(scr.touch ? s.touch : s.keys); $('tskip').textContent = tr(s.end ? 'Got it' : 'Skip'); $('tcap').hidden = scr.touch || !s.cap; $('tcap').textContent = s.cap; $('tb').innerHTML = s.bars.map(a => `<span><i>${a}</i><u><s></s></u></span>`).join(''); $('ghost').className = scr.touch ? 'g-' + s.pic : ''; $('ghost').hidden = !scr.touch || !s.pic; document.body.dataset.teach = s.pic; document.body.classList.add('teaching') }
  stop(remember = true) {
    if (this.on && remember) this.G.store.set(this.L === CAR ? { droveLesson: true } : { walkedLesson: true });
    $('teach').classList.remove('ok');
    this.on = 0; $('teach').hidden = $('ghost').hidden = true; delete document.body.dataset.teach; document.body.classList.remove('teaching') }
  update(dt) {
    const G = this.G, p = G.pl, drive = this.driving(); if (!this.on) { if (drive && !this.car && G.drv.belt !== null && !G.street.on) { this.car = 1; this.start(CAR) } return } const busy = G.room || G.street.on || p.down > 0 || (this.L == CAR ? !p.car : p.car); $('teach').hidden = !!busy; $('ghost').hidden = !!busy || !scr.touch || !this.L[this.i].pic; if (this.L == CAR && !drive || this.L == WALK && p.car) return this.stop(false); if (busy) return;
    const s = this.s, o = this.p, v = this.view, d = Math.hypot(p.x - o.x, p.z - o.z), y = wrap(v.yaw - o.yaw) / DEG, k = (v.pitch - o.pitch) / DEG; if (d < 5) { s.dist += d; if (p.v > 4.4) s.ran += d; s.drove += d } if (y > 0) s.left += y; else s.right -= y; if (k < 0) s.up -= k; else s.down += k; if (d > .004) s.curve += Math.abs(y); if (p.car) { const c = wrap(p.car.yaw - o.cy) / DEG; if (c > 0) s.cl += c; else s.cr -= c; o.cy = p.car.yaw } Object.assign(o, { x: p.x, z: p.z, yaw: v.yaw, pitch: v.pitch }); this.t += dt; const st = this.L[this.i]; if (st.end) { if (this.t > 7) this.stop(); return }
    const n = st.need(s).map(a => Math.min(1, a)); [...$('tb').children].forEach((e, i) => { e.querySelector('s').style.transform = `scaleX(${n[i]})`; e.classList.toggle('ok', n[i] >= 1) }); if (n.every(a => a >= 1)) { if (!this.ok) { G.snd.chime([988, 1319]); $('teach').classList.add('ok') } if ((this.ok += dt) > .8) { $('teach').classList.remove('ok'); this.next() } }
  }
}
