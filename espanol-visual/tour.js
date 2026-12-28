// The opening animation (a film made by tools/espanol_opening.py; index.html starts it before any other script) and the tour of the controls.
import { t } from './i18n.js';

const calm = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches, wait = ms => new Promise(r => setTimeout(r, ms));
export async function intro(ready, first, lift) { // plays until the road is ready; a tap skips it
  const box = document.querySelector('#intro'); if (!box) return;
  const tap = new Promise(r => box.addEventListener('pointerdown', r, { once: true })), least = first && !calm ? Math.max(0, 2600 - performance.now()) : 0;
  await Promise.race([tap, Promise.all([ready, wait(least)]), wait(7000)]); box.classList.add('out'); lift?.(); setTimeout(() => box.remove(), calm ? 0 : 650); await wait(calm ? 0 : 450);
}

export const STEPS = [
  { sel: '#road canvas', title: 'Look around', text: 'Drag the scene left or right. Double-tap to face forward again.', demo: true },
  { sel: '.step.next', title: 'See what’s ahead', text: 'The arrows show other stops along the road. Your walker stays where you are.' },
  { sel: '#bubble .say', title: 'Listen', text: 'Tap a speaker to hear the Spanish out loud.' },
  { sel: '#goal', title: 'Your daily goal', text: 'The ring fills with today’s points. The number is your days in a row. Tap it to change your goal.' },
  { sel: '#next .go', title: 'Keep walking', text: 'This button is always your next step. Every card you learn moves your walker along.' },
  { sel: '.nav', title: 'Everything else', text: 'Study has every word, Exams has a full exam per level, and More has your language, sound and this tour.' },
];
let running = false;
// Points at one thing after another. A step with act ('click' or 'drag') lets you use that one thing, and goes on when you have.
// Resolves with true at the end, false if it was left, or 'more' if the extra button was chosen.
export function tour({ el, btn, world, open, T = t, chime, steps = STEPS, end, more }) {
  if (running) return Promise.resolve(false); running = true; let finish; const result = new Promise(r => finish = r), back = document.activeElement, box = el('div', 'tour'), hole = el('div', 'hole'), card = el('div', 'tip'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.append(hole, card); document.body.append(box);
  steps = steps.filter(s => s.sel !== '#road canvas' || world?.ready); let i = 0, sway = 0, turn = 0, e = null, tried = false;
  const place = () => {
    if (!e?.isConnected) e = document.querySelector(steps[i].sel); if (!e) return; const r = e.getBoundingClientRect(), big = steps[i].sel === '#road canvas', pad = big ? -10 : 6, top = Math.max(4, r.top - pad), low = Math.max(top + 20, Math.min(innerHeight - 4, r.bottom + pad));
    Object.assign(hole.style, { left: Math.max(4, r.left - pad) + 'px', top: top + 'px', width: Math.min(innerWidth - 8, r.width + pad * 2) + 'px', height: low - top + 'px', borderRadius: big ? '18px' : r.width < 90 ? '50%' : '18px' });
    const h = card.offsetHeight, under = low + 14 + h < innerHeight - 8; card.style.top = (big || under || top - h - 14 < 8 ? Math.min(low + 14, innerHeight - h - 12) : top - h - 14) + 'px';
  };
  const beat = setInterval(place, 300), stopSway = () => { cancelAnimationFrame(sway); sway = 0 };
  const done = how => { stopSway(); if (world) world.drag = 0; turn++; clearInterval(beat); removeEventListener('resize', place); removeEventListener('scroll', place); removeEventListener('keydown', keys, true); for (const k of GUARD) removeEventListener(k, guard, true); box.remove(); running = false; scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); if (back?.isConnected) back.focus({ preventScroll: true }); finish(how) };
  const go = () => i === steps.length - 1 ? done(true) : (i++, show());
  // it worked: say so, and go on
  const good = () => { if (tried) return; tried = true; stopSway(); chime?.([784, 1175]); const now = turn; card.classList.add('bien'); const b = el('b', 'ole', '¡Muy bien!'); b.lang = 'es'; b.setAttribute('role', 'status'); card.querySelector('h2')?.append(b); place(); setTimeout(() => { if (turn === now) go() }, calm ? 900 : 1500) };
  const GUARD = ['pointerdown', 'pointerup', 'click', 'dblclick'], guard = ev => { const on = steps[i].act && e?.contains(ev.target); if (card.contains(ev.target)) return; if (!on || tried) { ev.preventDefault(); ev.stopPropagation(); return } if (steps[i].act === 'drag') { if (ev.type === 'pointerdown') { stopSway(); hole.innerHTML = ''; world.drag = 0 } if (ev.type === 'pointerup' && Math.abs(world.drag) > .08) good() } else if (ev.type === 'click') setTimeout(good, 60) };
  async function show() {
    stopSway(); tried = false; const now = ++turn, s = steps[i]; if (s.tab && !document.querySelector(`#${s.tab}.page.on`)) open?.(s.tab); e = null;
    for (let k = 0; k < 60 && !(e = document.querySelector(s.sel)); k++) { await wait(100); if (turn !== now) return } if (!e || !e.getClientRects().length) return go();
    const still = document.querySelector('.nav').contains(e) || (e.closest('#road')); if (still && !e.closest('.nav')) scrollTo(0, 0); else if (!still) { e.scrollIntoView({ block: 'center' }); const y = scrollY; if (e.offsetHeight > innerHeight * .45) scrollTo(0, y + e.getBoundingClientRect().top - 70) }
    box.classList.toggle('try', !!s.act); hole.innerHTML = s.demo && !calm ? '<svg class="hand" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11.500V5a1.600 1.600 0 0 1 3.200 0v5l5.300 1.200c1.300.3 2 1.400 1.800 2.700l-.7 4.100A3.600 3.600 0 0 1 15 21h-2.600a3.600 3.600 0 0 1-2.800-1.300L5.300 14.600c-.6-.8-.4-1.800.3-2.300.7-.5 1.500-.4 2.100.1z"/></svg>' : '';
    if (s.demo && !calm && world) { const t0 = performance.now(), run = q => { world.drag = Math.sin((q - t0) / 1000 * Math.PI * 2 / 3.2) * .5; sway = requestAnimationFrame(run) }; sway = requestAnimationFrame(run) } else if (world) world.drag = 0;
    card.innerHTML = ''; card.classList.remove('bien'); const dots = el('div', 'dots'); steps.forEach((_, k) => dots.append(el('i', k === i ? 'on' : ''))); const last = i === steps.length - 1, next = btn('go', last ? end || t('Let’s walk!') : t('Next'), go), row = el('div', 'tiprow'); if (!last || end) row.append(btn('skip', end ? t('Close') : t('Skip'), () => done(false))); row.append(next); card.append(dots, el('h2', '', T(s.title)), el('p', '', T(s.text)), row); if (last && more) card.append(btn('go quiet', more, () => done('more'))); box.setAttribute('aria-label', T(s.title)); card.classList.remove('in'); void card.offsetWidth; card.classList.add('in'); place(); next.focus({ preventScroll: true });
  }
  const keys = ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); done(false) } else if (ev.key === 'Tab') { const b = [...card.querySelectorAll('button'), ...(steps[i].act === 'click' && e ? [e] : [])], k = b.indexOf(document.activeElement); ev.preventDefault(); b[(k + (ev.shiftKey ? b.length - 1 : 1)) % b.length].focus() } };
  addEventListener('resize', place); addEventListener('scroll', place, { passive: true }); addEventListener('keydown', keys, true); for (const k of GUARD) addEventListener(k, guard, true); show(); return result;
}
