// El Camino: the home screen, study sessions, the stamp book, the DELE practice and the navigation.
import * as J from './engine.js';

const KEY = 'espanol-camino', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e }, btn = (cls, text, go) => { const b = el('button', cls, text); b.type = 'button'; if (go) b.onclick = go; return b };
const es = (tag, cls, text) => { const e = el(tag, cls, text); e.lang = 'es'; return e }, plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const I = { road: 'M12 21c5-5.5 7-8.6 7-11.5A7 7 0 0 0 5 9.5C5 12.4 7 15.5 12 21zM12 12a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2z', book: 'M4 5.5C6.5 4 9.5 4 12 5.8 14.5 4 17.5 4 20 5.5V19c-2.5-1.5-5.5-1.5-8 .3C9.5 17.500 6.5 17.500 4 19zM12 5.8v13.5', exam: 'M7 3h8l4 4v14H7zM15 3v4h4M10 13l1.700 1.700L15.5 11M10 18h6', more: 'M4 7h16M4 12h16M4 17h10', left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', x: 'M6 6l12 12M18 6L6 18', say: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11' };
const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k]}"/></svg>`;
const deck = J.makeDeck(), today = () => J.dayOf();

let memory = null; const store = { get: () => { try { return localStorage.getItem(KEY) } catch { return memory } }, set: v => { memory = v; try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY) } catch { } } };
let P = J.unpack(store.get() || '', deck), begun = !!P; P ||= J.fresh();
const save = () => { begun = true; store.set(J.pack(P)) };

// ---------- voice
let voice = null; const findVoice = () => { const all = window.speechSynthesis?.getVoices() || []; voice = all.find(v => /^es[-_]ES/i.test(v.lang)) || all.find(v => /^es/i.test(v.lang)) || null }; findVoice(); window.speechSynthesis?.addEventListener?.('voiceschanged', findVoice);
const say = (t, rate = .9) => { if (!window.speechSynthesis || !t) return; const u = new SpeechSynthesisUtterance(t); u.lang = 'es-ES'; if (voice) u.voice = voice; u.rate = rate; speechSynthesis.cancel(); speechSynthesis.speak(u) };
const sayButton = (t, big) => { const b = btn('say' + (big ? ' big' : ''), '', () => say(t)); b.innerHTML = icon('say'); b.setAttribute('aria-label', 'Play the Spanish'); return b };

// ---------- frame
const main = $('#main'), pages = {}; for (const id of ['camino', 'study', 'dele', 'more']) { pages[id] = el('section', 'page'); pages[id].id = id; main.append(pages[id]) }
const nav = el('nav', 'nav'); nav.setAttribute('aria-label', 'Main');
for (const [id, name, ic] of [['camino', 'Camino', 'road'], ['study', 'Study', 'book'], ['dele', 'DELE A1', 'exam'], ['more', 'More', 'more']]) { const b = btn('', '', () => open(id)); b.innerHTML = icon(ic) + `<span>${name}</span>`; b.dataset.tab = id; nav.append(b) }
document.body.append(nav);
function open(id) { for (const [k, p] of Object.entries(pages)) p.classList.toggle('on', k === id); for (const b of nav.children) b.dataset.tab === id ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); ({ camino: draw, study: drawStudy, dele: drawDele, more: drawMore })[id](); scrollTo(0, 0); if (id === 'camino') W?.size() }

