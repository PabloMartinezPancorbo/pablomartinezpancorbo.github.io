// The phone: strangers and friends call with favours and invitations, friendships grow, and one of them may become your partner
import { PLACES } from './landmarks.js';
import { CAST } from './people.js';
import { NAMES } from './street.js';
import { folk } from './folk.js';
import { HEADS } from './me.js';
import { hello, farewell } from './greet.js';
const $ = i => document.getElementById(i), pick = a => a[Math.random() * a.length | 0], hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), ROLES = ['local', 'tourist', 'office', 'artist'];
const ASK = {
  carry: ['My sister needs her glasses at {0} and I am stuck at work. €{1} if you take them.', 'I baked far too much. Could you take a box to {0}? There is €{1} in it for you.', 'I left the spare keys here and my flatmate is waiting at {0}. €{1} for you.'],
  ride: ['I am stranded at {0} with two suitcases. Could you take me to {1}?', 'I have an interview near {1} and not one taxi stops here. I am at {0}.'],
  meet: ['I am at {0} and the light is wonderful. Come over?', 'There is music at {0}. Shall we meet?', 'I have missed talking to you. Meet me at {0}?'],
}, fill = (s, ...a) => s.replace(/\{(\d)\}/g, (_, i) => a[i]);
export class Phone {
  constructor(G) { this.G = G; this.book = G.store.get().book || []; this.wait = 75; this.task = null; this.mate = null; this.ring = null; $('ans').onclick = () => this.answer(); $('dec').onclick = () => this.decline(); $('ph').onclick = () => this.open() }
  save() { this.G.store.set({ book: this.book.map(({ n, k, role, bond, spark, partner, look, sid }) => ({ n, k, role, bond, spark, partner, look, sid })) }) }
  get partner() { return this.book.find(c => c.partner) }
  add(c) { if (!this.book.includes(c)) { c.bond = Math.max(1, c.bond || 0); c.new = 0; this.book.push(c); this.G.toast('New friend: ' + c.n, 'Friends in Madrid: ' + this.book.length); this.G.morale(10) } this.save(); return c }
  from(o, spark) { const c = this.book.find(c => c.n == o.name && c.k == o.k) || { n: o.name, k: o.k, role: o.role, bond: 1, look: o.look?.me ? o.look : null }; if (spark) c.spark = 1; const r = this.G.locals.meet(o); if (r) { r.f = 1; c.sid = r.id; this.G.locals.did(o, 'talk') } return this.add(c) }
  grow(c, n = 1) { c.bond = Math.min(10, (c.bond || 0) + n); this.save() }
  far(lo, hi) { const p = this.G.pl; return pick(PLACES.filter(q => hyp(q, p) > lo && hyp(q, p) < hi)) || PLACES[0] }
  get busy() { const G = this.G; return this.task || this.mate || this.ring || G.room || G.street.on || G.stars || G.pl.down > 0 || G.pl.pass || G.career.on || G.hasJob() }

  // ---------- ringing
  incoming(c, kind) { this.ring = { c, kind: kind || (c.new ? pick(['carry', 'ride']) : Math.random() < (c.partner ? .75 : .55) ? 'meet' : pick(['carry', 'ride'])), t: 16, b: 0 }; $('call').hidden = false; $('cn').textContent = c.new ? this.G.tr('Unknown number') : c.n; $('cs').textContent = this.G.tr(c.partner ? 'Your partner is calling' : 'Incoming call') }
  hush() { this.ring = null; $('call').hidden = true; this.wait = 150 + Math.random() * 130 }
  decline() { this.hush() }
  answer() {
    const G = this.G, r = this.ring; if (!r || G.street.on) return; this.hush(); const c = r.c, no = { t: 'Sorry, I cannot right now' }; if (!G.pl.car) { G.heroPose = 4; G.hero.pose = 'phone' }
    const say = (s, op) => G.street.ask(c.n, s, op), go = () => {
      if (r.kind == 'meet') { const p = this.far(180, 1100); return say(fill(pick(ASK.meet), p.n), [{ t: 'I am on my way', f: () => this.start({ t: 'meet', c, p }) }, no]) }
      if (r.kind == 'carry') { const p = this.far(220, 1100), pay = 30 + hyp(p, G.pl) / 13 | 0; return say(fill(pick(ASK.carry), p.n, pay), [{ t: 'Of course, I will help', f: () => G.errand(p, pay, c.n, () => this.after(c)) }, no]) }
      const a = this.far(120, 800), b = pick(PLACES.filter(q => hyp(q, a) > 350 && hyp(q, a) < 1500)) || PLACES[1]; say(fill(pick(ASK.ride), a.n, b.n), [{ t: 'Of course, I will help', f: () => this.start({ t: 'ride', c, p: a, to: b, pay: 40 + hyp(a, b) / 11 | 0 }) }, no])
    }; c.new ? say('Hello, this is ' + c.n + '. Paca gave me your number. She says you always help.', [{ t: 'What do you need?', f: go }, no]) : go()
  }
  after(c) { const G = this.G; this.grow2(c); setTimeout(() => { if (G.street.on || G.room) return this.book.includes(c) || this.add(c); G.street.ask(c.n, 'You are a star. I will not forget this.', this.book.includes(c) ? [{ t: 'Any time' }] : [{ t: 'Shall we be friends?', f: () => this.add(c) }, { t: 'Any time' }]) }, 900) }
  grow2(c) { if (this.book.includes(c)) this.grow(c); else c.bond = 1 }

