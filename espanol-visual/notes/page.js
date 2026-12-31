// What's inside Español Visual. The stops, the words and the way they come back are the app's own, read from its course and its engine.
import { makeDeck, answer, fresh, STEPS } from '../engine.js';
import { FACTS } from '../life.js?v=19';
const $ = i => document.getElementById(i), deck = makeDeck(), words = i => deck.stops[i].cards.map(id => deck.byId[id]).filter(c => c.type === 'word');
let at = 0;

// ---------- the road
const SKY = [['#bcd7f5', 0], ['#a9d0f4', 8], ['#f7c4a4', 15.5], ['#e58c78', 24], ['#4b3f86', 31], ['#0d1536', 39]].map(([c, n]) => [c.match(/\w\w/g).map(h => parseInt(h, 16)), n]);
const sky = n => { let i = 0; while (i < SKY.length - 2 && SKY[i + 1][1] < n) i++; const [a, x] = SKY[i], [b, y] = SKY[i + 1], k = Math.min(1, Math.max(0, (n - x) / (y - x))); return a.map((v, j) => Math.round(v + (b[j] - v) * k)) };
const src = i => `img/r${String(i).padStart(2, '0')}.webp`, store = {}, get = i => i < 0 || i > 39 ? null : store[i] ||= (() => { const m = new Image(); m.src = src(i); return m.decode().catch(() => { delete store[i] }) })();
for (const s of document.querySelectorAll('[data-stop]')) { const n = +s.dataset.stop; s.style.setProperty('--sky', n < 13 ? ['#eaf3fc', '#d7e8fa', '#fbdcc4'][n > 9 ? 2 : n > 2 ? 1 : 0] : `rgb(${sky(n)})`); if (n > 27) s.style.setProperty('--on', '#fff') }
function go(i) {
  at = Math.max(0, Math.min(39, i)); const s = deck.stops[at], c = sky(at), dark = at > 27; $('road').value = at; $('road').setAttribute('aria-valuetext', `${s.place}, ${s.level.toUpperCase()}`);
  const w = $('walk').style; w.setProperty('--sky', `rgb(${c})`); w.setProperty('--on', dark ? '#fff' : '#1a2040');
  $('back').disabled = !at; $('on').disabled = at === 39; $('place').textContent = s.place; $('count').textContent = `${s.level.toUpperCase()} · ${s.n + 1}/8`; $('line').textContent = s.line; $('fact').textContent = FACTS[at][1]; $('topic').textContent = s.topic; $('grammar').textContent = s.grammar.title; $('ten').textContent = words(at).map(c => c.es).join(', ');
  get(at)?.then(() => { if (deck.stops[at] !== s) return; $('pic').src = src(at); $('pic').alt = `The road at ${s.place} in the app`; get(at + 1); get(at + 2); get(at - 1) });
  pick(0); help();
}
$('road').oninput = e => go(+e.target.value); $('back').onclick = () => go(at - 1); $('on').onclick = () => go(at + 1);
{ const v = $('view'); let x = null, from = 0; v.onpointerdown = e => { x = e.clientX; from = at; v.setPointerCapture(e.pointerId) }; v.onpointermove = e => { if (x == null) return; const n = Math.max(0, Math.min(39, from + Math.round((x - e.clientX) / Math.max(26, v.clientWidth / 26)))); if (n !== at) go(n) }; v.onpointerup = v.onpointercancel = () => x = null }

// ---------- a word and when it comes back
const DAYS = STEPS.slice(1), SAY = { 1: 'tomorrow', 3: 'in 3 days', 7: 'in a week', 14: 'in 2 weeks', 30: 'in a month', 60: 'in 2 months', 120: 'in 4 months' }, SHORT = { 1: '1 day', 3: '3 days', 7: '1 week', 14: '2 weeks', 30: '1 month', 60: '2 months', 120: '4 months' };
let n = 0, card = null, progress = fresh(), day = 0;
$('steps').innerHTML = DAYS.map((d, i) => (i ? `<s style="--n:${1.6 + i * .12}"></s>` : '') + `<i>${SHORT[d]}</i>`).join('');
const mark = k => [...$('steps').querySelectorAll('i')].forEach((e, i) => { e.className = i + 1 === k ? 'at' : i + 1 < k ? 'done' : '' });
function pick(i) { const w = words(at); n = i % w.length; card = w[n]; progress = fresh(); day = 0; $('emoji').textContent = card.pic; $('es').textContent = card.es; $('en').textContent = english[card.id]; mark(0); $('when').textContent = 'Try it: did you know this one?' }
const english = Object.fromEntries(deck.cards.map(c => [c.id, c.en]));
const reply = ok => { const was = progress.cards[card.id]?.[0] || 0, [step, due] = answer(progress, card.id, ok, day), wait = due - day; day = due; mark(step); $('when').textContent = ok ? `Good. It comes back ${SAY[wait]}.${step === was ? ' That’s as long as it gets.' : ''}` : `No problem. It comes back ${SAY[wait]}.` };
$('knew').onclick = () => reply(true); $('missed').onclick = () => reply(false); $('another').onclick = () => pick(n + 1);

