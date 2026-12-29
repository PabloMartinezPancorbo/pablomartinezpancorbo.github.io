// Life between strangers: proper conversations, robbery, the odd violent person or thief, and the 112 emergency line
import { Vehicle } from './traffic.js';
import { hello, farewell } from './greet.js';
import { arrest } from './arrest.js';
import { Rescue, person, rear } from './rescue.js';
const pick = a => a[Math.random() * a.length | 0], hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const ODDS = { violent: 1 / 120, thief: 1 / 80 }; // per person met
const SAY = {
  day: ['Honestly? Better now. Nobody ever asks.', 'Long. My boss discovered the word "urgent".', 'Lovely. I found a seat in the sun and nobody has taken it.'],
  job: { local: ['I run a small shop. Thirty years behind the same counter.', 'I am retired. It is a full-time job.'], tourist: ['I am on holiday! At home I repair lifts.', 'I teach geography. Now I am checking it is all still here.'], student: ['I study architecture. I sleep in theory.', 'Medicine, third year. Please do not show me any rashes.'], office: ['Spreadsheets. If you dream of cells, that is me.', 'I work in insurance. Drive carefully, please.'], artist: ['I paint rooftops. The pigeons are my critics.', 'I play in a band. You have not heard of us. Yet.'] },
  from: ['From here, from Chamberí. Fourth generation of complaining about the heat.', 'From a village in Extremadura. There are more storks than people.', 'From far away. But Madrid does not ask, that is what I like.'],
  love: ['The sky. Look up at eight in the evening and tell me I am wrong.', 'That at midnight there are grandparents and babies in the square.', 'That nobody is from here, so everybody is.'],
  fun: ['My flat is so small that when I put the key in, I break the window.', 'I told the waiter I was in a hurry. He is still laughing.', 'A pigeon stole my sandwich. Vegan. It looked disappointed.'],
  you: ['Really? You should write that down.', 'I like you. You listen, and that is rare.', 'You have an interesting face for that story.'],
  warm: ['Ha! That is sweet. Go on.', 'You are making me blush. Stop. No, do not stop.', 'Smooth. Did you practise that?'],
  no: ['You are kind, but I have a partner.', 'I am flattered, but no, thank you.', 'I would rather just talk, if that is all right.'],
  yes: ['A coffee? I would love to. Here is my number.', 'Yes. Saturday, at the door of the Retiro. Do not be late.'],
  rough: ['What are you looking at?', 'This is my street. Move.', 'Wrong day to talk to me.'],
};
export class Social {
  constructor(G) { this.G = G; this.aid = null; this.jobs = [] }
  mark(o) { const r = Math.random(); o.bad = r < ODDS.violent ? 'violent' : r < ODDS.violent + ODDS.thief ? 'thief' : null; return o }
  bad() { return this.G.life.peds.filter(o => o.bad && o.wanted && !o.down && !o.held) }

