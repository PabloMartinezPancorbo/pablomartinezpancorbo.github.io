// El Camino: the home screen, study sessions, the stamp book, the DELE practice and the navigation.
import * as J from './engine.js?v=20';
import { grade, tierOf, POWERS, GIFTS } from './premios.js?v=20';
import { rachas, euro } from './racha.js?v=20';
import { avisos } from './avisos.js?v=20';
import { LANGS, t as tr, use, guess } from './i18n.js';
import { hall } from './hall.js?v=20';
import { result } from './exams.js';
import { e } from './life.js?v=20';
import { intro, tour } from './tour.js?v=20';
import { guide } from './guia.js?v=20';

const KEY = 'espanol-camino', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e }, btn = (cls, text, go) => { const b = el('button', cls, text); b.type = 'button'; if (go) b.onclick = go; return b };
const es = (tag, cls, text) => { const e = el(tag, cls, text); e.lang = 'es'; return e };
const I = { road: 'M12 21c5-5.5 7-8.6 7-11.5A7 7 0 0 0 5 9.5C5 12.4 7 15.5 12 21zM12 12a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2z', book: 'M4 5.5C6.5 4 9.5 4 12 5.8 14.5 4 17.5 4 20 5.5V19c-2.5-1.5-5.5-1.5-8 .3C9.5 17.500 6.5 17.500 4 19zM12 5.8v13.5', exam: 'M7 3h8l4 4v14H7zM15 3v4h4M10 13l1.700 1.700L15.5 11M10 18h6', more: 'M4 7h16M4 12h16M4 17h10', left: 'M15 5l-7 7 7 7', talk: 'M4 5h11v8H9l-3 3v-3H4zM18 9h2v8h-2v3l-3-3h-4', right: 'M9 5l7 7-7 7', x: 'M6 6l12 12M18 6L6 18', say: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11' };
const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k]}"/></svg>`;
const deck = J.makeDeck(), today = () => J.dayOf();

let memory = null; const store = { get: () => { try { return localStorage.getItem(KEY) } catch { return memory } }, set: v => { memory = v; try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY) } catch { } } };
let P = J.unpack(store.get() || '', deck), begun = !!P; P ||= J.fresh(); P.lang ||= guess();
try { await use(P.lang, deck) } catch (e) { console.error(e) }
$('noscript')?.remove();
const save = () => { begun = true; Racha.settle(); store.set(J.pack(P)); Avisos.saved() };

// ---------- voice
let voice = null; const findVoice = () => { const all = window.speechSynthesis?.getVoices() || []; voice = all.find(v => /^es[-_]ES/i.test(v.lang)) || all.find(v => /^es/i.test(v.lang)) || null }; findVoice(); window.speechSynthesis?.addEventListener?.('voiceschanged', findVoice);
const say = (t, rate = .9, pitch = 1) => { if (!window.speechSynthesis || !t) return; const u = new SpeechSynthesisUtterance(t); u.lang = 'es-ES'; if (voice) u.voice = voice; u.rate = rate; u.pitch = pitch; speechSynthesis.cancel(); speechSynthesis.speak(u) };
// a recording for the exams: each line in turn, with a lower voice for the second speaker; resolves when it ends or is cut off
const speak = async text => { speechSynthesis.cancel(); for (const l of text.split(/\n(?=[AB]: )/)) { const ok = await new Promise(r => { const u = new SpeechSynthesisUtterance(l.replace(/^[AB]: /, '')); u.lang = 'es-ES'; if (voice) u.voice = voice; u.rate = .92; u.pitch = l[0] === 'B' ? .7 : 1.1; u.onend = () => r(true); u.onerror = () => r(false); speak.now = u; speechSynthesis.speak(u) }); if (!ok) return; await new Promise(r => setTimeout(r, 300)) } };
const hush = () => window.speechSynthesis?.cancel();
const sayButton = (t, big) => { const b = btn('say' + (big ? ' big' : ''), '', () => say(t)); b.innerHTML = icon('say'); b.setAttribute('aria-label', tr('Play the Spanish')); return b };

// ---------- frame
const main = $('#main'), pages = {}; for (const id of ['camino', 'vida', 'study', 'dele', 'more']) { pages[id] = el('section', 'page'); pages[id].id = id; main.append(pages[id]) }
const nav = el('nav', 'nav'); nav.setAttribute('aria-label', 'Main');
for (const [id, name, ic] of [['camino', 'Camino', 'road'], ['vida', 'Vida real', 'talk'], ['study', tr('Study'), 'book'], ['dele', tr('Exams'), 'exam'], ['more', tr('More'), 'more']]) { const b = btn('', '', () => open(id)); b.innerHTML = icon(ic) + `<span>${name}</span>`; b.dataset.tab = id; nav.append(b) }
document.body.append(nav); const cap = btn('aula', '🎓', () => Guide.then(g => g.menu())); cap.setAttribute('aria-label', 'Tutorial'); $('header').append(cap);
function open(id) { for (const [k, p] of Object.entries(pages)) p.classList.toggle('on', k === id); for (const b of nav.children) b.dataset.tab === id ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); ({ camino: draw, vida: () => Life.then(l => l.page(pages.vida)), study: drawStudy, dele: drawDele, more: drawMore })[id](); scrollTo(0, 0); if (id === 'camino') W?.size() }

