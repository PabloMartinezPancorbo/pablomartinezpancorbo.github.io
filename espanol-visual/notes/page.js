// What's inside Español Visual. The stops, the words and the way they come back are the app's own, read from its course and its engine.
import { makeDeck, answer, fresh, STEPS } from '../engine.js';
const $ = i => document.getElementById(i), deck = makeDeck(), words = i => deck.stops[i].cards.map(id => deck.byId[id]).filter(c => c.type === 'word');
let at = 0;

// ---------- the road
const SKY = [['#bcd7f5', 0], ['#a9d0f4', 8], ['#f7c4a4', 15.5], ['#e58c78', 24], ['#4b3f86', 31], ['#0d1536', 39]].map(([c, n]) => [c.match(/\w\w/g).map(h => parseInt(h, 16)), n]);
const sky = n => { let i = 0; while (i < SKY.length - 2 && SKY[i + 1][1] < n) i++; const [a, x] = SKY[i], [b, y] = SKY[i + 1], k = Math.min(1, Math.max(0, (n - x) / (y - x))); return a.map((v, j) => Math.round(v + (b[j] - v) * k)) };
const src = i => `img/r${String(i).padStart(2, '0')}.webp`, store = {}, get = i => i < 0 || i > 39 ? null : store[i] ||= (() => { const m = new Image(); m.src = src(i); return m.decode().catch(() => { delete store[i] }) })();
function go(i) {
  at = Math.max(0, Math.min(39, i)); const s = deck.stops[at], c = sky(at), dark = at > 27; $('road').value = at; $('road').setAttribute('aria-valuetext', `${s.place}, ${s.level.toUpperCase()}`);
  const w = $('walk').style; w.setProperty('--sky', `rgb(${c})`); w.setProperty('--on', dark ? '#fff' : '#1a2040');
  $('back').disabled = !at; $('on').disabled = at === 39; $('place').textContent = s.place; $('count').textContent = `${s.level.toUpperCase()} · ${s.n + 1}/8`; $('line').textContent = s.line; $('topic').textContent = s.topic; $('grammar').textContent = s.grammar.title; $('ten').textContent = words(at).map(c => c.es).join(', ');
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
