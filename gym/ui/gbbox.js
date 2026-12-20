// Game Boy style command box, shared by the gym's games. A text panel and a 2 × 2 menu with a ▶ cursor that
// you drive by tap, click or keys, and that an agent can drive visibly (the cursor walks, then presses).
//   const box = GBBox.create(element, {ids: ''});   // ids: prefix for the inner element ids
//   box.text(html); box.menu(cells, {cursor, onPick, interactive}); box.setCursor(i); box.press(i)
//   await box.walk(to, stepMs, sleep); box.key(event) → true if it used the key; box.back()
// A cell: {label, sub, info, disabled, back}
(function (root) {
  function create(el, {ids = ''} = {}) {
    el.classList.add('cbox');
    el.innerHTML = `<div class="cb-left"><div class="cb-text" id="${ids}cb-text"></div><div class="cb-info" id="${ids}cb-info"></div></div><div class="cb-menu" id="${ids}cb-menu"></div>`;
    const textEl = el.querySelector('.cb-text'), infoEl = el.querySelector('.cb-info'), menuEl = el.querySelector('.cb-menu');
    const box = {el, state: {cells: [], cursor: 0, onPick: null, onBack: null, interactive: false}};
    const st = box.state;
    box.text = html => { textEl.innerHTML = html; };
    box.info = html => { infoEl.innerHTML = html; };
    box.menu = (cells, {cursor = 0, onPick = null, onBack = null, interactive = false} = {}) => {
      Object.assign(st, {cells, cursor, onPick, onBack, interactive});
      menuEl.innerHTML = ''; menuEl.hidden = !cells.length; el.classList.toggle('text-only', !cells.length);
      cells.forEach((c, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'cb-cell' + (c.disabled ? ' off' : '');
        b.innerHTML = `<span class="cur">▶</span><span class="lab">${c.label}</span>${c.sub ? `<small>${c.sub}</small>` : ''}`;
        b.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && st.interactive && !c.disabled && st.cursor !== i) box.setCursor(i); });
        b.addEventListener('click', () => { if (st.interactive && !c.disabled) { box.setCursor(i); box.press(i); } });
        menuEl.appendChild(b);
      });
      infoEl.innerHTML = '';
      if (cells.length) box.setCursor(Math.min(cursor, cells.length - 1));
    };
    box.setCursor = i => {
      st.cursor = i;
      [...menuEl.children].forEach((b, k) => b.classList.toggle('on', k === i));
      const c = st.cells[i]; infoEl.innerHTML = c && c.info ? c.info : '';
    };
    box.press = i => {
      const b = menuEl.children[i]; if (!b) return;
      b.classList.add('press'); setTimeout(() => b.classList.remove('press'), 170);
      if (st.onPick) { const fn = st.onPick; fn(st.cells[i], i); }
    };
    // walk the cursor like a d-pad: across first, then up or down
    box.walk = async (to, step = 130, sleep = ms => new Promise(r => setTimeout(r, ms))) => {
      let c = st.cursor;
      while (c !== to) { if (c % 2 !== to % 2) c += to % 2 > c % 2 ? 1 : -1; else c += to > c ? 2 : -2; box.setCursor(c); await sleep(step); }
    };
    // an agent's choice, shown: walk to the cell and press it
    box.choose = async (to, step = 130, sleep) => { await box.walk(to, step, sleep); await (sleep || (ms => new Promise(r => setTimeout(r, ms))))(step); box.press(to); };
    box.key = e => {
      if (!st.interactive || !st.cells.length) return false;
      const n = st.cells.length; let c = st.cursor;
      if (e.key === 'ArrowLeft' && c % 2) c--; else if (e.key === 'ArrowRight' && c % 2 === 0 && c + 1 < n) c++;
      else if (e.key === 'ArrowUp' && c >= 2) c -= 2; else if (e.key === 'ArrowDown' && c + 2 < n) c += 2;
      else if (e.key === 'Enter' || e.key === ' ') { if (!st.cells[c].disabled) box.press(c); return true; }
      else if (e.key === 'Escape' || e.key === 'Backspace') { box.back(); return true; }
      else return false;
      box.setCursor(c); return true;
    };
    // back: press the BACK cell if there is one, otherwise call onBack
    box.back = () => { const k = st.cells.findIndex(x => x.back); if (k >= 0) box.press(k); else if (st.onBack) st.onBack(); };
    box.show = v => { el.hidden = !v; };
    return box;
  }
  root.GBBox = {create};
})(typeof self !== 'undefined' ? self : this);
