// The opening film: choose the language of the translations, then four lines over four shots of a barefoot traveller at dawn, and the title.
// Any tap on Skip ends it. With reduced motion the lines are shown one by one on a still picture.
export const LINES = [
  ['誰もが、どん底から始まる。', 'We all start from the bottom.', 'Todos empezamos desde abajo.'],
  ['始まりが、終わりを決めるわけではない。', 'Your beginnings don’t define your ending.', 'Tus comienzos no definen tu final.'],
  ['この旅の主は、あなた自身だ。', 'You are in charge of your own journey.', 'Tu viaje lo diriges tú.'],
  ['さあ、日本語の旅を始めよう。', 'It’s time to start the Japanese language journey.', 'Es hora de empezar el viaje del japonés.']
];
export const CUTS = [0, 5, 10.2, 15.2, 21]; // seconds: the start of each shot, and the end
export function intro({ el, btn, calm, audio, soundOn, lang, setLang, world, done }) {
  const wait = ms => new Promise(r => setTimeout(r, ms)); let on = null;
  // ---------- sound made on the spot: a great drum, a plucked string and low wind
  const snd = f => { if (!soundOn()) return; try { const a = audio(); if (a) f(a, a.currentTime + .02) } catch { } };
  const drum = (v = 1, d = 0) => snd((a, t) => { t += d; const o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(118, t); o.frequency.exponentialRampToValueAtTime(44, t + .3); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.42 * v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + 1.5); o.connect(g).connect(a.destination); o.start(t); o.stop(t + 1.6) });
  const pluck = (f, d = 0, v = .1) => snd((a, t) => { t += d; const n = Math.round(a.sampleRate / f), len = a.sampleRate * 2.4 | 0, b = a.createBuffer(1, len, a.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; for (let i = n; i < len; i++) x[i] = (x[i - n] + x[Math.max(0, i - n - 1)]) * .498; const s = a.createBufferSource(), g = a.createGain(), l = a.createBiquadFilter(); s.buffer = b; l.type = 'lowpass'; l.frequency.value = 2600; g.gain.value = v; s.connect(l).connect(g).connect(a.destination); s.start(t) });
  const air = () => { let stop = () => { }; snd((a, t) => { const b = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), x = b.getChannelData(0); let q = 0; for (let i = 0; i < x.length; i++) x[i] = q = q * .985 + (Math.random() * 2 - 1) * .015; const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; s.loop = true; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.9, t + 3); s.connect(g).connect(a.destination); s.start(t); stop = () => { try { g.gain.cancelScheduledValues(a.currentTime); g.gain.setTargetAtTime(0, a.currentTime, .5); s.stop(a.currentTime + 2.5) } catch { } } }); return () => stop() };
  const IN = [293.7, 311.1, 392, 440, 466.2, 587.3], tune = [[0, 2, 1], [3, 4, 3, 2], [2, 3, 5], [0, 2, 3, 5, 4, 3]];

  const frame = () => { const b = el('div', 'nt-film'); b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); document.body.append(b); document.body.classList.add('q-cine', 'nt-on'); world()?.size?.(); return b };
  const shut = b => { b.classList.add('out'); setTimeout(() => b.remove(), calm ? 0 : 700); document.body.classList.remove('q-cine', 'nt-on'); world()?.film?.(false); world()?.size?.(); on = null };
  // ---------- which language should explain things
  function language(then) { if (on) return; const b = on = frame(), c = el('div', 'nt-lang'); b.setAttribute('aria-label', 'Choose your language'); b.classList.add('ask'); world()?.film?.(true, 'hold'); const t = el('b', 'jj-min', '日本語の旅'); t.lang = 'ja'; c.append(t, Object.assign(el('p', 'nt-globe', '🌐'), { ariaHidden: 'true' })); const row = el('div', 'nt-many'), mine = window.Tongue.guess(navigator.language); row.dataset.own = 1; for (const [k, n] of [...window.Tongue.LIST].sort((a, b) => (b[0] === mine) - (a[0] === mine))) { const x = btn('', n, () => { setLang(k); b.remove(); on = null; play(then) }); x.lang = k; row.append(x) } c.append(row); b.append(c); row.firstChild.focus({ preventScroll: true }) }
  async function play(then) {
    if (on) return; const b = on = frame(), li = lang() === 'es' ? 2 : 1, end = () => { if (over) return; over = true; hush(); removeEventListener('keydown', key, true); shut(b); done(); then?.() }, key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end() } }; let over = false; b.setAttribute('aria-label', '日本語の旅'); addEventListener('keydown', key, true);
    const skip = btn('nt-skip', 'Skip', end), say = el('div', 'nt-line'); say.setAttribute('aria-live', 'polite'); b.append(el('div', 'nt-sky'), skip, say); const hush = air(); world()?.film?.(true); await wait(calm ? 50 : 900);
    for (const [i, x] of LINES.entries()) { if (over) return; b.classList.add('s' + i); const t0 = performance.now(), J = el('p', 'jj-min'); J.lang = 'ja'; x[0].match(/.[。、]?/gu).forEach((c, n) => { const s = el('span', '', c); s.style.animationDelay = n * 70 + 'ms'; s.setAttribute('aria-hidden', 'true'); J.append(s) }); J.setAttribute('aria-label', x[0]); const E = el('p', 'en', x[li]); E.lang = lang(); say.className = 'nt-line at' + i; say.replaceChildren(J, E); drum(i === 3 ? 1 : .7); if (i === 3) drum(.8, .28); tune[i].forEach((n, k) => pluck(IN[n], .35 + k * .42)); const long = (CUTS[i + 1] - CUTS[i]) * 1e3 - (i === 3 ? 1500 : 0); await wait(long - 600); if (over) return; say.classList.add('go'); await wait(Math.max(0, long - (performance.now() - t0))) }
    if (over) return; const T = el('div', 'nt-title'), h = el('h1', 'jj-min', '日本語の旅'), go = btn('nt-go', 'Begin', end); h.lang = 'ja'; T.append(h, el('p', '', 'Nihongo no tabi'), go); say.remove(); b.append(T); drum(1); drum(1, .16); [0, 2, 3, 5].forEach((n, k) => pluck(IN[n] / 2, .1 + k * .06, .12)); setTimeout(() => go.isConnected && go.focus({ preventScroll: true }), 900)
  }
  return { language, play, get on() { return !!on } }
}