// ---------- the road
pages.camino.innerHTML = `<div class="road" id="road"><canvas aria-label="${tr('Your character walking through Madrid. Drag to look around.')}" role="img"></canvas><p class="loading" id="loading">${tr('Walking into Madrid…')}</p><div class="top"><div class="where"><b id="place" lang="es"></b><span id="topic" aria-live="polite"></span></div><button type="button" class="goal" id="goal"></button></div><div class="bars" aria-hidden="true"><i></i><i></i><p><small></small><b lang="es"></b></p></div><div class="bubble" id="bubble" hidden><p lang="es"></p></div><button type="button" class="tabla" id="tabla" lang="es" aria-pressed="false" aria-label="Patinar">🛹</button><button type="button" class="tabla salto" id="salto" lang="es" hidden>¡Ollie!</button><button type="button" class="step prev" aria-label="${tr('Look back along the road')}">${icon('left')}</button><button type="button" class="step next" aria-label="${tr('Look ahead along the road')}">${icon('right')}</button></div><div class="cards"><section class="card" id="me" hidden></section><section class="card" id="next"></section><section class="card" id="racha" hidden></section><section class="card" id="guide" hidden></section><section class="card" id="local" hidden></section><section class="card" id="levels"></section><section class="card wide" id="book"></section><section class="card wide" id="stats"></section></div>`;
let W = null, look = null, beside = -1, life_ = null; const living = () => !!life_?.live;
// Vida real: loaded after the road's own code, so that it never holds up the first view
let audio = null; const chime = fs => { if (!P.sound) return; try { audio ||= new AudioContext(); audio.resume(); fs.forEach((f, i) => { const o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime + i * .11; o.frequency.value = f; o.type = 'triangle'; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.13, at + .012); g.gain.exponentialRampToValueAtTime(.0005, at + .28); o.connect(g).connect(audio.destination); o.start(at); o.stop(at + .3) }) } catch { } };
// days in a row: they pay in euros, and the news waits for the next closing screen
const Avisos = avisos({ el, btn, es, P: () => P, today, show: t => show(t), close: () => close(), L: s => life_?.L(s) ?? '', say, icon });
const Racha = rachas({ remind: Avisos, el, btn, es, P: () => P, today, show: t => show(t), close: () => close(), settings: () => { close(); open('more') }, study: () => { close(); $('#next .go')?.click() }, L: s => life_?.L(s) ?? '', say, chime, calm, icon, coin: (c, pre = '') => { const s = el('span', 'coin'); s.append(el('i'), el('b', '', pre + euro(c))); return s }, gifts: GIFTS, shop: () => Bazaar, begun: () => begun }), news = () => { if (Racha.news && sheet.hidden && !living()) Life.then(() => { if (Racha.news && sheet.hidden && !living()) Racha.home() }) };
const Life = import('./sim.js?v=20').then(m => m.life({ el, btn, es, say, hush, icon, calm, chime, voice: () => !!voice, P: () => P, place: i => deck.stops[i].place, save: () => save(), points: xp => { J.earn(P, xp, today()); save() }, earn: (id, n, xp) => { P.life[id] = Math.max(P.life[id] || 0, n); J.earn(P, xp, today()); save() }, done: () => { const v = pages.vida.classList.contains('on'); if (v) life_.page(pages.vida); else { beside = -1; draw() } setTimeout(news, 350) }, reward: box => Racha.reward(box) })).then(l => life_ = l);
// what you wear, the shops and the duels
const Bazaar = Promise.all([Life, import('./bazar.js?v=20')]).then(([l, m]) => m.bazaar({ el, btn, es, show: t => show(t), close: () => close(), say, chime, calm, icon, P: () => P, save, L: l.L, who, changed: redress, stamps: () => deck.stops.filter(s => J.learned(P, s) === s.cards.length).length, points: () => J.total(P), earn: xp => { J.earn(P, xp, today()); save() }, question: n => { const all = deck.cards.filter(c => c.level === deck.regions[n].id), q = J.question(all[Math.random() * all.length | 0], 2, deck, { kind: undefined, typing: false }); q.askText = tr(q.ask); return q } })); Bazaar.catch(x => console.error(x));
// the complete tutorial, and its card on the home page until it is finished or put away
let guiding = null; const AWAY = 'espanol-guia-away', Guide = Life.then(l => guiding = guide({ el, btn, es, show: x => show(x), close: () => close(), ask: (...a) => ask(...a), face: c => face(c), deck, say, chime, P: () => P, open: id => open(id), L: l.L, scene: sc => new Promise(r => l.open(sc.id, sc, r)), world: () => W, home() { look = null; W?.peek(null); place() }, changed: () => guideCard() })); Guide.then(() => guideCard(), x => console.error(x));
function guideCard() { const c = $('#guide'); if (!guiding) return; let away = false; try { away = !!localStorage.getItem(AWAY) } catch { } const n = guiding.done().length, all = n === guiding.total; c.hidden = away || all; if (c.hidden) return; c.innerHTML = ''; const m = el('div', 'meter'); m.innerHTML = `<i style="width:${n / guiding.total * 100}%"></i>`; c.append(el('h2', '', `🎓 Tutorial · ${n}/${guiding.total}`), el('p', '', life_.L(e`Learn how everything works: lessons, scenes, games, shops and exams.`)), m, btn('go quiet', n ? life_.L(e`Continue`) : life_.L(e`Start`), () => guiding.menu()), btn('link', life_.L(e`Hide this. It’s always behind the 🎓 at the top`), () => { try { localStorage.setItem(AWAY, '1') } catch { } c.hidden = true })) }
 Life.catch(e => console.error(e));