// ---------- the road
pages.camino.innerHTML = `<div class="road" id="road"><canvas aria-label="Your character walking through Madrid. Drag to look around." role="img"></canvas><p class="loading" id="loading">Walking into Madrid…</p><div class="top"><div class="where"><b id="place" lang="es"></b><span id="topic" aria-live="polite"></span></div><button type="button" class="goal" id="goal"></button></div><div class="bubble" id="bubble" hidden><p lang="es"></p></div><button type="button" class="step prev" aria-label="Look back along the road">${icon('left')}</button><button type="button" class="step next" aria-label="Look ahead along the road">${icon('right')}</button></div><div class="cards"><section class="card" id="next"></section><section class="card" id="levels"></section><section class="card wide" id="book"></section><section class="card wide" id="stats"></section></div>`;
let W = null, look = null;
const spot = () => J.here(P, deck);
function place() {
  const s = deck.stops[look ?? spot().stop];
  $('#place').textContent = s.place; $('#topic').textContent = `${s.level.toUpperCase()} · stop ${s.n + 1} of 8 · ${s.topic}`;
  $('.step.prev').disabled = s.i <= 0; $('.step.next').disabled = s.i >= deck.stops.length - 1;
  const bubble = $('#bubble'); bubble.hidden = false; const p = $('p', bubble); p.textContent = s.line; $('button', bubble)?.remove(); bubble.append(sayButton(s.line));
}
{ const lookAt = d => { const i = Math.max(0, Math.min(deck.stops.length - 1, (look ?? spot().stop) + d)); look = i === spot().stop ? null : i; W?.peek(look); place() };
  $('.step.prev').onclick = () => lookAt(-1); $('.step.next').onclick = () => lookAt(1); }
(async () => {
  const cv = $('#road canvas');
  try {
    const { world } = await import('./world.js'); W = world(cv, deck.stops, { calm, walker: P.walker }); window.EV = W;
    W.go(J.walked(P, deck), true); W.size(); new ResizeObserver(() => W.size()).observe(cv);
    let lastT = performance.now(); const loop = t => { const dt = Math.min(.05, (t - lastT) / 1000); lastT = t; if (!document.hidden && pages.camino.classList.contains('on') && sheet.hidden && W.ready && !window.evHold) W.frame(dt); requestAnimationFrame(loop) };
    await W.load(); $('#loading').hidden = true; requestAnimationFrame(loop); document.documentElement.dataset.road = 'ready';
  } catch (e) { console.error(e); if (W?.ready) { $('#loading').hidden = true } else { $('#loading').textContent = 'The 3D road couldn’t load on this device. Your lessons still work.' } document.documentElement.dataset.road = 'failed: ' + e.message }
  let from = null, at = 0; cv.addEventListener('pointerdown', e => { from = e.clientX; at = W?.drag || 0; cv.setPointerCapture(e.pointerId) }); cv.addEventListener('pointermove', e => { if (from != null && W) W.drag = Math.max(-1.5, Math.min(1.5, at + (e.clientX - from) * .006)) }); for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => from = null); cv.addEventListener('dblclick', () => W && (W.drag = 0));
})();

