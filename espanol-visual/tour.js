// The opening animation (a film made by tools/espanol_opening.py; index.html starts it before any other script) and the tour of the controls.
import { t } from './i18n.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, wait = ms => new Promise(r => setTimeout(r, ms));
export async function intro(ready, first, lift) { // plays until the road is ready; a tap skips it
  const box = document.querySelector('#intro'); if (!box) return;
  const tap = new Promise(r => box.addEventListener('pointerdown', r, { once: true })), least = first && !calm ? Math.max(0, 2600 - performance.now()) : 0;
  await Promise.race([tap, Promise.all([ready, wait(least)]), wait(7000)]); box.classList.add('out'); lift?.(); setTimeout(() => box.remove(), calm ? 0 : 650); await wait(calm ? 0 : 450);
}

const STEPS = [
  ['#road canvas', 'Look around', 'Drag the scene left or right. Double-tap to face forward again.', 'swipe'],
  ['.step.next', 'See what’s ahead', 'The arrows show other stops along the road. Your walker stays where you are.'],
  ['#bubble .say', 'Listen', 'Tap a speaker to hear the Spanish out loud.'],
  ['#goal', 'Your daily goal', 'The ring fills with today’s points. The number is your days in a row. Tap it to change your goal.'],
  ['#next .go', 'Keep walking', 'This button is always your next step. Every card you learn moves your walker along.'],
  ['.nav', 'Everything else', 'Study has every word, Exams has a full exam per level, and More has your language, sound and this tour.'],
];
let running = false;
export async function tour({ el, btn, world }) {
  if (running) return; running = true; const back = document.activeElement, box = el('div', 'tour'), hole = el('div', 'hole'), card = el('div', 'tip'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.append(hole, card); document.body.append(box);
  const steps = STEPS.filter(([s]) => document.querySelector(s) && (s !== '#road canvas' || world?.ready)); let i = 0, sway = 0;
  const place = () => {
    const [sel] = steps[i], e = document.querySelector(sel); if (!e) return; let r = e.getBoundingClientRect(); const big = sel === '#road canvas', pad = big ? -10 : 6, top = Math.max(4, r.top - pad), low = Math.min(innerHeight - 4, r.bottom + pad);
    Object.assign(hole.style, { left: Math.max(4, r.left - pad) + 'px', top: top + 'px', width: Math.min(innerWidth - 8, r.width + pad * 2) + 'px', height: low - top + 'px', borderRadius: big ? '18px' : r.width < 90 ? '50%' : '18px' });
    const h = card.offsetHeight, under = low + 14 + h < innerHeight - 8; card.style.top = (big || under ? Math.min(low + 14, innerHeight - h - 12) : Math.max(8, top - h - 14)) + 'px';
  };
  const stopSway = () => { cancelAnimationFrame(sway); sway = 0; if (world) world.drag = 0 };
  const done = () => { stopSway(); removeEventListener('resize', place); removeEventListener('scroll', place); removeEventListener('keydown', keys, true); box.remove(); running = false; scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); if (back?.isConnected) back.focus({ preventScroll: true }) };
  const show = () => {
    stopSway(); const [sel, title, text, demo] = steps[i], e = document.querySelector(sel); if (sel === '#next .go') e.scrollIntoView({ block: 'center' }); else scrollTo(0, 0);
    hole.innerHTML = demo && !calm ? '<svg class="hand" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11.500V5a1.600 1.600 0 0 1 3.200 0v5l5.300 1.200c1.300.3 2 1.400 1.800 2.700l-.7 4.100A3.600 3.600 0 0 1 15 21h-2.600a3.600 3.600 0 0 1-2.800-1.300L5.300 14.600c-.6-.8-.4-1.800.3-2.300.7-.5 1.500-.4 2.100.1z"/></svg>' : '';
    if (demo && !calm && world) { const t0 = performance.now(), go = now => { world.drag = Math.sin((now - t0) / 1000 * Math.PI * 2 / 3.2) * .5; sway = requestAnimationFrame(go) }; sway = requestAnimationFrame(go) }
    card.innerHTML = ''; const dots = el('div', 'dots'); steps.forEach((_, k) => dots.append(el('i', k === i ? 'on' : ''))); const last = i === steps.length - 1, next = btn('go', last ? t('Let’s walk!') : t('Next'), () => { last ? done() : (i++, show()) }), row = el('div', 'tiprow'); if (!last) row.append(btn('skip', t('Skip'), done)); row.append(next); const p = el('p', '', t(text)); card.append(dots, el('h2', '', t(title)), p, row); box.setAttribute('aria-label', t(title)); card.classList.remove('in'); void card.offsetWidth; card.classList.add('in'); place(); next.focus({ preventScroll: true });
  };
  const keys = e => { if (e.key === 'Escape') { e.preventDefault(); done() } else if (e.key === 'Tab') { const b = [...card.querySelectorAll('button')], k = b.indexOf(document.activeElement); e.preventDefault(); b[(k + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus() } };
  addEventListener('resize', place); addEventListener('scroll', place, { passive: true }); addEventListener('keydown', keys, true); show();
}
