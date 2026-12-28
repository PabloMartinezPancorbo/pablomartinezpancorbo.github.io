// The exam hall: one full exam per level in four timed papers, which can be sat in any order and picked up again.
import { EXAMS, PAPERS, PAIRS, NEED, points, result } from './exams.js';
import { t } from './i18n.js';
import { shuffle } from './engine.js?v=15';

const STORE = 'espanol-camino-exam';
export function hall(kit) {
  const { el, btn, es, show, close, bar, sheet } = kit; let memory = {};
  const drafts = () => { try { return JSON.parse(localStorage.getItem(STORE)) || {} } catch { return memory } }, keep = d => { memory = d; try { localStorage.setItem(STORE, JSON.stringify(d)) } catch { } };
  const draft = (id, k, v) => { const d = drafts(), key = id + '.' + k; if (v === undefined) return d[key]; if (v) d[key] = v; else delete d[key]; keep(d) };
  const name = k => t(PAPERS.find(p => p[0] === k)[1]), count = (e, k) => e[k].length;
  const lang = (e, k) => PAPERS.find(p => p[0] === k)[2];
  let tick = 0; const halt = () => { clearInterval(tick); tick = 0 };

  function card(id) { // the level's line on the Exams tab
    const r = result(kit.P().exams[id]), b = btn('skill', '', () => cover(id)); const seal = el('i', 'lv' + (r.pass ? ' ok' : ''), id.toUpperCase()); b.append(seal, el('b', '', t('{level} full exam', { level: id.toUpperCase() })), el('small', '', r.pass ? t('Passed: {n} of 100', { n: r.total }) : r.complete ? t('{n} of 100, not passed yet', { n: r.total }) : t('Papers done: {n} of 4', { n: Object.keys(kit.P().exams[id] || {}).length }))); return b;
  }
  function cover(id) {
    halt(); kit.hush(); const e = EXAMS[id], marks = kit.P().exams[id] || {}, r = result(marks), st = show(t('{level} full exam', { level: id.toUpperCase() })), p = el('div', 'panel'); st.append(p);
    p.append(el('h2', '', t('{level} full exam', { level: id.toUpperCase() })), el('p', '', t('Four papers, 25 points each. Sit them in any order; your place is saved.')));
    for (const [k, , , pic] of PAPERS) { const going = draft(id, k), b = btn('skill', '', () => sit(id, k)); b.append(el('i', '', pic), el('b', '', name(k)), el('small', '', (e[k][0].checks ? t('Tasks: {n}', { n: count(e, k) }) : t('Questions: {n}', { n: count(e, k) })) + ' · ' + t('{n} min', { n: e.min[k] }) + (going ? ' · ' + t('In progress') : marks[k] != null ? ` · ${marks[k]}/25` : ''))); p.append(b) }
    const two = el('div', 'pairs'); PAIRS.forEach((ks, i) => { const done = ks.every(k => marks[k] != null); two.append(el('div', done ? (r.pairs[i] >= NEED ? 'ok' : 'low') : '', `${ks.map(name).join(' + ')}: ${r.pairs[i]}/50`)) }); p.append(two, el('p', 'note', t('To pass, you need 30 of 50 in each pair, as in the DELE. You mark your own writing and speaking, so the result is an estimate.')));
    if (r.pass) p.append(el('div', 'tell', t('Passed: {n} of 100', { n: r.total })));
  }
  function clock(st, id, k, state, out) {
    let due = Date.now() + state.left * 1e3; const c = el('b', 'clock'); c.setAttribute('role', 'timer'); sheet.querySelector('.bar span').after(c);
    const beat = () => { if (!c.isConnected) return halt(); state.left = Math.max(0, (due - Date.now()) / 1e3); const s = Math.floor(state.left); c.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; c.classList.toggle('low', s < 300); if (s % 5 === 0) draft(id, k, state); if (s <= 0) { halt(); out() } };
    halt(); beat(); tick = setInterval(beat, 1000);
  }
  const text = s => { const b = el('div', 'context'); b.lang = 'es'; b.dir = 'ltr'; for (const l of s.split('\n')) b.append(el('p', '', l.replace(/^[AB]: /, '— '))); return b };

  function sit(id, k) {
    const e = EXAMS[id], qs = e[k], state = draft(id, k) || { at: 0, ans: {}, heard: {}, left: e.min[k] * 60, mix: e[k][0].options ? qs.map(() => shuffle([0, 1, 2])) : null };
    qs[0].checks ? task(id, k, state) : ask(id, k, state);
  }
  function ask(id, k, S) {
    const e = EXAMS[id], qs = e[k], q = qs[S.at], st = show(name(k)); kit.hush(); bar(Object.keys(S.ans).length / qs.length, `${S.at + 1}/${qs.length}`); clock(st, id, k, S, () => finish(id, k, S));
    const f = el('div', 'face paper'); st.append(f);
    if (k === 'listen') {
      const left = () => 2 - (S.heard[q.group] || 0), play = btn('say big', '', async () => { if (left() <= 0) return; S.heard[q.group] = (S.heard[q.group] || 0) + 1; draft(id, k, S); play.disabled = true; note.textContent = t('Playing…'); await kit.speak(q.text); if (!play.isConnected) return; label() }), note = el('p', 'note'); play.innerHTML = kit.icon('say'); play.setAttribute('aria-label', t('Play the recording'));
      const label = () => { play.disabled = left() <= 0; note.textContent = left() > 0 ? t('Plays left: {n}', { n: left() }) : t('You have heard it twice.') };
      if (kit.voice()) { label(); f.append(play, note) } else f.append(el('p', 'note', t('No Spanish voice was found on this device, so read the script instead.')), text(q.text));
    } else { if (q.title) { const h = es('h3', '', q.title); f.append(h) } if (q.text) f.append(text(q.text)) }
    f.append(es('div', 'prompt', q.q.replace('___', '＿＿＿')));
    const o = el('div', 'opts'), bs = S.mix[S.at].map(i => { const b = btn('', q.options[i], () => { S.ans[S.at] = i; draft(id, k, S); bs.forEach(x => x.setAttribute('aria-pressed', x === b)); bar(Object.keys(S.ans).length / qs.length, `${S.at + 1}/${qs.length}`) }); b.lang = 'es'; b.setAttribute('aria-pressed', S.ans[S.at] === i); return b }); o.append(...bs); st.append(o);
    const nav = el('div', 'two'), go = d => { S.at += d; draft(id, k, S); ask(id, k, S) }, prev = btn('go quiet', t('Back'), () => go(-1)); prev.disabled = !S.at;
    nav.append(prev, S.at < qs.length - 1 ? btn('go', t('Next'), () => go(1)) : btn('go', t('Finish'), () => { const gaps = qs.length - Object.keys(S.ans).length; if (gaps && !S.sure) { S.sure = true; const w = el('div', 'tell no', t('Unanswered: {n}. Tap Finish again to hand it in.', { n: gaps })); w.setAttribute('role', 'status'); st.append(w); w.scrollIntoView({ block: 'nearest' }); return } finish(id, k, S) })); st.append(nav);
  }
  function finish(id, k, S) {
    halt(); kit.hush(); const e = EXAMS[id], qs = e[k]; if (qs[0].checks) return mark(id, k, S); const right = qs.filter((q, i) => S.ans[i] === 0).length, got = points(e, k, right); draft(id, k, null); kit.record(id, k, got, right * 3);
    const st = show(name(k)), p = el('div', 'panel'); st.append(p); p.append(el('h2', '', `${name(k)}: ${got}/25`), el('p', '', t('Right answers: {n} of {m}', { n: right, m: qs.length }))); ending(id, p);
    const wrong = qs.map((q, i) => [q, i]).filter(([, i]) => S.ans[i] !== 0); if (wrong.length) p.append(el('h3', '', t('What to look at again')));
    let group = -1; for (const [q, i] of wrong) { if (q.text && q.group !== group) { group = q.group; const d = el('details'); d.append(el('summary', '', t(k === 'listen' ? 'Show the script' : 'Show the text')), text(q.text)); p.append(d) } const b = el('div', 'miss'); b.append(es('b', '', q.q.replace('___', '＿＿＿')), es('span', 'good', '✓ ' + q.right)); if (S.ans[i]) b.append(es('span', 'bad', '✗ ' + q.options[S.ans[i]])); b.append(es('small', '', q.why)); p.append(b) }
  }
  function ending(id, p) {
    const r = result(kit.P().exams[id]); if (r.complete) p.append(el('div', 'tell' + (r.pass ? '' : ' no'), r.pass ? t('You passed {level}!', { level: id.toUpperCase() }) + ' ' + t('Total: {n} of 100', { n: r.total }) : t('Total: {n} of 100', { n: r.total }) + '. ' + t('Not a pass yet: you can sit any paper again. Your best mark counts.')));
    p.append(btn('go', t('Back to the exam'), () => cover(id)));
  }
  function task(id, k, S) {
    const e = EXAMS[id], q = e[k][S.at], st = show(name(k)); bar(S.at / e[k].length, `${S.at + 1}/${e[k].length}`); clock(st, id, k, S, () => finish(id, k, S));
    const f = el('div', 'face paper'); f.append(text(q.task)); st.append(f);
    if (k === 'write') { f.append(es('p', 'note', q.size)); const a = el('textarea', 'long'), n = el('p', 'count'); a.lang = 'es'; a.spellcheck = false; a.value = S.ans[S.at] || ''; a.setAttribute('aria-label', t('Your answer')); const words = () => n.textContent = t('Words: {n}', { n: a.value.trim() ? a.value.trim().split(/\s+/).length : 0 }); a.oninput = () => { S.ans[S.at] = a.value; words(); draft(id, k, S) }; words(); st.append(a, n) }
    else f.append(el('p', 'note', t('Take a minute to think, then answer out loud.')));
    const last = S.at === e[k].length - 1, nav = el('div', 'two'), go = d => { S.at += d; draft(id, k, S); task(id, k, S) }, prev = btn('go quiet', t('Back'), () => go(-1)); prev.disabled = !S.at; nav.append(prev, btn('go', last ? t('Finish') : t('Next'), () => last ? finish(id, k, S) : go(1))); st.append(nav);
  }
  function mark(id, k, S) { // writing and speaking: compare with a model and tick what you managed
    const e = EXAMS[id], st = show(name(k)), p = el('div', 'panel'), boxes = []; st.append(p); p.append(el('h2', '', t('Mark your work')), el('p', '', t('Compare with the model and tick only what you really did.')));
    e[k].forEach((q, i) => { p.append(es('h3', '', q.task)); if (k === 'write') p.append(text(S.ans[i]?.trim() || '—')); const d = el('details'); d.append(el('summary', '', t('Show a model answer')), text(q.model), kit.sayButton(q.model)); p.append(d); for (const c of q.checks) { const l = el('label', 'tick'), b = el('input'); b.type = 'checkbox'; b.disabled = k === 'write' && !S.ans[i]?.trim(); boxes.push(b); l.append(b, es('span', '', c)); p.append(l) } });
    draft(id, k, S); p.append(btn('go', t('Save my mark'), () => { const got = points(e, k, boxes.filter(b => b.checked).length); draft(id, k, null); kit.record(id, k, got, 40); const s2 = show(name(k)), p2 = el('div', 'panel'); s2.append(p2); p2.append(el('h2', '', `${name(k)}: ${got}/25`)); ending(id, p2) }));
  }
  return { card, cover, halt };
}
