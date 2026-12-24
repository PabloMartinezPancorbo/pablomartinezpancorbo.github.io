// Languages. The game is written in English; `tr` swaps a finished sentence for its translation when it reaches the screen.
// lang/en.json lists every sentence, the other files hold the same list in the same order. {0} marks a part that varies, which is translated too.
export const LANGS = [['en', 'English'], ['es', 'Español'], ['fr', 'Français'], ['it', 'Italiano'], ['pt', 'Português'], ['de', 'Deutsch'], ['zh', '中文'], ['ja', '日本語'], ['ko', '한국어'], ['hi', 'हिन्दी'], ['ur', 'اردو'], ['ar', 'العربية'], ['sw', 'Kiswahili'], ['th', 'ไทย'], ['he', 'עברית']];
let D = null, low, forms, memo = new Map(); const heard = new Set(), $ = i => document.getElementById(i);
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), get = f => fetch(f).then(r => { if (!r.ok) throw Error(f); return r.json() }), flat = a => a.flatMap(s => s.slice(1));
export const lang = { id: 'en', missing: new Set() };
export function tr(s) {
  if (!D || !s || typeof s != 'string') return s; let v = memo.get(s); if (v !== undefined) return v; const k = s.trim(); v = D.get(k) ?? low.get(k.toLowerCase()); if (v === undefined) for (const [re, out] of forms) { const m = re.exec(k); if (m) { v = out.replace(/\{(\d)\}/g, (_, i) => tr(m[+i + 1])); break } }
  if (v === undefined) { v = s; if (/[a-z]{3}/.test(s)) lang.missing.add(s) } if (memo.size > 3000) memo.clear(); memo.set(s, v); return v
}
export async function words(id) { // one language on its own, for a screen that speaks another one than the game
  if (id == lang.id) return tr; if (id == 'en') return s => s; const [k, v] = (await Promise.all([get('lang/en.json'), get(`lang/${id}.json`)])).map(flat), d = new Map(k.map((x, i) => [x, v[i]])); return s => d.get(s) ?? s
}
export const guess = () => { for (const l of navigator.languages || [navigator.language || 'en']) { const c = l.toLowerCase().split('-')[0].replace('iw', 'he'); if (LANGS.some(x => x[0] == c)) return c } return 'en' };
const FIXED = '#title p,#jmp,#go,#ls,#cinex,#cr a,#pun,#run,#brk,#hb,#horn,#mb>div:first-child,#mb .row:not(#chips) button,#mb .row:not(#chips) span,.lh,#who,#hold *,#mb [data-hold]'; // text written in the page itself
function page() { for (const e of document.querySelectorAll(FIXED)) { e.en ??= e.textContent; e.textContent = tr(e.en) } }
let turn = 0; export async function setLang(id) {
  const me = ++turn; let d = null; if (id != 'en') { const [k, v] = (await Promise.all([get('lang/en.json'), get(`lang/${id}.json`)])).map(flat); if (me != turn) return; d = new Map(k.map((x, i) => [x, v[i]])) } else if (me != turn) return;
  D = d; memo.clear(); lang.missing.clear(); lang.id = id; if (D) { low = new Map([...D].map(([k, v]) => [k.toLowerCase(), v])); forms = [...D].filter(([k]) => k.includes('{')).sort((a, b) => b[0].replace(/\{\d\}/g, '').length - a[0].replace(/\{\d\}/g, '').length).map(([k, v]) => [RegExp('^' + k.split(/\{\d\}/).map(esc).join('(.+)') + '$', 's'), v]) }
  const h = document.documentElement; h.lang = id; h.classList.toggle('rtl', /^(ar|he|ur)$/.test(id)); h.classList.toggle('tall', /^(hi|ur|ar|th)$/.test(id)); page(); for (const b of document.querySelectorAll('[data-l]')) { const on = b.dataset.l == id, r = b.parentNode; b.setAttribute('aria-pressed', on); if (on) r.scrollLeft = b.offsetLeft - r.offsetLeft - r.clientWidth / 2 } for (const f of heard) f()
}
export const onLang = f => heard.add(f);
export function picker(pick) { for (const box of document.querySelectorAll('.langs')) for (const [id, n] of LANGS) { const b = document.createElement('button'); b.type = 'button'; b.lang = id; b.dataset.l = id; b.textContent = n; b.onclick = () => pick(id); box.append(b) } }
