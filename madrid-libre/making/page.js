const $ = i => document.getElementById(i), NF = n => n.toLocaleString('en-GB'), base = { up: 1.5, grow: 1, street: 1, metro: 0, dim: 0, hand: 0, line: 0, s: .16 };
const VIEW = { // camera (yaw and pitch in radians, distance and centre in units of 100 m) and layers for each step
  hero: { ...base, yaw: -.42, pit: .47, d: 46, x: 1, z: -14 },
  ground: { ...base, yaw: -.62, pit: .62, d: 200, x: 20, z: -14, up: 6, grow: 0, street: 0, line: 1 },
  streets: { ...base, yaw: -.3, pit: .95, d: 150, x: 2, z: -18, grow: 0 },
  buildings: { ...base, yaw: .5, pit: .5, d: 92, x: 2, z: -34 },
  metro: { ...base, yaw: .16, pit: .88, d: 165, x: 8, z: -14, metro: 1, dim: 1 },
  hand: { ...base, yaw: -.3, pit: .74, d: 62, x: -7, z: 2, hand: 1 }
};
const data = await (await fetch('data/data.json')).json(), big = innerWidth > 900 && (navigator.deviceMemory || 8) >= 4 && !matchMedia('(pointer: coarse)').matches;

// ---------- the model
const stage = $('stage'), cv = $('model'), steps = [...document.querySelectorAll('[data-view]')]; let S = null, now = 'hero', seen = true;
const pick = () => { const m = innerHeight * .62; let b = steps[0]; for (const s of steps) if (s.getBoundingClientRect().top < m) b = s; if (b.dataset.view != now) { now = b.dataset.view; stage.dataset.now = now; if (S) S.drag = 0 } };
addEventListener('scroll', pick, { passive: true }); pick();
new IntersectionObserver(e => { seen = e[0].isIntersecting }).observe(stage);
try {
  const { city } = await import('./model.js'); S = await city(cv, data, big); window.CITY = S;
  let t0 = performance.now(), intro = scrollY > innerHeight * .4 || matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0; const loop = t => { const dt = Math.min(.05, (t - t0) / 1000); t0 = t; if (seen) { const v = { ...VIEW[now] }; if (!S.ready) { v.grow = 0; v.street = 0 } S.frame(v, dt) } requestAnimationFrame(loop) };
  S.view = (n, snap) => { now = n; S.snap = snap; S.dirty = 1; S.frame({ ...VIEW[n] }, .016); S.snap = 0 };
  requestAnimationFrame(loop); addEventListener('resize', () => S.size()); stage.classList.add('live'); S.load().catch(e => console.warn(e)).then(() => { $('shown').textContent = S.shown >= 300000 ? 'All 300,563 building volumes are in this model.' : `This screen shows the ${NF(S.shown)} largest of them, to keep it smooth.` });
  let x = null; cv.addEventListener('pointerdown', e => { x = e.clientX; cv.setPointerCapture(e.pointerId) }); cv.addEventListener('pointermove', e => { if (x == null) return; S.drag -= (e.clientX - x) * .005; x = e.clientX; S.dirty = 1 }); for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => x = null);
} catch (e) { console.warn(e); stage.classList.add('still') }

// ---------- places
{ const tabs = [...document.querySelectorAll('#places button')], fig = $('place'), im = fig.querySelector('img'), cp = fig.querySelector('figcaption'); const show = b => { tabs.forEach(t => t.setAttribute('aria-pressed', t === b)); im.src = `img/${b.dataset.img}.webp`; im.alt = b.dataset.alt; cp.textContent = b.dataset.text }; tabs.forEach(b => b.onclick = () => show(b)) }

