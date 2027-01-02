// The game's own music, written bar by bar in the browser and changed to fit where you are, what you are riding and what you are doing.
// Nothing is downloaded. Each mood has its key, chords and players; its tune is drawn once from a seed, so the same place always sounds like itself.
import { Score } from './score.js';
const rng = s => () => (s = s * 48271 % 2147483647) / 2147483647;
const S = { maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10], phr: [0, 1, 4, 5, 7, 8, 10], pent: [0, 2, 4, 7, 9], dor: [0, 2, 3, 5, 7, 9, 10] };
// bpm, beats to the bar, key, scale, chords (steps of the scale), what keeps the chords, the bass, who sings, how busy, drums, volume
const M = (bpm, key, sc, prog, comp, bass, lead, busy, drums, o = {}) => ({ bpm, key, sc: S[sc], prog, comp, bass, lead, busy, drums, beats: 4, vol: .3, ...o });
export const MOODS = {
  day: M(108, 57, 'maj', [0, 4, 5, 3], ['gtr', 'strum'], 'two', 'gtr', .45, 'palm'),
  night: M(84, 50, 'dor', [1, 4, 0, 5], ['piano', 'stab'], 'walk', 'sax', .3, 'brush', { vol: .26 }),
  park: M(76, 55, 'maj', [0, 3, 4, 0], ['gtr', 'arp'], null, 'wood', .35, null, { vol: .22 }),
  airport: M(66, 53, 'maj', [0, 5, 1, 4], ['str', 'pad'], null, 'bell', .2, null, { vol: .16 }),
  flight: M(60, 48, 'maj', [0, 2, 3, 4], ['str', 'pad'], 'long', 'horn', .18, null, { vol: .18 }),
  metro: M(96, 50, 'min', [0, 0, 5, 6], ['piano', 'stab'], 'two', 'marimba', .3, 'brush', { vol: .2 }),
  canary: M(112, 55, 'maj', [0, 3, 4, 3], ['gtr', 'strum'], 'two', 'marimba', .45, 'palm'),
  sentosa: M(92, 62, 'pent', [0, 3, 4, 2], ['gtr', 'arp'], 'long', 'marimba', .5, 'brush'),
  snow: M(116, 64, 'maj', [0, 4, 5, 4], ['str', 'pad'], 'two', 'bell', .5, 'sleigh', { vol: .24 }),
  london: M(100, 53, 'min', [0, 3, 6, 2], ['piano', 'waltz'], 'one', 'wood', .35, 'brush', { beats: 3, vol: .24 }),
  home: M(70, 60, 'maj', [0, 5, 3, 4], ['piano', 'arp'], 'long', 'piano', .25, null, { vol: .18 }),
  shop: M(118, 58, 'maj', [1, 4, 0, 5], ['gtr', 'bossa'], 'two', 'wood', .35, 'brush', { vol: .18 }),
  bar: M(104, 53, 'dor', [0, 3, 0, 4], ['piano', 'stab'], 'walk', 'sax', .4, 'brush', { vol: .24 }),
  gym: M(128, 45, 'min', [0, 5, 2, 6], ['str', 'stab'], 'pump', 'lead', .35, 'club', { vol: .26 }),
  work: M(100, 58, 'maj', [0, 3, 1, 4], ['gtr', 'arp'], 'two', 'marimba', .35, 'tick', { vol: .18 }),
  hurry: M(138, 52, 'min', [0, 0, 5, 6], ['str', 'stab'], 'pump', 'marimba', .5, 'club', { vol: .24 }),
  care: M(58, 57, 'maj', [0, 3, 0, 4], ['str', 'pad'], null, 'bell', .12, null, { vol: .13 }),
  museum: M(72, 50, 'maj', [0, 4, 5, 3], ['str', 'pad'], 'long', 'wood', .3, null, { vol: .17 }),
  car: M(112, 52, 'maj', [0, 4, 5, 3], ['gtr', 'strum'], 'pump', 'piano', .35, 'rock'),
  sport: M(146, 40, 'min', [0, 5, 2, 6], ['dist', 'power'], 'pump', 'lead', .45, 'rock', { vol: .3 }),
  moto: M(136, 40, 'dor', [0, 3, 0, 6], ['dist', 'power'], 'pump', 'gtr', .4, 'rock', { vol: .28 }),
  ride: M(98, 57, 'maj', [0, 3, 5, 4], ['gtr', 'arp'], 'two', 'wood', .45, 'brush', { vol: .22 }),
  fly: M(90, 50, 'maj', [0, 4, 5, 3], ['str', 'pad'], 'two', 'horn', .35, 'march', { vol: .24 }),
  skate: M(90, 45, 'min', [0, 0, 3, 4], ['piano', 'stab'], 'one', 'marimba', .35, 'hop'),
  surf: M(152, 52, 'phr', [0, 1, 0, 6], ['gtr', 'strum'], 'pump', 'gtr', .75, 'rock', { vol: .3 }),
  chase: M(156, 40, 'phr', [0, 0, 1, 0], ['dist', 'power'], 'pump', 'str', .55, 'club', { vol: .3 }),
  // in the manner of a film score, a prestige series or a big game: the players come in one section at a time
  epic: M(92, 50, 'min', [0, 5, 2, 6], ['cello', 'ostinato'], 'long', 'horn', .3, 'taiko', { vol: .3, build: 1 }),
  wonder: M(72, 55, 'maj', [0, 4, 5, 3], ['gtr', 'harp'], 'long', 'horn', .2, null, { vol: .24, under: 1, build: 1 }),
  golden: M(76, 53, 'maj', [3, 0, 4, 5], ['piano', 'arp'], 'long', 'cello', .25, null, { vol: .24, under: 1 }),
  drama: M(54, 57, 'min', [0, 5, 2, 6], ['piano', 'broken'], null, 'piano', .2, null, { vol: .28, under: 1, build: 1 }),
  follow: M(104, 50, 'dor', [0, 0, 3, 4], ['gtr', 'arp'], 'two', 'marimba', .2, 'tick', { vol: .2, build: 1 }),
  jail: M(50, 45, 'min', [0, 0, 5, 4], ['str', 'drone'], 'long', 'piano', .1, null, { vol: .26, build: 1 }),
  tension: M(100, 38, 'phr', [0, 0, 1, 0], ['str', 'drone'], 'heart', 'bell', .1, 'tick', { vol: .2 }),
};
// what should be playing now; null where a place has its own sound (a film, a play, a match, the radio in the car)
export function moodFor(G, age = 99) {
  const R = G.room, p = G.pl, v = p.car, o = R?.o || {};
  if (G.justice?.left > 0) return 'jail';
  if (G.stars > 0) return 'chase';
  if (R) {
    const k = R.kind;
    if (/^(cine|teatro|partido)$/.test(k)) return null;
    if (k === 'olas') return 'surf';
    if (k === 'playa') return o.al ? 'sentosa' : 'canary';
    if (k === 'nieve') return 'snow';
    if (k === 'londres') return 'london';
    if (k === 'avion') return 'flight';
    if (k === 'control') return 'tension';
    if (/^(debod|mirador|lookout)$/.test(k)) return 'wonder';
    if (k === 'ward') return 'drama';
    if (/^(barajas|termi|control|airhall|airway|busgate|sala|diquea|finger|gates)$/.test(k)) return 'airport';
    if (/^(train|platform|hall|vesti|isla|help)$/.test(k)) return 'metro';
    if (/^(home|flat|attic|house|guard|storm|aseo)$/.test(k)) return 'home';
    if (k === 'garden') return 'park';
    if (/^(gallery|nave|throne)$/.test(k)) return 'museum';
    if (k === 'clinic') return 'care';
    if (/gym|fit/.test(o.t || '')) return 'gym';
    if (/bar|pub|billar/.test(o.t || '') || k === 'hideout') return 'bar';
    if (G.career?.on) return 'work';
    if (/^(office|library|classroom|lobby|tlobby|tfloor|court|depot|roblab|studio)$/.test(k)) return 'work';
    return 'shop';
  }
  if (v) {
    if (G.snd.radio) return null;
    if (v.s?.fly) return 'fly';
    if (v.type === 'sport') return 'sport';
    if (v.type === 'moto') return 'moto';
    if (v.s?.two || v.s?.ped) return 'ride';
    return G.career?.on && G.career.T > 0 ? 'hurry' : 'car';
  }
  if (p.sk) return 'skate';
  if (G.career?.on) return G.career.T > 0 ? 'hurry' : 'work';
  if (age < 60) return 'epic'; // the opening titles, over your first minute in the city
  if (G.goal) return 'follow'; // following the marker on the map, or somebody
  if (G.wet && G.night > .6) return 'drama';
  if (G.hour > 18 && G.hour < 20.6) return 'golden';
  if (G.night > .6) return 'night';
  return G.world?.surface(p.x, p.z) === 'grass' ? 'park' : 'day';
}
export class Band {
  constructor(G, name, vol) {
    const m = this.m = MOODS[name]; this.G = G; this.name = name; this.vol = vol * m.vol * 1.8; this.bar = 0;
    const r = rng([...name].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 2147483646 + 1);
    // two little phrases of two bars each: [beat, step of the scale, length]
    const phrase = () => { const out = []; let d = 2 + (r() * 3 | 0); for (let b = 0; b < m.beats * 2;) { const long = r() > m.busy, len = long ? (r() < .5 ? 2 : 1) : (r() < .6 ? .5 : 1); if (r() < .35 + m.busy) out.push([b, d, len]); d = Math.max(0, Math.min(11, d + (r() * 5 | 0) - 2)); b += len } return out };
    this.A = phrase(); this.B = phrase();
    const s = G.snd, c = this.c = s.c; this.g = c.createGain(); this.g.gain.setValueAtTime(0, c.currentTime); this.g.gain.setTargetAtTime(s.mute ? 0 : this.vol, c.currentTime, .6); this.g.connect(s.m);
    const w = c.createWaveShaper(), cv = new Float32Array(256); for (let i = 0; i < 256; i++) cv[i] = Math.tanh((i / 128 - 1) * 5); w.curve = cv; const lp = c.createBiquadFilter(), out = c.createGain(); lp.type = 'lowpass'; lp.frequency.value = 2400; out.gain.value = .11; w.connect(lp).connect(out).connect(this.g); this.w = w;
    this.at = c.currentTime + .12;
  }
  pitch(deg, oct = 0) { const sc = this.m.sc, n = sc.length; return this.m.key + 12 * (oct + Math.floor(deg / n)) + sc[((deg % n) + n) % n] }
  // writes the next bar when the last one is nearly over
  step() {
    const c = this.c; if (c.state !== 'running') return; if (this.at < c.currentTime) this.at = c.currentTime + .05; if (this.at > c.currentTime + .35) return;
    const m = this.m, spb = 60 / m.bpm, n = m.beats, bar = this.bar++, part = m.build ? bar : 99, root = m.prog[bar % m.prog.length], chord = [0, 2, 4].map(k => this.pitch(root + k)), t = this.at;
    const play = (ins, midi, beat, len, v) => this.note(ins, midi, t + beat * spb, len * spb, v);
    const [ci, cs] = m.comp;
    if (m.under) for (const p of chord) play('str', p - 12, 0, n * .98, .22);
    if (cs === 'pad') for (const p of chord) play(ci, p, 0, n * .98, .5);
    else if (cs === 'ostinato') [0, 0, 7, 0, 12, 0, 7, 3].forEach((k, i) => play(ci, chord[0] - 12 + (k === 3 ? chord[1] - chord[0] : k), i * .5, .42, i % 4 ? .4 : .7))
    else if (cs === 'harp') [...chord, ...chord.map(p => p + 12), chord[0] + 24, chord[1] + 24].forEach((p, i) => play(ci, p, i * .5, 2, .34))
    else if (cs === 'broken') [chord[0] - 12, chord[2] - 12, chord[1], chord[2]].forEach((p, i) => play(ci, p, i, 2.5, .4))
    else if (cs === 'drone') { play(ci, chord[0], 0, n * .98, .6); play(ci, chord[0] + 7, 0, n * .98, .35) }
    else if (cs === 'arp') for (let i = 0; i < n * 2; i++) play(ci, chord[[0, 1, 2, 1][i % 4]] + (i % 8 > 3 ? 12 : 0), i * .5, 1, .45);
    else if (cs === 'strum') for (const [b, v] of [[0, .6], [1, .3], [1.5, .35], [2.5, .4], [3, .3], [3.5, .25]]) chord.forEach((p, i) => play(ci, p, b + i * .025, .6, v * .7));
    else if (cs === 'bossa') for (const b of [0, 1.5, 3]) for (const p of chord) play(ci, p, b, .7, .4);
    else if (cs === 'stab') for (const b of [1.5, 3]) for (const p of chord) play(ci, p, b, .4, .35);
    else if (cs === 'waltz') for (const b of [1, 2]) for (const p of chord) play(ci, p, b, .5, .35);
    else if (cs === 'power') for (const b of [0, 1.5, 2.5]) { play(ci, chord[0], b, .9, .45); play(ci, chord[0] + 7, b, .9, .35) }
    const low = chord[0] - 12;
    if (part < 2) { }
    else if (m.bass === 'heart') { play('kick', 0, 0, .2, .7); play('kick', 0, .45, .2, .45); play('bass', low, 0, 1, .5) }
    else if (m.bass === 'two') { play('bass', low, 0, 1.5, .8); play('bass', low + 7, 2, 1.5, .6) }
    else if (m.bass === 'walk') [0, 4, 7, 9].forEach((k, i) => play('bass', low + k, i, .9, .6))
    else if (m.bass === 'pump') for (let b = 0; b < n; b += .5) play('bass', low + (b % 2 === 1.5 ? 12 : 0), b, .4, .6)
    else if (m.bass) play('bass', low, 0, n * .9, .65)
    // the tune: rest four bars, then A A B A
    if (part >= 6 && (bar % 16 >= 4 || m.busy > .5 || m.build)) { const P = (bar >> 1) % 4 === 2 ? this.B : this.A, half = (bar % 2) * n; for (const [b, d, len] of P) if (b >= half && b < half + n) play(m.lead, this.pitch(d, 1), b - half, len * .92, .5 + (b % 1 ? 0 : .12)) }
    const D = part < 10 ? null : m.drums;
    for (let b = 0; b < n; b += .5) {
      const on = b % 1 === 0;
      if (D === 'rock' || D === 'club') { if (D === 'club' ? on : b === 0 || b === 2) play('kick', 0, b, .2, .7); if (b === 1 || b === 3) play('snare', 0, b, .2, .55); if (D === 'rock' || !on) play('hat', 0, b, .1, on ? .4 : .25) }
      else if (D === 'hop') { if (b === 0 || b === 1.5 || b === 2) play('kick', 0, b, .2, .7); if (b === 1 || b === 3) play('snare', 0, b, .2, .5); play('hat', 0, b + (on ? 0 : .16), .1, .25) }
      else if (D === 'brush') { if (on) play('ride', 0, b, .2, .22); else play('hat', 0, b + .12, .1, .16) }
      else if (D === 'taiko') { if (b === 0 || b === 1.5 || b === 2 || b === 3.5) play('timp', this.m.key - 12 + (b === 3.5 ? 7 : 0), b, 1, b === 0 ? .9 : .55); if (b === 0) play('kick', 0, b, .3, .8); if (bar % 4 === 3 && b >= 3) play('snare', 0, b, .2, .4) }
      else if (D === 'palm') play('palm', 0, b, .1, on ? .4 : .22)
      else if (D === 'sleigh') play('hat', 0, b, .1, on ? .35 : .2)
      else if (D === 'march') { if (b === 0) play('timp', this.m.key - 12, b, 1, .45); if (b === 3) play('snare', 0, b, .2, .25) }
      else if (D === 'tick' && on) play('hat', 0, b, .05, .14)
    }
    this.at += n * spb;
  }
  stop() { const g = this.g, t = this.c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.setTargetAtTime(0, t, .35); setTimeout(() => g.disconnect(), 2500) }
}
Band.prototype.note = function (n, midi, t, d, v) {
  if (n === 'marimba') { const f = 440 * 2 ** ((midi - 69) / 12); this.ping('sine', f, t, v * .3, .45, this.g); this.ping('sine', f * 4, t, v * .05, .09, this.g) }
  else if (n === 'bell') { const f = 440 * 2 ** ((midi - 57) / 12); this.ping('sine', f, t, v * .14, 1.6, this.g); this.ping('sine', f * 2.76, t, v * .03, .6, this.g) }
  else Score.prototype.note.call(this, n, midi, t, d, v);
};
Band.prototype.osc = Score.prototype.osc; Band.prototype.ping = Score.prototype.ping;
export class Music {
  constructor(G) { this.G = G; this.band = null; this.want = null; this.wait = 0; this.level = G.store.get().music ?? 2 }
  // 2 as loud as meant, 1 quieter, 0 off
  // a few bars on top of whatever is playing: a fanfare when something is won, falling strings when it goes wrong
  sting(win, cell) {
    const G = this.G, c = G.snd.c; if (!c || c.state !== 'running' || !this.level || G.snd.mute || c.currentTime < (this.quiet || 0)) return; this.quiet = c.currentTime + 6;
    const b = new Band(G, 'epic', this.level === 2 ? 1 : .45), t = c.currentTime + .05, k = b.m.key + 12, play = (ins, midi, at, len, v) => b.note(ins, midi, t + at, len, v);
    b.g.gain.cancelScheduledValues(c.currentTime); b.g.gain.setValueAtTime(b.vol, c.currentTime);
    if (win) { [[0, 0], [.22, 3], [.44, 7]].forEach(([at, n]) => play('horn', k + n, at, .2, .8)); for (const n of [0, 4, 7, 12]) play('horn', k + n, .68, 1.6, .55); for (const n of [-12, 0, 7, 16]) play('str', k + n, .68, 1.9, .5); play('timp', k - 24, .68, 1, 1); play('crash', 0, .68, 1.5, .5) }
    else if (cell) { for (const [at, v] of [[0, 1], [.34, .6]]) { G.snd.burst(c.currentTime + .05 + at, .09, 190, v * .8, b.g); play('bell', k - 30, at, 1.4, v); play('bell', k - 23, at, 1.1, v * .6) } [[1, 0], [1.7, -1], [2.4, -5]].forEach(([at, n]) => { play('cello', k - 12 + n, at, .8, .8); play('str', k + n, at, .8, .3) }) }
    else { [[0, 0], [.6, -2], [1.2, -4]].forEach(([at, n]) => { play('cello', k - 12 + n, at, .7, .8); play('cello', k - 5 + n, at, .7, .5) }); play('cello', k - 17, 1.8, 2, .8); play('timp', k - 29, 1.8, 1.5, .8) }
    const duck = this.band?.g; if (duck) { duck.gain.setTargetAtTime(this.band.vol * .15, c.currentTime, .1); duck.gain.setTargetAtTime(this.band.vol, c.currentTime + 2.6, .5) }
    setTimeout(() => b.stop(), 3200);
  }
  heard(title) { if (/^(Promotion!|Shift complete|Job done|GOAL!|What a night)$/.test(title)) this.sting(true); else if (title === 'You are under arrest') { this.quiet = 0; this.sting(false, true) } else if (/^(Wipe-out|Not quite|Too late|You lost them|Pulled over|Not this time|That is not what they wanted)$/.test(title)) this.sting(false) }
  set(level) { this.level = level; this.G.store.set({ music: level }); this.band?.stop(); this.band = null; this.wait = 9 }
  step(dt) {
    const G = this.G, c = G.snd.c; if (!c) return;
    if (G.run) this.age = (this.age || 0) + dt;
    let want = this.level && G.run && !G.snd.mute && !G.hold ? moodFor(G, this.age) : null;
    if (want !== this.want) { this.want = want; this.wait = 0 } else this.wait += dt;
    const now = this.band?.name ?? null;
    // a change waits a moment, so that crossing a doorway or a lawn does not chop the tune
    if (want !== now && (this.wait > (want === 'chase' || !want ? .2 : 1.6) || !this.band && want)) { this.band?.stop(); this.band = want ? new Band(G, want, this.level === 2 ? 1 : .45) : null }
    this.band?.step();
  }
}