const spot = () => J.here(P, deck), who = () => P.kit.wear.ropa || P.walker, power = () => tierOf(P) ? [tierOf(P), POWERS[tierOf(P)][2]] : null, outfit = () => who() + Object.values(P.kit.wear).join() + tierOf(P), redress = () => W?.setWalker(who(), { ...P.kit.wear }, power());
function place() {
  const s = deck.stops[look ?? spot().stop];
  $('#place').textContent = s.place; $('#topic').textContent = `${s.level.toUpperCase()} · ${s.n + 1}/8 · ${s.topic}`;
  $('.step.prev').disabled = s.i <= 0; $('.step.next').disabled = s.i >= deck.stops.length - 1;
  const bubble = $('#bubble'); bubble.hidden = false; const p = $('p', bubble); p.textContent = s.line; $('button', bubble)?.remove(); bubble.append(sayButton(s.line)); if (beside !== s.i) { beside = s.i; Life.then(l => { if (beside !== s.i) return; const c = $('#local'); c.hidden = false; l.beside(c, s.i) }) }
}
{ const lookAt = d => { const i = Math.max(0, Math.min(deck.stops.length - 1, (look ?? spot().stop) + d)); look = i === spot().stop ? null : i; W?.peek(look); place() };
  $('.step.prev').onclick = () => lookAt(-1); $('.step.next').onclick = () => lookAt(1); }
// a picture stands in until the 3D scene is ready: the last thing seen here, or the opening view of Sol
const SNAP = 'espanol-camino-view-18', road = $('#road');
{ let snap = null; try { snap = JSON.parse(localStorage.getItem(SNAP)) } catch { } const at = J.walked(P, deck); if (snap && Math.abs(snap.at - at) < .6 && snap.who === outfit()) road.style.backgroundImage = `url(${snap.src})`; else if (at < .6) road.style.backgroundImage = `url(${new URL('./3d/sol.webp?v=20', import.meta.url)})`; else road.classList.add('plain') }
// on the walk to the next stop the picture goes wide, like a film, and names the place ahead
let filming = false; const film = () => { const on = W.walking && look == null && !calm; if (on === filming) return; filming = on; if (on) { const s = deck.stops[Math.round(W.at)]; $('.bars small').textContent = `${s.level.toUpperCase()} · ${s.n + 1}/8`; $('.bars b').textContent = s.place } road.classList.toggle('cine', on) };
const keepView = () => { try { localStorage.setItem(SNAP, JSON.stringify({ at: J.walked(P, deck), who: outfit(), src: W.picture() })) } catch { } };
const TOUR = 'espanol-camino-tour', toured = () => { try { return localStorage.getItem(TOUR) } catch { return '1' } };
let arrived; const arriving = new Promise(r => arrived = r);
(async () => {
  const cv = $('#road canvas');
  try {
    const { world } = await import('./road.js?v=20'); W = world(cv, deck.stops, { calm, walker: who(), wear: P.kit.wear, power: power() }); window.EV = W;
    W.go(J.walked(P, deck), true); W.size(); new ResizeObserver(() => W.size()).observe(cv);
    let lastT = performance.now(), still = 0; const loop = t => { const dt = Math.min(.05, (t - lastT) / 1000); lastT = t; if (!document.hidden && pages.camino.classList.contains('on') && sheet.hidden && W.ready && !window.evHold && !living()) { W.frame(dt); film(); if (look == null && !W.walking && !W.drag) { if ((still += dt) > 2 && still < 90) { still = 99; keepView() } } else still = 0 } requestAnimationFrame(loop) };
    await W.load(); W.frame(0); road.classList.add('live'); $('#loading').hidden = true; requestAnimationFrame(loop); document.documentElement.dataset.road = 'ready';
  } catch (e) { console.error(e); $('#loading').textContent = tr('The 3D road couldn’t load on this device. Your lessons still work.'); road.classList.add('plain'); document.documentElement.dataset.road = 'failed: ' + e.message }
  arrived();
  const tb = $('#tabla'), oj = $('#salto'), OLES = ['¡Ollie!', '¡Toma ya!', '¡Planchado!', '¡Cómo mola!', '¡Paso, que voy!']; tb.onclick = () => { const on = tb.getAttribute('aria-pressed') !== 'true'; if (on && !W?.skate(true)) return; if (!on) W.skate(false); tb.setAttribute('aria-pressed', on); oj.hidden = !on; say(on ? '¡A patinar!' : 'Mejor voy andando.', 1) }; oj.onclick = () => { W?.ollie(); chime([420, 640]); say(OLES[Math.random() * OLES.length | 0], 1.05, 1.1) };
  let from = null, at = 0; cv.addEventListener('pointerdown', e => { from = e.clientX; at = W?.drag || 0; cv.setPointerCapture(e.pointerId) }); cv.addEventListener('pointermove', e => { if (from != null && W) W.drag = Math.max(-.9, Math.min(.9, at + (e.clientX - from) * .006)) }); for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => from = null); cv.addEventListener('dblclick', () => W && (W.drag = 0));
})();