  // ---------- the contact list
  open() {
    const G = this.G; if (G.px) return G.px.open(); if (G.street.on || !G.run || G.pl.down > 0) return; const B = this.book.slice().sort((a, b) => (b.partner || 0) - (a.partner || 0) || b.bond - a.bond).slice(0, 12);
    if (!G.pl.car) { G.heroPose = 1; G.hero.pose = 'text' } G.street.ask('Phone', B.length ? 'Who do you want to call?' : 'No contacts yet. Chat with people or help those who call you.', [...B.map(c => ({ t: c.n, s: c.partner ? 'your partner' : '♥'.repeat(Math.min(5, Math.ceil(c.bond / 2))), f: () => this.contact(c) })), { t: 'Money and property', s: G.tr('€' + Math.floor(G.funds()).toLocaleString('en')), f: () => G.eco.menu() }, { t: 'Ubort', s: 'a car in half a minute', f: () => G.rides.order('ubort') }, { t: 'Call a taxi', f: () => G.rides.order('taxi') }, { t: 'Emergency: 112', f: () => G.social.call() }, { t: 'Close' }], 'tall')
  }
  contact(c) {
    const G = this.G, free = !this.task && !this.mate && !G.room; if (!G.pl.car) { G.heroPose = 1; G.hero.pose = 'phone' } G.street.ask(c.n, pick(['Hey, it is you! What is up?', 'I was just thinking about you.', 'Tell me, I have a minute.']), [...(free ? [{ t: 'Shall we meet somewhere?', f: () => { const L = PLACES.filter(p => hyp(p, G.pl) > 60).sort((a, b) => hyp(a, G.pl) - hyp(b, G.pl)).slice(0, 5); G.street.ask(c.n, 'Lovely idea. Where?', [...L.map(p => ({ t: p.n, f: () => this.start({ t: 'meet', c, p }) })), { t: 'Not now' }]) } }, { t: 'Come to where I am', f: () => this.join(c) }, { t: 'Do you need help with anything?', f: () => { this.incoming(c, pick(['carry', 'ride'])); this.answer() } }] : []),
      { t: 'I just wanted to hear your voice', f: () => { if (!(G.now - c.heard < 240000)) { c.heard = G.now; this.grow(c); G.morale(5) } G.toast(c.n, 'You talk for a while and laugh a lot') } }, { t: c.partner ? 'Break up' : 'Delete this contact', f: () => G.street.ask(c.n, 'Are you sure?', [{ t: 'Yes', f: () => { if (c.partner) { c.partner = 0; c.spark = 0; c.bond = 2; G.toast(c.n, 'You are friends now') } else { this.book.splice(this.book.indexOf(c), 1); const r = G.locals.D[c.sid]; if (r) r.f = 0 } if (this.mate?.c === c) this.bye(); this.save() } }, { t: 'No' }]) }, { t: 'Hang up' }])
  }

