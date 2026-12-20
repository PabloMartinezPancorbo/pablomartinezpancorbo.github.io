'use strict';

// Retro RL Gym: "Inside the agent" visuals shared by every game.
//
//   status   where the brain came from (pre-trained offline or learning live) with its training curve
//   loop     the see → decide → act → reward → learn cycle, animated on every move
//   sees     what the agent can see right now
//   table    a lookup-table brain as a heat strip: one column per situation, one row per move
//   net      a neural-network brain with its live activations
//   meters   exploring vs using what it knows; for the network also its replay memory and target copy
//
// Everything redraws at most ~15 times a second, whatever the game speed.
(function (root) {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const svg = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  const fmt = n => Math.round(n).toLocaleString('en-GB');
  function palette() {
    const css = getComputedStyle(document.documentElement), c = {};
    for (const name of ['paper', 'ink', 'teal', 'accent', 'line', 'grid', 'tint', 'body']) c[name] = css.getPropertyValue('--' + name).trim();
    return c;
  }
  function fit(canvas) {
    const dpr = Math.min(devicePixelRatio || 1, 2), box = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(box.width * dpr)), h = Math.max(1, Math.round(box.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    return dpr;
  }
  const rgba = (hex, a) => {
    const m = hex.replace('#', '');
    const n = m.length === 3 ? m.split('').map(ch => parseInt(ch + ch, 16)) : [0, 2, 4].map(i => parseInt(m.slice(i, i + 2), 16));
    return `rgba(${n[0]},${n[1]},${n[2]},${a})`;
  };

  class Panel {
    // options: {brain: 'table' | 'net', actions: [...], memory: bool}
    constructor(container, options) {
      this.o = options;
      this.root = el('section', 'inside');
      this.root.innerHTML = `
        <div class="in-head">
          <p class="eyebrow">Inside the agent</p>
          <span class="badge"><i></i><b class="badge-text">–</b></span>
        </div>
        <div class="in-train">
          <div><span class="in-k">Training so far</span><b class="in-train-text">–</b></div>
          <canvas class="spark" aria-hidden="true"></canvas>
        </div>`;
      container.append(this.root);
      this.badge = this.root.querySelector('.badge');
      this.spark = this.root.querySelector('.spark');
      this.buildLoop();
      this.seesBox = el('div', 'in-sees');
      this.root.append(this.seesBox);
      this.buildBrain();
      this.buildMeters();
      this.colors = palette();
      this.state = {exploration: null, curve: [], sees: [], move: null, reward: null, brainLabel: ''};
      this.dirty = true;
      this.pulses = [];
      new MutationObserver(() => { this.colors = palette(); this.netCache = null; this.dirty = true; })
        .observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
      new ResizeObserver(() => { this.netCache = null; this.dirty = true; }).observe(this.root);
      const tick = now => {
        requestAnimationFrame(tick);
        if (this.root.offsetParent === null) return;      // hidden (play tab)
        if (now - (this.last || 0) < 66) return;
        this.last = now;
        this.render(now);
      };
      requestAnimationFrame(tick);
    }

    // ---- building -------------------------------------------------------------------------
    buildLoop() {
      // see → decide → act, with the reward feeding back into learning
      const s = svg('svg', {viewBox: '0 0 560 150', class: 'loop', role: 'img', 'aria-label': 'The learning loop: the agent sees the game, decides, acts, gets a reward and learns from it'});
      const defs = svg('defs');
      const marker = svg('marker', {id: 'arrow-' + Math.random().toString(36).slice(2), viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse'});
      marker.append(svg('path', {d: 'M0,0 L10,5 L0,10 z', class: 'arrowhead'}));
      defs.append(marker); s.append(defs);
      const mid = `url(#${marker.id})`;
      const nodes = [
        {id: 'game', x: 8, label: 'Game'},
        {id: 'sees', x: 150, label: 'Sees'},
        {id: 'brain', x: 292, label: 'Brain'},
        {id: 'move', x: 434, label: 'Move'},
      ];
      const paths = {
        see: 'M126,42 L148,42', decide: 'M268,42 L290,42', act: 'M410,42 L432,42',
        back: 'M494,64 C494,128 494,132 470,132 L90,132 C66,132 66,128 66,66',
        learn: 'M66,66 C66,104 70,108 96,108 L322,108 C346,108 350,100 350,66',
      };
      for (const [k, d] of Object.entries(paths)) {
        const p = svg('path', {d, class: 'edge edge-' + k, 'marker-end': mid});
        s.append(p);
      }
      const rewardTag = svg('g', {class: 'reward-tag'});
      rewardTag.append(svg('rect', {x: 166, y: 97, width: 92, height: 22, rx: 11}));
      const rt = svg('text', {x: 212, y: 112, 'text-anchor': 'middle'}); rt.textContent = 'reward'; rewardTag.append(rt);
      s.append(rewardTag);
      const backLabel = svg('text', {x: 280, y: 146, 'text-anchor': 'middle', class: 'edge-label'}); backLabel.textContent = 'the game moves on';
      s.append(backLabel);
      for (const n of nodes) {
        const g = svg('g', {class: 'node node-' + n.id});
        g.append(svg('rect', {x: n.x, y: 18, width: 118, height: 48, rx: 10}));
        const t = svg('text', {x: n.x + 12, y: 36, class: 'node-k'}); t.textContent = n.label.toUpperCase(); g.append(t);
        const v = svg('text', {x: n.x + 12, y: 55, class: 'node-v'}); v.textContent = '–'; g.append(v);
        s.append(g);
      }
      this.loop = s;
      this.loopText = Object.fromEntries(nodes.map(n => [n.id, s.querySelector(`.node-${n.id} .node-v`)]));
      this.rewardText = rt; this.rewardTag = rewardTag;
      this.dot = svg('circle', {r: 5, class: 'token'}); s.append(this.dot);
      this.pathEls = {
        see: s.querySelector('.edge-see'), decide: s.querySelector('.edge-decide'), act: s.querySelector('.edge-act'),
        back: s.querySelector('.edge-back'), learn: s.querySelector('.edge-learn'),
      };
      this.root.append(s);
    }
    buildBrain() {
      const box = el('div', 'in-brain');
      box.innerHTML = `<div class="in-brain-head"><span class="in-k">Its brain</span><span class="in-brain-label"></span></div>`;
      this.brainCanvas = el('canvas', this.o.brain === 'net' ? 'net' : 'qstrip');
      box.append(this.brainCanvas);
      box.append(el('p', 'in-cap', this.o.brain === 'net'
        ? 'Dots light up as the network reacts to the current screen. Lines are its learned connections: teal pushes up, orange pushes down. On the right, its score for each move.'
        : 'Each column is a situation it has met, each row a move. Teal: it expects that move to pay off; orange: it expects a penalty. The outlined column is the situation it is in now.'));
      this.root.append(box);
      this.brainLabel = box.querySelector('.in-brain-label');
    }
    buildMeters() {
      const m = el('div', 'in-meters');
      m.innerHTML = `
        <div class="meter explore">
          <span class="in-k">Exploring <em>vs</em> using what it knows</span>
          <div class="track"><i class="fill"></i><i class="mark"></i></div>
          <div class="ends"><span>random moves</span><span class="pct">–</span><span>best guess</span></div>
        </div>`;
      if (this.o.memory) m.insertAdjacentHTML('beforeend', `
        <div class="meter memory">
          <span class="in-k">Replay memory</span>
          <canvas class="mem" aria-hidden="true"></canvas>
          <div class="ends"><span class="mem-n">–</span></div>
          <p class="in-cap">Orange flashes: where in its memory the current batch of 32 past moves comes from.</p>
        </div>
        <div class="meter target">
          <span class="in-k">Target copy</span>
          <svg viewBox="0 0 44 44" class="ring" aria-hidden="true"><circle cx="22" cy="22" r="18" class="ring-bg"/><circle cx="22" cy="22" r="18" class="ring-fg"/></svg>
          <div class="ends"><span class="tgt-n">–</span></div>
        </div>`);
      this.root.append(m);
      this.meters = m;
      this.memCanvas = m.querySelector('.mem');
    }

    // ---- inputs from the game ------------------------------------------------------------------
    setStatus({live, text, train, curve}) {
      this.badge.classList.toggle('live', !!live);
      this.badge.querySelector('.badge-text').textContent = text;
      this.root.querySelector('.in-train-text').textContent = train;
      if (curve) this.state.curve = curve;
      this.dirty = true;
    }
    setBrainLabel(text) { this.brainLabel.textContent = text; }
    setSees(items) { this.state.sees = items; this.seesDirty = true; }
    // called on every move the agent makes (cheap: just stores)
    step({move, reward, exploration, explored}) {
      this.state.move = move; this.state.explored = explored;
      if (reward !== undefined && reward !== null) this.state.reward = reward;
      if (exploration !== undefined) this.state.exploration = exploration;
      this.moved = true;
    }
    setTable(rows, actions, current, updated) { this.table = {rows, actions, current, updated}; this.dirty = true; }
    setNet(net, input, chosen, actions) { this.netState = {net, input, chosen, actions}; this.dirty = true; }
    netChanged() { this.netCache = null; }
    setMemory({size, capacity, sinceSync, syncEvery, learning}) { this.mem = {size, capacity, sinceSync, syncEvery, learning}; }

    // ---- drawing ------------------------------------------------------------------------------
    render(now) {
      if (this.moved) { this.moved = false; this.animateLoop(now); }
      this.drawToken(now);
      if (this.seesDirty) { this.seesDirty = false; this.drawSees(); }
      this.drawMeters();
      if (this.dirty) {
        this.dirty = false;
        this.drawSpark();
        if (this.o.brain === 'net') this.drawNet(); else this.drawTable();
      }
    }
    animateLoop(now) {
      const s = this.state;
      this.loopText.move.textContent = s.move ? `${s.move[0]}${s.move.slice(1).toLowerCase()}${s.explored ? ' (random)' : ''}` : '–';
      this.loopText.game.textContent = this.gameText || 'playing';
      this.loopText.sees.textContent = this.seesText || '–';
      this.loopText.brain.textContent = this.brainText || '–';
      if (s.reward !== null) {
        const r = s.reward;
        const mag = Math.abs(r), digits = mag >= 1 ? 1 : mag >= .1 ? 2 : 3;
        this.rewardText.textContent = r === 0 ? 'reward 0' : `reward ${r > 0 ? '+' : '−'}${+mag.toFixed(digits)}`;
        this.rewardTag.classList.toggle('pos', r > 0);
        this.rewardTag.classList.toggle('neg', r < 0);
        if (Math.abs(r) >= 1) { this.rewardTag.classList.remove('flash'); void this.rewardTag.getBBox(); this.rewardTag.classList.add('flash'); }
        s.reward = null;
      }
      // a token travels round the loop once per update
      this.tokenStart = now;
    }
    drawToken(now) {
      if (this.tokenStart == null) return;
      const order = ['see', 'decide', 'act', 'back', 'learn'], dur = 900;
      const t = (now - this.tokenStart) / dur;
      if (t >= 1) { this.dot.setAttribute('opacity', 0); return; }
      const seg = Math.min(order.length - 1, Math.floor(t * order.length)), local = t * order.length - seg;
      const p = this.pathEls[order[seg]], len = p.getTotalLength(), pt = p.getPointAtLength(len * local);
      this.dot.setAttribute('cx', pt.x); this.dot.setAttribute('cy', pt.y); this.dot.setAttribute('opacity', 1);
      this.dot.classList.toggle('learning', order[seg] === 'learn');
    }
    drawSees() {
      this.seesBox.innerHTML = '<span class="in-k">What it sees</span><div class="chips">' + this.state.sees.map(it => it.grid
        // a small window of cells: 0 empty, 1 blocked, 2 the agent itself, 3 a target or enemy, 4 a coin,
        // 5 a highlighted cell (e.g. a tail), 6 an unseen cell (drawn blank); an optional caption shows underneath
        ? (g => it.caption ? `<span class="sfig">${g}<small>${it.caption}</small></span>` : g)(`<span class="sgrid" style="grid-template-columns:repeat(${it.size},1fr);width:${it.size * (it.cell || 12)}px${it.size > 13 ? ';gap:1px' : ''}" title="${it.label}">${it.grid.map(v => `<i class="c${v}"></i>`).join('')}</span>`)
        : `<span class="sig${it.on ? ' on' : ''}${it.value != null ? ' val' : ''}">${it.label}${it.value != null ? `<b>${it.value}</b>` : ''}</span>`).join('') + '</div>';
    }
    drawMeters() {
      const e = this.state.exploration, box = this.meters.querySelector('.explore');
      if (e == null) { box.hidden = true; } else {
        box.hidden = false;
        const pct = Math.round(e * 100);
        box.querySelector('.fill').style.width = `${100 - pct}%`;
        box.querySelector('.mark').style.left = `${100 - pct}%`;
        box.querySelector('.pct').textContent = `${pct}% random`;
      }
      if (this.o.memory) {
        const show = !!this.mem;
        this.meters.querySelector('.memory').hidden = !show;
        this.meters.querySelector('.target').hidden = !show;
        if (!show) return;
        const {size, capacity, sinceSync, syncEvery, learning} = this.mem;
        this.meters.querySelector('.mem-n').textContent = `${fmt(size)} of ${fmt(capacity)} moves`;
        this.meters.querySelector('.tgt-n').textContent = `refreshed every ${fmt(syncEvery)} moves`;
        const ring = this.meters.querySelector('.ring-fg'), C = 2 * Math.PI * 18;
        ring.style.strokeDasharray = `${C}`; ring.style.strokeDashoffset = `${C * (1 - sinceSync / syncEvery)}`;
        const c = this.memCanvas, dpr = fit(c), w = c.width, h = c.height, ctx = c.getContext('2d'), col = this.colors;
        const cells = 60, cw = w / cells, fill = size / capacity;
        ctx.clearRect(0, 0, w, h);
        for (let i = 0; i < cells; i++) {
          const filled = (i + .5) / cells <= fill;
          ctx.fillStyle = filled ? rgba(col.teal, .35) : rgba(col.line, .6);
          ctx.fillRect(i * cw + dpr * .5, 0, cw - dpr, h);
        }
        if (learning && fill > 0) {
          ctx.fillStyle = col.accent;
          for (let k = 0; k < 6; k++) { const i = Math.floor(Math.random() * cells * fill); ctx.fillRect(i * cw + dpr * .5, 0, cw - dpr, h); }
        }
      }
    }
    drawSpark() {
      const c = this.spark, dpr = fit(c), w = c.width, h = c.height, ctx = c.getContext('2d'), col = this.colors;
      ctx.clearRect(0, 0, w, h);
      const d = this.state.curve;
      if (!d || d.length < 2) return;
      const top = Math.max(...d) || 1, pad = 3 * dpr;
      const x = i => (i / (d.length - 1)) * w, y = v => h - pad - (v / top) * (h - pad * 2);
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, rgba(col.teal, .28)); grad.addColorStop(1, rgba(col.teal, 0));
      ctx.beginPath(); d.forEach((v, i) => ctx[i ? 'lineTo' : 'moveTo'](x(i), y(v)));
      ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fillStyle = grad; ctx.fill();
      ctx.beginPath(); d.forEach((v, i) => ctx[i ? 'lineTo' : 'moveTo'](x(i), y(v)));
      ctx.strokeStyle = col.teal; ctx.lineWidth = 1.6 * dpr; ctx.stroke();
      ctx.fillStyle = col.accent; ctx.beginPath(); ctx.arc(x(d.length - 1), y(d[d.length - 1]), 2.6 * dpr, 0, 7); ctx.fill();
    }
    drawTable() {
      const c = this.brainCanvas, dpr = fit(c), w = c.width, h = c.height, ctx = c.getContext('2d'), col = this.colors;
      ctx.clearRect(0, 0, w, h);
      const t = this.table;
      if (!t || !t.rows.length) {
        ctx.fillStyle = col.teal; ctx.font = `${11 * dpr}px Code, monospace`;
        ctx.fillText('EMPTY: IT HAS NOT LEARNED ANYTHING YET', 0, h / 2); return;
      }
      const labelW = 52 * dpr, A = t.actions.length, n = t.rows.length;
      const gw = w - labelW, rowH = h / A, cw = gw / n;
      // colour scale: the 95th percentile of |value| maps to full strength
      const mags = []; for (const [, v] of t.rows) for (const x of v) mags.push(Math.abs(x));
      mags.sort((a, b) => a - b);
      const scale = mags[Math.floor(mags.length * .95)] || 1;
      ctx.font = `${10 * dpr}px Code, monospace`; ctx.textBaseline = 'middle';
      t.actions.forEach((a, r) => { ctx.fillStyle = col.teal; ctx.fillText(a.toUpperCase().slice(0, 5), 0, (r + .5) * rowH); });
      t.rows.forEach(([key, vals], i) => {
        for (let r = 0; r < A; r++) {
          const v = vals[r], s = Math.min(1, Math.abs(v) / scale);
          ctx.fillStyle = v === 0 ? rgba(col.line, .35) : rgba(v > 0 ? col.teal : col.accent, .12 + .88 * Math.sqrt(s));
          ctx.fillRect(labelW + i * cw, r * rowH + dpr, Math.max(cw - (cw > 4 * dpr ? dpr : 0), 1), rowH - 2 * dpr);
        }
      });
      const cur = t.rows.findIndex(([k]) => k === t.current);
      if (cur >= 0) {
        ctx.strokeStyle = col.ink; ctx.lineWidth = 1.5 * dpr;
        const x = labelW + cur * cw, wd = Math.max(cw, 3 * dpr);
        ctx.strokeRect(x - (wd - cw) / 2, dpr * .5, wd, h - dpr);
        if (t.updated != null) {
          ctx.fillStyle = col.ink;
          ctx.fillRect(x - (wd - cw) / 2, t.updated * rowH + dpr, wd, rowH - 2 * dpr);
        }
      }
    }
    drawNet() {
      const c = this.brainCanvas, dpr = fit(c), w = c.width, h = c.height, ctx = c.getContext('2d'), col = this.colors;
      const st = this.netState;
      ctx.clearRect(0, 0, w, h);
      if (!st) return;
      const {net, input, chosen, actions} = st, view = net.display ? net.display() : net, sizes = view.sizes;
      const outW = 96 * dpr, left = 10 * dpr, right = w - outW;
      const xs = sizes.map((_, l) => left + (l / (sizes.length - 1)) * (right - left));
      const ys = sizes.map(n => Array.from({length: n}, (_, i) => (h * .06) + ((i + .5) / n) * h * .88));
      // learned connections, drawn once into a cache (weights change only while training)
      if (!this.netCache || this.netCache.width !== w || this.netCache.height !== h) {
        const off = document.createElement('canvas'); off.width = w; off.height = h;
        const oc = off.getContext('2d');
        oc.lineWidth = Math.max(.6 * dpr, .6);
        for (let l = 0; l < sizes.length - 1; l++) {
          const W = view.W[l], n = sizes[l], m = sizes[l + 1];
          let mx = 0; for (let i = 0; i < W.length; i++) mx = Math.max(mx, Math.abs(W[i]));
          for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
            const v = W[i * m + j] / mx, a = Math.abs(v);
            if (a < .18) continue;
            oc.strokeStyle = rgba(v > 0 ? col.teal : col.accent, Math.min(.5, a * a * .7));
            oc.beginPath(); oc.moveTo(xs[l], ys[l][i]); oc.lineTo(xs[l + 1], ys[l + 1][j]); oc.stroke();
          }
        }
        this.netCache = off;
      }
      ctx.drawImage(this.netCache, 0, 0);
      // live activations
      const acts = input ? (net.forward(input), net.lastActs) : null;
      for (let l = 0; l < sizes.length; l++) {
        const vals = acts ? acts[l] : null, n = sizes[l];
        let mx = 1e-6; if (vals) for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(vals[i]));
        const r = Math.max(1.6 * dpr, Math.min(4.5 * dpr, (h * .88 / n) * .36));
        for (let i = 0; i < n; i++) {
          const a = vals ? Math.abs(vals[i]) / mx : 0;
          ctx.beginPath(); ctx.arc(xs[l], ys[l][i], l === sizes.length - 1 ? r * 1.8 : r, 0, 7);
          ctx.fillStyle = l === sizes.length - 1 && i === chosen ? col.accent : a > .02 ? rgba(col.teal, .25 + .75 * a) : rgba(col.line, .9);
          ctx.fill();
        }
      }
      // output labels with the move scores
      const out = acts ? acts[acts.length - 1] : null;
      ctx.font = `${11 * dpr}px Code, monospace`; ctx.textBaseline = 'middle';
      actions.forEach((a, i) => {
        const y = ys[sizes.length - 1][i];
        ctx.fillStyle = i === chosen ? col.accent : col.teal;
        ctx.fillText(`${a.toUpperCase()}${out ? ' ' + out[i].toFixed(2) : ''}`, right + 12 * dpr, y);
      });
      // layer captions
      ctx.fillStyle = col.teal; ctx.font = `${9.5 * dpr}px Code, monospace`; ctx.textBaseline = 'top';
      const narrow = w / dpr < 480;
      const caps = [view.firstLabel ? `${sizes[0]} ${narrow ? 'PAT' : 'PATTERNS'}` : narrow ? `${sizes[0]} IN` : `${sizes[0]} INPUTS`, ...sizes.slice(1, -1).map(n => narrow ? String(n) : `${n} NEURONS`), 'MOVES'];
      caps.forEach((t, l) => { ctx.textAlign = l === 0 ? 'left' : l === caps.length - 1 ? 'right' : 'center'; ctx.fillText(t, l === caps.length - 1 ? xs[l] + 6 * dpr : xs[l], 0); });
      ctx.textAlign = 'left';
    }
  }

  // helpers for the games: turn a Q-table into rows of [key, values]
  function rowsFromMap(map) { return Array.from(map, ([k, v]) => [k, Array.from(v)]); }
  function rowsFromObject(obj, actions) { return Object.keys(obj).map(k => [k, actions.map(a => obj[k][a])]); }

  root.Viz = {Panel, rowsFromMap, rowsFromObject};
})(this);
