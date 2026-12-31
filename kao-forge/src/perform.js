// perform.js: expression recipes, text and audio lip-sync, blinking, voice, and the live mixer.
import { SHAPE_NAMES } from './character.js?v=19dad5ca';
import { clamp, rng } from './surface.js?v=19dad5ca';

const B = (k, v = 1) => ({ [k + 'Left']: v, [k + 'Right']: v }), blink = v => B('blink', v), arc = v => B('smileEye', v), up = v => B('browUp', v);
export const EXPRESSIONS = {
  Neutral: {}, Smile: { mouthSmile: 1, eyeSquint: .15 }, Happy: { ...arc(1), mouthJoy: .8, fx_blush: .6 }, Laugh: { ...arc(1), mouthJoy: 1, ...up(.7), eyeSquint: .2 }, Joy: { eyeWide: .3, pupilBig: 1, mouthJoy: .9, ...up(.6), fx_blush: .7 },
  Grin: { mouthGrin: 1, eyeSquint: .3 }, Smirk: { smirkLeft: 1, eyeHalf: .45, browUpLeft: .7, browAngry: .2 }, Wink: { blinkRight: 1, mouthSmile: .8, browUpLeft: .4 }, Cheeky: { tongueOut: 1, blinkLeft: 1, browUpRight: .5 }, Cat: { mouthCat: 1, eyeHalf: .3, ...up(.3) },
  Love: { fx_heartEyes: 1, mouthJoy: .7, fx_blush: 1 }, Starstruck: { fx_starEyes: 1, oh: .6, ...up(.8), eyeWide: .5 }, Shy: { lookDown: .6, lookLeft: .6, browSad: .6, mouthWavy: .7, fx_blush: 1 }, Embarrassed: { pupilSmall: .5, eyeWide: .3, browSad: .7, mouthWavy: 1, fx_blush: 1, fx_sweat: 1 },
  Relieved: { ...blink(1), browSad: .5, mouthSmile: .8 }, Determined: { browAngry: .7, eyeAngry: .35, mouthFrown: .25 }, Confident: { browAngry: .45, smirkRight: .7, eyeAngry: .25 }, Annoyed: { eyeHalf: .8, browKnit: .9, mouthFrown: .8, lookRight: .4 },
  Angry: { eyeAngry: .9, browAngry: 1, mouthFrown: 1 }, Furious: { eyeAngry: 1, browAngry: 1, pupilSmall: .7, mouthGrit: 1, fx_vein: 1 }, Shout: { eyeAngry: .7, browAngry: 1, pupilSmall: .6, mouthShout: 1 }, Disgust: { browAngry: .6, eyeSquint: 1, eyeHalf: .3, mouthWavy: .6, mouthFrown: .5, fx_gloom: .5 },
  Sad: { eyeSad: .8, browSad: 1, mouthFrown: .8, lookDown: .35 }, Crying: { eyeSad: .7, browSad: 1, mouthSob: .8, fx_tears: 1 }, Sobbing: { ...arc(.85), browSad: 1, mouthSob: 1, fx_tears: 1 }, Worried: { browSad: .9, mouthWavy: .5, eyeWide: .15, fx_sweat: 1 }, Scared: { eyeWide: .9, pupilSmall: 1, browSad: 1, mouthWavy: 1, fx_gloom: .8 },
  Surprised: { eyeWide: .8, ...up(1), oh: .8 }, Shocked: { eyeWide: 1, pupilSmall: 1, ...up(1), mouthShout: .65, fx_gloom: .5 }, Confused: { browUpLeft: 1, browKnit: .5, mouthPout: .6, lookUp: .4, lookLeft: .3 }, Suspicious: { eyeHalf: .7, eyeSquint: .7, browKnit: .8, lookLeft: .8, mouthFrown: .3 }, Pout: { mouthPout: 1, cheekPuff: 1, browAngry: .4, fx_blush: .6 },
  'Cold stare': { eyeHalf: .35, browKnit: .4, pupilSmall: .25 }, Glare: { eyeAngry: .7, browAngry: .85, browKnit: .6, pupilSmall: .4, mouthFrown: .5 }, 'Fearless grin': { browAngry: .7, eyeAngry: .35, mouthGrin: .85, smirkLeft: .3 }, 'Battle cry': { eyeAngry: .5, browAngry: 1, eyeWide: .5, pupilSmall: .8, mouthShout: 1 }, Bloodlust: { eyeWide: .8, pupilSmall: 1, browAngry: .6, mouthGrin: 1, mouthJoy: .3 }, Contempt: { eyeHalf: .55, smirkRight: .8, browUpRight: .5, lookDown: .35 },
  Bored: { eyeHalf: 1, mouthFrown: .35, lookRight: .6 }, Sleepy: { eyeHalf: .9, ...blink(.45), browSad: .3, ou: .4 }, Asleep: { ...blink(1), mouthSmile: .2 }, Pain: { ...blink(.9), browAngry: .7, browKnit: 1, mouthGrit: 1, fx_sweat: 1 }, Dizzy: { fx_dizzyEyes: 1, mouthWavy: 1, browSad: .6, fx_sweat: 1 }, Menacing: { eyeWide: .5, pupilSmall: 1, browAngry: .8, mouthGrin: 1, fx_gloom: .9 }
};
const MOUTH = SHAPE_NAMES.filter(k => /^(mouth|smirk|tongueOut|cheekPuff)|^(aa|ih|ou|ee|oh|mm|ff)$/.test(k));
export const VISEMES = ['aa', 'ih', 'ou', 'ee', 'oh', 'mm', 'ff'];

