// The learning side of El Camino: cards, stops, spaced review and questions. No page code, so it can be tested on its own.
import { LEVELS } from './curriculum.js';
import { NUDE, readKit } from './premios.js?v=20';
import { read } from './racha.js?v=20';
export const STEPS = [0, 1, 3, 7, 14, 30, 60, 120], KNOWN = 4, EXIT = 20, LIVES = 3;

export function makeDeck(levels = LEVELS) {
  const cards = [], byId = {}, stops = [];
  levels.forEach((lv, l) => lv.stops.forEach(([place, topic, words, [title, why, table, gaps], line], n) => {
    const stop = { i: stops.length, n, l, level: lv.id, place, topic, line, grammar: { title, why, table }, cards: [] };
    const add = c => { c.level = lv.id; c.stop = stop.i; cards.push(c); byId[c.id] = c; stop.cards.push(c.id) };
    const list = words.split('\n').map(x => { const [es, en, pic, ex, hook] = x.split('|'); return { id: 'w:' + es, type: 'word', es, en, pic, ex, hook } });
    const rules = gaps.map(([sentence, en, wrong], k) => ({ id: `g:${lv.id}.${n}.${k}`, type: 'gap', title, sentence, en, wrong: wrong.split(','), es: sentence.replace(/[[\]]/g, '') }));
    list.slice(0, 5).forEach(add); add(rules[0]); list.slice(5).forEach(add); rules.slice(1).forEach(add);
    stops.push(stop);
  }));
  const regions = levels.map(lv => { const own = stops.filter(s => s.level === lv.id); return { id: lv.id, name: lv.name, title: lv.title, landmark: lv.landmark, from: own[0].i, to: own.at(-1).i } });
  return { cards, byId, stops, regions };
}

// progress: { cards: { id: [step, dueDay, right, wrong] }, days: { day: points }, gates: [level] }
export const dayOf = (d = new Date()) => { const x = new Date(d.getTime() - 4 * 36e5); return Math.floor(Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / 864e5) }; // a study day ends at 4 a.m.
export const fresh = () => ({ v: 1, cards: {}, days: {}, gates: [], goal: 100, sound: true, typing: true, walker: 'f1', dele: {}, exams: {}, life: {}, stars: {}, games: {}, kit: NUDE(), racha: read(), lang: '' });
export function answer(p, id, right, day) {
  const c = p.cards[id] || [0, day, 0, 0], due = c[1] <= day || c[0] === 0; let step = c[0];
  if (right) { if (due) step = Math.min(STEPS.length - 1, step + 1) } else step = Math.max(1, step - 2);
  const wait = right && !due ? c[1] - day : STEPS[step];
  return p.cards[id] = [step, day + wait, c[2] + (right ? 1 : 0), c[3] + (right ? 0 : 1)];
}
export const earn = (p, xp, day) => { p.days[day] = (p.days[day] || 0) + xp };
export const total = p => Object.values(p.days).reduce((a, b) => a + b, 0);
export function streak(p, day) { let n = 0, d = p.days[day] ? day : day - 1; while (p.days[d]) { n++; d-- } return n }
export const due = (p, deck, day) => Object.entries(p.cards).filter(([id, c]) => deck.byId[id] && c[1] <= day).sort((a, b) => a[1][1] - b[1][1]).map(x => x[0]);
export const learned = (p, stop) => stop.cards.filter(id => p.cards[id]).length;
export const mastered = (p, stop) => stop.cards.every(id => p.cards[id]?.[0] >= KNOWN);
export const nextCards = (p, deck, i) => deck.stops[i].cards.filter(id => !p.cards[id]).slice(0, 6);
export function here(p, deck) { // the stop being worked on, the exam at the end of a level, or the end of the road
  for (const r of deck.regions) {
    if (p.gates.includes(r.id)) continue;
    for (let i = r.from; i <= r.to; i++) if (learned(p, deck.stops[i]) < deck.stops[i].cards.length) return { stop: i, region: r, gate: false };
    return { stop: r.to, region: r, gate: true };
  }
  return { stop: deck.stops.length - 1, region: deck.regions.at(-1), gate: false, done: true };
}
// how far along the whole road, in stops: it moves a little with every card learned
export function walked(p, deck) { const h = here(p, deck); if (h.done || h.gate) return h.stop + .5; const s = deck.stops[h.stop]; return h.stop + .5 * learned(p, s) / s.cards.length }
export function passGate(p, deck, level, day) { // cards skipped by passing are marked half-known and come back about 15 a day
  if (!p.gates.includes(level)) p.gates.push(level);
  const load = {}; for (const c of Object.values(p.cards)) load[c[1]] = (load[c[1]] || 0) + 1; let when = day + 1, n = 0;
  for (const c of deck.cards) if (c.level === level && !p.cards[c.id]) { while ((load[when] || 0) >= 15) when++; load[when] = (load[when] || 0) + 1; p.cards[c.id] = [3, when, 0, 0]; n++ }
  return n;
}

