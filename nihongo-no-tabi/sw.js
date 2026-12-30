// Keeps the whole course on the device, so it opens and plays with no connection.
// Files carry their version in the address (?v=), so a stored copy is always the right one. The page itself is asked for first and falls back to the stored copy.
const CORE = 'tabi-core', AUDIO = 'tabi-audio', HOME = new URL('./', self.location).href, SOUNDS = new URL('jlpt/audio.json?v=1', HOME).href, VOICES = /\/jlpt\/voices\.json/;
const plain = r => new Response(r.body, { status: 200, headers: r.headers });
// everything the page needs, found by reading the page and then each file it names
const NAMES = /(?:src|href)="((?:jlpt|icons)\/[^"]+|app\.[a-z]+[^"]*)"|(?:from|import)\s*\(?\s*'(\.{1,2}\/[^'"`$]+?\.js(?:\?v=\d+)?)'|new URL\([`'](?!audio\/)([^`']+?\.(?:json|bin|webp)(?:\?v=\d+)?)[`']/g;
function named(text, base) { const l = []; for (const m of text.matchAll(NAMES)) { const x = m[1] || m[2] || m[3]; if (x.includes('lang/${')) for (const c of 'es fr it de ru ar he hi zh ko th sw'.split(' ')) l.push(x.replace(/\$\{[^}]+\}/, c)); else if (x.includes('${')) for (let i = 0; i < 16; i++) l.push(x.replace(/\$\{[^}]+\}/, i)); else l.push(x) } return l.map(x => new URL(x, base).href).filter(x => x.startsWith(HOME)) }
// a weak signal drops a file now and then: ask again before giving up
async function ask(u, n = 3) { for (let i = 1; ; i++) { try { const r = await fetch(u, { cache: 'no-cache' }); if (r.ok || i >= n) return r } catch (e) { if (i >= n) throw e } await new Promise(r => setTimeout(r, 700 * i)) } }
let busy = null;
function stock() { return busy ||= (async () => {
  const c = await caches.open(CORE), page = await ask(HOME); if (!page.ok) throw Error('page'); const html = await page.clone().text(), want = new Set(), queue = [...named(html, HOME), SOUNDS]; let done = 0;
  const one = async () => { while (queue.length) { const u = queue.shift(); if (want.has(u)) continue; want.add(u); let r = await c.match(u); if (!r) { r = await ask(u); if (!r.ok) throw Error(u); await c.put(u, r.clone()) } if (/\.js(\?|$)/.test(u)) queue.push(...named(await r.text(), u)); if (/\/faces\.json/.test(u)) for (const [k, v] of Object.entries(await r.json())) queue.push(new URL(`faces/${k}.bin?v=${v}`, u).href); done++; tell({ core: done, of: done + queue.length }) } };
  // a few at a time; whoever finishes early waits for names that are still being read
  while (queue.length) await Promise.all([one(), one(), one(), one()]);
  await c.put(HOME, plain(page)); for (const k of await c.keys()) if (k.url !== HOME && !want.has(k.url)) await c.delete(k); tell({ ready: true, needs: named(html, HOME) })
})().finally(() => busy = null) }
async function sounds(all) { const c = await caches.open(AUDIO), core = all && await caches.open(CORE), list = all ? (await core.keys()).find(k => VOICES.test(k.url)) : SOUNDS, l = await (await caches.match(list) || await fetch(list)).json(), base = new URL(all ? 'jlpt/voice/' : 'jlpt/audio/', HOME), key = all ? 'voices' : 'sound'; let i = 0, n = 0; const one = async () => { while (i < l.length) { const u = new URL(l[i++] + '.mp3', base).href; if (!await c.match(u)) { const r = await fetch(u); if (r.ok) await c.put(u, r) } n++; if (n % (all ? 50 : 5) === 0 || n === l.length) tell({ [key]: n, of: l.length }) } }; await Promise.all(Array.from({ length: all ? 12 : 4 }, one)) }
async function tell(m) { for (const w of await self.clients.matchAll({ includeUncontrolled: true })) w.postMessage(m) }
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { if (e.data === 'stock') e.waitUntil(stock().catch(() => tell({ failed: 'core' }))); if (e.data === 'sounds') e.waitUntil(sounds().catch(() => tell({ failed: 'sound' }))); if (e.data === 'voices') e.waitUntil(sounds(true).catch(() => tell({ failed: 'voices' }))) });
// a recording is asked for in pieces: cut the piece out of the stored copy
async function piece(req, r) { const h = req.headers.get('range'), m = h && /bytes=(\d+)-(\d*)/.exec(h); if (!m) return r; const b = await r.arrayBuffer(), from = +m[1], to = m[2] ? Math.min(+m[2], b.byteLength - 1) : b.byteLength - 1; return new Response(b.slice(from, to + 1), { status: 206, headers: { 'Content-Type': 'audio/mpeg', 'Content-Range': `bytes ${from}-${to}/${b.byteLength}`, 'Content-Length': to - from + 1, 'Accept-Ranges': 'bytes' } }) }
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || !u.href.startsWith(HOME)) return;
  if (q.mode === 'navigate') return e.respondWith((async () => { const kept = () => caches.match(HOME, { ignoreSearch: true }); try { const slow = new Promise((_, no) => setTimeout(no, 4000)); return await Promise.race([fetch(q.url, { cache: 'no-cache', credentials: 'same-origin' }), slow]) } catch { return await kept() || fetch(q) } })());
  if (u.pathname.endsWith('.mp3')) return e.respondWith((async () => { const c = await caches.open(AUDIO), r = await c.match(u.href); if (r) return piece(q, r); const f = await fetch(u.href); if (f.ok && f.status === 200) { await c.put(u.href, f.clone()); return piece(q, f) } return f })());
  e.respondWith((async () => { const c = await caches.open(CORE), r = await c.match(u.href); if (r) return r; const f = await fetch(q); if (f.ok && f.status === 200 && /\?v=/.test(u.search)) c.put(u.href, f.clone()); return f })())
});

// ---------- the fox's reminders. The page leaves a plan (see jlpt/nudge.js); whenever the phone lets us look, the newest line that has come due is shown, once
async function nudge(now = Date.now()) {
  const c = await caches.open('tabi-nudge'), r = await c.match('nudge-plan'); if (!r) return null; const p = await r.json(); if (!p.on || self.Notification?.permission !== 'granted') return null; const seen = +(await (await c.match('nudge-seen'))?.text() || 0), due = p.plan.filter(x => x.jp && x.at <= now && x.at > seen && now - x.at < 10 * 36e5).pop(); if (!due) return null;
  if ((await self.clients.matchAll({ type: 'window' })).some(w => w.visibilityState === 'visible')) return null; await c.put('nudge-seen', new Response(String(due.at))); const pic = new URL(`icons/mood/${due.mood}.png`, HOME).href; await self.registration.showNotification(due.jp, { body: p.low ? `${due.kana}\n${due.en}` : due.kana, icon: pic, badge: new URL('icons/mood/badge.png', HOME).href, tag: 'fox', renotify: true, lang: 'ja', timestamp: due.at }); return due }
self.addEventListener('periodicsync', e => { if (e.tag === 'tabi-nudge') e.waitUntil(nudge()) });
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil((async () => { const l = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); const w = l.find(x => x.url.startsWith(HOME)); return w ? w.focus() : self.clients.openWindow(HOME) })()) });
