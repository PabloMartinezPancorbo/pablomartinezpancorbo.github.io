// What a home needs over the years: it wears, things break, somebody has to pay. Rules without graphics, so that tools/eco_test.mjs can play them.
const hash = (a, b = 0) => { let t = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x6d2b79f5 | 0, 0xc2b2ae35); t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 };
export const TROUBLE = { // name, what you notice, euros in a flat of a hundred square metres, who mends it, whether basic insurance covers it
  leak: ['A pipe is leaking', 'There is water on the floor. It ruins the home if you leave it', 160, 'Plumber', 1], power: ['The power is out', 'Something has burnt in the fuse box', 110, 'Electrician', 1], lock: ['The lock has been forced', 'Somebody has been in your home', 130, 'Locksmith', 1],
  boiler: ['The boiler has broken down', 'There is only cold water', 280, 'Heating engineer', 0], stove: ['The hob has stopped working', 'You cannot cook', 210, 'Repairer', 0], damp: ['Damp on the walls', 'You sleep badly and rest less', 340, 'Decorator', 0] };
const size = h => .45 + (h.m2 || 80) / 180, list = h => Object.keys(h.f || {});
export const cost = (h, k) => Math.round(TROUBLE[k][2] * size(h) / 5) * 5; // a professional
export const parts = (h, k) => Math.max(8, Math.round(cost(h, k) * .3)); // doing it yourself
export const who = (h, k) => !h.own ? 'owner' : h.ins == 2 || h.ins == 1 && TROUBLE[k][4] ? 'ins' : 'you'; // in Spain the landlord repairs what keeps a home fit to live in (article 21 of the tenancy law)
export const premium = h => [0, Math.max(1, Math.round((h.m2 || 80) * .012 + (h.base || 0) * 8e-6)), Math.max(2, Math.round(((h.m2 || 80) * .026 + (h.base || 0) * 1.7e-5) * (h.bm || 1)))]; // a day: none, basic, full
export const fees = h => h.own && h.m2 ? Math.max(1, Math.round(h.m2 * .015 + (h.base || 0) * 1.1e-5)) : 0; // community of neighbours and property tax
export const TAX = .06, NOTARY = .012; // transfer tax on second-hand homes in Madrid, and notary, registry and agency
export const buyCosts = p => Math.round(p * (TAX + NOTARY));
export const deposit = h => h.rent * 4; // comes back when you leave, less what is broken
export const condition = h => Math.max(.7, 1 - (h.wear || 0) * .0016 - list(h).length * .02); // of the market price
export const service = h => Math.round((h.m2 || 80) * (h.wear || 0) * .075 / 5) * 5; // putting right what time has worn
export const DO = [1.19, 1.16], reform = h => h.st < 2 ? Math.round(h.base * (DO[h.st] - 1) * .7 / 50) * 50 : 0; // renovating: the price, two thirds of what the home gains
export function renovate(h) { h.base *= DO[h.st]; h.st++; h.wear = 0; h.f = {} }
export function live(h, day) { // a day in a home: it wears, and now and then something breaks. Returns what broke
  h.wear = Math.min(100, (h.wear || 0) + (h.let ? .5 : .32)); h.f ||= {}; for (const k in h.f) { h.f[k]++; if (k == 'leak' && h.f[k] > 2) h.wear = Math.min(100, h.wear + 4); if (!h.own && h.f[k] > 1) delete h.f[k] } // an owner who lets sends somebody the next day
  if (hash(h.id, day * 31 + 7) >= .01 + (h.wear || 0) * .0003) return null; const L = Object.keys(TROUBLE).filter(k => !(k in h.f) && !(h.let && k == 'lock') && !(k == 'damp' && h.wear < 20)), k = L[hash(h.id, day * 31 + 8) * L.length | 0]; if (!k) return null; h.f[k] = 0; return k
}
export const rentDue = h => Object.values(h.f || {}).some(d => d > 2) ? Math.round(h.let / 2) : h.let;
export const rentIn = h => h.ten && Number.isFinite(h.paidRent) ? Math.max(0, Math.min(rentDue(h), h.paidRent)) : h.skip ? 0 : rentDue(h); // tenants pay half while a repair is overdue
export const paintCost = area => Math.round(14 + area * .55), painter = area => Math.round((area * 5.2 + 40) / 5) * 5; // paint for square metres of wall, and somebody to put it on
export const styling = m2 => Math.round((260 + m2 * 19) / 10) * 10;
