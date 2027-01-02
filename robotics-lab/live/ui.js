// Small building blocks for the deck. No framework.
import { Calm } from './measures.js'

const calms = new WeakMap
/** Writes a number that changes all the time so that it can be read: once a second, averaged. What comes last is always shown in the end. */
export function calm(element, text) {
  const now = performance.now() / 1000
  let own = calms.get(element)
  if (!own) calms.set(element, own = new Calm())
  clearTimeout(own.later)
  const shown = own.take(text, now)
  if (element.textContent != shown) element.textContent = shown
  if (shown != text) own.later = setTimeout(() => { own.clear(); calm(element, text) }, 1100)
}
export const $ = i => document.getElementById(i)
export const el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k.filter(x => x != null)); return e }
export const btn = (text, onclick, o = {}) => el('button', { textContent: text, onclick, type: 'button', ...o })
export const fill = i => i.style.setProperty('--v', (i.value - i.min) / (i.max - i.min || 1) * 100 + '%')
export const slider = (label, v, min, max, step, show, on, cls = '') => { const o = el('output', { textContent: show(v) }), i = el('input', { type: 'range', min, max, step, value: v, className: cls }); i.oninput = () => { o.textContent = show(+i.value); fill(i); on(+i.value) }; fill(i); const l = el('label', { className: 's' }, label, ' ', o, i); l.set = x => { i.value = x; o.textContent = show(+i.value); fill(i) }; return l }
export const pick = (label, L, v, on) => { const s = el('select'); L.forEach(([k, t]) => s.add(new Option(t, k))); s.value = v; s.onchange = () => on(s.value); return el('label', { className: 'p' }, label, s) }
export const note = t => el('p', { className: 'note', textContent: t })
export const choose = (L, v, on) => { const b = L.map(([k, t]) => btn(t, () => { set(k); on(k) })), d = el('div', { className: 'row' }, ...b), set = k => b.forEach((x, i) => x.setAttribute('aria-pressed', L[i][0] == k)); set(v); d.set = set; return d }
export const press = (b, v = b.getAttribute('aria-pressed') != 'true') => { b.setAttribute('aria-pressed', v); return v }
export const bar = label => { const i = el('i'), o = el('output'), d = el('div', { className: 'bar' }, label, el('div', {}, i), o); d.set = (share, text, hot) => { i.style.width = Math.max(0, Math.min(1, share)) * 100 + '%'; calm(o, text); d.classList.toggle('hot', !!hot) }; return d }
// 'no-cache': the browser asks whether its copy is still the newest, and only loads it again if not. A new robot shows at once.
export const J = async p => { const r = await fetch(new URL(p, import.meta.url), { cache: 'no-cache' }); if (!r.ok) throw new Error(`${p}: ${r.status}`); return r.json() }
export const color = n => { const e = el('i'); e.style.color = `var(${n})`; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c }
export const num = v => (Math.round(v) || 0).toLocaleString('en-GB') // never -0

// A thumb stick like on a real remote. on(x, y): right and forward from -1 to 1. It stays where you leave it; the middle stops.
export function stick(on, label) {
  const box = el('div', { className: 'stick' }), pad = el('div', { className: 'pad', tabIndex: 0 }, el('i')); box.style.gridTemplateColumns = '104px'; pad.setAttribute('role', 'group'); pad.setAttribute('aria-label', label); box.append(pad); let down = false
  box.set = (x, y) => { pad.style.setProperty('--x', x * 34 + 'px'); pad.style.setProperty('--y', -y * 34 + 'px'); pad.classList.toggle('on', !!(x || y)) }
  const at = e => { const b = pad.getBoundingClientRect(); let x = (e.clientX - b.x - b.width / 2) / 38, y = -(e.clientY - b.y - b.height / 2) / 38; const n = Math.hypot(x, y); if (n < .25) x = y = 0; else if (n > 1) { x /= n; y /= n } if (Math.abs(x) < .1) x = 0; if (Math.abs(y) < .1) y = 0; box.set(x, y); on(x, y) }
  pad.onpointerdown = e => { down = true; pad.setPointerCapture(e.pointerId); at(e) }; pad.onpointermove = e => down && at(e); pad.onpointerup = pad.onpointercancel = () => down = false; return box
}
