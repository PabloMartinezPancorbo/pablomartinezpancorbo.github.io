'use strict';
// Two small SVG charts for the page: a line for each run over training, and rows of dots.
(function (root) {
  const NS = 'http://www.w3.org/2000/svg', el = (p, n, a = {}, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; p.append(e); return e; };
  const fmt = v => Math.round(v).toLocaleString('en-GB');
  // runs: [{name, cls, points: [[x, y]]}]
  function lines(box, o) {
    let W = 0; const tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true;
    const draw = () => {
      W = box.clientWidth; const H = Math.min(380, Math.max(260, W * .42)), L = 34, R = 14, T = 16, B = 44, X = v => L + v / o.xMax * (W - L - R), Y = v => H - B - v / o.yMax * (H - T - B); box.replaceChildren(tip);
      const s = el(box, 'svg', {viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': o.alt});
      if (o.band) { el(s, 'rect', {x: X(0), y: T, width: X(o.band.to) - X(0), height: H - T - B, class: 'band'}); el(s, 'text', {x: X(0) + 10, y: T + 22, class: 'say'}, o.band.text); }
      for (const v of o.yTicks) { el(s, 'line', {x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: 'grid'}); el(s, 'text', {x: L - 8, y: Y(v) + 5, 'text-anchor': 'end'}, v); }
      for (const v of o.xTicks) el(s, 'text', {x: X(v), y: H - B + 22, 'text-anchor': v ? v === o.xMax ? 'end' : 'middle' : 'start'}, fmt(v)); el(s, 'text', {x: (L + W - R) / 2, y: H - 3, 'text-anchor': 'middle', class: 'soft'}, o.xName);
      for (const r of o.runs) { el(s, 'path', {d: 'M' + r.points.map(([x, y]) => X(x).toFixed(1) + ' ' + Y(y).toFixed(1)).join('L'), class: 'line ' + r.cls}); for (const [x, y] of r.points) el(s, 'circle', {cx: X(x), cy: Y(y), r: 4, class: 'dot ' + r.cls}); }
      const hair = el(s, 'line', {y1: T, y2: H - B, class: 'hair', visibility: 'hidden'}), xs = o.runs[0].points.map(p => p[0]);
      const move = e => { const q = s.getBoundingClientRect(), v = (e.clientX - q.left - L) / (W - L - R) * o.xMax; let i = 0; xs.forEach((x, k) => { if (Math.abs(x - v) < Math.abs(xs[i] - v)) i = k; }); hair.setAttribute('x1', X(xs[i])); hair.setAttribute('x2', X(xs[i])); hair.setAttribute('visibility', 'visible'); tip.hidden = false; tip.textContent = `${fmt(xs[i])} moves: ` + o.runs.map(r => `${r.name} ${r.points[i][1]}`).join(', '); tip.style.left = Math.min(Math.max(X(xs[i]), 105), W - 105) + 'px'; };
      s.addEventListener('pointermove', move); s.addEventListener('pointerdown', move); s.addEventListener('pointerleave', () => { tip.hidden = true; hair.setAttribute('visibility', 'hidden'); });
    };
    new ResizeObserver(() => { if (box.clientWidth !== W) draw(); }).observe(box); draw();
  }
  // rows: [{name, note, values: [..], hot}]: one dot for each run, all on one scale
  function dots(box, o) {
    const pc = v => (v - o.min) / (o.max - o.min) * 100, unit = o.unit || '';
    box.innerHTML = o.rows.map(r => { const lo = Math.min(...r.values), hi = Math.max(...r.values); return `<div class="drow${r.hot ? ' hot' : ''}"><span class="dname">${r.name}</span><span class="dtrack"><i class="span" style="left:${pc(lo)}%;width:${pc(hi) - pc(lo)}%"></i>${r.values.map(v => `<i class="pt" tabindex="0" style="left:${pc(v)}%" data-v="${fmt(v)}${unit}" aria-label="${r.name}: ${fmt(v)}${unit}"></i>`).join('')}</span></div>`; }).join('') + `<div class="drow axis"><span></span><span class="dtrack">${o.ticks.map(t => `<b style="left:${pc(t)}%">${fmt(t)}</b>`).join('')}</span></div>`;
  }
  root.AgentCharts = {lines, dots};
})(this);
