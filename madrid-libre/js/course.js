// A whole life instead of loose errands: a contract with a salary and promotions, five chapters that need work, money, home and people at the same time, and a diary of what happened on the way.
// The first half has no graphics, so that tools/eco_test.mjs can live it. Saved in S.job and S.life, inside the accounts of the life.
export const WAGE = { courier: 45, police: 70, bus: 62, lawyer: 110, student: 30, medic: 80 }, RUNG = [0, 3, 7, 12, 20], RISE = [1, 1.2, 1.45, 1.75, 2.1], LV = ['New in the job', 'Settled in', 'Senior', 'Team leader', 'Head of the area']; // thieves sign nothing
export const wage = j => j ? Math.round(WAGE[j.id] * RISE[j.w]) : 0, left = j => j.w < 4 ? RUNG[j.w + 1] - j.x : 0;
export const sign = (S, id) => { S.job = { id, w: 0, x: 0, d: S.day, n: S.day, s: 0 } };
export function shift(S, id) { const j = S.job; if (!j || j.id != id) return 0; j.x++; j.d = S.day; j.m = 0; if (j.s && j.x % 4 == 0) j.s--; if (j.w < 4 && j.x >= RUNG[j.w + 1]) { j.w++; return 1 } return 0 }
export function workday(S) { // once a day: [what they pay, news]
  const j = S.job; if (!j) return [0, 0]; if (S.leave > 0) { j.d++; return [0, 0] } if (S.hurt) { j.d++; return [Math.round(wage(j) * .75), 0] } const off = S.day - j.d; if (off > 11) { S.job = null; return [0, 'sack'] } return [off > 7 ? 0 : wage(j), off == 8 ? 'miss' : 0] }
export const strike = S => { const j = S.job; if (!j) return 0; if (++j.s > 1 || j.id == 'police') { S.job = null; return 1 } return 0 }; // arrested: they forgive it once, the police never
const has = (k, n = 1) => f => [Math.min(n, +f[k] || 0), n];
export const CHAPTERS = [
  ['Finding your feet', [['Finish a shift of any career', has('shifts')], ['Have €500 in the bank', has('acc', 500)], ['Get to know 3 neighbours', has('known', 3)]]],
  ['A life in order', [['Sign a contract, or own a business', f => [f.job || f.biz ? 1 : 0, 1]], ['Rent or buy a home', has('home')], ['Win the affection of a neighbour', has('likes')]]],
  ['Putting down roots', [['Get a promotion, or refurbish a business', f => [f.level > 1 || f.fit ? 1 : 0, 1]], ['Buy a home', has('own')], ['Be liked by 3 people', has('likes', 3)]]],
  ['Something of your own', [['Own a business', has('biz')], ['Give work to a neighbour', has('hired')], ['Be worth €30,000 after debts', has('worth', 30000)]]],
  ['Giving back', [['Help 3 neighbours in trouble', has('helped', 3)], ['Lead a team, or own 3 businesses', f => [f.level > 3 || f.biz > 2 ? 1 : 0, 1]], ['Have no unpaid bills', f => [f.late ? 0 : 1, 1]]]],
];
export const goals = (S, f) => (CHAPTERS[S.life?.ch || 0]?.[1] || []).map(([t, g]) => { const [a, b] = g(f); return { t, a, b, ok: a >= b } });
export const advance = (S, f) => { const L = S.life ||= { ch: 0, log: [] }, g = goals(S, f); if (!g.length || g.some(q => !q.ok)) return 0; L.ch++; return 1 };
export const write = (S, k, a) => { const L = S.life ||= { ch: 0, log: [] }; L.log.push(a ? [S.day, k, a] : [S.day, k]); if (L.log.length > 40) L.log.splice(1, L.log.length - 40) }; // the first line of a life is never lost
export const DIARY = { contract: 'You signed a contract', up: 'You were promoted', sack: 'You lost your job', quit: 'You left your job', home: 'You got the keys to a home', own: 'You bought a home', lost: 'You were left without a home', biz: 'You opened a business', mate: 'You fell in love', alone: 'You were on your own again', kid: 'A child joined the family', help: 'You helped {0} when it mattered', jail: 'You were arrested', ch: 'A chapter of your life closed' };
export function ending(S, f) { return [f.level > 2 ? 'You built a career, shift by shift, and they look for you when something goes wrong.' : f.biz ? 'Your name is above a door, and people come in.' : 'You never stayed long in one job, and you learnt something in each.', f.own ? 'You have a home with your own key.' : 'You live light, with little to carry.', f.kids ? 'There are children who will tell your stories, badly.' : f.mate ? 'Somebody waits for you with the light on.' : 'You eat alone when you want to, and with friends when you do not.', f.helped > 2 ? 'And there are neighbours who are still here because one day you knocked on their door.' : '', f.jail > 1 ? 'The police know you as well. They say you have changed.' : '', 'It does not end here. Tomorrow is another day in Madrid.'].filter(Boolean) }