function draw() {
  const d = today(), h = spot(), due = J.due(P, deck, d), xp = P.days[d] || 0, box = $('#next'); box.innerHTML = ''; place();
  const k = Math.min(1, xp / P.goal), days = J.streak(P, d), g = $('#goal');
  g.innerHTML = `<svg viewBox="0 0 66 66" aria-hidden="true"><circle cx="33" cy="33" r="29" class="ring-back"/><circle cx="33" cy="33" r="29" class="ring" stroke-dasharray="${k * 182.2} 200"/></svg><span>${days}<small>${days === 1 ? 'day' : 'days'}</small></span>`;
  g.setAttribute('aria-label', `${plural(days, 'day')} in a row. ${xp} of ${P.goal} points today. Change your goal`); g.onclick = () => open('more');
  const stop = deck.stops[h.stop], fresh = h.gate || h.done ? [] : J.nextCards(P, deck, h.stop);
  if (!begun) box.append(el('h2', '', 'Walk to fluency, one stop at a time'), el('p', '', 'Forty stops through Madrid, from your first “hola” to formal C1 Spanish. Your character walks as you learn, and your progress stays on this device.'), btn('go', 'Start my camino', welcome));
  else if (h.done && !due.length) box.append(el('h2', '', '¡Enhorabuena! You finished the camino'), el('p', '', 'Reviews will appear here when they’re due.'), btn('go', 'Practise my weakest cards', practise));
  else {
    if (due.length) box.append(el('h2', '', `${plural(due.length, 'card')} to review`), el('p', '', 'Review these just before you’d forget them.'), btn('go', `Review ${Math.min(20, due.length)} now`, () => run({ ids: due.slice(0, 20) })));
    if (h.gate) box.append(el('h2', '', `${h.region.name} exam`), el('p', '', `Answer 20 questions. You have three lives, and a fourth mistake ends the try.`), btn('go' + (due.length ? ' quiet' : ''), 'Take the exam', () => exam(h.region)));
    else if (fresh.length) { const n = J.learned(P, stop), m = el('div', 'meter'); m.innerHTML = `<i style="width:${n / stop.cards.length * 100}%"></i>`; box.append(el('h2', '', `${stop.place}: ${n} of ${stop.cards.length} learned`), m, btn('go' + (due.length ? ' quiet' : ''), `Learn ${fresh.length} new cards`, () => lesson(fresh))) }
    if (!h.gate && !h.done) box.append(btn('link', `Know ${h.region.name} already? Try its exam`, () => exam(h.region)));
  }
  const lv = $('#levels'); lv.innerHTML = '<h2>Your five levels</h2>';
  for (const r of deck.regions) { const all = deck.stops.slice(r.from, r.to + 1), total = all.reduce((n, s) => n + s.cards.length, 0), got = all.reduce((n, s) => n + J.learned(P, s), 0), row = el('div', 'level' + (r.id === h.region.id ? ' now' : '')); row.innerHTML = `<b>${r.name}</b><div><span>${r.title} · ${r.landmark}</span><div class="meter"><i style="width:${got / total * 100}%"></i></div></div><em>${P.gates.includes(r.id) ? '✓' : Math.round(got / total * 100) + '%'}</em>`; lv.append(row) }
  const book = $('#book'); book.innerHTML = '<h2>Stamp book</h2><p>Learn every card at a stop to earn its stamp. It turns gold once they all stick. Tap one to see its cards.</p>';
  for (const r of deck.regions) { const grid = el('div', 'stamps'); book.append(el('h3', '', `${r.name} · ${r.title}`), grid); for (const s of deck.stops.slice(r.from, r.to + 1)) { const full = J.learned(P, s) === s.cards.length, b = btn('stamp' + (full ? ' done' : '') + (J.mastered(P, s) ? ' gold' : '') + (s.i === h.stop ? ' now' : ''), '', () => stopSheet(s)); b.append(es('span', '', s.place)); b.style.setProperty('--r', (s.i * 37 % 9 - 4) + 'deg'); b.setAttribute('aria-label', `${s.place}, ${J.learned(P, s)} of ${s.cards.length} learned`); grid.append(b) } }
  const c = Object.values(P.cards), known = c.filter(x => x[0] >= J.KNOWN).length;
  $('#stats').hidden = !begun; $('#stats').innerHTML = `<div class="count"><p><b>${c.length}</b><span>learned of ${deck.cards.length}</span></p><p><b>${known}</b><span>sticking for 2 weeks+</span></p><p><b>${J.total(P).toLocaleString('en-GB')}</b><span>points</span></p></div>`;
}

// ---------- sheets
const sheet = el('div', 'sheet'); sheet.hidden = true; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); document.body.append(sheet); let keys = null, back = null, was = null;
function show(title) {
  keys = null; if (sheet.hidden) { back = document.activeElement; was = J.walked(P, deck) } sheet.hidden = false; document.body.style.overflow = 'hidden'; sheet.setAttribute('aria-label', title);
  sheet.innerHTML = `<div class="bar"><button type="button" class="x" aria-label="Close">${icon('x')}</button><div class="meter" hidden><i style="width:0"></i></div><span></span></div>`; $('.x', sheet).onclick = close;
  const s = el('div', 'stage'); sheet.append(s); sheet.scrollTop = 0; $('.x', sheet).focus({ preventScroll: true }); return s;
}
function close() {
  window.speechSynthesis?.cancel(); keys = null; sheet.hidden = true; sheet.innerHTML = ''; document.body.style.overflow = ''; const now = J.walked(P, deck);
  if (pages.camino.classList.contains('on')) draw(); else if (pages.dele.classList.contains('on')) drawDele();
  if (W && now !== was) { look = null; W.go(now); place(); $('#road').scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }) }
  if (back?.isConnected) back.focus({ preventScroll: true });
}
addEventListener('keydown', e => { if (sheet.hidden) return; if (e.key === 'Escape') return close(); keys?.(e) });
const bar = (k, text) => { const m = $('.bar .meter', sheet); m.hidden = false; m.firstChild.style.width = k * 100 + '%'; $('.bar span', sheet).textContent = text || '' };

