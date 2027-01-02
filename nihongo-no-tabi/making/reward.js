// What coming back is worth. The shows, the pay and the words are the game's own files, running here as they do there.
import { pay } from '../jlpt/streak.js?v=5';
import { art, sceneOf } from '../jlpt/streak-fx.js?v=1';
import { MARKS } from '../jlpt/streak-words.js?v=1';
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, yen = n => '¥' + n.toLocaleString('en-GB');
const DAYS = [[1, '一日', '1 day'], [3, '三日', '3 days'], [7, '七日', '1 week'], [14, '十四日', '2 weeks'], [30, '三十日', '30 days'], [60, '六十日', '60 days'], [90, '九十日', '90 days'], [100, '百日', '100 days'], [120, '百二十日', '120 days'], [180, '百八十日', '180 days'], [365, '一年', '1 year'], [730, '二年', '2 years'], [1095, '三年', '3 years']];
const GIFTS = [[7, 'Seven-falls daruma'], [14, 'Daybreak hair'], [30, 'Full moon flower hat'], [60, 'Thousand cranes'], [90, 'Starlight clogs'], [120, 'Firefly cage'], [180, 'Night blossom robes'], [365, 'Phoenix wings'], [730, 'Baby dragon'], [1095, 'Milky Way robes']];
const total = [0]; for (let n = 1; n <= 1095; n++) total[n] = total[n - 1] + pay(n).total;
const shelf = $('shelf'); GIFTS.forEach(([n, name], i) => { const li = document.createElement('li'), b = document.createElement('button'), pic = document.createElement('i'), a = document.createElement('b'), s = document.createElement('span'); b.type = 'button'; pic.style.backgroundPosition = `${i / 9 * 100}% 0`; a.textContent = name; s.textContent = DAYS.find(d => d[0] === n)[2]; b.append(pic, a, s); b.onclick = () => { $('day').value = DAYS.findIndex(d => d[0] === n); pick(true); $('sky').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }) }; li.append(b); shelf.append(li) });
let now = null, on = false, run = 0;
function show() {
  const id = ++run, old = $('sky'), c = old.cloneNode(false); c.getContext('2d', { willReadFrequently: true }); c.addEventListener('contextlost', () => { run++; c.hidden = true }); old.replaceWith(c); near.disconnect(); near.observe(c); const [n, label] = now, scene = sceneOf(n, label); if (!on) return;
  if (!scene) { art(c, n, calm); return } // an ordinary day: a quiet scene
  const W = c.clientWidth, H = c.clientHeight, k = Math.min(devicePixelRatio || 1, matchMedia('(pointer:coarse)').matches ? 1.5 : 2), g = c.getContext('2d'); c.width = W * k; c.height = H * k; let t0 = 0, s = scene; const draw = t => { g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1; s.draw(g, t, W, H) };
  if (calm) { requestAnimationFrame(() => { for (let t = 0; t < s.ms / 1e3 * .8; t += .1) draw(t) }); return }
  const go = ms => { if (id !== run || !c.isConnected) return; if (!on) { show(); return } t0 ||= ms; let t = (ms - t0) / 1e3; if (t > s.ms / 1e3 + .3) { t0 = ms; t = 0; s = sceneOf(n, label) } draw(t); requestAnimationFrame(go) }; requestAnimationFrame(go)
}
const near = new IntersectionObserver(e => { const was = on; on = e[e.length - 1].isIntersecting; if (on && !was) show() }, { rootMargin: '80px' });
function pick() { now = DAYS[+$('day').value]; const [n, , en] = now, x = pay(n), m = MARKS[n]; $('dn').textContent = en; $('dt').textContent = yen(x.total); $('ds').textContent = yen(total[n]); $('dj').textContent = m.jp; $('de').textContent = m.en; $('day').setAttribute('aria-valuetext', en); [...shelf.children].forEach((li, i) => { li.classList.toggle('got', GIFTS[i][0] <= n); li.classList.toggle('new', GIFTS[i][0] === n) }); show() }
$('day').max = DAYS.length - 1; $('day').addEventListener('input', pick); near.observe($('sky')); pick(); let wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; show() } });