// ---- text to visemes ---------------------------------------------------------
const KANA = { aa: 'あかさたなはまやらわがざだばぱぁゃゎアカサタナハマヤラワガザダバパァャヮ', ih: 'いきしちにひみりぎじぢびぴぃイキシチニヒミリギジヂビピィ', ou: 'うくすつぬふむゆるぐずづぶぷぅゅウクスツヌフムユルグズヅブプゥュヴ', ee: 'えけせてねへめれげぜでべぺぇエケセテネヘメレゲゼデベペェ', oh: 'おこそとのほもよろをごぞどぼぽぉょオコソトノホモヨロヲゴゾドボポォョ' };
const LIPS = 'まみむめもばびぶべぼぱぴぷぺぽマミムメモバビブベボパピプペポ', FU = 'ふフヴ';
const EN = [[/^(oo|ew|ue|wh|w)/, 'ou', .10], [/^(ou|ow)/, 'aa', .09, 'ou', .06], [/^(oi|oy)/, 'oh', .09, 'ih', .06], [/^(ai|ay|ei|ey)/, 'ee', .09, 'ih', .06], [/^(ee|ea|ie)/, 'ih', .13], [/^(oa|aw|au)/, 'oh', .13], [/^(ph|f|v)/, 'ff', .075], [/^(m|b|p)/, 'mm', .07], [/^(th|sh|ch|j|s|z|c|x)/, 'ih', .07, .45], [/^(t|d|n|l|k|g|r|q|y|h|ck)/, 'ih', .05, .3], [/^a/, 'aa', .11], [/^e(?=\b|s\b|d\b)/, 'ih', .03, .2], [/^e/, 'ee', .09], [/^i/, 'ih', .09], [/^o/, 'oh', .11], [/^u/, 'aa', .09, .7]];
const ES = [[/^h/, null, 0], [/^qu(?=[ei])/, 'ih', .05, .3], [/^gu(?=[ei])/, 'ih', .05, .3], [/^(ch|ll|rr|ñ|j|x|s|z|c)/, 'ih', .06, .35], [/^(b|v|p|m)/, 'mm', .065], [/^f/, 'ff', .07], [/^[aá]/, 'aa', .12], [/^[eé]/, 'ee', .11], [/^[iíy]/, 'ih', .10], [/^[oó]/, 'oh', .12], [/^[uúüw]/, 'ou', .11], [/^[a-z]/, 'ih', .045, .3]];