  // ---------- a proper chat: topics open one another, and trust opens the rest
  chat(o) {
    const G = this.G, S = G.street; S.who(o); if (o.drunk) return S.talk(o); if (o.bad != 'violent') { G.locals.meet(o); if (G.locals.cold(o)) return G.locals.chat(o) } if (o.bad == 'violent') { S.say(o, pick(SAY.rough), 3); this.start(o, 'me'); return } o.rap ??= 0; o.done ??= new Set();
    const line = (s, op) => { S.say(o, s, 5); S.with = o; o.talking = 1; o.pose = 'talk'; S.ask(o.name, s, op) }, back = { t: 'Go on', f: () => menu() }, end = () => { o.pose = null; S.say(o, pick(['Likewise. Take care!', 'See you around!']), 3); if (o.rap > 1) G.morale(3) }, bye = { t: 'It was nice talking to you', f: () => o.rap > 2 || o.friend || o.known ? farewell(G, o, o.friend || o.known, end) : end() };
    const topic = (k, t, reply, after) => o.done.has(k) ? [] : [{ t, f: () => { o.done.add(k); line(reply(), after || [back, bye]) } }], up = (t, n, r) => ({ t, f: () => { o.rap += n; o.pose = n > 0 ? 'laugh' : 'talk'; line(r, [back, bye]) } });
    const flirt = () => line(pick(SAY.warm), [{ t: 'Would you like to get a coffee some day?', f: () => { if (Math.random() < .25 + .12 * o.rap) { o.done.add('flirt'); o.rap += 2; G.morale(15); line(pick(SAY.yes), [{ t: 'See you then', f: () => this.friend(o, 1) }]) } else refuse() } }, { t: 'I just wanted to make you smile', f: () => { o.rap++; o.done.add('flirt'); line('Well, it worked.', [back, bye]) } }]);
    const refuse = () => { o.done.add('flirt'); line(pick(SAY.no), [{ t: 'Of course. Thank you for being honest', f: () => { o.rap++; menu() } }, bye]) };
    const menu = () => line(o.rap > 2 ? 'I am enjoying this. What else?' : pick(['Tell me.', 'I have a few minutes.', 'Go ahead, I am listening.']), [
      ...topic('day', 'How is your day going?', () => pick(SAY.day), [up('I am all ears if you want to tell me more', 1, 'Thank you. That already helps.'), up('Mine is worse', -1, 'Ah. A competition.')]),
      ...topic('job', 'What do you do?', () => G.locals.job(o) || pick(SAY.job[o.role] || SAY.job.local), [up('That sounds fascinating', 1, 'Finally, somebody says it!'), back]),
      ...G.locals.topics(o, (s, m) => line(s, [...(m || []), back, bye])).slice(0, 3), ...topic('from', 'Where are you from?', () => o.tour ? o.tour.from : pick(SAY.from)), ...topic('love', 'What do you love about Madrid?', () => { o.rap++; return pick(SAY.love) }), ...topic('fun', 'Tell me something funny', () => { o.rap++; return pick(SAY.fun) }), ...topic('you', 'Tell them about yourself', () => { o.rap++; return pick(SAY.you) }),
      ...(o.rap > 1 && !o.known && !o.done.has('flirt') && o.role != 'student' && !o.soul?.v?.b ? [{ t: 'Flirt', f: () => line('Oh? What is that look?', [{ t: 'You have a wonderful smile', f: () => Math.random() < .3 + .15 * o.rap ? flirt() : refuse() }, { t: 'Are you always this charming?', f: () => Math.random() < .3 + .15 * o.rap ? flirt() : refuse() }, { t: 'Nothing, forget it', f: () => menu() }]) }] : []),
      ...(o.rap > 2 && !o.friend && !o.known ? [{ t: 'Shall we be friends?', f: () => line('We already are. Write down my number.', [{ t: 'Perfect, thank you', f: () => this.friend(o) }]) }] : []), ...hello(G, o, o.friend || o.known, () => menu()), bye]);
    const mem = G.locals.open(o); if (mem) o.rap = Math.max(o.rap, 1); G.locals.did(o, 'talk'); line(mem || pick(['Hello! Yes?', 'Good day. Do we know each other?', 'Hi there. You look friendly.']), [...hello(G, o, o.friend || o.known, () => menu(), 1), { t: 'I just felt like talking to someone', f: () => { o.rap++; menu() } }, { t: 'Do you have a moment?', f: () => menu() }, bye])
  }
  friend(o, spark) { if (o.friend && !spark) return; o.friend = 1; o.pose = null; this.G.phone.from(o, spark) }

  // ---------- robbery by the player
  rob(o) {
    const G = this.G, S = G.street; S.who(o); G.hero.punch = .3; if (!o.robbed) G.locals.did(o, 'rob', o.cash || 1); if (o.robbed) return S.say(o, 'You already took everything!', 3); o.robbed = 1; G.crime(1.5); G.toast('Robbery', 'The police are on their way'); if (o.bad == 'violent' || o.brave && Math.random() < .7) { S.say(o, pick(['Say it again. I dare you.', 'Big mistake.']), 3); o.fight = 1; o.brave = 1; return }
    const n = o.cash || 1; o.cash = 0; S.say(o, 'Take it! Please, just go!', 3); G.cash(n); G.ev('pick'); S.scare(o, 9); setTimeout(() => G.toast('Got away with it', '€' + n + ' from ' + o.name), 1500)
  }

