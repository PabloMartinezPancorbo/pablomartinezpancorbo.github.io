// The life of the player in the game: watches what happens, writes the diary, offers contracts and shows it all on the phone. The rules are in course.js.
import { CAREERS } from './careers.js';
import { WAGE, CHAPTERS, DIARY, wage, left, sign, shift, strike, goals, advance, write, ending } from './course.js';
import { grade } from './ladder.js';
const nameOf = id => CAREERS.find(c => c.id == id)?.n || '';
export class Path {
  constructor(G) { this.G = G; this.t = 1; this.ask = null }
  get S() { return this.G.eco.S }
  facts() {
    const G = this.G, S = this.S, D = Object.values(G.locals.D), own = S.homes.filter(h => h.own).length; return { shifts: Object.values(G.career.lv).reduce((a, b) => a + b, 0), acc: Math.floor(S.acc), known: D.filter(r => r.m?.length || r.f).length, job: S.job ? 1 : 0, level: S.job ? Math.max(S.job.w + 1, [1, 1, 2, 2, 2, 4, 5][grade(G.career, S.job.id)]) : 0, biz: S.biz.length, fit: S.biz.some(b => b.lv > 0) ? 1 : 0, home: S.homes.some(h => !h.let) ? 1 : 0, own, likes: D.filter(r => (r.m?.length || r.f) && G.locals.view(r) >= 24).length, hired: D.filter(r => r.v?.z).length, worth: Math.floor(G.eco.worth()), helped: (S.life?.h || []).length, late: S.homes.some(h => h.late) || S.cars.some(c => c.late) ? 1 : 0, mate: G.phone.partner ? 1 : 0, kids: (S.kids || []).length, jail: S.life?.j || 0 } }
  update(dt) {
    const G = this.G; if ((this.t -= dt) > 0) return; this.t = 2; const S = this.S, f = this.facts(); if (!S.life) { S.life = { ch: 0, log: [] }; while (advance(S, f)); this.p = f } const p = this.p || f; this.p = f; const w = (k, a) => { write(S, k, a); this.dirty = 1 }; /* the diary writes itself, by comparing today with a moment ago */
    if (f.own > p.own) w('own'); else if (f.home > p.home) w('home'); if (f.home < p.home && !f.home) w('lost'); if (f.biz > p.biz) w('biz'); if (f.mate > p.mate) w('mate'); if (f.mate < p.mate) w('alone'); if (f.kids > p.kids) w('kid');
    if (advance(S, f)) { w('ch'); const n = S.life.ch; G.morale(20); if (n >= CHAPTERS.length) this.end = 1; else G.eco.note = [1.5, 'A new chapter: ' + G.tr(CHAPTERS[n][0]), 'The bank trusts you more. Look at My life, on your phone'] }
    if (this.dirty) { this.dirty = 0; G.eco.save() } if (G.street.on || G.pl.car || G.stars || G.career.on || G.pl.down > 0 || G.phone.ring) return; if (this.end) { this.end = 0; return this.tale() } if (this.fork) { this.fork = 0; if (G.career.C) return G.career.fork() } if (this.ask) { const id = this.ask; this.ask = null; this.offer(id) } }
  done(id) { // a shift is over
    const G = this.G, S = this.S; if (shift(S, id)) { G.eco.note = [3, 'A pay rise!', `€${wage(S.job)} a day from now on`]; G.morale(12) } else if (!S.job && WAGE[id] && grade(G.career, id) >= 2) this.ask = id; G.eco.save() }
  offer(id, back) { const G = this.G, S = this.S, w = wage({ id, w: 0 }); G.street.ask('They want to keep you', `${G.tr(nameOf(id))}: €${w} a day, paid into your account. You must do at least one shift a week.` , [{ t: 'Sign the contract', f: () => { sign(S, id); G.career.worth(); write(S, 'contract'); G.eco.save(); G.morale(10); G.snd.chime([523, 659, 784]); G.toast('You have a contract', 'With it the bank will talk to you about a mortgage', 'big') } }, { t: 'Not for now', f: back }]) }
  rose() { write(this.S, 'up'); this.G.morale(12); this.G.eco.save() }
  left() { write(this.S, 'quit'); this.G.eco.save() }
  sacked() { write(this.S, 'sack') }
  helped(r) { const L = this.S.life; if (!L || (L.h ||= []).includes(r.id)) return; L.h.push(r.id); write(this.S, 'help', r.n) }
  jailed() { const S = this.S, L = S.life; if (!L) return; L.j = (L.j || 0) + 1; write(S, 'jail'); if (strike(S)) { write(S, 'sack'); this.G.eco.note = [6, 'You have lost your job', 'They did not like seeing you in handcuffs'] } this.G.eco.save() }
  tale() { const G = this.G, S = this.S; G.street.ask('A good life', new String(ending(S, this.facts()).map(s => G.tr(s)).join(' ')), [{ t: 'Carry on living' }], 'tall') }
  page(H) { // My life, on the phone
    const G = this.G, S = this.S, L = S.life || { ch: 0, log: [] }, f = this.facts(), d = H.frame('My life'), p = (s, b) => { const e = document.createElement('div'); e.className = 'pp'; e.textContent = G.tr(s); if (b) e.style.fontWeight = 700; d.append(e) }; const g = goals(S, f); if (g.length) { p(`Chapter ${L.ch + 1} of ${CHAPTERS.length}`); p(CHAPTERS[L.ch][0], 1); H.list(d, g.map(q => ({ t: q.t, s: new String(q.ok ? '✓' : q.b > 1 ? q.a.toLocaleString('en') + ' / ' + q.b.toLocaleString('en') : '·') }))) } else { p('A good life', 1); H.list(d, [{ t: 'Read the story again', f: () => { H.close(); this.tale() } }]) }
    p('Work', 1); const j = S.job; H.list(d, j ? [{ t: nameOf(j.id), s: G.career.rank(j.id) }, { t: 'Salary', s: `€${wage(j)} a day` }, ...(j.w < 4 ? [{ t: 'Shifts to the next pay rise', s: new String(left(j)) }] : []), { t: 'Next shift before', s: `Day ${j.d + 7}` }, { t: this.sure ? 'Tap again to resign' : 'Resign', f: () => { if (!this.sure) { this.sure = 1; return H.go('path') } this.sure = 0; S.job = null; write(S, 'quit'); G.eco.save(); H.go('path') } }] : [{ t: WAGE[G.career.id] ? 'No contract yet. Do 2 shifts in a career.' : 'No contract' }]); H.list(d, [...(G.career.C ? [{ t: 'My career path', s: G.career.rank(), f: () => { H.close(); G.career.view() } }] : []), { t: 'Change career', f: () => { H.close(); G.career.choose() } }]);
    const D = L.log.slice(-14).reverse(); if (D.length) { p('Your diary', 1); H.list(d, D.map(([day, k, a]) => ({ t: DIARY[k].replace('{0}', a || ''), s: `Day ${day}` }))) } }
}