/** Returns [{t, d, v, w, ch}] seconds. lang: 'auto' | 'en' | 'es' | 'ja'. */
export function textToVisemes(text, lang = 'auto', rate = 1) {
  const out = []; let t = 0; const put = (v, d, w = 1, ch = '') => { d /= rate; if (v) out.push({ t, d, v, w, ch }); t += d; };
  if (lang === 'auto') lang = /[\u3040-\u30ff]/.test(text) ? 'ja' : /[ñ¿¡áéíóú]/i.test(text) ? 'es' : 'en';
  if (lang === 'ja') {
    let last = 'aa', kj = 0; for (const c of text) {
      if (/[。！？!?…]/.test(c)) { put(null, .32); continue; } if (/[、,\s]/.test(c)) { put(null, .16); continue; } if (c === 'ー') { put(last, .12); continue; } if (/[っッ]/.test(c)) { put(null, .10); continue; } if (/[んン]/.test(c)) { put('mm', .11, .5); continue; }
      const v = VISEMES.find(k => KANA[k]?.includes(c)); if (v) { if (/[ゃゅょャュョぁぃぅぇぉ]/.test(c) && out.length) { out[out.length - 1].v = v; last = v; continue; } if (LIPS.includes(c)) put('mm', .045, .9); if (FU.includes(c)) put('ou', .04, .6); put(v, LIPS.includes(c) ? .095 : .135, 1, c); last = v; } else if (/[a-z]/i.test(c)) put('ih', .06, .6); else if (/\S/.test(c)) { put(['aa', 'oh', 'ih', 'ou', 'ee'][(c.codePointAt(0) + kj) % 5], .13, .9, c); kj++; put(['ih', 'ou', 'aa'][c.codePointAt(0) % 3], .11, .8); }
    } return { list: out, length: t, lang };
  }
  const rules = lang === 'es' ? ES : EN; let s = text.toLowerCase().replace(/\d/g, d => ' ' + ((lang === 'es' ? 'cero uno dos tres cuatro cinco seis siete ocho nueve' : 'zero one two three four five six seven eight nine').split(' ')[d]) + ' ');
  while (s) {
    const c = s[0]; if (/[.!?…\n]/.test(c)) { put(null, .30); s = s.slice(1); continue; } if (/[,;:—-]/.test(c)) { put(null, .16); s = s.slice(1); continue; } if (/\s/.test(c)) { put(null, .035); s = s.slice(1); continue; }
    const r = rules.find(q => q[0].test(s)); if (!r) { s = s.slice(1); continue; } const m = s.match(r[0])[0]; typeof r[3] === 'string' ? (put(r[1], r[2], 1, m), put(r[3], r[4])) : put(r[1], r[2], r[3] ?? 1, m); s = s.slice(m.length); while (s[0] === m[m.length - 1] && !/[aeiou]/.test(s[0]) && s.length) s = s.slice(1);
  }
  return { list: out, length: t, lang };
}

/** Read mouth shapes from recorded audio: loudness drives opening, spectrum balance picks the vowel. */
export function audioToVisemes(buf) {
  const x = buf.getChannelData(0), sr = buf.sampleRate, hop = Math.floor(sr / 20), N = 1024, out = [], bands = [[180, 480], [480, 1000], [1000, 1700], [1700, 3200], [4000, 8000]]; let peak = 0; const fr = [];
  for (let i = 0; i + N < x.length; i += hop) {
    let e = 0; for (let k = 0; k < N; k += 2) e += x[i + k] ** 2; e = Math.sqrt(e / (N / 2)); if (e > peak) peak = e;
    const b = bands.map(([lo, hi]) => { let s = 0; for (let f = lo; f <= hi; f += (hi - lo) / 5) { const w = 2 * Math.PI * f / sr, c = 2 * Math.cos(w); let p = 0, q = 0; for (let k = 0; k < N; k++) { const y = x[i + k] * (.5 - .5 * Math.cos(2 * Math.PI * k / N)) + c * p - q; q = p; p = y; } s += Math.sqrt(Math.max(0, p * p + q * q - c * p * q)); } return s; }); fr.push([i / sr, e, b]);
  }
  for (const [t, e, b] of fr) { const l = e / (peak || 1); if (l < .07) continue; const s = b[0] + b[1] + b[2] + b[3] + 1e-9, hiss = b[4] / (s + b[4]); let v; if (hiss > .5) v = 'ih'; else if (b[3] / s > .30) v = b[0] / s > .42 ? 'ih' : 'ee'; else if (b[1] / s > .36 && b[2] / s > .12) v = 'aa'; else if (b[1] / s > .30) v = 'oh'; else v = b[0] / s > .62 ? 'ou' : 'ee'; out.push({ t, d: hop / sr, v, w: clamp(.3 + l * .95), ch: '' }); }
  return { list: out, length: buf.duration, lang: 'audio' };
}