  // ---------- the few who look for trouble
  start(o, foe) { const G = this.G; o.wanted = 1; o.seen = 1; o.pose = null; o.idle = 0; if (foe == 'me' && o.bad == 'violent') { o.fight = 1; o.brave = 1; o.hp = 90; G.street.say(o, pick(SAY.rough), 3); G.toast('Watch out!', 'Someone violent is coming at you. Defend yourself, run or call 112'); return } o.foe = foe; if (foe != 'me') { foe.idle = 6; foe.stay = 1; if (o.bad == 'violent') G.toast('A fight nearby', o.name + ' is attacking someone. Step in or call 112') } }
  brain(o, dt) {
    const G = this.G, p = G.pl, L = G.life; G.street.who(o); if (o.down || o.held || o.sick) return; if (!o.seen) { const d = hyp(o, p); if (d > 24 || p.down > 0 || (o.wait = (o.wait ?? 1.5 + Math.random() * 3) - dt) > 0) return; const near = L.peds.filter(q => q !== o && !q.down && !q.npc && !q.stay && !q.bad && q.k != 'cop' && hyp(q, o) < 16).sort((a, b) => hyp(a, o) - hyp(b, o))[0]; if (!p.car && !p.pass && d < 16 && (!near || Math.random() < .5)) this.start(o, 'me'); else if (near) this.start(o, near); return }
    const f = o.foe; if (!f) return; const me = f == 'me', q = me ? p : f; if (me && (p.car || p.down > 0) || !me && (f.gone || f.down)) { if (!me) f.stay = 0; o.foe = null; return } if (hyp(q, o) > 1.35 || (o.pt = (o.pt ?? .5) - dt) > 0) return; o.pt = 1 + Math.random() * .5; o.punch = .34;
    if (o.bad == 'violent') { o.side = !o.side; f.hurt = .3; f.hp = (f.hp ?? 60) - 22; G.snd.burst(0, .1, 210, .5); G.street.say(f, pick(['¡Socorro!', 'Help!', '¡Policía!']), 2); if (f.hp <= 0) { f.stay = 0; L.knock(f, Math.sin(o.yaw) * 2, Math.cos(o.yaw) * 2); f.sick = 1; o.foe = null; o.life = 0; G.toast('Someone is badly hurt', 'Call 112 for an ambulance') } return }
    let n; if (me) { n = Math.min(60, Math.ceil(G.money * .25)); G.cash(-n); G.toast('Stop, thief!', o.name + ' has taken €' + n + '. Catch them or call 112'); G.shake(.15) } else { G.street.who(f); n = f.cash || 10; o.vic = f; f.cash = 0; f.stay = 0; G.street.say(f, '¡Ladrón! ¡Al ladrón!', 4); G.toast('A thief!', o.name + ' has robbed someone. Catch them or call 112') } o.loot = n; o.own = me; o.foe = null; o.runner = 1; o.life = 0; G.justice?.hunt(o)
  }
  caught(o, who) { const G = this.G; if (!o.bad) return; { const v = o.vic || (o.foe && o.foe != 'me' ? o.foe : null); if (!who && v && !v.gone && !v.down) G.locals.did(v, 'saved'); o.vic = null } const n = o.loot || 0; o.loot = 0; o.runner = 0; o.fight = 0; o.foe = null; o.wanted = 0; o.held = 1; if (n && o.own) { G.cash(n); G.toast(who || 'You caught the thief', 'You got back your €' + n) } else { const r = who ? 10 : 25; G.cash(r); G.toast(who || (o.bad == 'thief' ? 'You caught the thief' : 'You stopped them'), 'A grateful neighbour gives you €' + r) } G.morale(8) }
  options(p, a) { const o = []; for (const q of this.G.life.peds) if (q.bad == 'thief' && q.runner && !q.down && hyp(q, p) < 2.3) { o.push({ k: 'E', t: 'Catch the thief', f: () => { this.G.life.knock(q, 0, 0); this.caught(q) } }); break } const v = this.aid; if (v?.type == 'ambulance' && v.arrived && hyp(v, p) < 7 && this.G.pl.hp < 99.5) o.push({ k: 'E', t: 'Get in the ambulance', f: () => this.hospital() }); return o }