  // ---------- meeting, driving people, walking together
  start(k) { const G = this.G; k.g = G.snap(k.p); k.T = 480; this.task = k; G.setGoal({ x: k.g.x, z: k.g.z }); G.toast(k.c.n, 'Follow the yellow marker'); G.hint() }
  text() { const k = this.task, m = this.mate; return k ? k.t == 'meet' ? `Meet ${k.c.n}: ${k.p.n}` : k.on ? `Take ${k.c.n} to ${k.to.n}` : `Pick up ${k.c.n}: ${k.p.n}` : m?.to ? `Go with ${m.c.n}: ${m.to.n}` : this.G.tales?.text() || '' }
  body(c, x, z) { const G = this.G, k = G.people.src[c.k] ? c.k : pick(CAST), o = G.life.addPed(k, x, z, c.look || undefined); o.name = c.n; o.role = c.role; o.npc = 1; o.hp = 70; o.cash = 0; G.locals.adopt(o, c); return o }
  fail(why) { const G = this.G, k = this.task; if (!k) return; if (k.o && !k.o.gone) { k.o.stay = 0; k.o.npc = 0; k.o.mate = k.o.follow = 0 } if (k.on) this.mate = null; this.task = null; G.setGoal(null); G.toast(k.c.n, why); if (k.c.bond > 1) this.grow(k.c, -1); G.hint() }
  met() { const G = this.G, k = this.task, o = k.o; o.stay = 0; this.walk(o, k.c); if (k.t == 'ride') { k.on = 1; k.T = 600; k.g = G.snap(k.to); G.setGoal({ x: k.g.x, z: k.g.z }); G.street.say(o, 'You came! Thank you.', 4); G.toast('Take ' + k.c.n + ' to ' + k.to.n, 'Get into any vehicle and they will join you') } else { this.task = null; G.setGoal(null); this.grow(k.c); this.menu(k.c.partner ? 'There you are! Come here, give me a hug.' : 'You made it! It is good to see you.') } G.hint() }
  walk(o, c) { o.mate = 1; o.follow = 1; o.pose = null; o.idle = 0; this.mate = { o, c, done: new Set(), in: null } }
  join(c) { const G = this.G, p = G.pl, a = Math.atan2(G.fwd.x, G.fwd.z) + Math.PI, q = G.space.foot(p.x + Math.sin(a) * 22, p.z + Math.cos(a) * 22); this.walk(this.body(c, q.x, q.z), c); G.toast(c.n + ' is on the way', 'They will walk up to you') }
  board(o) { this.G.life.drop(o); this.mate.in = 1; this.G.street.say(o, '', 0) }
  bye(line) { const m = this.mate; if (!m) return; this.mate = null; const o = m.o; if (o && !o.gone) { o.mate = o.follow = 0; o.npc = 0; o.pose = null; if (line) this.G.street.say(o, line, 4); this.G.life.goal(o) } this.G.hint() }
  update(dt) {
    const G = this.G, p = G.pl, v = p.car || p, k = this.task, m = this.mate, slow = Math.hypot(p.car?.vx || 0, p.car?.vz || 0) < 4;
    if (this.ring) { const r = this.ring; if ((r.t -= dt) < 0) { const n = r.c.new ? 'Unknown number' : r.c.n; this.hush(); G.toast('Missed call', n) } else if ((r.b -= dt) < 0) { r.b = 2.4; G.snd.chime([988, 1245, 988, 1245]) } } else if (!this.busy && (this.wait -= dt) < 0) this.incoming(this.caller());
    if (m) { if (m.in && !p.car) { const q = G.space.foot(p.x - Math.cos(p.yaw) * 1.2, p.z + Math.sin(p.yaw) * 1.2); m.o = this.body(m.c, q.x, q.z); Object.assign(m.o, { mate: 1, follow: 1 }); m.in = null } else if (!m.in) { const d = hyp(m.o, p); if (m.o.gone || d > 45 && !p.car) { if (!m.o.gone) G.life.drop(m.o); const q = G.space.foot(p.x - G.fwd.x * 5, p.z - G.fwd.z * 5); m.o = this.body(m.c, q.x, q.z); Object.assign(m.o, { mate: 1, follow: 1 }) } }
      if (m.to && Math.min(hyp(m.to, v) - 14, hyp(m.g, v)) < 14 && slow) { const n = m.to.n; m.to = null; G.setGoal(null); this.grow(m.c); G.morale(10); G.toast(n, m.c.n + ' loves being here with you'); G.hint() } }
    if (!k) return; if ((k.T -= dt) < 0) return this.fail('You were too late. They had to leave'); const d = hyp(k.g, v); if (k.on) { if (!this.mate) return this.fail('You were too late. They had to leave'); if (d < 15 && slow && (this.mate.in || hyp(this.mate.o, p) < 14)) { const c = k.c; if (this.mate.in) { const q = G.space.foot(v.x + 2.4, v.z + 1); this.mate.o = this.body(c, q.x, q.z) } this.task = null; this.bye('You came! Thank you.'); G.setGoal(null); G.cash(k.pay); G.toast('Job done', `${c.n}  +€${k.pay}`); this.after(c); G.hint() } return }
    if (!k.o && d < 110) { const q = G.space.foot(k.g.x - k.g.tz * (k.g.e.w + 2.4), k.g.z + k.g.tx * (k.g.e.w + 2.4)), o = k.o = this.body(k.c, q.x, q.z); o.stay = 1; o.pose = 'phone'; G.setGoal({ x: o.x, z: o.z }) } if (k.o?.gone) k.o = null; if (k.o && (p.car ? k.t == 'ride' && slow && hyp(k.o, v) < 9 : hyp(k.o, p) < 2.6)) this.met()
  }
  caller() { const B = this.book; if (!B.length || (B.length < 8 && Math.random() < .35)) { const w = folk(this.G), k = w.k, n = !B.some(c => c.n == w.o.call) ? w.o.call : pick(NAMES[HEADS[k] == 'f' ? 'f' : 'm'].filter(n => !B.some(c => c.n == n))) || 'Alex'; return { n, k, look: w.look, role: pick(ROLES), bond: 0, new: 1 } } const P = this.partner; return P && Math.random() < .5 ? P : pick(B) }