function draw() {
  const d = today(), h = spot(), due = J.due(P, deck, d), xp = P.days[d] || 0, box = $('#next'); box.innerHTML = ''; place();
  const k = Math.min(1, xp / P.goal), days = J.streak(P, d), g = $('#goal');
  g.innerHTML = `<svg viewBox="0 0 66 66" aria-hidden="true"><circle cx="33" cy="33" r="29" class="ring-back"/><circle cx="33" cy="33" r="29" class="ring" stroke-dasharray="${k * 182.2} 200"/></svg><span>${days}<small>${tr('days')}</small></span>`;
  g.setAttribute('aria-label', tr('Days in a row: {n}. Points today: {x} of {g}. Change your goal', { n: days, x: xp, g: P.goal })); g.onclick = () => Life.then(Racha.open); Life.then(() => Racha.card($('#racha')));
  const stop = deck.stops[h.stop], fresh = h.gate || h.done ? [] : J.nextCards(P, deck, h.stop);
  const n = Math.min(20, due.length);
  if (!begun) box.append(el('h2', '', tr('Walk to fluency, one stop at a time')), el('p', '', tr('Forty stops through Madrid, from your first “hola” to formal C1 Spanish. Your character walks as you learn, and your progress stays on this device.')), btn('go', tr('Start my camino'), welcome));
  else if (h.done && !due.length) box.append(el('h2', '', tr('You finished the camino!')), el('p', '', tr('Reviews will appear here when they’re due.')), btn('go', tr('Practise my weakest cards'), practise));
  else {
    if (due.length) box.append(el('h2', '', tr('Cards to review: {n}', { n: due.length })), el('p', '', tr('Review these just before you’d forget them.')), btn('go', tr('Review {n} now', { n }), () => run({ ids: due.slice(0, 20) })));
    if (h.gate) box.append(el('h2', '', tr('{level} full exam', { level: h.region.name })), el('p', '', tr('You’ve learned the whole level. Pass its exam to open the gate.')), btn('go' + (due.length ? ' quiet' : ''), tr('Go to the exam'), () => H.cover(h.region.id)), btn('link', tr('Short on time? Take the 20-question check'), () => exam(h.region)));
    else if (fresh.length) { const k = J.learned(P, stop), m = el('div', 'meter'); m.innerHTML = `<i style="width:${k / stop.cards.length * 100}%"></i>`; box.append(el('h2', '', `${stop.place}: ${k}/${stop.cards.length}`), m, btn('go' + (due.length ? ' quiet' : ''), tr('Learn {n} new cards', { n: fresh.length }), () => lesson(fresh))) }
    if (!h.gate && !h.done) box.append(btn('link', tr('Know {level} already? Take a 20-question check', { level: h.region.name }), () => exam(h.region)));
  }
  guideCard(); { const me = $('#me'); me.hidden = !begun; if (begun) Bazaar.then(b => b.strip(me)).catch(() => me.hidden = true) }
  const lv = $('#levels'); lv.innerHTML = ''; lv.append(el('h2', '', tr('Your five levels')));
  for (const r of deck.regions) { const all = deck.stops.slice(r.from, r.to + 1), total = all.reduce((n, s) => n + s.cards.length, 0), got = all.reduce((n, s) => n + J.learned(P, s), 0), row = el('div', 'level' + (r.id === h.region.id ? ' now' : '')); row.innerHTML = `<b>${r.name}</b><div><span>${r.title} · ${r.landmark}</span><div class="meter"><i style="width:${got / total * 100}%"></i></div></div><em>${P.gates.includes(r.id) ? '✓' : Math.round(got / total * 100) + '%'}</em>`; lv.append(row) }
  const book = $('#book'); book.innerHTML = ''; book.append(el('h2', '', tr('Stamp book')), el('p', '', tr('Learn every card at a stop to earn its stamp. It turns gold once they all stick. Tap one to see its cards.')));
  for (const r of deck.regions) { const grid = el('div', 'stamps'); book.append(el('h3', '', `${r.name} · ${r.title}`), grid); for (const s of deck.stops.slice(r.from, r.to + 1)) { const full = J.learned(P, s) === s.cards.length, b = btn('stamp' + (full ? ' done' : '') + (J.mastered(P, s) ? ' gold' : '') + (s.i === h.stop ? ' now' : ''), '', () => stopSheet(s)); b.append(es('span', '', s.place)); b.style.setProperty('--r', (s.i * 37 % 9 - 4) + 'deg'); b.setAttribute('aria-label', `${s.place}: ${J.learned(P, s)}/${s.cards.length}`); grid.append(b) } }
  const c = Object.values(P.cards), known = c.filter(x => x[0] >= J.KNOWN).length;
  $('#stats').hidden = !begun; $('#stats').innerHTML = `<div class="count"><p><b>${c.length}</b><span>${tr('learned of {n}', { n: deck.cards.length })}</span></p><p><b>${known}</b><span>${tr('sticking for 2 weeks+')}</span></p><p><b>${J.total(P).toLocaleString('en-GB')}</b><span>${tr('points')}</span></p></div>`;
}

// ---------- sheets
const sheet = el('div', 'sheet'); sheet.hidden = true; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); document.body.append(sheet); let keys = null, back = null, was = null;
function show(title) {
  keys = null; if (sheet.hidden) { back = document.activeElement; was = J.walked(P, deck) } sheet.hidden = false; document.body.style.overflow = 'hidden'; sheet.setAttribute('aria-label', title);
  sheet.innerHTML = `<div class="bar"><button type="button" class="x" aria-label="${tr('Close')}">${icon('x')}</button><div class="meter" hidden><i style="width:0"></i></div><span></span></div>`; $('.x', sheet).onclick = close;
  const s = el('div', 'stage'); sheet.append(s); sheet.scrollTop = 0; $('.x', sheet).focus({ preventScroll: true }); return s;
}
function close() {
  guiding?.cut(); hush(); H.halt(); keys = null; sheet.hidden = true; sheet.innerHTML = ''; document.body.style.overflow = ''; const now = J.walked(P, deck);
  if (pages.camino.classList.contains('on')) draw(); else if (pages.dele.classList.contains('on')) drawDele();
  if (W && now !== was) { look = null; W.go(now); place(); $('#road').scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }) }
  if (back?.isConnected) back.focus({ preventScroll: true }); setTimeout(news, 350);
}
addEventListener('keydown', e => { if (sheet.hidden) return; if (e.key === 'Escape') return close(); keys?.(e) });
const bar = (k, text) => { const m = $('.bar .meter', sheet); m.hidden = false; m.firstChild.style.width = k * 100 + '%'; $('.bar span', sheet).textContent = text || '' };

