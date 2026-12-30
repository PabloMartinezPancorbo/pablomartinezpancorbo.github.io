// Recorded voices: the words, kanji and lessons read by real narrators instead of the phone's own voice. Each recording is named after what it says, so a changed text never plays an old one; what isn't recorded falls back to the phone.
// voices.json lists what there is; the recordings are in voice/. Both are made by tools/voices.mjs. A recording is fetched when it is first heard, and kept (sw.js).
const LIST = new URL('voices.json?v=1', import.meta.url), CLIPS = new URL('voice/', import.meta.url);
export function hash(s) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677) } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36) }
export const nameOf = (lang, t) => hash(lang + '|' + String(t).replace(/\s+/g, ' ').trim());
// lessons were read from their kana, so that no kanji could be misread
export const kanaOf = s => String(s).replace(/([一-鿿々〆ヶ]+)\[([^\]]+)\]/g, '$2').replace(/[{}*|=]/g, '');
// the recording of a piece of Japanese, or ''. The same words may have been recorded with or without spaces and a full stop
export function find(t, has, kana) { for (const x of [t, kana]) { if (!x) continue; const p = String(x).trim(), z = p.replace(/[\s　]+/g, ''); for (const v of [p, z, z + '。', p.replace(/。$/, ''), z.replace(/。$/, '')]) { const n = nameOf('ja', v); if (has(n)) return n } } return '' }
const JA = /[぀-ヿ一-鿿々〆ヶ]/u, CUT = /((?:[0-9０-９,.]+[ \t]*)?[぀-ヿ一-鿿々〆ヶ]+[぀-ヿ一-鿿々〆ヶー～〜「」『』、。・？！…0-9０-９ \t]*)/u, SOUND = /[\p{L}\p{N}]/u;
// what a card of a lesson says aloud, in order: [language, text]
export function pieces(c) { const l = c.k === 'ex' ? [c.s, c.en] : c.k === 'pairs' ? [c.x, ...c.rows.flatMap(r => r.slice(0, 2))] : c.k === 'form' ? [c.x, ...(c.rows || [])] : c.k === 'xform' ? [c.x, ...c.rows.map(r => r.slice(0, 3).join('、')), c.bad ? c.bad[1] : ''] : [c.x]; return l.filter(x => typeof x === 'string' && x).flatMap(x => kanaOf(x).replace(/[（(]/g, ', ').replace(/[）)]/g, ', ').split(CUT)).filter(x => SOUND.test(x)).map(x => [JA.test(x) ? 'ja' : 'en', x.trim()]) }
// a page can be read aloud when all of its English is recorded
export const readable = (page, has) => { const l = page.flatMap(pieces); return l.some(p => p[0] === 'en') && l.every(([g, t]) => g === 'ja' || has(nameOf('en', t))) };

export function voices({ phone, slow }) {
  let all = null, tape = null, run = 0; const S = {}, has = n => !!all?.has(n); S.has = has; S.start = () => all ? Promise.resolve() : S.loading ||= fetch(LIST).then(r => { if (!r.ok) throw Error('voices'); return r.json() }).then(l => { all = new Set(l) }).catch(() => { S.loading = null });
  S.stop = () => { run++; if (tape) { tape.onended = tape.onerror = null; tape.pause(); tape = null } };
  // resolves to true when it was heard to the end
  const play = (n, rate) => new Promise(done => { const a = tape = new Audio(new URL(n + '.mp3', CLIPS)); a.preservesPitch = true; a.playbackRate = rate; a.onended = () => done(true); a.onerror = () => done(false); a.play().catch(e => done(e.name === 'AbortError')) });
  S.say = (t, slowly, kana) => { S.stop(); window.speechSynthesis?.cancel(); if (!t) return; const n = find(t, has, kana), me = run; if (!n) return phone(t, slowly); play(n, slowly === true ? .55 : slow() ? .7 : .95).then(ok => { if (!ok && me === run) phone(t, slowly) }) };
  S.can = page => readable(page, has);
  // a page of a lesson, card by card, in both languages. at(i): which card is being read, -1 at the end
  S.aloud = async (page, at) => { S.stop(); window.speechSynthesis?.cancel(); const me = run; for (const [i, c] of page.entries()) { at(i); for (const [g, t] of pieces(c)) { const n = g === 'ja' ? find(t, has) : nameOf('en', t); if (!(n && await play(n, slow() ? .75 : .95)) && me === run && g === 'ja') await phone(t); if (me !== run) return false; await new Promise(r => setTimeout(r, g === 'ja' ? 260 : 120)); if (me !== run) return false } } at(-1); return true };
  S.start(); return S;
}
