// The complete tutorial: seven short chapters. Some point at the real screens and wait for you to try; some are practice, where nothing counts.
// The chapters done are remembered on this device only. No points are given, so that the practice never gets into the study record.
import { t } from './i18n.js';
import { e } from './life.js?v=20';
import { tour, STEPS } from './tour.js?v=20';
import * as J from './engine.js?v=20';
import { TITLES, POWERS, SHOPS, starsOf, titleOf } from './premios.js?v=20';
const KEY = 'espanol-guia';

// a scene to practise every way of answering. The player of sim.js runs it like any other, but keeps no stars
export const PRACTICA = { id: 'practica', practice: true, vista: 'bar', room: 'bar', n: 15, level: 'A1', stop: 9, es: 'Escena de práctica', en: e`Try every way of answering, with Paco’s help. Nothing counts here.`, pic: '🎓',
  cast: { paco: { k: 'm3', n: 'Paco', at: [-.6, 0, -3.3], yaw: 0, voice: .8 } }, extra: [['f1', [-4.08, -.12, .9], 1.57, 'sit'], ['biz', [2.72, -.12, .1], 1.57, 'sit']],
  cams: { start: [[1.2, 1.65, 3.7], [-.6, 1.25, -3]], bar: [[-.5, 1.62, -1.15], [-.6, 1.42, -3.3]], tapas: [[-1.75, 1.75, -1.35], [-1.75, 1.15, -2.6]] },
  things: [['la barra', e`the bar`, [-3, 1.15, -2.3]], ['el grifo', e`the beer tap`, [.5, 1.6, -2.4]], ['el barril', e`the barrel`, [-.95, 1.75, -3.7]], ['las tapas', e`the tapas`, [-1.75, 1.4, -2.4]]],
  async play(g) {
    await g.brief(e`This is a practice. Get things wrong on purpose if you like: you lose nothing. Every real scene starts with a mission like this one.`);
    await g.tip(e`People speak first. Tap the speaker to hear it again, or the turtle to hear it slowly. Then tap Continue.`); await g.cam('bar'); await g.line('paco', '¡Buenas! ¿Qué tal estás?', e`Hello! How are you?`);
    await g.tip(e`Now you answer. The dark strip on the picture says what you want to say; choose the reply that says it. If your phone can listen, you can also say it out loud.`);
    await g.ask({ who: 'paco', es: '¿Qué te pongo?', en: e`What can I get you?`, goal: e`Ask politely for a coffee with milk.`, ok: ['Un café con leche, por favor.', e`A coffee with milk, please.`], no: ['Soy un café con leche.', 'Un café con zapatos, por favor.'] });
    await g.tip(e`Sometimes the question is about what you hear. Listen as often as you need before you choose.`);
    await g.hear({ who: 'paco', es: 'El café son dos euros.', en: e`The coffee is two euros.`, q: e`How much is it?`, opts: ['Dos euros', 'Doce euros', 'Diez euros'], right: 0 });
    await g.tip(e`Here you build the sentence: tap the words in order. Some don’t belong. Tap a word again to take it back, or ask for a word if you’re stuck.`);
    await g.build({ goal: e`Ask: “Can I pay in cash?”`, say: '¿Puedo pagar en efectivo?', more: ['puerta', 'pegar'] });
    await g.tip(e`Pay with notes and coins, as in a real bar. Tap the ones you want, then hand them over.`); await g.pay({ who: 'paco', total: 2, cash: true });
    await g.tip(e`Drag the picture to look around. When the magnifying glass appears at the top, it names the things you see. Now find something yourself.`); await g.cam('start');
    await g.tap(e`Where’s the beer tap?`, [['el grifo', [.5, 1.6, -2.4], 1], ['la barra', [-3, 1.15, -2.3]], ['el barril', [-.95, 1.75, -3.7]]]);
    await g.tip(e`Last one: some scenes ask you to throw rubbish into the right container.`); await g.cam('bar'); await g.tira(1, 'paco', ['amarillo']);
    await g.line('paco', '¡Perfecto! Ya estás listo para Madrid.', e`Perfect! You’re ready for Madrid.`);
  } };

