// The texts of Vida real in the learner's own language. Without an argument it lists them, numbered, for translation.
// With files (fr=path …), one text per line in that order (a line such as #50 checks that fifty came before it), it writes espanol-visual/i18n/life/fr.json and the rest.
import fs from 'node:fs';
export const texts = () => { const out = []; for (const f of ['life', 'sim']) for (const m of fs.readFileSync(new URL(`../espanol-visual/${f}.js`, import.meta.url), 'utf8').matchAll(/\be`([^`]*)`/g)) if (m[1] !== '…' && !out.includes(m[1])) out.push(m[1]); return out };
if (process.argv[1]?.endsWith('espanol_life.mjs')) {
  const T = texts(); if (process.argv.length < 3) T.forEach((s, i) => console.log(i + 1, s));
  for (const a of process.argv.slice(2)) { const [k, f] = a.split('='), L = fs.readFileSync(f, 'utf8').trim().split('\n').map(s => s.trim()); for (let i = 0; i < L.length; i++) if (/^#\d+$/.test(L[i])) { if (+L[i].slice(1) !== i) throw new Error(`${k}: ${L[i]} stands at ${i}`); L.splice(i--, 1) } if (L.length !== T.length) throw new Error(`${k}: ${L.length} lines for ${T.length} texts`); T.forEach((x, i) => { const v = q => (q.match(/\{\w+\}/g) || []).sort().join(); if (v(x) !== v(L[i])) throw new Error(`${k} ${i + 1}: ${L[i]}`) }); const o = Object.fromEntries(T.map((s, i) => [s, L[i]])); fs.mkdirSync('espanol-visual/i18n/life', { recursive: true }); fs.writeFileSync(`espanol-visual/i18n/life/${k}.json`, JSON.stringify(o, null, 0).replaceAll('","', '",\n"') + '\n'); console.log(k, T.length) }
}
