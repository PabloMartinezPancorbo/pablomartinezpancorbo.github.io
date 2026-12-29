// The career ladder: three first ranks in every profession, then a fork with two specialities of three ranks each. Rules only: no graphics, no game, so tools/eco_test.mjs can climb it.
export const FORK = 3, STEPS = [3, 7, 12], PAY = [1, 1, 1.1, 1.25, 1.5, 1.85, 2.3];
export const LADDER = { // [speciality, its three ranks] twice
  courier: [['Logistics', ['Shift coordinator', 'Fleet manager', 'Head of operations']], ['The kitchen', ['Cook', 'Head chef', 'Restaurant owner']]],
  police: [['Investigation', ['Detective', 'Senior detective', 'Chief of investigations']], ['Traffic', ['Traffic officer', 'Traffic sergeant', 'Chief of traffic']]],
  bus: [['Control room', ['Line controller', 'Shift controller', 'Head of the network']], ['Long distance', ['Coach driver', 'Senior coach driver', 'Fleet captain']]],
  lawyer: [['Criminal law', ['Trial lawyer', 'Prosecutor', 'Judge']], ['Business law', ['Contract specialist', 'Head of legal', 'Managing partner']]],
  student: [['Research', ['Research assistant', 'Doctor of History', 'Professor']], ['Your own company', ['Intern', 'Founder', 'Chief executive']]],
  medic: [['Medicine', ['Nurse', 'Doctor', 'Head of emergencies']], ['Rescue', ['Rescue specialist', 'Rescue leader', 'Head of rescue']]],
  robot: [['Humanoids', ['Motion engineer', 'Lead humanoid engineer', 'Chief scientist']], ['Automation', ['Automation engineer', 'Robot fleet manager', 'Head of automation']]],
  thief: [['The big jobs', ['Safe-cracker', 'The planner', 'The Ghost']], ['Going straight', ['Security tester', 'Security adviser', 'Head of security']]],
};
const KIN = [['courier', 'bus'], ['police', 'lawyer'], ['police', 'medic'], ['student', 'lawyer'], ['student', 'medic'], ['student', 'robot'], ['courier', 'robot'], ['bus', 'medic']]; // what you learn in one helps in the other
// L = { lv: { id: shifts }, up: { id: { p: speciality, x: [shifts in each], c: experience brought from another job } } }
const rec = (L, id) => (L.up ||= {})[id] ||= { p: null, x: [0, 0], c: 0 };
const base = (L, id) => (L.lv[id] || 0) + (L.up?.[id]?.c || 0);
export const spec = (L, id) => L.up?.[id]?.p ?? null;
export const grade = (L, id) => { const b = base(L, id), p = spec(L, id); return b < FORK || p == null ? Math.min(FORK, b) : FORK + STEPS.filter(n => L.up[id].x[p] >= n).length };
export const forks = (L, id) => !!LADDER[id] && base(L, id) >= FORK && spec(L, id) == null;
export const need = (L, id) => { const g = grade(L, id), p = spec(L, id); return g < FORK ? 1 : p == null || g > 5 || !LADDER[id] ? 0 : STEPS[g - FORK] - L.up[id].x[p] }; // shifts to the next rank
export const rank = (L, id, ranks, g = grade(L, id), p = spec(L, id)) => g < 1 ? '' : g <= FORK ? ranks[g - 1] : LADDER[id][p][1][g - FORK - 1];
export const paid = (L, id, n) => Math.round(n * PAY[grade(L, id)] / 5) * 5;
export const credit = (L, id) => base(L, id) ? 0 : Math.min(2, Math.floor(Math.max(0, ...KIN.filter(k => k.includes(id)).map(k => L.lv[k[0] == id ? k[1] : k[0]] || 0)) / 3));
export const enter = (L, id) => { const c = credit(L, id); if (c) rec(L, id).c = c; return c };
export const choose = (L, id, p) => { if (base(L, id) < FORK) return false; rec(L, id).p = p; return true }; // each speciality keeps its own shifts, so nothing is lost by trying the other
export const climb = (L, id) => { const a = grade(L, id), f = base(L, id) < FORK, p = spec(L, id); L.lv[id] = (L.lv[id] || 0) + 1; if (p != null) L.up[id].x[p]++; const b = grade(L, id); return { up: b > a ? b : 0, fork: f && !!LADDER[id] && base(L, id) >= FORK } };
