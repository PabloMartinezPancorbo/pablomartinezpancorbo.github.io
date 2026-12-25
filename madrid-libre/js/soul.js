// Who people are when you are not looking: job, temper, a timetable, something going on in their life, and what they remember of you. Rules without graphics, so that tools/eco_test.mjs can play them.
// Everybody is worked out from a number (the door they live behind), so the city needs no list of them; only what happened between you and somebody is written down.
export const hash = (a, b = 0) => { let t = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x6d2b79f5 | 0, 0xc2b2ae35); t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 };
export const JOBS = { // share, what they say about it, and the hours of a working day (after midnight counts as 24 and more). at: where the work is
  shop: { p: 20, w: 'I work in a shop close to here: {0}.', at: 'work', h: [[9.5, 20.5]] },
  office: { p: 20, w: 'I work in an office on the other side of the city. The metro is my second home.', at: 'away', h: [[8, 17.5]] },
  nurse: { p: 9, w: 'I am a nurse at La Paz. My shift changes every week, and so does my sleep.', at: 'away', h: [[7, 15], [15, 22], [22, 31]] },
  teacher: { p: 10, w: 'I teach eight-year-olds. They already know everything.', at: 'away', h: [[8.5, 16.5]] },
  study: { p: 10, w: 'I study history. My parents ask what for.', at: 'away', h: [[9, 14.5]] },
  driver: { p: 8, w: 'I drive a city bus. I know every hole in Madrid by name.', at: 'away', h: [[6, 14], [14, 22]] },
  remote: { p: 12, w: 'I work from home. My only colleague is a plant.', at: 'home', h: [[9, 17]] },
  night: { p: 5, w: 'I clean offices at night, when the city is all mine.', at: 'away', h: [[22, 30]] },
  none: { p: 6, w: 'I am looking for work. Something will come up.', at: 'home', h: [] },
  retired: { p: 0, w: 'I am retired, so I never have time for anything.', at: 'home', h: [] } };
export const LIVES = [ // something that is going on, told in three moments two days apart
  ['My cat has got out and I have not slept. She is grey, with one white foot.', 'No news of the cat. I have put up posters all along the street.', 'The cat is back! She was asleep behind the bakery.'],
  ['I have a job interview this week. My hands are sweating already.', 'The interview went well, I think. Now I look at the phone every minute.', 'They said yes! New job, new shoes.'],
  ['I have my driving test soon. For the third time.', 'I failed by a single mistake. That bin came out of nowhere.', 'I passed my driving test! Stay off the road for a few days.'],
  ['I am learning the guitar. My neighbours are learning patience.', 'I can play a whole song now. Slowly.', 'I played in front of twelve people and nobody left.'],
  ['They want to raise my rent and I do not know if I can stay in the neighbourhood.', 'I am talking to the owner of my flat. We shout, but with affection.', 'I can stay in my flat! We agreed on something fair.'],
  ['I have signed up for a ten kilometre race. I run like a wardrobe.', 'Yesterday I ran eight kilometres without stopping. Today I cannot bend.', 'I finished the race. Almost last, and very happy.'],
  ['I have fallen out with my sister over a sofa. Do not ask.', 'My sister has written to me. One word: sofa.', 'My sister and I made up. Now nobody has the sofa.'],
  ['My daughter is expecting. I am going to be a grandparent!', 'The baby may come any day. I sleep with the phone under my pillow.', 'She was born! Three kilos and a terrible temper.'] ]; // the last one only for the old
export const DEEDS = { // how much it weighs, days until half of it is forgotten, what they say to you, what others say
  talk: [2, 12, 'Hello again! It is good to see you.'], kind: [3, 10, 'You again! What you told me the other day made my week.'], asked: [6, 25, 'You asked about my things last time. Few people do.'],
  gift: [10, 40, 'I still have what you gave me. Thank you.', '{0} showed me your present. That was a lovely thing to do.'], help: [14, 60, 'Here is the person who helped me! I have not forgotten.', 'You are the one who helped {0}. People talk about it around here.'], saved: [26, 120, 'You were there when I needed it most. I will always remember.', '{0} says that you saved them. Thank you.'],
  rude: [-13, 10, 'I remember how you spoke to me. Keep it short.', '{0} says that you have a nasty tongue.'], saw: [-14, 15, 'I saw what you did to that person in the street.'], home: [-28, 40, 'You came into my home and frightened me.', '{0} had to call the police because of you.'],
  lied: [-26, 45, 'You looked me in the eye and lied to me.', '{0} says that you are not to be trusted.'], rob: [-36, 60, 'You robbed me. I have not forgotten your face.', 'You are the one who robbed {0}. Everybody here knows.'], hit: [-40, 60, 'You hit me. Stay where you are, please.', 'You hurt {0}. Keep away from me.'], car: [-50, 90, 'You ran me over. I still dream about it.', 'You ran {0} over. How can you walk around so calmly?'],
  sorry: [13, 60, 'You said sorry. That takes courage.'], paid: [22, 90, 'You gave me back what was mine. That counts.', '{0} says that you gave the money back.'] };