function face(c) {
  const f = el('div', 'face');
  if (c.type === 'word') { const pic = el('div', 'pic', c.pic); pic.setAttribute('aria-hidden', 'true'); f.append(pic, es('div', 'big', c.es), el('div', 'mean', c.en), sayButton(c.es)); const ex = es('button', 'example', c.ex); ex.type = 'button'; ex.onclick = () => say(c.ex); f.append(ex); if (c.hook) f.append(el('div', 'hook', '💡 ' + c.hook)) }
  else { const g = deck.stops[c.stop].grammar; f.append(el('div', 'ask', 'Grammar'), el('div', 'title', g.title), el('p', 'why', g.why)); const t = el('div', 'table'); for (const [a, b] of g.table) t.append(es('b', '', a), es('span', '', b)); f.append(t, es('button', 'example', c.es), el('div', 'mean small', c.en)); $('.example', f).onclick = () => say(c.es) }
  return f;
}
function stopSheet(s) {
  const st = show(s.place), p = el('div', 'panel'); p.append(es('h2', '', s.place), el('p', '', `${s.topic}. ${J.learned(P, s)} of ${s.cards.length} cards learned.`));
  const g = el('div', 'list'); for (const id of s.cards) { const c = deck.byId[id], x = P.cards[id], b = btn((x ? 'met' : '') + (x && x[0] >= J.KNOWN ? ' known' : ''), '', () => { const v = show(c.es); v.append(face(c), btn('go quiet', `Back to ${s.place}`, () => stopSheet(s))) }); b.append(el('i', '', c.type === 'word' ? c.pic : '✏️'), es('b', '', c.type === 'word' ? c.es : s.grammar.title), el('small', '', c.en)); g.append(b) } p.append(g); st.append(p);
}

