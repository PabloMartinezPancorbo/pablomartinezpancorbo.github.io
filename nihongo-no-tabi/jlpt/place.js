/* Placement: which lessons an exam question tests, which stops are still untested, and where that puts you on the road.
   No page code here, so it can be tested on its own. */
(function (root) {
'use strict';
const J = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.Tokaido, HAN = /[\u3400-\u9fff々]/, plain = t => String(t || '').replace(/<[^>]+>/g, '').replace(/[\s　]/g, '');
const RANK = { kana: 0, n5: 1, n4: 2, n3a: 3, n3: 3, n2a: 4, n2: 4, n1a: 5, n1: 5 }, LV = { n5: 1, n4: 2, n3: 3, n2: 4, n1: 5 };

// ---------- from a question to the cards it tests
const memo = new WeakMap(); function index(deck) {
  let x = memo.get(deck); if (x) return x; x = { words: new Map(), kanji: new Map(), sound: new Map(), stems: [], grammar: [] };
  for (const c of deck.cards) {
    if (c.type === 'word') { const w = c.jp.replace(/～/g, ''); x.words.set(w, [...(x.words.get(w) || []), c]); for (const r of c.readings) { const k = J.hira(r.replace(/～/g, '')); x.sound.set(k, [...(x.sound.get(k) || []), c]) } if (J.ENDS[w.slice(-1)] && w.length > 1) x.stems.push([w.slice(0, -1), J.ENDS[w.slice(-1)], c], ...c.readings.filter(r => r !== w && r.length > 1).map(r => [r.slice(0, -1), J.ENDS[r.slice(-1)] || '', c])) }
    if (c.type === 'kanji') x.kanji.set(c.jp, c);
    if (c.type === 'grammar') x.grammar.push([shapes(c.jp), c]);
  }
  x.stems.sort((a, b) => b[0].length - a[0].length); memo.set(deck, x); return x;
}
// a pattern like 「～ても（いい）／～でも」 as lists of the pieces that must appear in order
const shapes = jp => jp.split(/[／/・]/).flatMap(p => { const m = p.match(/^(.*)（(.+?)）(.*)$/); return m ? [m[1] + m[3], m[1] + m[2] + m[3]] : [p] }).map(p => p.replace(/[（）()]/g, '').split(/[～〜…\sAB]+/).map(x => x.replace(/^(V|N|い形|な形)/, '')).filter(Boolean)).filter(l => l.length);
// the word cards inside a short piece of Japanese, written or in kana, in any form of the verb
function wordsIn(text, deck, max = 5) {
  const x = index(deck), t = plain(text), at = c => RANK[c.region] <= max, best = l => l?.filter(at).sort((a, b) => RANK[b.region] - RANK[a.region]); if (!t) return [];
  if ([...t].length === 1 && x.kanji.has(t) && at(x.kanji.get(t))) return [x.kanji.get(t)]; const exact = best(x.words.get(t)) || best(x.sound.get(J.hira(t))); if (exact?.length) return [exact[0]]; const suru = t.match(/^(.+?)(し(て|た|ます|ない|よう)?.*|する.*|さ(れ|せ).*)$/); if (suru) { const w = best(x.words.get(suru[1])) || best(x.words.get(suru[1] + 'する')); if (w?.length) return [w[0]] }
  const hit = x.stems.find(([s, e, c]) => at(c) && s.length && t.startsWith(s) && t.length > s.length && e.includes(t[s.length]) && (HAN.test(s) || s.length > 1) && t.length - s.length < 9); if (hit) return [hit[2]];
  const na = t.replace(/(な|に|の|だ|です|で)$/, ''); if (na !== t) { const w = best(x.words.get(na)) || best(x.sound.get(J.hira(na))); if (w?.length) return [w[0]] }
  const out = []; for (let i = 0; i < t.length;) { let ok = 0; for (let n = Math.min(8, t.length - i); n > 1; n--) { const w = best(x.words.get(t.slice(i, i + n))); if (w?.length && HAN.test(t.slice(i, i + n))) { out.push(w[0]); i += n; ok = 1; break } } if (!ok) { const h = HAN.test(t[i]) && x.stems.find(([s, e, c]) => at(c) && t.startsWith(s, i) && HAN.test(s) && e.includes(t[i + s.length] || '\0')); if (h) { out.push(h[2]); i += h[0].length + 1 } else i++ } } if (out.length) return out;
  const ks = [...new Set(t)].map(k => x.kanji.get(k)).filter(c => c && at(c)); return ks.sort((a, b) => RANK[b.region] - RANK[a.region]).slice(0, 1);
}
// the grammar card a sentence shows. `piece` is what was asked for: the pattern has to run through it
function patternIn(sentence, piece, deck, max = 5) {
  const x = index(deck), s = plain(sentence), p = plain(piece), from = s.indexOf(p); let top = null, score = 0;
  for (const [forms, c] of x.grammar) { if (RANK[c.region] > max) continue; for (const f of forms) { let i = 0, ok = true, first = -1, touch = 0; for (const part of f) { let k = s.indexOf(part, i); if (touch === 0 && from >= 0 && f.length === 1) { const near = s.indexOf(part, Math.max(0, from - part.length + 1)); if (near >= 0 && near < from + p.length) k = near } if (k < 0) { ok = false; break } if (first < 0) first = k; if (from >= 0) touch += Math.max(0, Math.min(k + part.length, from + p.length) - Math.max(k, from)); i = k + part.length } if (!ok || from >= 0 && !touch) continue; const len = f.join('').length; if (len < 2 && p !== f.join('')) continue; const n = len + touch * 1.5 - Math.abs(p.length - touch) * .2 + (RANK[c.region] === max ? .6 : 0); if (n > score) { score = n; top = c } } }
  return top;
}
const find = (k, jp, deck) => k === 'g' ? deck.cards.find(c => c.type === 'grammar' && c.jp === jp)?.id : deck.byId[k + ':' + jp]?.id;
const under = q => (q.q.match(/<u>(.+?)<\/u>/) || [])[1];
// every card a question tests. Reading and listening test the whole level, not one card
function tags(item, lv, deck, fixes = {}) {
  const { q, ty, id } = item, right = plain(q.o[q.a]), max = LV[lv], fix = fixes[id]; if (fix !== undefined) return fix.map(([k, jp]) => find(k, jp, deck)).filter(Boolean); let out = [];
  if (ty === 'kanjiReading' || ty === 'orthography') { const u = under(q), w = ty === 'orthography' ? right : u; out = wordsIn(w || q.q, deck, max) }
  else if (ty === 'contextual' || ty === 'wordForm') { out = wordsIn(right, deck, max); if (ty === 'wordForm' && !out.length) out = wordsIn(q.q.replace(/（.*?）/, right), deck, max).slice(-1) }
  else if (ty === 'usage') out = wordsIn(q.q, deck, max); else if (ty === 'paraphrase') out = wordsIn(under(q) || q.q, deck, max);
  else if (ty === 'sent1' || ty === 'text') { const line = ty === 'text' ? (q.p || '').replace(q.q.match(/（.+?）/)?.[0] || '（　）', right) : q.q.replace(/（.*?）|＿+/, right), near = ty === 'text' ? around(line, right, q) : line, g = patternIn(near, right, deck, max); if (g) out = [g] }
  else if (ty === 'sent2') { const full = (q.e.match(/[\u3040-\u9fff「」、。　\s０-９ァ-ヶー]{6,}/g) || []).sort((a, b) => b.length - a.length)[0] || '', bits = q.o.map(plain), long = [...bits].sort((a, b) => b.length - a.length), g = full && [bits.map(b => patternIn(full, b, deck, max)), patternIn(full, long[0], deck, max)].flat().filter(Boolean).sort((a, b) => RANK[b.region] - RANK[a.region] || b.jp.length - a.jp.length)[0]; if (g) out = [g] }
  return [...new Set(out)].map(c => c.id);
}
const around = (line, right, q) => { const at = plain((q.p || '').split(q.q.match(/（.+?）/)?.[0] || '\0')[0]).length, t = plain(line); return t.slice(Math.max(0, at - 14), at + right.length + 14) };

// ---------- from the exam to a check of the road
// The paper comes first. Every stop it says nothing about gets a question of its own; older stops are asked in small groups, and a wrong answer opens the group up
const own = (r, lv) => RANK[r.id] === LV[lv], within = (deck, lv) => deck.regions.filter(r => RANK[r.id] <= LV[lv]);
function begin(lv, items, exam, deck, fixes) {
  const res = {}, miss = {}; for (const it of items) for (const id of tags(it, lv, deck, fixes)) { const s = deck.byId[id].station; if (s == null) continue; if (it.ok) res[s] ??= 1; else { res[s] = 0; (miss[s] ||= []).includes(id) || miss[s].push(id) } }
  const todo = []; for (const r of within(deck, lv)) { const back = LV[lv] - RANK[r.id], size = r.id === 'kana' ? 4 : back < 2 ? 1 : back + 1; let g = []; for (let s = r.from; s <= r.to; s++) { if (res[s] !== undefined) continue; g.push(s); if (g.length === size) { todo.push(g); g = [] } } if (g.length) todo.push(g) }
  return trim({ lv, exam: { total: exam.total | 0, pass: !!exam.pass, strong: !!exam.strong }, res, miss, todo, asked: 0, right: 0 }, deck);
}
// once a level is clearly not known yet, there is no point in asking about the ones after it
function trim(st, deck) { for (const r of within(deck, st.lv)) { let bad = 0; for (let s = r.from; s <= r.to; s++) bad += st.res[s] === 0; if (bad > (r.to - r.from + 1) * .4) { st.todo = st.todo.filter(g => g[0] <= r.to); return st } } return st }
const target = st => st.todo[0]?.[st.todo[0].length >> 1];
function pick(st, deck, rnd = Math.random) { const s = target(st); if (s == null) return null; const all = deck.stations[s].cards.map(id => deck.byId[id]).filter(c => !(st.miss[s] || []).includes(c.id)), kind = ['word', 'grammar', 'kanji', 'word'][st.asked % 4], l = all.filter(c => c.type === kind), from = l.length ? l : all; return from[Math.floor(rnd() * from.length)] }
function reply(st, id, ok, deck) { const s = target(st), g = st.todo.shift(); st.asked++; if (ok) { st.right++; for (const x of g) st.res[x] = 1 } else { st.res[s] = 0; (st.miss[s] ||= []).push(id); st.todo.unshift(...g.filter(x => x !== s).map(x => [x])); trim(st, deck) } return st }

// ---------- the result: where you stand, which stops are clear, and which must be mended first
function shares(st, deck) { return within(deck, st.lv).map(r => { let n = 0, ok = 0; for (let s = r.from; s <= r.to; s++) if (st.res[s] !== undefined) { n++; ok += st.res[s] } return { r, n, ok, share: n ? ok / n : 0 } }) }
function settle(p, deck, st, day) {
  // the doors of the N levels open only with an exam: this paper opens its own level at a tenth above the pass mark, and the levels below it with a pass
  const list = shares(st, deck), passed = []; for (const x of list) { const good = x.share >= .6 && (x.r.id === 'kana' || (own(x.r, st.lv) ? st.exam.strong : st.exam.pass)); if (!good) break; passed.push(x.r.id) }
  const load = {}; for (const c of Object.values(p.cards)) load[c[1]] = (load[c[1]] || 0) + 1; let when = day + 1; const credit = id => { if (p.cards[id]) return 0; while ((load[when] || 0) >= 15) when++; load[when] = (load[when] || 0) + 1; p.cards[id] = [3, when, 0, 0]; return 1 };
  const weak = { ...(p.place?.weak || {}) }; let cleared = 0, cards = 0; for (const { r } of list) for (let s = r.from; s <= r.to; s++) { const l = deck.stations[s].cards; if (st.res[s] === 1) { cleared++; delete weak[s]; for (const id of l) cards += credit(id) } else if (st.res[s] === 0 && (passed.includes(r.id) || p.gates.includes(r.id))) { const bad = (st.miss[s] || []).filter(id => l.includes(id)); weak[s] = [...new Set([...(weak[s] || []), ...(bad.length ? bad : l.slice(0, 2))])]; for (const id of l) if (!weak[s].includes(id)) cards += credit(id) } for (const id of st.miss[s] || []) if (p.cards[id]) p.cards[id] = [1, day, p.cards[id][2], p.cards[id][3] + 1] }
  for (const id of passed) if (!p.gates.includes(id)) p.gates.push(id); p.gates = deck.regions.map(r => r.id).filter(id => p.gates.includes(id)); p.place = { lv: st.lv, d: day, weak }; p.placing = null; return { passed, cleared, cards, weak: Object.keys(weak).length, list };
}
const weakStops = p => Object.keys(p.place?.weak || {}).map(Number).sort((a, b) => a - b), mend = (p, s) => { if (p.place) delete p.place.weak[s] };
// what is kept in a backup
function read(x, deck) { const ok = x && LV[x.lv] && Number.isInteger(x.d) && x.weak && typeof x.weak === 'object'; if (!ok) return null; const weak = {}; for (const [s, l] of Object.entries(x.weak)) if (deck.stations[s]?.cards.length && Array.isArray(l)) { const k = l.filter(id => deck.byId[id]?.station === +s); if (k.length) weak[s] = k } return { lv: x.lv, d: x.d, weak } }
function readRun(x, deck) { if (!x || !LV[x.lv] || !Array.isArray(x.todo) || !x.res || !x.miss) return null; const stop = s => Number.isInteger(+s) && deck.stations[s]?.cards.length, todo = x.todo.filter(Array.isArray).map(g => g.filter(stop)).filter(g => g.length), res = {}, miss = {}; for (const [s, v] of Object.entries(x.res)) if (stop(s) && (v === 0 || v === 1)) res[s] = v; for (const [s, l] of Object.entries(x.miss)) if (stop(s) && Array.isArray(l)) miss[s] = l.filter(id => deck.byId[id]); return { lv: x.lv, exam: { total: x.exam?.total | 0, pass: !!x.exam?.pass, strong: !!x.exam?.strong }, res, miss, todo, asked: x.asked | 0, right: x.right | 0 } }

const api = { RANK, LV, wordsIn, patternIn, tags, shapes, find, begin, target, pick, reply, shares, settle, weakStops, mend, read, readRun };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Placement = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