export const TIERS = ['enemy', 'wary', 'stranger', 'known', 'liked', 'friend'], tier = v => v < -29 ? 0 : v < -10 ? 1 : v < 5 ? 2 : v < 24 ? 3 : v < 55 ? 4 : 5;
export function nature(sd, old) { // what never changes about somebody
  const K = Object.keys(JOBS), sum = K.reduce((n, k) => n + JOBS[k].p, 0); let v = hash(sd, 11) * sum, job = K.find(k => (v -= JOBS[k].p) < 0) || 'office'; if (old) job = 'retired'; const f = hash(sd, 12);
  return { job, old: old ? 1 : 0, mercy: f < .3 ? .55 : f > .75 ? 2 : 1, gossip: hash(sd, 13) < .6 ? 1 : 0, wake: 6.6 + hash(sd, 14) * 1.8 + (old ? -.4 : 0), bed: 22 + hash(sd, 15) * 1.8, out: hash(sd, 16) }
}
export const rest = day => (day - 1) % 7 > 4; // every life starts on a Monday
export function plan(sd, n, day) { // the day as a list of [hour, place]: home, work, away, cafe, shop or walk
  const J = JOBS[n.job], r = k => hash(sd * 31 + day, k), L = [[0, 'home']], sh = J.h.length ? J.h[(Math.floor(day / 7) + sd % 3 + 3) % J.h.length] : null, off = rest(day) || !sh, put = (h, p) => { if (h < 24) L.push([h, p]) };
  if (off) { const a = n.wake + 1.6 + r(1); if (r(2) < .75) { put(a, 'cafe'); put(a + 1.4, r(3) < .5 ? 'shop' : 'walk') } else put(a + .8, 'walk'); put(a + 3, 'home'); if (r(4) < .7 || n.old) { put(17.5 + r(5), 'walk'); put(19.3 + r(6), r(7) < .5 ? 'cafe' : 'home') } put(n.bed - .8, 'home'); return tidy(L) }
  const [a, b] = sh, w = J.at; if (a > 20) L.push([0, w], [b - 24, 'home'], [16.5 + r(1), r(2) < .5 ? 'shop' : 'walk'], [18.5, 'home'], [a, w]); else { if (a - n.wake > 1.4 && r(3) < .5) { put(a - 1.2, 'cafe') } put(a + (r(4) - .5) * .4, w); if (n.job == 'shop') { put(14.2, r(5) < .5 ? 'cafe' : 'home'); put(16.2, w) } if (w == 'home') { put(11 + r(6), 'cafe'); put(12.6, 'home') } put(b, r(7) < .4 ? 'shop' : r(7) < .75 ? 'walk' : 'cafe'); put(b + 1.6, 'home') } if (a > 20) L.splice(0, 1); return tidy(L)
}
const tidy = L => L.sort((a, b) => a[0] - b[0]).filter((v, i, A) => !i || A[i - 1][1] != v[1]);
export function now(L, h) { let i = L.length - 1; while (i > 0 && L[i][0] > h) i--; const p = L[i - 1] || L[L.length - 1]; return { p: L[i][1], from: i ? p[1] : L[i][1], since: i ? h - L[i][0] : 9, until: L[i + 1]?.[0] ?? 24 } } // where they should be, where they come from and for how long
export function story(sd, n, day) { const e = Math.floor((day + sd % 6 + 6) / 6), m = n.old ? LIVES.length : LIVES.length - 1, k = Math.floor(hash(sd, 100 + e) * m); return { id: e, k, s: Math.floor((day + sd % 6 + 6) % 6 / 2) } }
// ---- memory: r.m is a list of [deed, day, amount]
export function remember(r, k, day, v = 0) {
  const M = r.m ||= [], same = M.find(q => q[0] == k && q[1] == day); if (same) { same[2] = (same[2] || 0) + v; if (/talk|kind|asked|sorry/.test(k)) return false; same[3] = Math.min(2, (same[3] || 1) + .5); return true } M.push([k, day, v]); if (M.length > 14) { let i = 0, b = 1e9; M.forEach((q, j) => { const w = Math.abs(DEEDS[q[0]][0]) * .5 ** ((day - q[1]) / DEEDS[q[0]][1]); if (w < b) { b = w; i = j } }); M.splice(i, 1) } return true
}
export function weigh(q, day, n) { const [w, hl] = DEEDS[q[0]], f = w < 0 ? hl * n.mercy : hl, low = Math.abs(w) >= 20 ? .3 : 0; return w * (q[3] || 1) * Math.max(low, .5 ** ((day - q[1]) / f)) }
export function opinion(r, day, n) { let s = 0, t = 0; for (const q of r.m || []) { const v = weigh(q, day, n); if (q[0] == 'talk') t += v; else s += v } return Math.max(-100, Math.min(100, s + Math.min(14, t))) }
export function strongest(r, day, n, ok = () => true) { let b = null, bw = 0; for (const q of r.m || []) { const w = Math.abs(weigh(q, day, n)); if (w > bw && ok(q)) { bw = w; b = q } } return b }
export const owes = r => (r.m || []).reduce((a, q) => a + (q[0] == 'rob' ? q[2] || 0 : q[0] == 'paid' ? -(q[2] || 0) : 0), 0);
// what somebody has heard about you: neighbours who talk pass on what happened to them from the day after
export function hearsay(all, me, day, reach = 260) {
  let v = 0, top = null, b = 0; for (const r of all) { if (r === me || !r.h || !me.h || Math.hypot(r.h[0] - me.h[0], r.h[1] - me.h[1]) > reach) continue; const n = r.n_ ||= nature(r.sd, r.old); if (!n.gossip) continue; const q = strongest(r, day, n, q => DEEDS[q[0]][3] && day > q[1]); if (!q) continue; const w = weigh(q, day, n) * .3; v += w; if (Math.abs(w) > b) { b = Math.abs(w); top = [q[0], r.n] } } return { v: Math.max(-30, Math.min(20, v)), top }
}
export function trim(D, day, max = 90) { const K = Object.keys(D); if (K.length <= max) return; const w = k => D[k].f || D[k].v?.z || D[k].v?.h || D[k].v?.x ? 999 : Math.abs(opinion(D[k], day, D[k].n_ ||= nature(D[k].sd, D[k].old))) + 6 * .5 ** ((day - (D[k].l || 0)) / 6); K.sort((a, b) => w(a) - w(b)).slice(0, K.length - max).forEach(k => delete D[k]) }