const TAB = k => `.nav [data-tab=${k}]`;
// steps: { sel, title, text, tab?, demo?, act? } point at something; a string names a practice sheet below; 'escena' is the scene above
export const CAPS = [
  { id: 'camino', pic: '🛣️', es: 'El camino', en: e`The road, the arrows, your daily goal`, steps: [
    ...STEPS.slice(0, 1).map(s => ({ ...s, act: 'drag' })), { ...STEPS[1], act: 'click' }, { ...STEPS[2], act: 'click' }, STEPS[3], STEPS[4],
    { sel: '#tabla', title: e`Skate or walk`, text: e`Tap the board to skate along the road, and Ollie to jump. Tap it again to walk.`, act: 'click' },
    { sel: '#local', title: e`A card for every stop`, text: e`A true story about the place, and often a scene to play. At nine stops you can also take the rubbish out.` },
    { sel: '#levels', title: e`Five levels`, text: e`From A1 to C1, eight stops each. An exam opens the gate to the next level.` },
    { sel: '#book .stamps', title: e`Your stamps`, text: e`Learn every card at a stop and it gets a stamp. Tap a stop to see its cards again.` }] },
  { id: 'aprender', pic: '🃏', es: 'Aprender', en: e`Cards, questions and reviews: try one of each`, steps: ['carta', 'elige', 'escribe', 'repaso', 'estrellas'] },
  { id: 'vida', pic: '🗣️', es: 'Vida real', en: e`Practise a conversation with nothing to lose`, steps: [
    { sel: TAB('vida'), title: e`Real life`, text: e`Here you do the talking: a bar, the metro, the doctor, a flat to rent… Tap the tab to open it.`, act: 'click' },
    { sel: '#vida .scene', tab: 'vida', title: e`Choose a scene`, text: e`Each one shows its level and your best result in stars. They’re all open, so start wherever you like.` }, 'ayuda', 'escena'] },
  { id: 'juegos', pic: '🎲', es: 'Juegos', en: e`Cards, parchís, street games and the skatepark`, steps: [
    { sel: '[data-game=petanca]', tab: 'vida', title: e`The games`, text: e`They’re at the bottom of Real life. Every game teaches you its rules first, then you play against someone who talks to you in Spanish.` },
    { sel: '[data-game=gigante]', tab: 'vida', title: e`One is locked`, text: e`Finish a game of parchís on the board and you become a piece on a giant one.` },
    { sel: '[data-game=skate]', tab: 'vida', title: e`Against the clock`, text: e`In some games, like skating, you have to understand what they shout and answer in time.` }, 'premio'] },
  { id: 'personaje', pic: '🎩', es: 'Tu personaje', en: e`Stars, euros, clothes and duels`, steps: ['titulos', 'monedas', 'duelos'] },
  { id: 'examenes', pic: '📝', es: 'Exámenes', en: e`How to pass a level, or skip one`, steps: [
    { sel: TAB('dele'), title: e`The exams`, text: e`Tap the tab to see them.`, act: 'click' },
    { sel: '#dele .skill', tab: 'dele', title: e`A full exam per level`, text: e`Four papers: reading, listening, writing and speaking. Do them in any order and on different days; your place is saved.` }, 'puerta',
    { sel: '#dele .card:nth-child(2) .skill', tab: 'dele', title: e`Short practice`, text: e`These are 80 short A1 exercises, one skill at a time, for when you have five minutes.` }] },
  { id: 'ajustes', pic: '⚙️', es: 'Buscar y ajustar', en: e`Every word, your language, sound and backup`, steps: [
    { sel: TAB('study'), title: e`Every word`, text: e`Tap to open the list of words and grammar.`, act: 'click' },
    { sel: '#study .search', tab: 'study', title: e`Search`, text: e`Type in Spanish or in your language to find any word in the course, with its example.` },
    { sel: TAB('more'), title: e`Your settings`, text: e`Tap to open them.`, act: 'click' },
    { sel: '#more select', tab: 'more', title: e`Your language`, text: e`Translations and instructions come in nine languages. Changing it doesn’t touch your progress.` },
    { sel: '#more .pick:nth-of-type(2)', tab: 'more', title: e`Your daily goal`, text: e`How many points fill the ring each day. Below it you can turn off sound, or typing answers.` },
    { sel: '#more textarea', tab: 'more', title: e`Keep your progress safe`, text: e`Your progress lives only in this browser. Copy this text now and then. To carry on somewhere else, paste it there and tap Restore.` }] },
];