function face(c) {
  const f = el('div', 'face');
  if (c.type === 'word') { const pic = el('div', 'pic', c.pic); pic.setAttribute('aria-hidden', 'true'); f.append(pic, es('div', 'big', c.es), el('div', 'mean', c.en), sayButton(c.es)); const ex = es('button', 'example', c.ex); ex.type = 'button'; ex.onclick = () => say(c.ex); f.append(ex); if (c.hook) f.append(el('div', 'hook', '💡 ' + c.hook)) }
  else { const g = deck.stops[c.stop].grammar; f.append(el('div', 'ask', tr('Grammar')), el('div', 'title', g.title), el('p', 'why', g.why)); const t = el('div', 'table'); for (const [a, b] of g.table) t.append(es('b', '', a), es('span', '', b)); f.append(t, es('button', 'example', c.es), el('div', 'mean small', c.en)); $('.example', f).onclick = () => say(c.es) }
  return f;
}
function stopSheet(s) { const got = s.cards.filter(id => P.cards[id]);
  const st = show(s.place), p = el('div', 'panel'); p.append(es('h2', '', s.place), el('p', '', `${s.topic} · ${J.learned(P, s)}/${s.cards.length} · ${'★'.repeat(P.stars[s.i] || 0)}${'☆'.repeat(3 - (P.stars[s.i] || 0))}`)); if (got.length === s.cards.length && (P.stars[s.i] || 0) < 3) p.append(btn('go', `★★★ ${life_?.L('Play this stop again for three stars') || ''}`, () => run({ ids: J.shuffle(got), star: s.i })));
  const g = el('div', 'list'); for (const id of s.cards) { const c = deck.byId[id], x = P.cards[id], b = btn((x ? 'met' : '') + (x && x[0] >= J.KNOWN ? ' known' : ''), '', () => { const v = show(c.es); v.append(face(c), btn('go quiet', tr('Back to {place}', { place: s.place }), () => stopSheet(s))) }); b.append(el('i', '', c.type === 'word' ? c.pic : '✏️'), es('b', '', c.type === 'word' ? c.es : s.grammar.title), el('small', '', c.en)); g.append(b) } p.append(g); if (life_) p.append(life_.fact(s.i)); st.append(p);
}