// ---------- sessions
function lesson(ids) {
  let i = 0; const step = () => { const st = show('New cards'); bar(i / (ids.length * 2), `New ${i + 1} of ${ids.length}`); const c = deck.byId[ids[i]], b = btn('go', i < ids.length - 1 ? 'Next' : 'Try them', () => { i++; i < ids.length ? step() : run({ ids, first: true }) }); st.append(face(c), b); b.focus({ preventScroll: true }); if (P.sound) say(c.es) }; step();
}
function practise() { const ids = Object.entries(P.cards).filter(([id]) => deck.byId[id]).sort((a, b) => (b[1][3] + 1) / (b[1][2] + 2) - (a[1][3] + 1) / (a[1][2] + 2)).slice(0, 15).map(x => x[0]); if (ids.length) run({ ids }) }
function run({ ids, first }) {
  const d = today(), missed = new Set(), scored = new Set(); let queue = ids.map(id => [id, 0]), done = 0, right = 0, asked = 0, xp = 0; const need = ids.length;
  const next = () => {
    if (!queue.length) return finish(); const [id] = queue.shift(), c = deck.byId[id], q = J.question(c, first ? 0 : P.cards[id]?.[0] || 1, deck, { voice: !!voice && P.sound, typing: P.typing });
    ask(q, done / need, `${Math.min(done + 1, need)} of ${need}`, ok => {
      asked++; if (ok) { right++; done++; const gain = first ? 8 : 10; xp += gain; J.earn(P, gain, d) } else { missed.add(id); queue.splice(Math.min(3, queue.length), 0, [id]) }
      if (!scored.has(id) && (ok || !first)) { scored.add(id); J.answer(P, id, ok || first, d) } save(); // in a review only the first try counts
    }, next);
  };
  const finish = () => { const s = first && deck.stops[deck.byId[ids[0]].stop], full = s && J.learned(P, s) === s.cards.length; end({ seal: full ? s : null, title: full ? `${s.place} stamped` : first ? `${ids.length} new cards learned` : 'Review done', lines: [`${right} right out of ${asked} answers. ${xp} points.`, first ? 'Back to the road to see how far you walked.' : missed.size ? `${plural(missed.size, 'card')} will come back sooner.` : 'Every card moves further out.'] }) };
  next();
}
function ask(q, k, text, on, then, lives) {
  const st = show(q.ask); bar(k, text); if (lives != null) $('.bar span', sheet).textContent = `${text} · ${'❤️'.repeat(lives)}${'🤍'.repeat(J.LIVES - lives)}`;
  const f = el('div', 'face'); f.append(el('div', 'ask', q.ask));
  if (q.audio) { f.append(sayButton(q.audio, true)); setTimeout(() => say(q.audio), 250) } else if (q.sentence) f.append(es('div', 'big s', q.sentence), el('div', 'mean small', q.hint));
  else if (q.kind === 'see') f.append(el('div', 'pic', q.pic), el('div', 'mean small', q.hint)); else if (q.es) f.append(es('div', 'big', q.es)); else { if (q.pic) f.append(el('div', 'pic', q.pic)); f.append(el('div', 'big m', q.en)) }
  st.append(f); let over = false;
  const settle = (ok, given) => { if (over) return; over = true; on(ok); const c = q.card, t = el('div', 'tell' + (ok ? '' : ' no')); t.setAttribute('role', 'status'); t.append(el('b', '', ok ? (J.slip(q, given) ? `Right. Mind the spelling: ${q.right}. ` : '¡Muy bien! ') : 'Not quite. '), c.type === 'gap' ? `${c.es} ${c.en}` : `${c.pic} ${c.es} means “${c.en}”.`); const b = btn('go', 'Continue', then); st.append(t, b); if (!q.audio && P.sound) say(c.es); b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }) };
  if (q.typed) {
    const w = el('form', 'type'), i = el('input'); i.autocomplete = 'off'; i.autocapitalize = 'off'; i.spellcheck = false; i.lang = 'es'; i.setAttribute('aria-label', 'Your answer in Spanish'); const go = btn('', 'Check'); go.type = 'submit'; w.append(i, go);
    const accents = el('div', 'accents'); for (const ch of 'á é í ó ú ñ ¿'.split(' ')) accents.append(btn('', ch, () => { if (over) return; i.setRangeText(ch, i.selectionStart, i.selectionEnd, 'end'); i.focus() }));
    const no = btn('link', 'I don’t know', () => { if (over) return; i.disabled = go.disabled = true; no.remove(); settle(false) });
    w.onsubmit = e => { e.preventDefault(); if (over || !i.value.trim()) return; const ok = J.check(q, i.value); i.disabled = go.disabled = true; no.remove(); settle(ok, i.value) }; st.append(w, accents, no); i.focus({ preventScroll: true }); return;
  }
  const o = el('div', 'opts'), bs = q.options.map(x => { const b = btn('', x, () => { if (over) return; const ok = J.check(q, x); for (const y of bs) { y.disabled = true; if (y.textContent === q.right) y.classList.add('yes') } if (!ok) b.classList.add('no'); settle(ok, x) }); return b });
  o.append(...bs); st.append(o); keys = e => { const n = +e.key; if (n >= 1 && n <= bs.length && !over && !e.repeat) bs[n - 1].click() };
}
function exam(r) {
  const qs = J.gateQuiz(deck, r.id); let i = 0, wrong = 0; const d = today();
  const next = () => { if (wrong > J.LIVES) return end({ title: 'Not this time', lines: [`You reached question ${i} of ${qs.length}. Three mistakes are allowed.`, 'Study a few more cards, then try a new set of questions.'], again: () => exam(r) }); if (i === qs.length) return passed(); const q = qs[i++]; ask(q, (i - 1) / qs.length, `${i} of ${qs.length}`, ok => { if (!ok) wrong++; if (P.cards[q.id]) J.answer(P, q.id, ok, d); save() }, next, Math.max(0, J.LIVES - wrong)) };
  const passed = () => { let n = 0; for (const x of deck.regions) { if (!P.gates.includes(x.id)) n += J.passGate(P, deck, x.id, d); if (x.id === r.id) break } J.earn(P, 150, d); save(); end({ seal: deck.stops[r.to], title: r.id === 'c1' ? '¡Has llegado! The camino is yours' : `You passed ${r.name}`, lines: [`${qs.length - wrong} right out of ${qs.length}. 150 points.`, n ? `${plural(n, 'card')} you skipped will come up for review, about 15 a day.` : r.id === 'c1' ? 'From “hola” to formal letters. ¡Enhorabuena!' : 'The road goes on to the next level.'] }) };
  next();
}
function end({ seal, title, lines, again }) {
  const st = show(title), e = el('div', 'end'); $('.bar', sheet).style.visibility = 'hidden';
  if (seal) { const s = el('div', 'seal'); s.append(es('span', '', seal.place)); e.append(s); if (!calm) for (let i = 0; i < 24; i++) { const c = el('i', 'confetti'); c.style.cssText = `left:${(i * 41) % 100}%;background:${['#ffd36b', '#d94f3d', '#2f7a5c', '#2f62a8'][i % 4]};animation-delay:${(i % 8) * 60}ms`; e.append(c) } }
  e.append(el('h2', '', title)); for (const l of lines) e.append(el('p', '', l)); const b = btn('go', 'Back to the road', close); e.append(b); if (again) e.append(btn('go quiet', 'Try again', again)); st.append(e); b.focus({ preventScroll: true });
}