  // ---------- together
  options(p) { const m = this.mate; return m && !m.c.tmp && !m.in && !m.o.gone && hyp(m.o, p) < 3 ? [{ k: 'E', t: 'With ' + m.c.n, f: () => this.menu() }] : [] }
  menu(line) {
    const G = this.G, m = this.mate; if (!m) return; const c = m.c, o = m.o, D = m.done; if (this.task?.on) return G.street.ask(c.n, 'Shall we go? I am in a bit of a hurry.', [{ t: 'Of course' }]); const once = (k, t, s, f) => D.has(k) ? [] : [{ t, s, f: () => { D.add(k); f() } }], both = (pose, a, b, x = 8) => { G.hero.pose = pose; G.heroPose = 6; o.pose = pose; o.stay = 1; setTimeout(() => { o.stay = 0; o.pose = null }, 5500); this.grow(c); G.morale(x); G.toast(a, b) }, out = (cost, h, a, b, eat) => { if (!G.pay(cost)) return; G.fadeTo(() => { G.passTime(h); if (eat) { G.food = Math.min(100, G.food + eat); G.water = Math.min(100, G.water + eat) } this.grow(c); G.morale(14); G.toast(a, b) }) };
    G.street.ask(c.n, line || pick(['What shall we do?', 'I like walking around with you.', 'Madrid is better in company.']), [
      ...hello(G, Object.assign(o, { love: !!(c.partner || c.spark) }), 1, () => { if (!D.has('hello')) { D.add('hello'); this.grow(c) } this.menu() }, !D.size), ...once('photo', 'Take a photo together', '', () => both('photo', 'Click!', 'A good one. Both with your eyes open')), ...once('dance', 'Dance', '', () => both('dance', 'Dancing in the street', 'Nobody is watching. Well, everybody is')),
      ...once('coffee', 'Have a coffee together', '€6', () => out(6, .6, 'Coffee for two', 'You put the world to rights', 20)), ...once('dinner', 'Have dinner together', '€32', () => out(32, 1.5, 'Dinner for two', 'Vegan tapas and a very long chat', 70)), ...once('film', 'Watch a film together', '€18', () => out(18, 2, 'A film together', 'You disagree about the ending')),
      { t: 'Let us go somewhere', f: () => { const L = PLACES.filter(p => hyp(p, G.pl) > 90).sort((a, b) => hyp(a, G.pl) - hyp(b, G.pl)).slice(0, 6); G.street.ask(c.n, 'Lovely idea. Where?', [...L.map(p => ({ t: p.n, f: () => { m.to = p; const g = m.g = G.snap(p); G.setGoal({ x: g.x, z: g.z }); G.hint() } })), { t: 'Not now' }]) } }, { t: 'Have a proper chat', f: () => { o.rap = Math.max(o.rap || 0, 2); o.known = 1; G.social.chat(o) } },
      ...(!c.partner && !this.partner && c.role != 'student' && c.bond > 2 ? c.spark ? c.bond > 4 ? once('ask', 'Will you be my partner?', '', () => { c.partner = 1; this.save(); G.morale(30); G.street.ask(c.n, 'Yes! I thought you would never ask.', [{ t: '♥', f: () => both('laugh', 'You are a couple now', 'You and ' + c.n, 20) }]) }) : [] : once('flirt', 'Flirt', '', () => { if (Math.random() < .25 + c.bond * .07) { c.spark = 1; this.grow(c); G.street.ask(c.n, 'I was hoping you would say something like that.', [{ t: '♥' }]) } else G.street.ask(c.n, 'I love our friendship just as it is.', [{ t: 'Of course. Thank you for being honest' }]) }) : []),
      { t: 'Say goodbye', f: () => farewell(G, o, 1, () => this.bye('See you soon! Call me.')) }], 'tall')
  }
}
