// The bear's reminders, and nothing else: this worker keeps no copy of the app. avisos.js leaves a list of lines with their times;
// whenever the phone lets us look, the newest one that has come due and still makes sense is shown, once, by day, and never over the open app.
const STORE = 'espanol-avisos', HOME = new URL('./', self.location).href;
async function look(now = Date.now()) {
  const c = await caches.open(STORE), r = await c.match('plan'); if (!r) return null; const p = await r.json(); if (!p.on || self.Notification?.permission !== 'granted') return null;
  const h = new Date(now).getHours(); if (h < 8 || h > 22) return null; const seen = Number(await (await c.match('visto'))?.text() || 0), due = p.list.findLast(x => x.at <= now && x.at > seen && now - x.at < (x.mood === 'espera' ? 10 : 36) * 36e5); if (!due) return null;
  if ((await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).some(w => w.url.startsWith(HOME) && w.visibilityState === 'visible')) return null;
  await c.put('visto', new Response(String(due.at))); await self.registration.showNotification(due.es, { body: due.tr === due.es ? '' : due.tr, lang: 'es', tag: STORE, icon: `avisos/${due.mood}.png`, badge: 'avisos/badge.png' }); return due;
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('periodicsync', e => { if (e.tag === STORE) e.waitUntil(look()) });
self.addEventListener('message', e => { if (e.data === 'mira') e.waitUntil(look()) });
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { const w = l.find(w => w.url.startsWith(HOME) && !w.url.includes('/notes/')); return w ? w.focus() : self.clients.openWindow(HOME) })) });