// questions
export const shuffle = (a, rnd = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
const others = (deck, card, key, rnd) => { const out = [], seen = new Set([card[key]]); for (const c of shuffle(deck.cards.filter(c => c.type === 'word' && c.level === card.level), rnd)) { if (seen.has(c[key])) continue; seen.add(c[key]); out.push(c[key]); if (out.length === 3) break } return out };
export function question(card, step, deck, { rnd = Math.random, voice = false, typing = true, kind } = {}) {
  if (card.type === 'gap') { const right = card.sentence.match(/\[(.+?)\]/)[1]; return { id: card.id, card, kind: 'gap', ask: 'Choose what fits', sentence: card.sentence.replace(/\[.+?\]/, '＿＿'), hint: card.en, options: shuffle([right, ...card.wrong], rnd), right } }
  let kinds = step < 2 ? ['mean', 'see'] : ['mean', 'see', 'pick', ...(typing && step >= 3 ? ['type', 'type'] : [])];
  if (voice && step >= 1) kinds.push('hear');
  kind ||= kinds[Math.floor(rnd() * kinds.length)];
  const q = { id: card.id, card, kind };
  if (kind === 'mean') return { ...q, ask: 'What does this mean?', es: card.es, options: shuffle([card.en, ...others(deck, card, 'en', rnd)], rnd), right: card.en };
  if (kind === 'see') return { ...q, ask: 'Which one fits the picture?', pic: card.pic, hint: card.en, options: shuffle([card.es, ...others(deck, card, 'es', rnd)], rnd), right: card.es };
  if (kind === 'pick') return { ...q, ask: 'How do you say this?', en: card.en, options: shuffle([card.es, ...others(deck, card, 'es', rnd)], rnd), right: card.es };
  if (kind === 'hear') return { ...q, ask: 'What did you hear?', audio: card.es, options: shuffle([card.en, ...others(deck, card, 'en', rnd)], rnd), right: card.en };
  return { ...q, ask: 'Type it in Spanish', en: card.en, pic: card.pic, typed: true, right: card.es };
}
const tidy = t => String(t || '').toLowerCase().replace(/[¿?¡!.,;:…“”"]/g, '').replace(/\s+/g, ' ').trim();
const plain = t => tidy(t).replace(/[áéíóúü]/g, c => 'aeiouu'['áéíóúü'.indexOf(c)]); // ñ stays: año is not ano
const bare = t => plain(t).replace(/^(el|la|los|las) /, '');
export function check(q, given) {
  if (!q.typed) return given === q.right;
  return !!tidy(given) && (plain(given) === plain(q.right) || bare(given) === bare(q.right) && !/^(el|la|los|las) /.test(plain(given)));
}
export const slip = (q, given) => q.typed && check(q, given) && tidy(given) !== tidy(q.right); // right, but watch the accent or the article
export function gateQuiz(deck, level, rnd = Math.random) { // 20 questions from the whole level, a third of them grammar
  const r = deck.regions.find(x => x.id === level), pool = shuffle(deck.cards.filter(c => c.level === level), rnd);
  const gaps = pool.filter(c => c.type === 'gap').slice(0, 8), words = [];
  for (let k = 0; words.length < EXIT - gaps.length; k++) { const s = deck.stops[r.from + k % (r.to - r.from + 1)], c = shuffle(s.cards.map(id => deck.byId[id]).filter(c => c.type === 'word' && !words.includes(c)), rnd)[0]; if (c) words.push(c) }
  return shuffle([...gaps.map(c => question(c, 2, deck, { rnd })), ...words.map((c, i) => question(c, 2, deck, { rnd, kind: ['mean', 'pick', 'see'][i % 3] }))], rnd);
}

export const pack = p => JSON.stringify(p);
export function unpack(text, deck) {
  let p; try { p = JSON.parse(text) } catch { return null }
  if (!p || p.v !== 1 || typeof p.cards !== 'object' || typeof p.days !== 'object' || !Array.isArray(p.gates)) return null;
  const o = fresh(), int = x => Number.isInteger(x) && x >= 0;
  for (const [id, c] of Object.entries(p.cards || {})) if (deck.byId[id] && Array.isArray(c) && c.length === 4 && c.every(int) && c[0] < STEPS.length) o.cards[id] = c.slice();
  for (const [d, x] of Object.entries(p.days || {})) if (/^\d{4,6}$/.test(d) && int(x)) o.days[d] = x;
  o.gates = deck.regions.map(r => r.id).filter(x => p.gates.includes(x));
  if ([50, 100, 200].includes(p.goal)) o.goal = p.goal; o.sound = p.sound !== false; o.typing = p.typing !== false; if (['f1', 'hero'].includes(p.walker)) o.walker = p.walker;
  for (const [k, x] of Object.entries(p.dele || {})) if (/^\d{1,3}$/.test(k) && (x === 0 || x === 1)) o.dele[k] = x;
  for (const r of deck.regions) { const m = p.exams?.[r.id]; if (m && typeof m === 'object') for (const k of ['read', 'listen', 'write', 'speak']) if (int(m[k]) && m[k] <= 25) (o.exams[r.id] ||= {})[k] = m[k] }
  for (const [k, x] of Object.entries(p.life || {})) if (/^[a-z]{3,10}$/.test(k) && [1, 2, 3].includes(x)) o.life[k] = x; // the stars of Vida real
  for (const [k, x] of Object.entries(p.stars || {})) if (deck.stops[k] && [1, 2, 3].includes(x)) o.stars[k] = x; for (const [k, x] of Object.entries(p.games || {})) if (/^[a-z]{3,9}\d?$/.test(k) && [0, 1, 2, 3].includes(x)) o.games[k] = x; o.kit = readKit(p.kit); o.racha = read(p.racha); // 0 in games: the tutorial is done
  if (/^[a-z]{2}$/.test(p.lang || '')) o.lang = p.lang;
  return o;
}
