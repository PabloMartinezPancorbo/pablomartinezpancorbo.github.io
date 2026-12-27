// The learner's own language. English is written into the app; every other language is a file in i18n/, loaded when chosen.
export const LANGS = [['en', 'English'], ['fr', 'Français'], ['de', 'Deutsch'], ['it', 'Italiano'], ['pt', 'Português'], ['ru', 'Русский'], ['ar', 'العربية'], ['zh', '中文'], ['ja', '日本語']];
let ui = {}; export let lang = 'en';
export const guess = () => { for (const l of navigator.languages || []) { const k = l.slice(0, 2).toLowerCase(); if (LANGS.some(x => x[0] === k)) return k } return 'en' };
export const t = (s, v) => { let o = ui[s] ?? s; if (v) for (const k in v) o = o.replaceAll(`{${k}}`, v[k]); return o };
export async function use(code, deck) {
  if (code === 'en' || !LANGS.some(x => x[0] === code)) return;
  const L = (await import(`./i18n/${code}.js`)).default; ui = L.ui; lang = code; apply(L, deck);
  document.documentElement.lang = code; document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
}
// puts a language file's meanings, grammar notes and topic names into the course, in the order of curriculum.js
export function apply(L, deck) {
  let w = 0, g = 0; for (const c of deck.cards) if (c.type === 'word') { c.en = L.words[w++]; c.hook = '' } else c.en = L.gaps[g++];
  deck.stops.forEach((s, i) => { s.topic = L.topics[i]; const [title, why] = L.grammar[i]; s.grammar = { ...s.grammar, title, why }; if (L.tables?.[i]) s.grammar.table = L.tables[i] });
  deck.regions.forEach((r, i) => r.title = L.levels[i]);
}