// ---------- starting out
function welcome() {
  const st = show('Where would you like to start?'), p = el('div', 'panel'); p.append(el('h2', '', 'Who’s walking?'), walkerPick()); p.append(el('h2', '', 'Where would you like to start?'), el('p', '', 'If you already know some Spanish, pass an exam to skip ahead.'));
  const w = el('div', 'pick'), add = (t, s, go) => { const b = btn('', t, go); b.append(el('small', '', s)); w.append(b) };
  add('I’m new to Spanish', 'Start with greetings at Puerta del Sol', () => { save(); lesson(J.nextCards(P, deck, 0)) });
  deck.regions.slice(0, 4).forEach((r, i) => add(`I know ${r.name}`, `${r.name} exam, then start ${deck.regions[i + 1].name}`, () => { save(); exam(r) })); p.append(w); st.append(p);
}
function walkerPick() { const w = el('div', 'pick row'); for (const [v, t] of [['f1', 'Lucía'], ['hero', 'Mateo']]) { const b = btn('', t, () => { P.walker = v; store.set(J.pack(P)); W?.setWalker(v); for (const x of w.children) x.setAttribute('aria-pressed', x === b) }); b.setAttribute('aria-pressed', P.walker === v); w.append(b) } return w }

// ---------- study: every word and grammar point
function drawStudy() {
  const page = pages.study; if (page.dataset.done) return; page.dataset.done = 1;
  const head = el('div', 'card wide'), find = el('input', 'search'), pick = el('div', 'chips'), list = el('div'); find.type = 'search'; find.placeholder = 'Search Spanish or English'; find.setAttribute('aria-label', find.placeholder); let level = 'a1';
  const fill = () => {
    list.innerHTML = ''; const q = find.value.trim().toLowerCase();
    for (const s of deck.stops) { if (!q && s.level !== level) continue; const words = s.cards.map(i => deck.byId[i]).filter(c => c.type === 'word' && (!q || (c.es + ' ' + c.en).toLowerCase().includes(q))); if (!words.length) continue; const box = el('div', 'card wide'); box.append(es('h3', '', s.place), el('p', '', `${s.level.toUpperCase()} · ${s.topic}`));
      if (!q) { const g = s.grammar, d = el('details'), t = el('div', 'table'); d.append(el('summary', '', '✏️ ' + g.title), el('p', '', g.why), t); for (const [a, b] of g.table) t.append(es('b', '', a), es('span', '', b)); box.append(d) }
      for (const c of words) { const row = btn('word', '', () => say(c.es)); row.append(el('i', '', c.pic), es('b', '', c.es), el('span', '', c.en), es('small', '', c.ex)); box.append(row) } list.append(box) }
    if (!list.children.length) list.append(el('p', 'none', 'No word matches that.'));
  };
  for (const r of deck.regions) { const b = btn('', r.name, () => { level = r.id; find.value = ''; for (const x of pick.children) x.setAttribute('aria-pressed', x === b); fill() }); b.setAttribute('aria-pressed', r.id === level); pick.append(b) }
  find.oninput = fill; head.append(el('h2', '', 'Words and grammar'), find, pick); page.append(head, list); fill();
}

