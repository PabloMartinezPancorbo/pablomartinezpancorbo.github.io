// The photos taken with the phone: twenty at most, kept in the browser's own database, apart from the saved game so that neither runs out of room because of the other.
export const MAX = 20;
const OLD = 'madrid-libre-photos', done = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) });
export class Album {
  constructor() { this.L = []; /* newest first: { id, blob, url } */ this.ready = this.load().catch(() => { this.db = null }) }
  get full() { return this.L.length >= MAX }
  async load() {
    const q = indexedDB.open('madrid-libre-album', 1); q.onupgradeneeded = () => q.result.createObjectStore('photos', { keyPath: 'id', autoIncrement: true }); this.db = await done(q); this.db.onversionchange = () => this.db.close();
    for (const p of await done(this.db.transaction('photos').objectStore('photos').getAll())) this.L.unshift({ ...p, url: URL.createObjectURL(p.blob) });
    let old = []; try { old = JSON.parse(localStorage.getItem(OLD) || '[]') } catch { } // photos from before, newest first
    if (old.length) { for (const s of old.slice(0, MAX - this.L.length).reverse()) await this.put(await (await fetch(s)).blob()); localStorage.removeItem(OLD) }
  }
  // answers only when the photo is really written: true, or false if it could not be
  async put(blob) { if (this.full || !this.db || !blob) return false; const t = this.db.transaction('photos', 'readwrite'), p = { blob, at: Date.now() }, end = new Promise((ok, no) => { t.oncomplete = ok; t.onabort = t.onerror = () => no(t.error) }); try { const r = t.objectStore('photos').add(p); await end; this.L.unshift({ ...p, id: r.result, url: URL.createObjectURL(blob) }); return true } catch { return false } }
  async add(blob) { await this.ready; const ok = await this.put(blob); if (ok && !this.asked) { this.asked = 1; navigator.storage?.persist?.().catch(() => { }) } return ok }
  async drop(p) { const t = this.db.transaction('photos', 'readwrite'), end = new Promise((ok, no) => { t.oncomplete = ok; t.onabort = t.onerror = () => no(t.error) }); t.objectStore('photos').delete(p.id); await end; this.L.splice(this.L.indexOf(p), 1); URL.revokeObjectURL(p.url) }
}