export function guide(kit) { // kit: journey.js hands over its own sheet, cards and questions, so that practice looks like the real thing
  const { el, btn, es, show, close, ask, face, deck, say, open, L, scene, chime } = kit; let stop = null, inside = false;
  const T = s => { const x = L(s); return x === s ? t(s) : x }, done = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]').filter(k => CAPS.some(c => c.id === k)) } catch { return [] } };
  const mark = id => { try { localStorage.setItem(KEY, JSON.stringify([...new Set([...done(), id])])) } catch { } };
  const sheet = (title, make) => new Promise((r, no) => { const st = show(title); stop = () => no('quit'); inside = true; make(st, r) }), leave = () => { if (inside) { stop = null; inside = false; close() } };
  const coach = (st, text) => { const c = el('div', 'coach'); c.append(el('i', '', '🎓'), el('p', '', L(text))); st.prepend(c) };
  const panel = (title, body, ...more) => sheet(L(title), (st, r) => { const p = el('div', 'panel'); p.append(el('h2', '', L(title))); for (const b of body) p.append(typeof b === 'string' ? el('p', '', L(b)) : b); st.append(p); for (const [text, go] of more) st.append(btn('go quiet', L(text), go)); const b = btn('go', t('Next'), r); st.append(b); b.focus({ preventScroll: true }) });
  const rows = (list, spanish) => { const w = el('div', 'filas'); for (const [a, b, c] of list) { const d = el('div'); d.append(el('i', '', a), (spanish ? es : el)('b', '', b), el('span', '', c)); w.append(d) } return w };
  const test = (q, text) => new Promise((r, no) => { stop = () => no('quit'); inside = true; ask(q, .5, '🎓', () => { }, r); const st = document.querySelector('.sheet .stage'); coach(st, text) });
  const card = id => deck.byId[id], HOJAS = {
    carta: () => sheet(t('New cards'), (st, r) => { const c = card('w:hola'); st.append(face(c), btn('go', t('Next'), r)); coach(st, e`This is a card: a word, its meaning and an example. Tap the speaker or the example to hear them. A lesson brings up to six.`); say(c.es) }),
    elige: () => test(J.question(card('w:gracias'), 1, deck, { kind: 'mean' }), e`Then come the questions. Choose what it means. If you miss, the card comes back a little later.`),
    escribe: () => test(J.question(card('w:mañana'), 4, deck, { kind: 'type' }), e`Words you know well you’ll have to type. A missing accent is forgiven, but ñ matters: use the buttons under the box.`),
    repaso: () => { const w = el('div', 'saltos'); for (const n of J.STEPS.slice(1)) { const d = el('div'); d.append(el('i'), el('b', '', String(n))); d.style.setProperty('--h', 14 + Math.log2(n) * 11 + 'px'); w.append(d) } return panel(e`Reviews, just in time`, [e`Each time you get a card right, it waits longer before it returns. This is the wait in days:`, w, e`Get it wrong and it comes back sooner. So a few minutes every day work better than a long session once a week.`]) },
    estrellas: () => panel(e`One, two or three stars`, [rows([['★★★', L(e`no mistakes`), ''], ['★★☆', L(e`a few mistakes`), ''], ['★☆☆', L(e`you finished it`), '']]), e`Lessons, scenes and games all give stars. You can always repeat one to improve; only your best result counts.`]),
    ayuda: () => { const demo = el('div', 'says demo'), q = es('p', '', '¿Qué te pongo?'), tr = el('p', 'tr', L(e`What can I get you?`)), w = el('div', 'modes'), names = [[e`With help`, 1, 1], [e`Spanish only`, 1, 0], [e`By ear`, 0, 0]]; demo.append(el('div', 'by', 'Paco'), q, tr); names.forEach(([a, x, y], i) => { const b = btn('', L(a), () => { q.textContent = x ? '¿Qué te pongo?' : '🔊 …'; tr.hidden = !y; for (const z of w.children) z.setAttribute('aria-pressed', z === b); say('¿Qué te pongo?') }); b.setAttribute('aria-pressed', !i); w.append(b) }); return panel(e`How much help do you want?`, [e`You choose before each scene. Tap the three to see the difference:`, w, demo, e`Start with help and take it away as you improve.`]) },
    premio: () => panel(e`Win or lose, you learn`, [e`Winning gives up to three stars. Losing still gives you some points. The fruit machine is the exception: it never pays, and that’s the lesson.`]),
    titulos: () => { const n = starsOf(kit.P()), k = titleOf(n); return panel(e`Your title`, [e`All your stars add up, and with them your title changes. These are the first ones:`, rows(TITLES.slice(0, 6).map(([s, a, b], i) => [i === k ? '👉' : '', a, `${L(b)} · ★ ${s}`]), true)]) },
    monedas: () => panel(e`Euros and shops`, [e`You earn euros as you study:`, rows([['⚡', '10', L(e`points: 1 €`)], ['★', '1', L(e`star: 3 €`)], ['📮', '1', L(e`stamp: 8 €`)], ['🎓', '1', L(e`level passed: 60 €`)], ['🪭', '1', L(e`day in a row: from 1 €, and more every week`)]]), e`Spend them on clothes, hats, glasses and swords. To buy something you have to ask for it in Spanish. Your walker wears it on the road and in the shops.`, rows(SHOPS.map(s => [s.pic, s.es, s.tier ? L({ k: e`Opens after {level}`, v: { level: 'B1' } }) : '']), true)]),
    duelos: () => panel(e`Duels with giants`, [e`In La Mancha, every right answer is a blow. You have three hearts. The stronger you are, the harder you hit: weapons help, and each exam you pass wakes a new power.`, rows(POWERS.slice(1).map(([a, b], i) => ['⚡', a, `${L(b)} · ${['A1', 'A2', 'B1', 'B2', 'C1'][i]}`]), true), e`You’ll find your character, the shops and the duels on a card under the road, once you’ve started.`]),
    puerta: () => panel(e`Two ways through the gate`, [rows([['📝', t('Full exams'), L(e`You need 30 out of 50 in reading and writing, and 30 out of 50 in listening and speaking.`)], ['⚡', L(e`The 20-question check`), L(e`Quicker: three mistakes are allowed.`)]]), e`Do you already know some Spanish? Use the check to skip a level. The words you skipped come back little by little, so you don’t miss any.`]),
  };
  const reset = () => { kit.home(); const b = document.querySelector('#tabla[aria-pressed=true]'); b?.click() };
  async function run(cap) {
    try {
      for (let i = 0; i < cap.steps.length;) {
        const s = cap.steps[i];
        if (s === 'escena') { leave(); if (!await scene(PRACTICA)) throw 'quit'; i++; continue } if (typeof s === 'string') { await HOJAS[s](); i++; continue }
        leave(); let n = i; while (n < cap.steps.length && typeof cap.steps[n] === 'object') n++; if (cap.id === 'camino' && !i) open('camino'); if (!await tour({ el, btn, world: kit.world(), open, T, chime, steps: cap.steps.slice(i, n), end: t('Next') })) throw 'quit'; i = n;
      }
      leave(); if (cap.id === 'camino') reset(); mark(cap.id); await finish(cap);
    } catch (x) { stop = null; inside = false; if (cap.id === 'camino') reset(); if (x !== 'quit') console.error(x); kit.changed() }
  }
  const finish = async cap => { const d = done(), next = CAPS[CAPS.indexOf(cap) + 1] || CAPS.find(c => !d.includes(c.id)), all = d.length === CAPS.length; chime([784, 988, 1175]); let go = null; await sheet('Tutorial', (st, r) => { const p = el('div', 'end'); p.append(el('div', 'pic', all ? '🎉' : cap.pic), es('h2', '', all ? '¡Ya lo sabes todo!' : '¡Muy bien!'), el('p', '', all ? L(e`You’ve finished the tutorial. The rest is walking.`) : L({ k: e`Chapters done: {n} of {m}`, v: { n: d.length, m: CAPS.length } }))); st.append(p); if (next && !all) { const b = btn('go', `${L(e`Next chapter`)}: `, () => { go = next; r() }); b.append(es('span', '', next.es)); st.append(b) } else st.append(btn('go', t('Let’s walk!'), r)); st.append(btn('go quiet', L(e`All the chapters`), () => { go = 'menu'; r() })) }); if (go === 'menu') return menu(); leave(); if (go) return run(go); open('camino'); kit.changed() };
  function menu() { const st = show('Tutorial'), d = done(), p = el('div', 'panel'), next = CAPS.find(c => !d.includes(c.id)); stop = null; inside = true; p.append(el('h2', '', L(e`How everything works`)), el('p', '', L(e`Seven short chapters. You try things as you go, and nothing here changes your progress.`))); if (next) { const b = btn('go', `${d.length ? L(e`Continue`) : L(e`Start`)}: `, () => run(next)); b.append(es('span', '', next.es)); p.append(b) } CAPS.forEach((c, i) => { const b = btn('skill cap', '', () => run(c)); b.dataset.cap = c.id; b.append(el('i', '', c.pic), es('b', '', `${i + 1}. ${c.es}`), el('small', '', L(c.en))); if (d.includes(c.id)) { b.classList.add('hecho'); b.append(el('em', '', '✓')) } p.append(b) }); st.append(p) }
  return { menu, done, total: CAPS.length, cut() { const s = stop; stop = null; inside = false; s?.() } };
}