// ---------- the 80 DELE A1 exercises
let bank = null;
const SKILLS = [['Lectura', 'Reading', '📖'], ['Escucha', 'Listening', '🎧'], ['Lengua', 'Grammar', '✏️'], ['Escritura', 'Writing', '✍️'], ['Oral', 'Speaking', '🗣️']];
async function drawDele() {
  const page = pages.dele; bank ||= await fetch(new URL('./dele-a1.json', import.meta.url)).then(r => r.json()).catch(() => null);
  page.innerHTML = ''; const box = el('div', 'card wide'); page.append(box); box.append(el('h2', '', 'DELE A1 practice'));
  if (!bank) return box.append(el('p', '', 'The exercises couldn’t load. Check your connection and open this tab again.'));
  box.append(el('p', '', 'Original, unofficial exercises. Writing and speaking are for self-assessment or a teacher.'));
  for (const [id, name, pic] of SKILLS) { const all = bank.map((x, i) => [x, i]).filter(([x]) => x.domain === id); if (!all.length) continue; const done = all.filter(([, i]) => P.dele[i] != null).length, b = btn('skill', '', () => drill(all)); b.append(el('i', '', pic), el('b', '', name), el('small', '', `${done} of ${all.length} done`)); box.append(b) }
  const a = el('a', 'link', 'Open the classic page, with exam mode'); a.href = 'espanol/clasico.html'; const o = el('a', 'link', 'Official exam structure (Instituto Cervantes)'); o.href = 'https://examenes.cervantes.es/es/dele/examenes/a1'; box.append(a, o);
}
function drill(all) {
  const queue = [...all.filter(([, i]) => P.dele[i] !== 1), ...all.filter(([, i]) => P.dele[i] === 1)].slice(0, 10); let n = 0, right = 0;
  const next = () => {
    if (n === queue.length) return end({ title: 'Set done', lines: [queue[0][0].options ? `${right} right out of ${queue.length}.` : 'Compare your work with the models, or show it to a teacher.'] });
    const [x, i] = queue[n++], st = show(x.domain); bar((n - 1) / queue.length, `${n} of ${queue.length}`); const f = el('div', 'face');
    if (x.domain === 'Escucha') { f.append(sayButton(x.context, true)); const text = es('p', 'context', x.context); if (window.speechSynthesis) { const reveal = btn('link', 'Show the text', () => reveal.replaceWith(text)); f.append(reveal) } else f.append(text); setTimeout(() => say(x.context, .85), 250) } else f.append(es('p', 'context', x.context));
    f.append(es('div', 'prompt', x.prompt)); st.append(f);
    const earn = ok => { P.dele[i] = ok ? 1 : 0; J.earn(P, ok ? 10 : 2, today()); save() };
    if (x.options) { const o = el('div', 'opts'), bs = x.options.map((t, k) => btn('', t, () => { const ok = k === x.answer; bs.forEach((b, j) => { b.disabled = true; if (j === x.answer) b.classList.add('yes') }); if (!ok) bs[k].classList.add('no'); right += ok; earn(ok); const tell = el('div', 'tell' + (ok ? '' : ' no')); tell.append(el('b', '', ok ? '¡Muy bien! ' : 'Not quite. '), x.why); const go = btn('go', 'Continue', next); st.append(tell, go); go.scrollIntoView({ block: 'nearest' }) })); o.append(...bs); st.append(o) }
    else { const area = el('textarea'); area.lang = 'es'; area.setAttribute('aria-label', 'Your answer'); if (x.domain === 'Escritura') st.append(area); const show_ = btn('go quiet', 'Show a model answer', () => { const m = el('div', 'tell'); m.append(es('p', '', x.model)); for (const c of x.checks) { const l = el('label'), box = el('input'); box.type = 'checkbox'; l.append(box, ' ' + c); m.append(l) } m.append(sayButton(x.model)); show_.replaceWith(m); st.append(btn('go', 'I’ve done it', () => { earn(true); next() })) }); st.append(show_) }
  };
  next();
}

