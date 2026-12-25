// The bank: an account that pays interest and is out of reach of thieves, hospitals and fines, a card that pays when the cash runs out, and loans.
import { eur, RATE } from './economy.js';
import { wage } from './course.js';
export const interest = a => a > 0 ? Math.min(150, a * .0006) : 0, TERM = 30;
export const limit = S => S.loan ? 0 : Math.min(40000, Math.floor((300 + S.earned * .6 + wage(S.job) * 25 + (S.life?.ch || 0) * 1500 + S.homes.reduce((a, h) => a + (h.own ? Math.max(0, h.paid - (h.debt || 0)) * .25 : 0), 0) + S.biz.reduce((a, b) => a + b.paid * .3, 0)) / 100) * 100); // what they lend depends on what you have earned and own
export const lend = (S, n) => { S.loan = { left: n, due: Math.ceil(n * (1 / TERM + RATE * 1.2)) }; S.acc += n };
export class Bank {
  constructor(E) { this.E = E }
  menu() {
    const E = this.E, G = E.G, S = E.S, back = { t: 'Back', f: () => E.menu() }, go = f => () => { f(); E.save(); this.menu() }, sums = m => [...new Set([100, 1000, Math.floor(m)])].filter(n => n > 0 && n <= m), put = n => go(() => { E.move(-n); S.acc += n }), out = n => go(() => { S.acc -= n; E.move(n) }), L = limit(S);
    G.street.ask('Bank', `Account: ${eur(S.acc)}. Money here is safe if you are hurt or arrested, and it earns a little interest.`, [...sums(G.money).map(n => ({ t: 'Pay in ' + eur(n), f: put(n) })), ...sums(S.acc).map(n => ({ t: 'Take out ' + eur(n), f: out(n) })), ...(S.loan ? [{ t: 'Pay back the loan', s: eur(S.loan.left), off: G.funds() < S.loan.left, f: go(() => { if (E.spend(Math.ceil(S.loan.left), 'Loan')) S.loan = null }) }] : [{ t: 'Ask for a loan', f: () => this.ask(L) }]), { t: 'Lease a vehicle through the bank', off: S.cars.length >= 12, f: () => E.wheels.shop(1) }, { t: 'Last movements', f: () => this.log() }, back], 'tall')
  }
  ask(L) { const E = this.E, S = E.S, G = E.G; G.street.ask('Ask for a loan', `The bank lends you up to ${eur(L)}. You pay it back over ${TERM} days. Work more and they will trust you with more.`, [...[.25, .5, 1].map(k => Math.round(L * k / 100) * 100).filter((n, i, a) => n > 0 && a.indexOf(n) == i).map(n => ({ t: 'Borrow ' + eur(n), s: eur(n * (1 / TERM + RATE * 1.2)) + ' a day', f: () => { lend(S, n); E.log('Loan', n); E.save(); G.snd.chime([523, 784]); this.menu() } })), { t: 'Back', f: () => this.menu() }], 'tall') }
  log() { const E = this.E, L = E.S.log.slice(-14).reverse(); E.G.street.ask('Last movements', L.length ? '' : 'Nothing yet', [...L.map(([d, n, v]) => ({ t: n, s: (v > 0 ? '+' : '') + eur(v), f: () => this.log() })), { t: 'Back', f: () => this.menu() }], 'tall') }
}