/** Weights of every viseme at time s, cross-faded into neighbours. */
export function visemeAt(line, s) { const w = {}; for (const q of line.list) { if (q.t > s + .08) break; const f = .055, k = clamp((s - q.t + f) / f) * clamp((q.t + q.d + f - s) / f); if (k > 0) w[q.v] = Math.max(w[q.v] || 0, k * q.w); } const t = Object.values(w).reduce((a, b) => a + b, 0); if (t > 1) for (const k in w) w[k] /= t; return w; }

// ---- chatter voice: a tiny formant synth, so lines have sound without voice actors --
const FORM = { aa: [800, 1250, 2600], ih: [310, 2250, 3000], ou: [340, 900, 2300], ee: [520, 1900, 2600], oh: [500, 900, 2500], mm: [250, 1000, 2100], ff: [400, 1500, 2500] };
export function voice(ctx, dest, line, pitch = 1, at = 0) {
  const T = ctx.currentTime + at, src = ctx.createOscillator(), src2 = ctx.createOscillator(), g = ctx.createGain(), out = ctx.createGain(); src.type = 'sawtooth'; src2.type = 'triangle'; g.gain.value = 0; out.gain.value = .55; const size = Math.pow(pitch, .28), f0 = 175 * pitch, r = rng(line.list.length * 31 + 5), bands = [[1, 9], [.65, 12], [.25, 12]].map(([a, q]) => { const f = ctx.createBiquadFilter(), k = ctx.createGain(); f.type = 'bandpass'; f.Q.value = q * .6; k.gain.value = a * 2.4; g.connect(f); f.connect(k); k.connect(out); return f; });
  src.connect(g); src2.connect(g); out.connect(dest); src.frequency.setValueAtTime(f0, T); src2.frequency.setValueAtTime(f0, T); g.gain.setValueAtTime(0, T);
  const nb = ctx.createBuffer(1, ctx.sampleRate * .3, ctx.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = r() * 2 - 1;
  for (const q of line.list) { const t = T + q.t, vow = q.w >= .6 && !/mm|ff/.test(q.v), F = FORM[q.v], u = q.t / (line.length || 1), f = f0 * (1.10 - .2 * u + (r() - .5) * .16); bands.forEach((b, i) => b.frequency.setTargetAtTime(F[i] * size, t, .018)); [src, src2].forEach(o => o.frequency.setTargetAtTime(f, t, .03)); g.gain.setTargetAtTime(vow ? .34 : q.v === 'mm' ? .10 : .05, t, .012); g.gain.setTargetAtTime(vow ? .22 : .04, t + q.d * .7, .02); if (!vow && q.v !== 'mm') { const n = ctx.createBufferSource(), h = ctx.createBiquadFilter(), k = ctx.createGain(); n.buffer = nb; h.type = 'highpass'; h.frequency.value = q.v === 'ff' ? 2500 : 4200; k.gain.setValueAtTime(.05, t); k.gain.linearRampToValueAtTime(0, t + q.d); n.connect(h); h.connect(k); k.connect(dest); n.start(t); n.stop(t + q.d + .02); } }
  line.list.forEach((q, i) => { const n = line.list[i + 1], e = q.t + q.d; if (!n || n.t > e + .01) g.gain.setTargetAtTime(0, T + e, .02); }); src.start(T); src2.start(T); src.stop(T + line.length + .2); src2.stop(T + line.length + .2); return () => { try { src.stop(); src2.stop(); } catch { } };
}
export async function voiceWav(line, pitch) { const sr = 44100, c = new OfflineAudioContext(1, Math.ceil((line.length + .3) * sr), sr); voice(c, c.destination, line, pitch); return wav(await c.startRendering()); }
export function wav(b) { const x = b.getChannelData(0), v = new DataView(new ArrayBuffer(44 + x.length * 2)), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); s(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, x.length * 2, true); for (let i = 0; i < x.length; i++) v.setInt16(44 + i * 2, clamp(x[i], -1, 1) * 32767, true); return new Uint8Array(v.buffer); }

