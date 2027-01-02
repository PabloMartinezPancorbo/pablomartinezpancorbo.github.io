// The app: one stage, one flight recorder, one deck. Each lab is a module that puts its machine on the stage and its controls in the deck.
import { Stage } from './stage.js'
import { Recorder } from './recorder.js'
import { ENGINE } from './engine.js'
import { labs, lab as known } from './labs.js'
import { $, calm, el, btn, press } from './ui.js'

const app = globalThis.lab = {
  lab: null, name: '', paused: false, slow: 1, busy: true, heat: false, real: 1,
  say(text, bad, small) { const s = $('say'); if (s.dataset.t == text + small) return; s.dataset.t = text + small; s.className = bad ? 'bad' : ''; s.replaceChildren(text, ...(small ? [el('small', { textContent: small })] : [])) },
  pause(v) { this.paused = v; press($('pause'), v); $('pause').setAttribute('aria-label', v ? 'Go on' : 'Pause') },
  live() { this.rec.live(); $('live').hidden = true; document.body.classList.remove('back') },
  wait(text) { this.busy = !!text; $('load').hidden = !text; if (text) $('loadt').textContent = text },
  tabs(list, open = 0) { // [name, element]
    const bar = $('tabs'), panes = $('panes'); panes.replaceChildren(...list.map(([, e]) => (e.classList.add('pane'), e.setAttribute('role', 'tabpanel'), e))); const show = i => { [...bar.querySelectorAll('[role=tab]')].forEach((b, j) => { b.setAttribute('aria-selected', i == j); b.tabIndex = i == j ? 0 : -1 }); list.forEach(([, e], j) => e.hidden = i != j); panes.scrollTop = 0; this.tab = i }
    const tabs = list.map(([n], i) => btn(n, () => { if (this.tab == i && !matchMedia('(min-width:900px)').matches) return document.body.classList.toggle('tall'); show(i) }, { role: 'tab' })); tabs.forEach((b, i) => b.onkeydown = e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { const j = (i + k + tabs.length) % tabs.length; show(j); tabs[j].focus(); e.stopPropagation() } }); const more = btn('', () => document.body.classList.toggle('tall'), { id: 'tall' }); more.setAttribute('aria-label', 'Make the controls taller or shorter'); more.innerHTML = '<svg viewBox="0 0 24 24"><path d="m6 15 6-6 6 6"/></svg>'; bar.replaceChildren(...tabs, more); show(open); this.show = show
  },
  read(list) { const d = $('read'), key = list.map(r => r[0]).join(); if (d.dataset.k != key) { d.dataset.k = key; d.replaceChildren(...list.map(([k]) => el('div', {}, el('dt', { textContent: k }), el('dd')))) } list.forEach(([, v, hot], i) => { const e = d.children[i].lastChild, before = e.textContent; calm(e, v); if (e.textContent != before || !before) d.children[i].className = hot ? 'hot' : '' }) },
  title(text, pickable) { $('who').textContent = text; $('who').className = pickable ? '' : 'plain'; $('who').disabled = !pickable },
  async link(title, hash) { const url = location.href.split('#')[0] + '#' + hash; try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title, url }); else { await navigator.clipboard.writeText(url); this.say('Link copied') } } catch (e) { if (e.name != 'AbortError') { history.replaceState(null, '', url); this.say('Copy the address of this page') } } },
  async physics() { return this.mj ||= await (await import(ENGINE)).default() }
}