// ---------- the city loads around you
{ const c = $('tiles'), x = c.getContext('2d'), W = 1160, H = 1240, G = data.g, SX = (G.NX - 1) * G.cs, SY = (G.NY - 1) * G.cs, im = new Image(), X = v => (v - G.gx0) / SX * W, Y = v => (1 - (v - G.gy0) / SY) * H, R = { computer: 1500, phone: 560 }; let mode = innerWidth > 820 ? 'computer' : 'phone', p = [334, 5248]; c.width = W; c.height = H;
  const draw = () => { x.clearRect(0, 0, W, H); if (im.complete) x.drawImage(im, 0, 0, W, H); x.fillStyle = 'rgba(16,30,45,.5)'; x.fillRect(0, 0, W, H); const r = R[mode], S = G.ts; let n = 0, kb = data.core[0], b = data.core[1]; const lit = (a, d, w, h) => { const l = X(a), t = Y(d + h), q = X(a + w) - l, s = Y(d) - t; x.save(); x.beginPath(); x.rect(l, t, q, s); x.clip(); if (im.complete) x.drawImage(im, 0, 0, W, H); x.restore(); x.strokeStyle = '#f2b84b'; x.lineWidth = 2.5; x.strokeRect(l + 1, t + 1, q - 2, s - 2) };
    lit(G.x0, G.y0, G.x1 - G.x0, G.y1 - G.y0); for (const [i, j, k, v] of data.tiles) { const a = G.x0 + i * S, d = G.y0 + j * S, D = Math.hypot(Math.max(a - p[0], 0, p[0] - a - S), Math.max(d - p[1], 0, p[1] - d - S)); if (D < r) { n++; kb += k; b += v; lit(a, d, S, S) } }
    x.beginPath(); x.arc(X(p[0]), Y(p[1]), r / SX * W, 0, 7); x.strokeStyle = 'rgba(255,255,255,.65)'; x.setLineDash([10, 9]); x.lineWidth = 2; x.stroke(); x.setLineDash([]); x.beginPath(); x.arc(X(p[0]), Y(p[1]), 15, 0, 7); x.fillStyle = '#c8402b'; x.fill(); x.lineWidth = 5; x.strokeStyle = '#fff'; x.stroke(); $('tn').textContent = n; $('tm').textContent = ((kb - data.core[0]) / 1000).toFixed(1) + ' MB'; $('tb').textContent = NF(b) };
  const set = (a, b) => { p = [Math.min(G.gx0 + SX, Math.max(G.gx0, a)), Math.min(G.gy0 + SY, Math.max(G.gy0, b))]; draw() }; im.onload = draw; im.src = 'data/map.webp'; draw();
  let on = 0; const to = e => { const r = c.getBoundingClientRect(); set((e.clientX - r.left) / r.width * SX + G.gx0, (1 - (e.clientY - r.top) / r.height) * SY + G.gy0) }, near = e => { const r = c.getBoundingClientRect(); return Math.hypot((X(p[0]) / W) * r.width - (e.clientX - r.left), (Y(p[1]) / H) * r.height - (e.clientY - r.top)) < 44 };
  c.addEventListener('touchstart', e => { const t = e.touches[0]; if (near(t)) e.preventDefault() }, { passive: false }); c.onpointerdown = e => { if (e.pointerType == 'mouse' || near(e)) { on = 1; c.setPointerCapture(e.pointerId); to(e) } }; c.onpointermove = e => on && to(e); c.onpointerup = c.onpointercancel = () => on = 0; c.onclick = to;
  c.onkeydown = e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (d) { e.preventDefault(); set(p[0] + d[0] * 300, p[1] + d[1] * 300) } };
  for (const b of document.querySelectorAll('[data-go]')) b.onclick = () => set(...b.dataset.go.split(',').map(Number)); for (const b of document.querySelectorAll('[data-mode]')) b.onclick = () => { mode = b.dataset.mode; document.querySelectorAll('[data-mode]').forEach(q => q.setAttribute('aria-pressed', q === b)); draw() }; document.querySelectorAll('[data-mode]').forEach(q => q.setAttribute('aria-pressed', q.dataset.mode == mode)) }

// ---------- the updates, one by one
{ const L = await (await fetch('data/updates.json')).json(), K = ['city', 'move', 'life', 'look', 'solid'], box = $('dots'), r = $('when'), end = L[L.length - 1][1]; r.max = L.length - 1; const D = L.map(([n, h, k], i) => { const d = document.createElement('i'); d.className = k; d.style.left = h / end * 100 + '%'; d.style.top = K.indexOf(k) * 20 + 10 + '%'; d.onclick = () => { r.value = i; show() }; box.append(d); return d });
  const show = () => { const i = +r.value, [n, h, , t] = L[i]; D.forEach((d, j) => { d.classList.toggle('done', j <= i); d.classList.toggle('at', j == i) }); $('uh').textContent = h < 1 ? 'The start' : `Day ${Math.floor(h / 24) + 1}`; $('ut').textContent = t; $('un').textContent = `Update ${i + 1} of ${L.length}`; r.setAttribute('aria-valuetext', `${t}, day ${Math.floor(h / 24) + 1}`) }; r.oninput = show; r.value = L.findIndex(u => u[0] == 133); show(); $('prev').onclick = () => { r.value = +r.value - 1; show() }; $('next').onclick = () => { r.value = +r.value + 1; show() } }