// ---------- sessions
function lesson(ids) {
  let i = 0; const step = () => { const st = show(tr('New cards')); bar(i / (ids.length * 2), `${i + 1}/${ids.length}`); const c = deck.byId[ids[i]], b = btn('go', i < ids.length - 1 ? tr('Next') : tr('Try them'), () => { i++; i < ids.length ? step() : run({ ids, first: true }) }); st.append(face(c), b); b.focus({ preventScroll: true }); if (P.sound) say(c.es) }; step();
}
function practise() { const ids = Object.entries(P.cards).filter(([id]) => deck.byId[id]).sort((a, b) => (b[1][3] + 1) / (b[1][2] + 2) - (a[1][3] + 1) / (a[1][2] + 2)).slice(0, 15).map(x => x[0]); if (ids.length) run({ ids }) }
function run({ ids, first, star }) {
  const d = today(), missed = new Set(), scored = new Set(); let queue = ids.map(id => [id, 0]), done = 0, right = 0, asked = 0, xp = 0; const need = ids.length;
  const next = () => {
    if (!queue.length) return finish(); const [id] = queue.shift(), c = deck.byId[id], q = J.question(c, first ? 0 : P.cards[id]?.[0] || 1, deck, { voice: !!voice && P.sound, typing: P.typing });
    ask(q, done / need, `${Math.min(done + 1, need)}/${need}`, ok => {
      asked++; if (ok) { right++; done++; const gain = first ? 8 : 10; xp += gain; J.earn(P, gain, d) } else { missed.add(id); queue.splice(Math.min(3, queue.length), 0, [id]) }
      if (!scored.has(id) && (ok || !first)) { scored.add(id); J.answer(P, id, ok || first, d) } save(); // in a review only the first try counts
    }, next);
  };
  const finish = () => { const n = grade(missed.size, need); if (star != null) P.stars[star] = Math.max(P.stars[star] || 0, n); else if (first) { const q = deck.stops[deck.byId[ids[0]].stop]; P.stars[q.i] = Math.max(P.stars[q.i] || 0, n) } J.earn(P, n * 5, d); save(); const s = first && deck.stops[deck.byId[ids[0]].stop], full = s && J.learned(P, s) === s.cards.length; end({ stars: n, seal: full ? s : null, title: full ? tr('{place} stamped', { place: s.place }) : first ? tr('New cards learned: {n}', { n: ids.length }) : tr('Review done'), lines: [tr('Right answers: {n} of {m}', { n: right, m: asked }) + ` · +${xp}`, first ? tr('Back to the road to see how far you walked.') : missed.size ? tr('Cards coming back sooner: {n}', { n: missed.size }) : tr('Every card moves further out.')] }) };
  next();
}
function ask(q, k, text, on, then, lives) {
  const st = show(tr(q.ask)); bar(k, text); if (lives != null) $('.bar span', sheet).textContent = `${text} · ${'❤️'.repeat(lives)}${'🤍'.repeat(J.LIVES - lives)}`;
  const f = el('div', 'face'); f.append(el('div', 'ask', tr(q.ask)));
  if (q.audio) { f.append(sayButton(q.audio, true)); setTimeout(() => say(q.audio), 250) } else if (q.sentence) f.append(es('div', 'big s', q.sentence), el('div', 'mean small', q.hint));
  else if (q.kind === 'see') f.append(el('div', 'pic', q.pic), el('div', 'mean small', q.hint)); else if (q.es) f.append(es('div', 'big', q.es)); else { if (q.pic) f.append(el('div', 'pic', q.pic)); f.append(el('div', 'big m', q.en)) }
  st.append(f); let over = false;
  const settle = (ok, given) => { if (over) return; over = true; on(ok); const c = q.card, t = el('div', 'tell' + (ok ? '' : ' no')); t.setAttribute('role', 'status'); t.append(el('b', '', ok ? (J.slip(q, given) ? tr('Right. Mind the spelling: {word}.', { word: q.right }) + ' ' : '¡Muy bien! ') : tr('Not quite.') + ' '), c.type === 'gap' ? `${c.es} ${c.en}` : `${c.pic} ${c.es}: ${c.en}`); const b = btn('go', tr('Continue'), then); st.append(t, b); if (!q.audio && P.sound) say(c.es); b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }) };
  if (q.typed) {
    const w = el('form', 'type'), i = el('input'); i.autocomplete = 'off'; i.autocapitalize = 'off'; i.spellcheck = false; i.lang = 'es'; i.setAttribute('aria-label', tr('Your answer in Spanish')); const go = btn('', tr('Check')); go.type = 'submit'; w.append(i, go);
    const accents = el('div', 'accents'); for (const ch of 'á é í ó ú ñ ¿'.split(' ')) accents.append(btn('', ch, () => { if (over) return; i.setRangeText(ch, i.selectionStart, i.selectionEnd, 'end'); i.focus() }));
    const no = btn('link', tr('I don’t know'), () => { if (over) return; i.disabled = go.disabled = true; no.remove(); settle(false) });
    w.onsubmit = e => { e.preventDefault(); if (over || !i.value.trim()) return; const ok = J.check(q, i.value); i.disabled = go.disabled = true; no.remove(); settle(ok, i.value) }; st.append(w, accents, no); i.focus({ preventScroll: true }); return;
  }
  const o = el('div', 'opts'), bs = q.options.map(x => { const b = btn('', x, () => { if (over) return; const ok = J.check(q, x); for (const y of bs) { y.disabled = true; if (y.textContent === q.right) y.classList.add('yes') } if (!ok) b.classList.add('no'); settle(ok, x) }); return b });
  o.append(...bs); st.append(o); keys = e => { const n = +e.key; if (n >= 1 && n <= bs.length && !over && !e.repeat) bs[n - 1].click() };
}
// opens the gate of a level, and of every level before it
function pass(r) { let n = 0; for (const x of deck.regions) { if (!P.gates.includes(x.id)) n += J.passGate(P, deck, x.id, today()); if (x.id === r.id) return n } }
function exam(r) {
  const qs = J.gateQuiz(deck, r.id); let i = 0, wrong = 0; const d = today();
  const next = () => { if (wrong > J.LIVES) return end({ title: tr('Not this time'), lines: [tr('Three mistakes are allowed.'), tr('Study a few more cards, then try a new set of questions.')], again: () => exam(r) }); if (i === qs.length) return passed(); const q = qs[i++]; ask(q, (i - 1) / qs.length, `${i}/${qs.length}`, ok => { if (!ok) wrong++; if (P.cards[q.id]) J.answer(P, q.id, ok, d); save() }, next, Math.max(0, J.LIVES - wrong)) };
  const passed = () => { const n = pass(r); J.earn(P, 150, d); save(); end({ seal: deck.stops[r.to], title: tr('You passed {level}!', { level: r.name }), lines: [tr('Right answers: {n} of {m}', { n: qs.length - wrong, m: qs.length }) + ' · +150', n ? tr('Skipped cards to review, about 15 a day: {n}', { n }) : tr('The road goes on to the next level.')] }) };
  next();
}
function end({ seal, title, lines, again, stars }) {
  const st = show(title), e = el('div', 'end'); $('.bar', sheet).style.visibility = 'hidden';
  if (seal) { const s = el('div', 'seal'); s.append(es('span', '', seal.place)); e.append(s); if (!calm) for (let i = 0; i < 24; i++) { const c = el('i', 'confetti'); c.style.cssText = `left:${(i * 41) % 100}%;background:${['#ffd36b', '#d94f3d', '#2f7a5c', '#2f62a8'][i % 4]};animation-delay:${(i % 8) * 60}ms`; e.append(c) } }
  if (stars) { const w = el('div', 'stars big', '★'.repeat(stars) + '☆'.repeat(3 - stars)); w.setAttribute('role', 'img'); w.setAttribute('aria-label', `${stars}/3`); e.append(w); chime([784, 988, 1175].slice(0, stars)) } e.append(el('h2', '', title)); for (const l of lines) e.append(el('p', '', l)); const b = btn('go', tr('Back to the road'), close); e.append(b); Racha.reward(e, b); if (again) e.append(btn('go quiet', tr('Try again'), again)); st.append(e); b.focus({ preventScroll: true });
}

// ---------- starting out
function welcome() {
  const st = show(tr('Where would you like to start?')), p = el('div', 'panel'); p.append(el('h2', '', tr('Your language')), langPick(), el('h2', '', tr('Who’s walking?')), walkerPick()); p.append(el('h2', '', tr('Where would you like to start?')), el('p', '', tr('If you already know some Spanish, pass a 20-question check to skip ahead.')));
  const w = el('div', 'pick'), add = (t, s, go) => { const b = btn('', t, go); b.append(el('small', '', s)); w.append(b) };
  add(tr('I’m new to Spanish'), tr('Start with greetings at Puerta del Sol'), () => { save(); lesson(J.nextCards(P, deck, 0)) });
  deck.regions.slice(0, 4).forEach((r, i) => add(tr('I know {level}', { level: r.name }), tr('{level} check, then start {next}', { level: r.name, next: deck.regions[i + 1].name }), () => { save(); exam(r) })); p.append(w); st.append(p);
}
// changing language starts the page again, so every card and label is rebuilt in it
function langPick() { const s = el('select', 'search'); s.setAttribute('aria-label', tr('Your language')); for (const [k, name] of LANGS) { const o = el('option', '', name); o.value = k; o.selected = k === P.lang; s.append(o) } s.onchange = () => { P.lang = s.value; store.set(J.pack(P)); try { sessionStorage.setItem('ev-open', sheet.hidden ? 'more' : 'welcome') } catch { } location.reload() }; return s }
const showTour = async () => { try { localStorage.setItem(TOUR, '1') } catch { } const g = await Guide.catch(() => null); if (await tour({ el, btn, world: W, more: g && life_.L(e`Show me everything`) }) === 'more') g.menu() };
function walkerPick() { const w = el('div', 'pick row'); for (const [v, t] of [['f1', 'Lucía'], ['hero', 'Mateo']]) { const b = btn('', t, () => { P.walker = v; delete P.kit.wear.ropa; store.set(J.pack(P)); redress(); for (const x of w.children) x.setAttribute('aria-pressed', x === b) }); b.setAttribute('aria-pressed', P.walker === v); w.append(b) } return w }

