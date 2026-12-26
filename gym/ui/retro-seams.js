// Retro handheld-style transitions between the full-width sections of a page. No dependencies, any project can use it.
//   RetroSeams.create({sections: document.querySelectorAll('main > section'), effects: {'my-id': 'snake'}})
//   RetroSeams.jumps('a[href^="#"]')      in-page links close and open the screen in blocks, like a battle intro
// A seam lives in the empty padding on both sides of a boundary and plays by itself once when the boundary comes into
// view (again if you scroll back up and return), so text never moves, fades or waits. Without JavaScript, or with reduced motion, the page keeps its plain straight edges.
// Effects: dither (ordered-dot dissolve) · bricks (columns stack up) · blinds (rows slide in from both sides)
//          snake (a snake eats its way across, row by row)
(function (root) {
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const PX = 4;                                                        // canvas pixels per block
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const TIME = {dither: 900, bricks: 1000, blinds: 900, snake: 1900};      // how long each effect plays, in ms
  const clamp = v => Math.max(0, Math.min(1, v));

  // when each block turns, 0 (first) to 1 (last); y counts up from the bottom row, so the new section rises
  const ORDER = {
    dither: (x, y, w, h) => (y / h) * 0.62 + (BAYER[(y & 3) * 4 + (x & 3)] / 16) * 0.38,
    bricks: (x, y, w, h, seed) => hash((x >> 1) + seed * 97) * 0.5 + (y / h) * 0.5,
    blinds: (x, y, w, h) => ((y & 1) ? x : w - 1 - x) / w * 0.86 + (y / h) * 0.14,
    snake: (x, y, w, h) => (y * w + ((y & 1) ? w - 1 - x : x)) / (w * h)
  };

  // the colour of a section at a point: its flat background, or its two-stop linear gradient
  function painter(el) {
    const css = getComputedStyle(el), m = /^linear-gradient\((-?[\d.]+)deg, (rgba?\([^)]+\))[^,]*, (rgba?\([^)]+\))(?: ([\d.]+)%)?\)/.exec(css.backgroundImage);
    if (!m) return () => css.backgroundColor;
    const a = m[1] * Math.PI / 180, sx = Math.sin(a), sy = -Math.cos(a), end = (m[4] || 100) / 100;
    const [c0, c1] = [m[2], m[3]].map(c => c.match(/[\d.]+/g).slice(0, 3).map(Number));
    return (x, y) => {
      const w = el.offsetWidth, h = el.offsetHeight, len = Math.abs(w * sx) + Math.abs(h * sy);
      const t = clamp((((x - w / 2) * sx + (y - h / 2) * sy) / len + 0.5) / end);
      return `rgb(${c0.map((v, i) => Math.round(v + (c1[i] - v) * t))})`;
    };
  }

  function create({sections, effects = {}, cycle = ['dither', 'bricks', 'blinds']}) {
    const list = [...sections], seams = [];
    if (still.matches || !('IntersectionObserver' in window)) return {seams};
    let turn = 0;
    list.slice(1).forEach((below, i) => {
      const canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      const strip = document.createElement('div');                      // hides the last partial column, so the page never gets wider
      strip.style.cssText = 'position:absolute;left:0;right:0;overflow:hidden;pointer-events:none;z-index:1';
      canvas.style.cssText = 'display:block;image-rendering:pixelated;max-width:none';
      strip.append(canvas);
      if (getComputedStyle(below).position === 'static') below.style.position = 'relative';
      below.style.borderTopWidth = '0';
      below.append(strip);
      const name = effects[below.id] || cycle[turn++ % cycle.length];
      seams.push({canvas, strip, seed: i, above: list[i], below, name, order: ORDER[name], g: canvas.getContext('2d'), from: null, p: 0, step: -1});
    });

    function measure(s) {
      const width = s.below.clientWidth, cell = width < 700 ? 8 : 16;
      const room = (el, side) => Math.max(1, Math.min(4, Math.floor((parseFloat(getComputedStyle(el)[side]) - 4) / cell)));
      Object.assign(s, {cell, up: room(s.above, 'paddingBottom'), down: room(s.below, 'paddingTop'), cols: Math.ceil(width / cell), step: -1});
      s.rows = s.up + s.down;
      s.canvas.width = s.cols * PX; s.canvas.height = s.rows * PX;
      s.canvas.style.width = s.cols * cell + 'px'; s.canvas.style.height = s.rows * cell + 'px'; s.strip.style.top = -s.up * cell + 'px';
      const over = painter(s.above), under = painter(s.below), h = s.above.offsetHeight;
      s.colour = [];
      for (let r = 0; r < s.rows; r++) for (let x = 0; x < s.cols; x++) {
        const cx = (x + 0.5) * cell, cy = (r + 0.5 - s.up) * cell;
        s.colour.push(r < s.up ? under(cx, 0) : over(cx, h));
      }
    }

    function draw(s) {
      // a limited number of steps, so it ticks along like an old handheld instead of gliding
      const steps = s.name === 'dither' ? 16 : s.name === 'snake' ? s.cols * s.rows : 26;
      const step = Math.round(s.p * steps);
      if (step === s.step) return;
      s.step = step;
      const p = step / steps, {g, cols, rows} = s;
      g.clearRect(0, 0, s.canvas.width, s.canvas.height);
      for (let r = 0; r < rows; r++) for (let x = 0; x < cols; x++) {
        const turned = s.order(x, rows - 1 - r, cols, rows, s.seed) < p;
        // above the boundary paint blocks of the new section; below it, blocks the old one still holds
        if (turned === r < s.up) { g.fillStyle = s.colour[r * cols + x]; g.fillRect(x * PX, r * PX, PX, PX); }
      }
      if (s.name === 'snake' && p > 0 && p < 1) snake(s, step);
    }
    function snake(s, step) {
      const at = k => { const y = Math.floor(k / s.cols), x = k % s.cols; return [(y & 1) ? s.cols - 1 - x : x, s.rows - 1 - y]; };
      const {g} = s, last = s.cols * s.rows - 1;
      for (let k = Math.max(0, step - 7); k <= Math.min(last, step); k++) {
        const [x, r] = at(k), head = k === Math.min(last, step);
        g.fillStyle = head ? '#e9f7b8' : (k & 1) ? '#b9de83' : '#9bc765'; g.fillRect(x * PX, r * PX, PX, PX);
        if (head) { g.fillStyle = '#142822'; g.fillRect(x * PX + 1, r * PX + 1, 1, 1); g.fillRect(x * PX + 2, r * PX + 1, 1, 1); }
      }
      const ahead = step + 9; if (ahead <= last) { const [x, r] = at(ahead - ahead % 9); g.fillStyle = '#e2556f'; g.fillRect(x * PX + 1, r * PX + 1, 2, 2); }
    }

    let running = false;
    function tick(now) {
      running = false;
      for (const s of seams) {
        if (s.from === null) continue;
        if (!s.from) s.from = now;
        s.p = clamp((now - s.from) / TIME[s.name]);
        draw(s);
        if (s.p === 1) s.from = null; else running = true;
      }
      if (running) requestAnimationFrame(tick);
    }
    // play when the boundary is a little way up the screen; rewind once it has gone back below the screen
    const watch = new IntersectionObserver(entries => {
      for (const e of entries) {
        const s = seams.find(q => q.strip === e.target), below = e.boundingClientRect.top > e.rootBounds.bottom - 1;
        if (e.isIntersecting && s.p === 0 && s.from === null) { s.from = 0; if (!running) { running = true; requestAnimationFrame(tick); } }
        else if (!e.isIntersecting && !below) { s.from = null; s.p = 1; draw(s); }          // jumped past it
      }
    }, {rootMargin: '0px 0px -14% 0px'});
    const rewind = new IntersectionObserver(entries => {
      for (const e of entries) if (!e.isIntersecting && e.boundingClientRect.top > innerHeight - 1) { const s = seams.find(q => q.strip === e.target); s.from = null; s.p = 0; draw(s); }
    });
    const layout = () => { seams.forEach(measure); seams.forEach(draw); };
    layout();
    seams.forEach(s => { watch.observe(s.strip); rewind.observe(s.strip); });
    let timer; new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(layout, 120); }).observe(document.body);
    still.addEventListener('change', () => { if (still.matches) seams.forEach(s => s.strip.remove()); });
    return {seams, layout};
  }

  // Following an in-page link: blocks spiral in over the screen, the page jumps, and they open again (under 0.6 s in all).
  function jumps(selector, {colour = '#0e2a24', close = 260, open = 260} = {}) {
    let busy = false;
    document.addEventListener('click', event => {
      const link = event.target.closest && event.target.closest(selector);
      if (!link || busy || still.matches || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
      if (!target || event.detail === 0) return;                       // keyboard users jump straight there
      event.preventDefault(); busy = true;
      const size = Math.ceil(Math.max(innerWidth, innerHeight) / 12), w = Math.ceil(innerWidth / size), h = Math.ceil(innerHeight / size);
      const canvas = Object.assign(document.createElement('canvas'), {width: w, height: h}), g = canvas.getContext('2d');
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.cssText = `position:fixed;left:0;top:0;width:${w * size}px;height:${h * size}px;z-index:99;pointer-events:none;image-rendering:pixelated;max-width:none`;
      document.body.append(canvas);
      const path = []; let l = 0, t = 0, r = w - 1, b = h - 1;
      while (l <= r && t <= b) {
        for (let x = l; x <= r; x++) path.push([x, t]); t++;
        for (let y = t; y <= b; y++) path.push([r, y]); r--;
        if (t <= b) { for (let x = r; x >= l; x--) path.push([x, b]); b--; }
        if (l <= r) { for (let y = b; y >= t; y--) path.push([l, y]); l++; }
      }
      g.fillStyle = colour;
      const start = performance.now(); let jumped = false;
      const finish = () => { canvas.remove(); busy = false; };
      const go = () => { jumped = true; if (location.hash === link.hash) target.scrollIntoView(); else location.hash = link.hash; };
      requestAnimationFrame(function frame(now) {
        const time = now - start, n = path.length;
        g.clearRect(0, 0, w, h);
        if (time < close) path.slice(0, Math.ceil(n * time / close)).forEach(([x, y]) => g.fillRect(x, y, 1, 1));
        else {
          if (!jumped) go();
          const left = Math.ceil(n * (1 - (time - close - 40) / open));
          if (left <= 0) return finish();
          path.slice(0, left).forEach(([x, y]) => g.fillRect(x, y, 1, 1));
        }
        requestAnimationFrame(frame);
      });
      setTimeout(() => { if (busy) { if (!jumped) go(); finish(); } }, close + open + 900);   // never leave the page covered
    });
  }

  root.RetroSeams = {create, jumps, effects: Object.keys(ORDER)};
})(window);
