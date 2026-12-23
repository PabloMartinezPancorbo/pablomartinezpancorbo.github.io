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
  park() { // put the current life away safely
    const G = this.G; if (G.run) G.persist(); const s = G.store.get(), o = {}; for (const k in s) if (!SHARED.includes(k)) o[k] = s[k]; const c = this.cur; c.data = o; c.at = Date.now(); try { this.portrait() } catch (e) { console.warn(e) } return this.write()
  }
  to(id) { // id 0 starts a new life
    const G = this.G; if (!this.park()) return G.toast('This browser has no room left', 'Erase a life you no longer want'); let l = this.d.list.find(l => l.id == id); if (!l) { l = { id: this.d.next++ }; this.d.list.push(l) } const s = G.store.get(), o = {}; for (const k of SHARED) if (k in s) o[k] = s[k]; this.d.cur = l.id; G.gone = 1; localStorage.setItem('madrid-libre', JSON.stringify({ ...o, ...(l.data || {}) })); delete l.data; this.write(); location.reload()
  }
  erase(id) { this.d.list = this.d.list.filter(l => l.id != id); this.write(); this.open() }
  open(ask) {
    const G = this.G, tr = G.tr, D = $('lives'), B = $('livesb'); if (!D.open) { document.exitPointerLock?.(); if (G.me && !this.cur.pic) try { this.portrait() } catch { } D.showModal() } $('livest').textContent = tr('Your lives'); $('livesp').textContent = tr('Each life keeps its own character, money, clothes, friends and career. Nothing is lost when you change.'); B.innerHTML = ''; const now = { ...G.store.get(), money: G.money, found: [...G.found] };
    this.d.list.forEach((l, i) => { const c = l.id == this.d.cur, s = c ? now : l.data || {}, r = el('div', 'lf' + (c ? ' on' : '')), t = el('div', 'lt'), im = el('img'); if (l.pic) im.src = l.pic; im.alt = ''; t.append(el('b', '', tr('Life ' + (i + 1))), el('span', '', '€' + Math.round(s.money ?? 40).toLocaleString('en') + ' · ' + tr(`${(s.found || []).length} of ${this.total} places found`))); r.append(l.pic ? im : el('i', 'np', '?'), t); const b = el('div', 'la'); if (ask == l.id) { t.append(el('em', '', tr('Erase this life for good?'))); const y = el('button', 'bad', tr('Erase')), n = el('button', '', tr('Keep it')); y.onclick = () => this.erase(l.id); n.onclick = () => this.open(); b.append(y, n) } else if (c) b.append(el('span', 'nw', tr('Now playing'))); else { const p = el('button', 'pri', tr('Continue')), x = el('button', '', tr('Erase')); p.onclick = () => this.to(l.id); x.onclick = () => this.open(l.id); b.append(p, x) } r.append(b); B.append(r) }); const n = $('livesn'); n.textContent = tr('Start a new life'); n.disabled = this.d.list.length >= 8 || !G.me; n.onclick = () => this.to(0); const x = $('livesx'); x.textContent = tr('Close'); x.onclick = () => D.close()
  }
}