// ---------- study: every word and grammar point
function drawStudy() {
  const page = pages.study; if (page.dataset.done) return; page.dataset.done = 1;
  const head = el('div', 'card wide'), find = el('input', 'search'), pick = el('div', 'chips'), list = el('div'); find.type = 'search'; find.placeholder = tr('Search the words'); find.setAttribute('aria-label', find.placeholder); let level = 'a1';
  const fill = () => {
    list.innerHTML = ''; const q = find.value.trim().toLowerCase();
    for (const s of deck.stops) { if (!q && s.level !== level) continue; const words = s.cards.map(i => deck.byId[i]).filter(c => c.type === 'word' && (!q || (c.es + ' ' + c.en).toLowerCase().includes(q))); if (!words.length) continue; const box = el('div', 'card wide'); box.append(es('h3', '', s.place), el('p', '', `${s.level.toUpperCase()} · ${s.topic}`));
      if (!q) { const g = s.grammar, d = el('details'), t = el('div', 'table'); d.append(el('summary', '', '✏️ ' + g.title), el('p', '', g.why), t); for (const [a, b] of g.table) t.append(es('b', '', a), es('span', '', b)); box.append(d) }
      for (const c of words) { const row = btn('word', '', () => say(c.es)); row.append(el('i', '', c.pic), es('b', '', c.es), el('span', '', c.en), es('small', '', c.ex)); box.append(row) } list.append(box) }
    if (!list.children.length) list.append(el('p', 'none', tr('No word matches that.')));
  };
  for (const r of deck.regions) { const b = btn('', r.name, () => { level = r.id; find.value = ''; for (const x of pick.children) x.setAttribute('aria-pressed', x === b); fill() }); b.setAttribute('aria-pressed', r.id === level); pick.append(b) }
  find.oninput = fill; head.append(el('h2', '', tr('Words and grammar')), find, pick); page.append(head, list); fill();
}

// ---------- the 80 DELE A1 exercises
let bank = null;
const SKILLS = [['Lectura', 'Reading', '📖'], ['Escucha', 'Listening', '🎧'], ['Lengua', 'Grammar', '✏️'], ['Escritura', 'Writing', '✍️'], ['Oral', 'Speaking', '🗣️']];
async function drawDele() {
  const page = pages.dele; bank ||= await fetch(new URL('./dele-a1.json', import.meta.url)).then(r => r.json()).catch(() => null);
  page.innerHTML = ''; const full = el('div', 'card wide'); full.append(el('h2', '', tr('Full exams')), el('p', '', tr('One full exam per level: reading, listening, writing and speaking. Original and unofficial.'))); for (const r of deck.regions) full.append(H.card(r.id)); const box = el('div', 'card wide'); page.append(full, box); box.append(el('h2', '', tr('More A1 practice')));
  if (!bank) return box.append(el('p', '', tr('The exercises couldn’t load. Check your connection and open this tab again.')));
  box.append(el('p', '', tr('80 short A1 exercises, one skill at a time.')));
  for (const [id, name, pic] of SKILLS) { const all = bank.map((x, i) => [x, i]).filter(([x]) => x.domain === id); if (!all.length) continue; const done = all.filter(([, i]) => P.dele[i] != null).length, b = btn('skill', '', () => drill(all)); b.append(el('i', '', pic), el('b', '', tr(name)), el('small', '', `${done}/${all.length}`)); box.append(b) }
  const a = el('a', 'link', tr('Open the classic A1 page')); a.href = 'clasico.html'; const o = el('a', 'link', tr('Official exam structure (Instituto Cervantes)')); o.href = 'https://examenes.cervantes.es/es/dele/examenes/a1'; box.append(a, o);
}
function drill(all) {
  const queue = [...all.filter(([, i]) => P.dele[i] !== 1), ...all.filter(([, i]) => P.dele[i] === 1)].slice(0, 10); let n = 0, right = 0;
  const next = () => {
    if (n === queue.length) return end({ title: tr('Set done'), lines: [queue[0][0].options ? tr('Right answers: {n} of {m}', { n: right, m: queue.length }) : tr('Compare your work with the models, or show it to a teacher.')] });
    const [x, i] = queue[n++], st = show(x.domain); bar((n - 1) / queue.length, `${n}/${queue.length}`); const f = el('div', 'face');
    if (x.domain === 'Escucha') { f.append(sayButton(x.context, true)); const text = es('p', 'context', x.context); if (window.speechSynthesis) { const reveal = btn('link', tr('Show the text'), () => reveal.replaceWith(text)); f.append(reveal) } else f.append(text); setTimeout(() => say(x.context, .85), 250) } else f.append(es('p', 'context', x.context));
    f.append(es('div', 'prompt', x.prompt)); st.append(f);
    const earn = ok => { P.dele[i] = ok ? 1 : 0; J.earn(P, ok ? 10 : 2, today()); save() };
    if (x.options) { const o = el('div', 'opts'), bs = x.options.map((t, k) => btn('', t, () => { const ok = k === x.answer; bs.forEach((b, j) => { b.disabled = true; if (j === x.answer) b.classList.add('yes') }); if (!ok) bs[k].classList.add('no'); right += ok; earn(ok); const tell = el('div', 'tell' + (ok ? '' : ' no')); tell.append(el('b', '', ok ? '¡Muy bien! ' : tr('Not quite.') + ' '), x.why); const go = btn('go', tr('Continue'), next); st.append(tell, go); go.scrollIntoView({ block: 'nearest' }) })); o.append(...bs); st.append(o) }
    else { const area = el('textarea'); area.lang = 'es'; area.setAttribute('aria-label', tr('Your answer')); if (x.domain === 'Escritura') st.append(area); const show_ = btn('go quiet', tr('Show a model answer'), () => { const m = el('div', 'tell'); m.append(es('p', '', x.model)); for (const c of x.checks) { const l = el('label'), box = el('input'); box.type = 'checkbox'; l.append(box, ' ' + c); m.append(l) } m.append(sayButton(x.model)); show_.replaceWith(m); st.append(btn('go', tr('I’ve done it'), () => { earn(true); next() })) }); st.append(show_) }
  };
  next();
}