// ---------- at the till: lines from the app's first supermarket scene
const TILL = [
  { q: '¡Hola! ¿Tienes tarjeta de socio?', g: 'Hi! Do you have a loyalty card?', a: ['Sí, soy socio de la leche.', 'No, no tengo.', 'No, no soy tarjeta.'], ok: 1, no: ['That says you’re a member of the milk. Try again.', '', 'That says you aren’t a card. True, but try again.'] },
  { q: '¿Quieres bolsa? Son diez céntimos.', g: 'Do you want a bag? It’s ten cents.', a: ['Sí, una, por favor.', 'No, me gusta el suelo.'], ok: 0, no: ['', '“No, I like the floor.” Then your shopping ends up on the floor.'] },
  { q: 'Aquí tienes el tique. ¡Que tengas buen día!', g: 'Here’s your receipt. Have a nice day!', end: true }];
const say = (t, v = 1.15) => { if (!window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(t), all = speechSynthesis.getVoices(), voice = all.find(x => /^es[-_]ES/i.test(x.lang)) || all.find(x => /^es/i.test(x.lang)); u.lang = 'es-ES'; if (voice) u.voice = voice; u.rate = .9; u.pitch = v; speechSynthesis.cancel(); speechSynthesis.speak(u) };
// a question: the answers, then what happens
const el = (t, text, cls) => { const e = document.createElement(t); if (text) e.textContent = text; if (cls) e.className = cls; return e }, mix = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const choose = (box, opts, right, done) => { box.replaceChildren(...mix(opts).map(o => { const b = el('button', o); b.lang = 'es'; b.onclick = () => { const ok = o === right; b.className = ok ? 'right' : 'wrong'; if (ok) box.querySelectorAll('button').forEach(x => x.disabled = true); else b.disabled = true; done(ok) }; return b })) };
const press = (box, b) => [...box.children].forEach(x => x.setAttribute('aria-pressed', x === b));
const near = (id, f) => { const o = new IntersectionObserver(e => { if (e[0].isIntersecting) { o.disconnect(); f().catch(x => console.warn(x)) } }, { rootMargin: '900px' }); o.observe($(id)) };
let turn = 0; const till = (speak, move) => {
  const s = TILL[turn], box = $('answers'); $('q').textContent = s.q; $('g').textContent = s.g; box.innerHTML = ''; if (speak) say(s.q);
  const add = (t, f, lang) => { const b = document.createElement('button'); b.textContent = t; if (lang) b.lang = 'es'; b.onclick = () => f(b); box.append(b); return b };
  if (s.end) add('Start again', () => { turn = 0; till(true, true) }); else s.a.forEach((t, i) => add(t, b => { if (i === s.ok) { b.className = 'right'; box.querySelectorAll('button').forEach(x => x.disabled = true); setTimeout(() => { turn++; till(true, true) }, 900) } else { b.className = 'wrong'; b.disabled = true; $('g').textContent = s.no[i] } }, true));
  if (move) box.querySelector('button')?.focus({ preventScroll: true }) };
$('hear').onclick = () => say(TILL[turn].q); till();

// ---------- the same stop in nine languages
const LANGS = [['en', 'English'], ['fr', 'Français'], ['de', 'Deutsch'], ['it', 'Italiano'], ['pt', 'Português'], ['ru', 'Русский'], ['ar', 'العربية'], ['zh', '中文'], ['ja', '日本語']]; let tongue = 'en';
const all = deck.cards.filter(c => c.type === 'word');
async function help() {
  const k = tongue, L = k === 'en' ? null : (await import(`../i18n/${k}.js`)).default; if (k !== tongue) return; const s = deck.stops[at], g = L ? L.grammar[at] : [s.grammar.title, s.grammar.why], slip = $('slip'); slip.lang = k; slip.dir = k === 'ar' ? 'rtl' : 'ltr';
  $('ltopic').textContent = L ? L.topics[at] : s.topic; $('ltitle').textContent = g[0]; $('lwhy').textContent = g[1]; $('lwords').replaceChildren(...words(at).slice(0, 6).map(c => { const d = document.createElement('div'), a = document.createElement('dt'), b = document.createElement('dd'); a.lang = 'es'; a.dir = 'ltr'; a.textContent = c.es; b.textContent = L ? L.words[all.indexOf(c)] : c.en; d.append(a, b); return d }));
}
$('langs').append(...LANGS.map(([k, name]) => { const b = document.createElement('button'); b.textContent = name; b.lang = k; b.setAttribute('aria-pressed', k === 'en'); b.onclick = () => { tongue = k; [...$('langs').children].forEach(x => x.setAttribute('aria-pressed', x === b)); help() }; return b }));
go(0);

// ---------- reading night: the app's nine passages
near('letras', async () => {
  const { AUTORES, PASAJES } = await import('../letras.js?v=19'); let who = 0, k = 0, s = null; const box = $('authors');
  const help = (id, text, lang) => { const b = $(id); b.onclick = () => { const open = b.getAttribute('aria-expanded') === 'true'; for (const x of ['today', 'english']) $(x).setAttribute('aria-expanded', false); b.setAttribute('aria-expanded', !open); $('versehelp').lang = lang; $('versehelp').textContent = open ? '' : text } };
  const show = () => { const L = PASAJES.filter(x => x[0] === who); s = L[k % L.length]; const [, title, year, lines, now, en, q, opts] = s; $('verse').replaceChildren(...lines.map(l => el('span', l))); $('from').textContent = `${AUTORES[who][1]}, ${title} (${year})`; $('versehelp').textContent = ''; for (const x of ['today', 'english']) $(x).setAttribute('aria-expanded', false); help('today', now, 'es'); help('english', en, 'en'); $('versask').textContent = q; choose($('versans'), opts, opts[0], () => { }); $('hearverse').onclick = () => say(lines.join(' '), 1) };
  box.append(...AUTORES.map(([n], i) => { const b = el('button', n); b.setAttribute('aria-pressed', !i); b.onclick = () => { who = i; k = 0; press(box, b); show() }; return b })); $('nextverse').onclick = () => { k++; show() }; show();
});

// ---------- people from all over Spain: the app's own twelve
near('colon', async () => {
  const { GENTE } = await import('../letras.js?v=19'), P = [0, 1, 2, 3].flatMap(i => ['a', 'b', 'c'].map(k => [...GENTE[k][i], k])); let i = 0;
  const show = () => { const [n, city, , es, en, opts, note, k] = P[i % P.length]; $('pname').textContent = `${n}, from ${city}`; $('pline').textContent = es; $('pnote').textContent = ''; $('phear').onclick = () => say(es, { a: .85, b: 1.15, c: .75 }[k]); choose($('pans'), opts, opts[0], ok => { $('pnote').textContent = ok ? `${en} ${note}` : 'Not quite. Try again.' }) }; $('pnext').onclick = () => { i++; show() }; show();
});

// ---------- the exams: the first questions of each real paper
near('campus', async () => {
  const { EXAMS } = await import('../exams.js?v=19'), box = $('levels'); let lv = 'a1', kind = 'listen', k = 0, right = 0;
  const show = () => {
    const e = EXAMS[lv], L = e[kind].slice(0, kind === 'listen' ? 5 : 3), q = L[k], p = $('paper'); $('mins').textContent = `The full ${lv.toUpperCase()} exam: reading ${e.min.read} minutes, listening ${e.min.listen}, writing ${e.min.write}, speaking ${e.min.speak}.`; p.replaceChildren();
    const top = el('p', '', 'top'); p.append(top); top.append(el('span', kind === 'listen' ? 'Comprensión auditiva' : 'Comprensión de lectura')); if (!q) { p.append(el('h3', `${right} of ${L.length} right first time`), el('p', `The real paper has ${e[kind].length} questions and a clock.`)); const b = el('button', 'Start again'); b.onclick = () => { k = right = 0; show() }; p.append(b); return }
    top.append(el('span', `${k + 1}/${L.length}`)); const say2 = text => { if (!window.speechSynthesis) return; speechSynthesis.cancel(); const all = speechSynthesis.getVoices(), v = all.find(x => /^es[-_]ES/i.test(x.lang)) || all.find(x => /^es/i.test(x.lang)); for (const l of text.split(/\n(?=[AB]: )/)) { const u = new SpeechSynthesisUtterance(l.replace(/^[AB]: /, '')); u.lang = 'es-ES'; if (v) u.voice = v; u.rate = .92; u.pitch = l[0] === 'B' ? .8 : 1.15; speechSynthesis.speak(u) } };
    if (kind === 'listen') { const t = el('div', '', 'tabs small'), a = el('button', 'Play the recording'), b = el('button', 'Show the text'); a.onclick = () => say2(q.text); b.onclick = () => { const x = el('p', q.text.replace(/^[AB]: /gm, '– '), 'text-body'); x.lang = 'es'; b.replaceWith(x) }; t.append(a, b); p.append(t) } else { const h = el('h3', q.title), x = el('p', q.text, 'text-body'); h.lang = x.lang = 'es'; x.tabIndex = 0; p.append(h, x) }
    const ask = el('p', q.q, 'ask'), an = el('div', '', 'answers'), why = el('p', '', 'why'); ask.lang = why.lang = 'es'; why.setAttribute('aria-live', 'polite'); let first = true; choose(an, q.options, q.right, ok => { if (ok) { if (first) right++; why.textContent = q.why; const b = el('button', k + 1 < L.length ? 'Next question' : 'See the result', 'text'); b.onclick = () => { k++; show() }; p.append(b) } else why.textContent = 'No. Prueba otra vez.'; first = false }); p.append(ask, an, why) };
  const reset = () => { window.speechSynthesis?.cancel(); k = right = 0; show() };
  box.append(...Object.keys(EXAMS).map((x, i) => { const b = el('button', x.toUpperCase()); b.setAttribute('aria-pressed', !i); b.onclick = () => { lv = x; press(box, b); reset() }; return b })); for (const b of $('papers').children) b.onclick = () => { kind = b.dataset.p; press($('papers'), b); reset() }; show();
});