// ---------- settings and backup
function drawMore() {
  const page = pages.more; page.innerHTML = ''; const p = el('div', 'card wide'); page.append(p);
  const opt = (title, list, now, set) => { const w = el('div', 'pick row'); for (const [v, t] of list) { const b = btn('', t, () => { set(v); save(); drawMore() }); b.setAttribute('aria-pressed', v === now); w.append(b) } p.append(el('h3', '', title), w) };
  p.append(el('h2', '', 'Settings'), el('h3', '', 'Walker'), walkerPick());
  opt('Daily goal', [[50, '50'], [100, '100'], [200, '200']], P.goal, v => P.goal = v); opt('Type answers for cards you know well', [[true, 'On'], [false, 'Off']], P.typing, v => P.typing = v); opt('Sound', [[true, 'On'], [false, 'Off']], P.sound, v => P.sound = v);
  if (!voice) p.append(el('p', '', 'No Spanish voice was found on this device, so listening questions are off.'));
  p.append(el('h3', '', 'Backup'), el('p', '', 'Progress is saved in this browser only. Copy this text to keep it safe, or paste a backup and tap Restore.')); const t = el('textarea'), msg = el('p'); t.value = J.pack(P); t.setAttribute('aria-label', 'Backup text'); msg.setAttribute('role', 'status');
  p.append(t, btn('go', 'Copy backup', async () => { t.value = J.pack(P); try { await navigator.clipboard.writeText(t.value); msg.textContent = 'Copied.' } catch { t.select(); msg.textContent = 'Your browser blocked copying, so the text is selected for you to copy.' } }), btn('go quiet', 'Restore from this text', () => { const n = J.unpack(t.value, deck); if (!n) { msg.textContent = 'That isn’t a complete backup. Nothing was changed.'; return } P = n; save(); W?.go(J.walked(P, deck), true); msg.textContent = `Restored ${plural(Object.keys(P.cards).length, 'card')}.` }), msg);
  let sure = false; const erase = btn('link red', 'Erase my progress', () => { if (!sure) { sure = true; erase.textContent = 'Tap again to erase everything on this device'; return } P = J.fresh(); store.set(null); begun = false; look = null; W?.go(0, true); open('camino') }); p.append(erase);
  const home = el('a', 'link', '← Portfolio'); home.href = 'https://pablomartinezpancorbo.github.io/#projects'; p.append(home, el('small', 'credit', 'Characters: Microsoft Rocketbox (MIT). Monuments and scenery from Madrid Libre; building data: Ayuntamiento de Madrid and Catastro, via the Madrid Interactive Atlas. 3D: three.js (MIT). Course written for this app; not an official curriculum or exam.'));
}
open('camino');