  // ---------- 112
  call() { const G = this.G; if (G.room || G.pl.down > 0 || G.pl.pass || G.street.on || !G.run) return; if (this.aid) return G.toast('112', 'Help is already on its way'); G.heroPose = 3; if (!G.pl.car) G.hero.pose = 'phone'; G.street.ask('112, what is your emergency?', 'Police and ambulances are free. Stay where you are.', [{ t: 'Send the police', f: () => this.send('police') }, { t: 'I need an ambulance', f: () => this.send('ambulance') }, { t: 'Sorry, wrong number' }]) }
  send(type) {
    const G = this.G, p = G.pl; if (type == 'police' && G.stars) { G.toast('112', 'We know exactly where you are.'); G.life.ct = 0; G.last = G.now; return }
    const L = G.net.near(p.x, p.z, 170).filter(v => { const d = Math.hypot(v[2] - p.x, v[3] - p.z); return d > 70 && v[0].w > 1.9 }).sort(() => Math.random() - .5); let v; for (const [e, s] of L) { const q = G.net.at(e, s, 0), y = Math.atan2(q.tx, q.tz); if (!G.space.vehicle(q.x, q.z, y, 5.4, 2)) continue; v = new Vehicle(G, type, '', q.x, q.z, y); break } if (!v) { const q = G.space.spot(p.x + 30, p.z, G.garage.types[type].s); v = new Vehicle(G, type, '', q.x, q.z, q.yaw) }
    Object.assign(v, { ai: 'aid', keep: 1, age: 0, at: { x: p.x, z: p.z } }); G.life.cars.push(v); this.aid = v; G.toast(type == 'police' ? 'The police are on their way' : 'An ambulance is on its way', 'Stay close. It appears on your map')
  }
  drive(v, dt) { // called for the responding vehicle each frame
    const G = this.G, L = G.life; v.age += dt; if (!v.arrived) { if (!G.pl.car && hyp(G.pl, v.at) > 12) v.at = { x: G.pl.x, z: G.pl.z }; L.cop(v, dt, v.at); if (hyp(v, v.at) < 13 && Math.hypot(v.vx, v.vz) < 6) this.arrive(v); else if (v.age > 13 && hyp(v, v.at) > 26 && L.far(v.x, v.z, 40)) L.closer(v, v.at, 26); } else { v.drive(dt, v.v > .3 ? -1 : 0, 0, 0); if (!v.busy && (v.stay -= dt) < 0) this.leave(v) }
  }
  arrive(v) {
    const G = this.G, L = G.life; v.arrived = 1; v.stay = 26; v.crew = []; if (v.type == 'police') { const T = this.bad().sort((a, b) => hyp(a, v) - hyp(b, v)).filter(o => hyp(o, v) < 130); for (const s of [1, -1]) { const o = L.addPed('cop', v.x + Math.cos(v.yaw) * 1.8 * s, v.z - Math.sin(v.yaw) * 1.8 * s); o.npc = 1; o.hunt = T.length ? T[s > 0 ? 0 : T.length - 1] : null; if (!o.hunt) { o.stay = 1; v.stay = 9 } v.crew.push(o) } G.street.say(v.crew[0], T.length ? 'We see them. Stay back!' : 'All quiet here. Call us if they come back.', 5); G.toast('The police have arrived', T.length ? 'They are going after them' : 'They found nobody to arrest') }
    else { if (this.treat(v)) G.toast('The paramedics are here', 'Give them room to work'); else G.toast('The ambulance is here', G.pl.hp < 99.5 ? 'Walk up to it and get in' : 'You look perfectly healthy'); if (G.pl.hp > 99.5) v.stay = 7 }
  }
  treat(v) { const G = this.G, L = G.life, o = L.peds.filter(o => o.sick && !o.npc && !o.gone && hyp(o, v) < 45).sort((a, b) => hyp(a, v) - hyp(b, v))[0]; if (!o) return 0; const h = rear(v), [x, z] = h(), A = v.team?.[0] || person(G, x + Math.cos(v.yaw) * 1.4, z - Math.sin(v.yaw) * 1.4), B = v.team?.[1] || person(G, x, z); v.team = [A, B]; v.crew = [A, B]; A.g.visible = B.g.visible = true; v.busy = 1; this.jobs.push(new Rescue(G, o, A, B, h, ok => { v.busy = 0; if (ok) { if (!(o.soul?.m || []).some(q => /hit|car/.test(q[0]) && G.locals.day - q[1] < 2)) G.locals.did(o, 'saved'); G.morale(12); G.toast('The patient is on board', 'You may have saved a life') } if (!this.treat(v)) { A.g.visible = B.g.visible = false; v.stay = 2 } })); return 1 }
  leave(v) { const G = this.G; for (const o of [...(v.crew || []), ...(v.taken || [])]) if (!o.gone) G.life.drop(o); const r = G.net.nearest(v.x, v.z); Object.assign(v, { ai: 'traffic', keep: 0, e: r.e, sE: r.s, lane: r.e.nl - 1, spd: 0, cruise: 1, wait: 0, nx: G.life.next(r.e) }); this.aid = null }
  hospital() { const G = this.G, v = this.aid; this.aid = null; G.toHospital({ why: 'You called 112 and they brought you here.', hp: Math.max(20, G.pl.hp) }); setTimeout(() => v.dispose(), 700) }
  update(dt) {
    const G = this.G, p = G.pl; if (this.jobs.length) { for (const j of this.jobs) j.update(Math.min(dt, .1)); this.jobs = this.jobs.filter(j => !j.over) } for (const o of G.life.peds) if (o.bad) this.brain(o, dt); const v = this.aid; if (v?.dead) this.aid = null; else if (v?.type == 'police' && v.arrived) for (const o of v.crew) { const t = o.hunt; if (!t || o.act) continue; if (t.gone || t.held) { o.hunt = this.bad().find(q => hyp(q, o) < 90) || null; if (!o.hunt) { o.stay = 1; v.stay = Math.min(v.stay, v.crew.some(c => c.act) ? 9 : 5) } } else if (hyp(o, t) < 1.5) { if (!t.down) { v.stay = Math.max(v.stay, 10); (v.taken ||= []).push(t); arrest(G, o, t, { keep: 1 }) } this.caught(t, 'Arrested') } }
    if (p.hp < 30 && !this.warned && p.hp > 0 && !(p.down > 0)) { this.warned = 1; G.toast('You are badly hurt', 'Call 112 and an ambulance will pick you up') } if (p.hp > 60) this.warned = 0
  }
}
