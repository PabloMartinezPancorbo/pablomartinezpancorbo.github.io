// Brings the recordings this app can use from Japanese Level Up (made once with ElevenLabs), and lists them in jlpt/voices.json.
//   node tools/voices.mjs ../../japanese-level-up/content/audio
// Only recordings of texts that this app says are taken. Those of official exams have other names and are never touched.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { createRequire } from 'node:module'; import { nameOf, find, kanaOf, pieces, readable } from '../jlpt/voices.js';
const require = createRequire(import.meta.url), R = path.join(import.meta.dirname, '..') + '/', FROM = process.argv[2], TO = R + 'jlpt/voice/'; if (!FROM) { console.error('Where are the recordings?'); process.exit(1) }
const J = require('../jlpt/engine.js'), X = require('../jlpt/data.js'), html = fs.readFileSync(R + 'index.html', 'utf8'), box = {}; vm.runInNewContext(html.slice(html.indexOf('const kanaData'), html.indexOf('function createKanaCard')) + ';out={kana:kanaData,n5:n5Data,n4:n4Data}', box);
const deck = J.makeDeck({ ...JSON.parse(JSON.stringify(box.out)), extra: X }), there = new Set(fs.readdirSync(FROM).filter(f => /^lv-.+\.mp3$/.test(f)).map(f => f.slice(3, -4))), has = n => there.has(n), use = new Set(), ja = (t, k) => { const n = t && find(t, has, k); if (n) use.add(n) }, load = f => JSON.parse(fs.readFileSync(R + 'jlpt/' + f, 'utf8'));
const plain = t => t.replace(/\[[^\]]*\]/g, '').replace(/[{}|]/g, ''), bare = t => t.replace(/[[\]]/g, '');
for (const c of deck.cards) { ja(c.say || c.jp); ja(c.jp); for (const r of c.readings || []) ja(r); if (c.sentence) ja(bare(c.sentence), c.kana); for (const x of c.seen || []) ja(bare(x.s), x.k) }
const { pagesOf } = await import('../jlpt/classes.js'); let whole = 0, pages = 0;
for (const l of ['kana', 'n5', 'n4', 'n3', 'n2', 'n1']) for (const L of Object.values(load(`classes/${l}.json`))) {
  for (const p of pagesOf(L.c)) { pages++; if (!readable(p, has)) continue; whole++; for (const [g, t] of p.flatMap(pieces)) g === 'ja' ? ja(t) : use.add(nameOf('en', t)) }
  for (const c of L.c) for (const s of c.k === 'ex' ? [c.s] : c.k === 'pairs' ? c.rows.map(r => r[0]) : []) Array.isArray(s) ? ja(s[0], s[1]) : ja(plain(s), kanaOf(s));
  for (const q of L.q) for (const s of [q.s, q.a, ...(q.o || []).map(o => o[0])]) if (typeof s === 'string') ja(plain(s), kanaOf(s)) }
for (const l of ['kana', 'n5', 'n4', 'n3', 'n2', 'n1']) for (const M of Object.values(load(`manga/page-${l}.json`))) for (const x of M.l) ja(plain(x.jp), kanaOf(x.jp));
fs.mkdirSync(TO, { recursive: true }); for (const f of fs.readdirSync(TO)) if (!use.has(f.slice(0, -4))) fs.unlinkSync(TO + f); let bytes = 0; for (const n of use) { const a = path.join(FROM, `lv-${n}.mp3`); bytes += fs.statSync(a).size; if (!fs.existsSync(TO + n + '.mp3')) fs.copyFileSync(a, TO + n + '.mp3') }
fs.writeFileSync(R + 'jlpt/voices.json', JSON.stringify([...use].sort())); console.log(`${use.size} recordings, ${(bytes / 1e6).toFixed(1)} MB; ${whole} of ${pages} lesson pages can be read aloud`);