/** Blend an expression with speech: brows and eyes keep the mood, the mouth talks. */
export function mixFace(base, talk, amount = 1) { const w = { ...base }; const on = talk ? Math.min(1, Object.values(talk).reduce((a, b) => a + b, 0) * 1.4) : 0; if (talk) { for (const k of MOUTH) if (w[k]) w[k] *= 1 - .88 * on; for (const k in talk) w[k] = Math.min(1, (w[k] || 0) + talk[k] * amount); } return w; }

/** Live mixer: call tick(dt) each frame, read .w. */
export class Performer {
  constructor() { this.target = {}; this.now = {}; this.w = {}; this.blinkT = 2; this.t = 0; this.look = [0, 0]; this.lk = [0, 0]; this.autoBlink = true; this.idle = true; this.line = null; this.amount = 1; this.r = rng(99); this.pose = [0, 0, 0]; this.sway = 0; this.swayV = 0; this.lastYaw = 0; }
  set(w) { this.target = w; } snap() { this.now = { ...this.target }; }
  say(line, clock) { this.line = line; this.clock = clock; } hush() { this.line = null; }
  tick(dt) {
    this.t += dt; const k = 1 - Math.exp(-dt * 13); for (const n of SHAPE_NAMES) { const a = this.now[n] || 0, b = this.target[n] || 0; this.now[n] = Math.abs(a - b) < .002 ? b : a + (b - a) * k; }
    let talk = null; if (this.line) { const s = this.clock(); if (s > this.line.length + .15) { this.line = null; this.done?.(); } else talk = visemeAt(this.line, s); }
    const w = mixFace(this.now, talk, this.amount);
    if (this.autoBlink) { this.blinkT -= dt; if (this.blinkT < -.16) this.blinkT = this.r.chance(.18) ? .12 : 1.8 + this.r() * 3.2; if (this.blinkT < 0) { const q = Math.sin(clamp(-this.blinkT / .16) * Math.PI); for (const s of ['Left', 'Right']) if ((w['smileEye' + s] || 0) < .3) w['blink' + s] = Math.max(w['blink' + s] || 0, q); } }
    for (const i of [0, 1]) this.lk[i] += (this.look[i] - this.lk[i]) * (1 - Math.exp(-dt * 9)); const [lx, ly] = this.lk, add = (n, v) => { if (v > 0) w[n] = Math.min(1, (w[n] || 0) + v); }; add('lookLeft', lx); add('lookRight', -lx); add('lookUp', ly); add('lookDown', -ly);
    const i = this.idle ? 1 : 0, tk = talk ? .5 : 0; this.pose = [Math.sin(this.t * .9) * .018 * i + Math.sin(this.t * 5.1) * .018 * tk - ly * .09, Math.sin(this.t * .55) * .035 * i + Math.sin(this.t * 2.3) * .035 * tk + lx * .16, Math.sin(this.t * .7) * .015 * i + Math.sin(this.t * 1.7) * .02 * tk];
    const yaw = this.pose[1]; this.swayV += ((yaw - this.sway) * 60 - this.swayV * 7) * Math.min(dt, .03); this.sway += this.swayV * Math.min(dt, .03); this.lag = this.sway - yaw; this.w = w; return w;
  }
  applyTo(ch) { ch.apply(this.w); const b = ch.bones, [x, y, z] = this.pose; b.Neck.rotation.set(x * .35, y * .35, z * .4); b.Head.rotation.set(x * .65, y * .65, z * .6); const s = this.lag * 1.4, i = this.idle ? 1 : 0; b.HairA.rotation.set(Math.sin(this.t * 1.1) * .012 * i, 0, s * .5 + Math.sin(this.t * .8) * .012 * i); b.HairB.rotation.set(Math.sin(this.t * 1.1 - .6) * .02 * i, 0, s * .8 + Math.sin(this.t * .8 - .7) * .02 * i); b.HairC.rotation.set(Math.sin(this.t * 1.1 - 1.2) * .03 * i, 0, s + Math.sin(this.t * .8 - 1.4) * .03 * i); }
}
