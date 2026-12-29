// Subtitles that keep time with the voice: every word with its reading above and its meaning below, and a frame that moves from word to word as it is spoken.
// The words, readings and times come from subs.json (tools/subs.py). A phone voice tells where it is; if it doesn't, the time is worked out from the beats and corrected line by line.
let data = null; const base = new URL('./', import.meta.url), bare = t => String(t).replace(/[\s　]+/g, '');
export const load = () => data ||= fetch(new URL('subs.json?v=1', base)).then(r => { if (!r.ok) throw Error(r.status); return r.json() }).catch(e => { data = null; throw e });
export const beats = s => (String(s).match(/[ぁ-んァ-ヶー](?![ぁぃぅぇぉゃゅょァィゥェォャュョ])/g) || []).length || (/[^、。？！…「」『』\s]/.test(s) ? 1 : 0);
const PAUSE = /[、。？！…]+[」』]?$/, END = /[。？！…]+[」』]?$/;
// one line cut into words: s as written, r reading, g meaning, p a particle, from and to in the text without spaces, n beats
export function cut(lines, text) { const t = bare(text), l = lines[t]; let at = 0; if (!l) return [{ s: t, r: '', g: '', p: false, from: 0, to: t.length, n: beats(t) || t.length }]; return l.split('|').map(x => { const [s, r, g, p] = x.split('~'), o = { s, r, g, p: !!p, from: at, to: at += s.length, n: Math.max(1, beats(r || s)) }; return o }) }
// spans: [from, to] in seconds for each word, given where each phrase of the line lies in the recording
export function spans(words, ph) { const out = []; let i = 0; for (const [a, z] of ph) { let j = i; while (j < words.length - 1 && !PAUSE.test(words[j].s)) j++; const g = words.slice(i, j + 1), n = g.reduce((s, w) => s + w.n, 0); let x = a; for (const w of g) { const y = x + (z - a) * w.n / n; out.push([x, y]); x = y } i = j + 1 } while (out.length < words.length) out.push(out.at(-1) || [0, 0]); return out }
// how a particle sounds
const SOUND = { は: 'wa', へ: 'e', を: 'o', には: 'ni wa', では: 'de wa', とは: 'to wa' };
export function subtitles({ el, btn, read, romaji }) {
  let beat = .145; // seconds a beat takes with this phone's voice at normal speed: learned as it speaks
  const latin = w => { const c = w.s.replace(/[、。？！…「」『』]/g, ''); return w.p && SOUND[c] || (/[A-Za-z0-9]/.test(c) && !w.r ? c : romaji(w.r || c).replace(/[.,!?]/g, '').trim()) };
  // show: { ro, fu, wd, en }. tap(i): a word was touched
  function line(words, en, show, tap) {
    const row = el('div', 'sb-words'), box = el('div', 'sb-line'); row.lang = 'ja'; words.forEach((w, i) => { const b = btn('sb-w' + (w.p ? ' p' : ''), '', e => { e.stopPropagation(); tap?.(i) }), punct = (w.s.match(/[、。？！…」』）]+$/) || [''])[0], open = (w.s.match(/^[「『（]+/) || [''])[0], core = w.s.slice(open.length, w.s.length - punct.length); const r = el('span', 'r', show.fu && w.r ? w.r : ''), ro = el('i', '', show.ro ? latin(w) : ''), j = el('b', '', core), g = el('small', '', show.wd && w.g && !/^\(|^…$/.test(w.g) ? w.g : ''); g.lang = 'en'; ro.lang = 'ja-Latn'; b.append(r, ro, j, g); b.setAttribute('aria-label', core + (w.g ? ', ' + w.g : '')); const g9 = el('span', 'sb-g'); if (open) g9.append(el('span', 'sb-q', open)); g9.append(b); if (punct) g9.append(el('span', 'sb-q', punct)); row.append(g9) }); box.append(row); if (en) { const e = el('p', 'sb-en', en); e.hidden = !show.en; box.append(e) } const bs = [...row.querySelectorAll('.sb-w')];
    let now = -1; box.at = i => { if (i === now) return; bs[now]?.classList.remove('on'); now = i; bs[i]?.classList.add('on'); bs.forEach((b, k) => b.classList.toggle('said', k < i)) }; box.rest = () => { bs.forEach(b => b.classList.remove('on', 'said')); now = -1 }; return box
  }
  // speaks a line with the phone's voice and moves the frame along. Resolves true at the end, false if stopped
  function speak(words, { voice, rate = 1, pitch = 1, at, alive = () => true }) { return new Promise(done => { const text = words.map(w => w.s).join(''), u = new SpeechSynthesisUtterance(text); u.lang = 'ja-JP'; u.voice = voice; u.rate = .92 * rate; u.pitch = pitch; let t0 = 0, exact = false, over = false, raf = 0, last = -1; const B = beat / rate, total = words.reduce((s, w) => s + w.n * B + (END.test(w.s) ? .34 : PAUSE.test(w.s) ? .22 : 0), 0), marks = []; { let x = .06; for (const w of words) { marks.push(x); x += w.n * B + (END.test(w.s) ? .34 : PAUSE.test(w.s) ? .22 : 0) } }
    const go = i => { if (i !== last && i >= 0) { last = i; at?.(i) } }, run = () => { if (over || exact) return; if (!alive()) return; const t = (performance.now() - t0) / 1e3; let i = 0; while (i < marks.length - 1 && marks[i + 1] <= t) i++; go(i); raf = requestAnimationFrame(run) };
    const end = () => { if (over) return; over = true; cancelAnimationFrame(raf); clearTimeout(guard); if (t0 && alive()) { const real = (performance.now() - t0) / 1e3, sum = words.reduce((s, w) => s + w.n, 0), quiet = total - sum * B; if (sum > 4 && real > quiet + .2) beat = Math.max(.08, Math.min(.26, beat * .5 + (real - quiet) / sum * rate * .5)) } done(alive()) };
    u.onstart = () => { t0 = performance.now(); run() }; u.onboundary = e => { if (over || e.name === 'sentence') return; if (e.charIndex > 0) exact = true; go(words.findIndex(w => e.charIndex < w.to)) }; u.onend = u.onerror = end; const guard = setTimeout(end, 4000 + total * 2500); speechSynthesis.speak(u) }) }
  return { load, cut, line, speak, spans, latin }
}