let turn = 0
async function open() {
  $('chooser').close(); const h = location.hash.slice(1), [n, ...rest] = h.split('/'), L = known(n) || labs[0], name = L.id, arg = known(n) ? rest.join('/') : h, my = ++turn
  document.querySelector('lab-nav').setAttribute('current', L.under || name); document.title = L.title + ' · Pancorbo Robotics Lab'
  if (app.name == name && app.lab) { app.live(); return app.lab.open(arg) }
  app.lab?.close?.(); app.lab = null; app.name = name; app.stage.clear(); app.stage.zoom = 1; app.stage.turn = .9; app.stage.tilt = .2; app.rec.reset([]); app.live(); app.pause(false); $('over').replaceChildren(); $('tabs').replaceChildren(); $('panes').replaceChildren(); $('read').replaceChildren(); $('read').dataset.k = ''; app.say(''); app.title(''); document.body.classList.remove('tall'); $('heat').hidden = false; if (app.heat) heat(false)
  app.wait(app.mj || L.physics === false ? 'Loading…' : 'Loading the physics, about 3 MB the first time…')
  try { const lab = (await L.load()).default(app); if (my != turn) return; await lab.load(); if (my != turn) return lab.close?.(); app.lab = lab; await lab.open(arg); if (my == turn) app.wait('') } catch (e) { console.error(e); if (my == turn) { $('load').hidden = false; $('loadt').textContent = 'This lab could not start: ' + e.message + '. It needs a connection the first time.' } }
}
function heat(v) { app.heat = press($('heat'), v); $('heatkey').hidden = !v; if (!v) app.lab?.heat?.(false) }

// the words beside the machine: chosen once, remembered on this device
const KEPT = 'robotics-lab-words'
function words() {
  const { shows } = app.stage
  try { Object.assign(shows, JSON.parse(localStorage.getItem(KEPT))) } catch { /* private windows keep nothing */ }
  for (const b of $('words').children) {
    const what = b.dataset.what
    press(b, shows[what])
    b.onclick = () => {
      shows[what] = press(b)
      try { localStorage.setItem(KEPT, JSON.stringify(shows)) } catch { /* then it lasts until the page is closed */ }
    }
  }
}

let last = 0, acc = 0, tick = 0
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; const L = app.lab; if (!L || L.ready === false || document.hidden) return
  if (!app.busy && app.rec.back == null) {
    if (!app.paused && L.running !== false) { acc = Math.min(.12, acc + dt * app.slow); const t0 = performance.now(), h = L.dt; let n = 0; while (acc >= h && performance.now() - t0 < 22) { acc -= h; n++; if (L.step() === false) break; L.record() } app.real = app.real * .97 + .03 * (n * h / Math.max(.001, dt * app.slow)); if (acc > .1) acc = 0 }
    L.draw(); if (app.heat) L.heat(true); if (!(tick++ % 6)) { app.read(L.read()); L.tell?.() }
  } else if (app.rec.back != null) app.rec.show()
  app.rec.draw(); app.stage.render()
}

try { app.stage = new Stage($('c')) } catch { $('loadt').textContent = 'This browser cannot show 3D pictures.' }
if (app.stage) {
  app.rec = new Recorder(document.querySelector('#strip canvas'), app.stage); app.rec.onseek = () => { $('live').hidden = false; document.body.classList.add('back'); app.stage.arrows.forEach(a => a.visible = false) }; $('live').onclick = () => app.live()
  words()
  $('pause').onclick = () => { if (app.rec.back != null) return app.live(); app.pause(!app.paused) }; $('slow').onclick = () => app.slow = press($('slow')) ? .2 : 1; $('again').onclick = () => { app.live(); app.pause(false); app.lab?.again() }; $('heat').onclick = () => { app.live(); heat() }; $('share').onclick = () => app.lab?.share(); $('shut').onclick = () => $('chooser').close(); $('chooser').onclick = e => e.target == $('chooser') && $('chooser').close(); $('who').onclick = () => app.lab?.choose?.()
  addEventListener('keydown', e => { if (e.target.matches('input,select,textarea') || e.ctrlKey || e.metaKey || e.altKey || $('chooser').open) return; if (e.key == ' ' && !e.target.matches('button,summary,a')) { e.preventDefault(); $('pause').click() } else app.lab?.key?.(e, true) }); addEventListener('keyup', e => app.lab?.key?.(e, false)); addEventListener('blur', () => app.lab?.key?.({ key: '' }, false)); addEventListener('hashchange', open); app.stage.onscheme = null; open(); requestAnimationFrame(frame)
}
