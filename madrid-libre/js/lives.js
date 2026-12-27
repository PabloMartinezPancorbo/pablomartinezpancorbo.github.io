// Several lives in one browser: each keeps its own character, money, clothes, friends and career. Language, graphics and screen settings are shared.
import * as T from 'three';
import { fresh } from './me.js';
const KEY = 'madrid-libre-lives', SHARED = ['q', 'lang', 'hold', 'lim', 'lamp'], $ = i => document.getElementById(i), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e };
export class Lives {
  constructor(G, total) { this.G = G; this.total = total; let d; try { d = JSON.parse(localStorage.getItem(KEY)) } catch { } this.d = d?.list?.length ? d : { cur: 1, next: 2, list: [{ id: 1 }] }; if (!this.d.list.some(l => l.id == this.d.cur)) this.d.list.push({ id: this.d.cur }) }
  get cur() { return this.d.list.find(l => l.id == this.d.cur) }
  write() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); return true } catch { return false } }
  portrait() { // a small photo of the current character
    const G = this.G, k = G.maker, ren = G.ren; if (!G.me || !k) return; const n = 144, pr = ren.getPixelRatio(), f = G.people.make('hero', { ...G.look, me: G.me }), cam = new T.PerspectiveCamera(20, 1, .1, 20), was = k.fig?.g.visible; if (k.fig) k.fig.g.visible = false; k.scene.environment = G.scene.environment; k.scene.environmentIntensity = .5; k.scene.add(f.g); f.g.rotation.y = .45; f.g.updateMatrixWorld(true); const h = f.B.Head.getWorldPosition(new T.Vector3()); cam.position.set(h.x, h.y + .06, h.z + 1.75); cam.lookAt(h.x, h.y - .01, h.z); ren.setRenderTarget(null); ren.setViewport(0, 0, n / pr, n / pr); ren.render(k.scene, cam); const c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').drawImage(ren.domElement, 0, ren.domElement.height - n, n, n, 0, 0, n, n); f.g.removeFromParent(); if (k.fig) k.fig.g.visible = was; G.resize(); this.cur.pic = c.toDataURL('image/jpeg', .8)
  }
  failed() { $('livesp').textContent = this.G.tr('Progress isn’t being saved') }
  to(id) { // id 0 starts a new life
    const G = this.G;
    if (G.gone || id === this.d.cur) return;
    if (G.run) G.persist();
    if (!G.store.flush()) return this.failed();
    const next = id ? this.d.list.find(l => l.id === id) : { id: this.d.next };
    if (!next) return;
    const shared = {}, parked = {};
    for (const [k,v] of Object.entries(G.store.get())) (SHARED.includes(k) ? shared : parked)[k] = v;
    try { this.portrait() } catch (e) { console.warn(e) }
    const list = this.d.list.map(l => l === this.cur ? { ...l, data: parked, at: Date.now() } : { ...l });
    if (!id) list.push(next);
    delete list.find(l => l.id === next.id).data;
    const registry = { ...this.d, list, cur: next.id, next: this.d.next + (id ? 0 : 1) };
    // A full browser can reject either key. Keep the active life untouched until
    // the roster fits, and roll the roster back if writing the new life fails.
    try {
      const previous = localStorage.getItem(KEY);
      localStorage.setItem(KEY, JSON.stringify(registry));
      try { localStorage.setItem('madrid-libre', JSON.stringify({ ...shared, ...next.data })) }
      catch (e) {
        if (previous == null) localStorage.removeItem(KEY);
        else localStorage.setItem(KEY, previous);
        throw e;
      }
    } catch { return this.failed() }
    this.d = registry;
    G.gone = 1;
    location.reload();
  }
  erase(id) {
    if (id === this.d.cur) return;
    const previous = this.d.list;
    this.d.list = previous.filter(l => l.id !== id);
    if (!this.write()) { this.d.list = previous; return this.failed() }
    this.open();
  }
  open(ask) {
    const G = this.G, tr = G.tr, D = $('lives'), B = $('livesb'); if (!D.open) { document.exitPointerLock?.(); if (G.me && !this.cur.pic) try { this.portrait() } catch { } D.showModal() } $('livest').textContent = tr('Your lives'); $('livesp').textContent = tr('Each life keeps its own character, money, clothes, friends and career. Nothing is lost when you change.'); B.innerHTML = ''; const now = { ...G.store.get(), money: G.money, found: [...G.found] };
    this.d.list.forEach((l, i) => { const c = l.id == this.d.cur, s = c ? now : l.data || {}, r = el('div', 'lf' + (c ? ' on' : '')), t = el('div', 'lt'), im = el('img'); if (l.pic) im.src = l.pic; im.alt = ''; t.append(el('b', '', tr('Life ' + (i + 1))), el('span', '', '€' + Math.round(s.money ?? 40).toLocaleString('en') + ' · ' + tr(`${(s.found || []).length} of ${this.total} places found`))); r.append(l.pic ? im : el('i', 'np', '?'), t); const b = el('div', 'la'); if (ask == l.id) { t.append(el('em', '', tr('Erase this life for good?'))); const y = el('button', 'bad', tr('Erase')), n = el('button', '', tr('Keep it')); y.onclick = () => this.erase(l.id); n.onclick = () => this.open(); b.append(y, n) } else if (c) b.append(el('span', 'nw', tr('Now playing'))); else { const p = el('button', 'pri', tr('Continue')), x = el('button', '', tr('Erase')); p.onclick = () => this.to(l.id); x.onclick = () => this.open(l.id); b.append(p, x) } r.append(b); B.append(r) }); const n = $('livesn'); n.textContent = tr('Start a new life'); n.disabled = this.d.list.length >= 8 || !G.me; n.onclick = () => this.to(0); const x = $('livesx'); x.textContent = tr('Close'); x.onclick = () => D.close()
  }
}