// ---------- settings and backup
function drawMore() {
  const page = pages.more; page.innerHTML = ''; const p = el('div', 'card wide'); page.append(p);
  const opt = (title, list, now, set) => { const w = el('div', 'pick row'); for (const [v, t] of list) { const b = btn('', t, () => { set(v); save(); drawMore() }); b.setAttribute('aria-pressed', v === now); w.append(b) } p.append(el('h3', '', title), w) };
  p.append(el('h2', '', tr('Settings')), el('h3', '', tr('Your language')), langPick(), el('h3', '', tr('Walker')), walkerPick());
  opt(tr('Daily goal'), [[50, '50'], [100, '100'], [200, '200']], P.goal, v => P.goal = v); opt(tr('Type answers for cards you know well'), [[true, tr('On')], [false, tr('Off')]], P.typing, v => P.typing = v); opt(tr('Sound'), [[true, tr('On')], [false, tr('Off')]], P.sound, v => P.sound = v);
  if (!voice) p.append(el('p', '', tr('No Spanish voice was found on this device, so listening questions are off.')));
  { const r = el('div'); p.append(r); Life.then(() => r.append(el('h3', '', life_.L(e`Reminders`)), Avisos.panel())) }
  p.append(btn('go quiet', '🎓 Tutorial', () => Guide.then(g => g.menu())));
  p.append(el('h3', '', tr('Backup')), el('p', '', tr('Progress is saved in this browser only. Copy this text to keep it safe, or paste a backup and tap Restore.'))); const t = el('textarea'), msg = el('p'); t.value = J.pack(P); t.setAttribute('aria-label', 'Backup text'); msg.setAttribute('role', 'status');
  p.append(t, btn('go', tr('Copy backup'), async () => { t.value = J.pack(P); try { await navigator.clipboard.writeText(t.value); msg.textContent = tr('Copied.') } catch { t.select(); msg.textContent = tr('Your browser blocked copying, so the text is selected for you to copy.') } }), btn('go quiet', tr('Restore from this text'), () => { const n = J.unpack(t.value, deck); if (!n) { msg.textContent = tr('That isn’t a complete backup. Nothing was changed.'); return } n.lang ||= P.lang; const other = n.lang !== P.lang; P = n; save(); if (other) return location.reload(); W?.go(J.walked(P, deck), true); msg.textContent = tr('Cards restored: {n}', { n: Object.keys(P.cards).length }) }), msg);
  let sure = false; const erase = btn('link red', tr('Erase my progress'), () => { if (!sure) { sure = true; erase.textContent = tr('Tap again to erase everything on this device'); return } P = { ...J.fresh(), lang: P.lang }; store.set(null); try { localStorage.removeItem('espanol-camino-exam') } catch { } begun = false; look = null; W?.go(0, true); open('camino') }); p.append(erase);
  const home = el('a', 'link', tr('← Portfolio')); home.href = 'https://pablomartinezpancorbo.github.io/#projects'; p.append(home, el('small', 'credit', 'Characters: Microsoft Rocketbox (MIT). Monuments and scenery from Madrid Libre; building data: Ayuntamiento de Madrid and Catastro, via the Madrid Interactive Atlas. 3D: three.js (MIT). Course written for this app; not an official curriculum or exam.'));
}
const H = hall({ el, btn, es, show, close, bar, sheet, icon, hush, speak, sayButton, voice: () => voice, P: () => P, record(id, k, got, xp) {
  const m = P.exams[id] ||= {}; m[k] = Math.max(m[k] ?? 0, got); J.earn(P, xp, today()); if (result(m).pass && !P.gates.includes(id)) pass(deck.regions.find(r => r.id === id)); save() } });
open('camino'); Life.then(Avisos.saved);
let to = null;
try { to = sessionStorage.getItem('ev-open'); sessionStorage.removeItem('ev-open'); if (to === 'more') open('more'); else if (to === 'welcome') welcome() } catch { }
// back from a language change there is no opening; otherwise it plays, and a first visit goes on to the tour
if (to) $('#intro')?.remove(); else intro(arriving, !begun, () => W?.reveal?.()).then(() => { if (!begun && !toured() && sheet.hidden && pages.camino.classList.contains('on')) showTour() });
