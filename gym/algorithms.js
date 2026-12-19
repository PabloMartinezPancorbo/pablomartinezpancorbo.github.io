'use strict';
// "Which learning algorithm?": a section any game page can include. It reads a results file
// (from gym/train/compare.js or a game's own experiment script), draws each algorithm's training
// curve on a shared axis of moves, and fills a table with the rows the page asks for.
//
//   GymAlgorithms.mount(element, 'algorithms.json', {
//     intro: 'Same game, same budget…',
//     rows: [{label: 'Points won (test)', value: run => run.test, format: 'percent'}],
//     curveLabel: 'POINTS WON', curveMax: 1,
//   });
//
// config.arms replaces the default list of algorithms, e.g. for the Rainbow parts:
//   arms: [{key: 'base', name: 'DQN', blurb: '…'}, {key: 'nstep', name: '+ n-step', blurb: '…'}]
//
// Each algorithm in the file is a list of runs (one per seed); a row shows the mean, with each
// seed's value in brackets.
(function (root) {
  const ALGORITHMS = {
    dqn: {name: 'DQN', blurb: 'scores every move, learns from replayed memories'},
    reinforce: {name: 'REINFORCE', blurb: 'learns move probabilities at the end of each attempt'},
    a2c: {name: 'A2C', blurb: 'move probabilities plus a critic, learns every 16 moves'},
    ppo: {name: 'PPO', blurb: 'like A2C, but reuses each batch with small, clipped steps'},
    'ppo-long': {name: 'PPO, 5× moves', blurb: 'the same PPO, given five times the practice'},
  };
  const ORDER = ['dqn', 'reinforce', 'a2c', 'ppo', 'ppo-long'];
  const COLORS = ['--ink', '--teal', '--accent', '#8a64bd', '#b0892f', '#4a79c4'];
  const fmt = {
    percent: v => Math.round(v * 100) + '%',
    number: v => Math.round(v).toLocaleString('en-GB'),
    decimal: v => v.toFixed(1),
  };
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;

  function el(tag, attrs = {}, text) {
    const e = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    if (text != null) e.textContent = text;
    return e;
  }

  function mount(container, url, config = {}) {
    const prefix = config.prefix || '';           // which arms to read, e.g. 'hunt-' for 'hunt-ppo'
    container.classList.add('compare');
    container.append(el('p', {class: 'eyebrow'}, 'Experiment'), el('h2', {}, config.title || 'Which learning algorithm?'));
    if (config.intro) container.append(el('p', {class: 'note'}, config.intro));
    const canvas = el('canvas', {class: 'chart', 'aria-label': 'Training curves for each learning algorithm'});
    const legend = el('div', {class: 'legend'});
    const caption = el('p', {class: 'note'});
    const table = el('table');
    const note = el('p', {class: 'note'}, 'Loading results…');
    container.append(canvas, legend, caption, table, note);
    let data = null;

    function color(i) {
      const c = COLORS[i % COLORS.length];
      return c.startsWith('--') ? getComputedStyle(document.documentElement).getPropertyValue(c).trim() : c;
    }
    const order = config.arms ? config.arms.map(a => a.key) : ORDER;
    const info = config.arms ? Object.fromEntries(config.arms.map(a => [a.key, a])) : ALGORITHMS;
    function arms() { return order.filter(k => data && data[prefix + k]).map(k => ({key: k, runs: data[prefix + k]})); }

    function draw() {
      if (!data) return;
      const dpr = Math.min(devicePixelRatio || 1, 2), box = canvas.getBoundingClientRect();
      canvas.width = Math.round(box.width * dpr); canvas.height = Math.round(box.height * dpr);
      const g = canvas.getContext('2d'), w = canvas.width, h = canvas.height, top = 18 * dpr, pad = 8 * dpr;
      const css = getComputedStyle(document.documentElement), line = css.getPropertyValue('--line').trim(), teal = css.getPropertyValue('--teal').trim();
      g.clearRect(0, 0, w, h);
      g.strokeStyle = line; g.lineWidth = dpr; g.beginPath(); g.moveTo(0, h - pad + .5); g.lineTo(w, h - pad + .5); g.stroke();
      const list = arms(), budget = config.budget || Math.min(...list.filter(a => !a.key.endsWith('-long')).map(a => Math.min(...a.runs.map(r => r.moves))));
      const max = config.curveMax || 1, y = v => h - pad - Math.min(v / max, 1) * (h - pad - top);
      list.forEach(({runs}, i) => {
        // average the seeds' curves on a common grid of moves
        const grid = Array.from({length: 40}, (_, k) => (k + 1) * budget / 40);
        const pts = grid.map(m => {
          const vals = runs.map(r => { const p = r.curve.filter(c => c.moves <= m); return p.length ? p[p.length - 1].avg : null; }).filter(v => v != null);
          return vals.length ? [m, mean(vals)] : null;
        }).filter(Boolean);
        g.strokeStyle = color(order.indexOf(list[i].key)); g.lineWidth = 2 * dpr; g.beginPath();
        pts.forEach(([m, v], k) => g[k ? 'lineTo' : 'moveTo']((m / budget) * w, y(v)));
        g.stroke();
      });
      g.font = `${11 * dpr}px Code, monospace`; g.fillStyle = teal;
      g.fillText(config.curveLabel || '', 0, 11 * dpr);
      g.textAlign = 'right'; g.fillText(`${Math.round(budget).toLocaleString('en-GB')} MOVES`, w, h - 12 * dpr); g.textAlign = 'left';
    }

    function render() {
      const list = arms();
      legend.replaceChildren(...list.map(({key}) => {
        const s = el('span'), i = el('i');
        i.style.background = color(order.indexOf(key));
        s.append(i, document.createTextNode(info[key].name));
        return s;
      }));
      caption.textContent = config.caption || 'Training curves, averaged over seeds.';
      const head = el('tr'); head.append(el('th'));
      list.forEach(({key}) => head.append(el('th', {}, info[key].name)));
      const body = el('tbody');
      const how = el('tr'); how.append(el('td', {}, config.blurbLabel || 'How it learns'));
      list.forEach(({key}) => { const td = el('td'); td.append(el('b', {}, info[key].blurb)); how.append(td); });
      body.append(how);
      for (const row of config.rows || []) {
        const tr = el('tr'); tr.append(el('td', {}, row.label));
        const f = fmt[row.format] || fmt.decimal;
        list.forEach(({runs}) => {
          const vals = runs.map(row.value), td = el('td');
          td.append(el('b', {}, f(mean(vals)) + (vals.length > 1 ? ` (${vals.map(f).join(', ')})` : '')));
          tr.append(td);
        });
        body.append(tr);
      }
      const thead = el('thead'); thead.append(head);
      table.replaceChildren(thead, body);
      note.textContent = data.conclusion || '';
      draw();
    }

    fetch(url).then(r => r.json()).then(d => { data = d; render(); })
      .catch(error => { note.textContent = 'Could not load the results.'; console.warn(error); });
    new ResizeObserver(draw).observe(canvas);
    new MutationObserver(draw).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
    return {redraw: draw};
  }

  const api = {mount, ALGORITHMS};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GymAlgorithms = api;
})(this);
