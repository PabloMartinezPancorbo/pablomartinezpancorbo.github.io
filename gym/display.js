'use strict';

// Rendering-only display preferences shared by the minimalist RL Gym games.
// Never reads/writes an environment, agent, reward, action or training state.
(function (root) {
  const KEY = 'rl-gym-display-v1';
  const palettes = {
    snake: {paper:'#e8f4c4', ink:'#183b36', teal:'#378b4b', accent:'#c63253', grid:'#b9d69d', line:'#92b16b', highlight:'#9be26c'},
    maze: {paper:'#f1eac0', ink:'#414d96', teal:'#16835f', accent:'#c55421', grid:'#d5cda5', line:'#a4a0b7', highlight:'#aab6eb'},
    pong: {paper:'#d8e7f2', ink:'#523d92', teal:'#126d91', accent:'#ba3a35', grid:'#c0d1de', line:'#829ab0', highlight:'#a5d9f0'},
    invaders: {paper:'#182039', ink:'#a9d8ff', teal:'#9fdb66', accent:'#ff9569', grid:'#29354f', line:'#52627c', highlight:'#f8df81'},
    chase: {paper:'#14182e', ink:'#f3e6b5', teal:'#4fa8d8', accent:'#ffb347', grid:'#26315a', line:'#52627c', highlight:'#f8df81'},
    blocks: {paper:'#e9e2c4', ink:'#2c2a4a', teal:'#3f7d6e', accent:'#c4473a', grid:'#cfc6a3', line:'#9c946f', highlight:'#f1d36b'}
  };
  const style = `
    .gym-display-toggle { display:flex; justify-content:flex-end; align-items:center; gap:.6rem; margin:0 0 .65rem; flex-wrap:wrap; font:600 .76rem/1.35 var(--mono,monospace); color:var(--body,var(--ink)); }
    .gym-display-toggle button { display:inline-flex; align-items:center; gap:.55rem; border:1px solid var(--line); background:var(--paper); color:var(--ink); border-radius:999px; padding:.45rem .65rem; min-height:44px; cursor:pointer; font:inherit; }
    .gym-display-toggle button:focus-visible { outline:2px solid var(--teal); outline-offset:3px; }
    .gym-display-toggle .track { width:34px; height:19px; border-radius:12px; background:#797d89; position:relative; flex:none; }
    .gym-display-toggle .track::after { content:''; width:13px; height:13px; border-radius:50%; background:#fff; position:absolute; left:3px; top:3px; }
    .gym-display-toggle button[aria-checked=true] .track { background:#5855a2; }
    .gym-display-toggle button[aria-checked=true] .track::after { transform:translateX(15px); }
    .gym-display-toggle button[aria-checked=true] { border-color:#8882cf; }
    .board[data-gym-display=gbc] { background:var(--gbc-paper); border-color:var(--gbc-line); box-shadow:0 0 0 3px #7772a14d; border-radius:4px; overflow:hidden; }
    .board[data-gym-display=gbc] canvas#board { image-rendering:pixelated; }
    .board[data-gym-display=gbc] .overlay { color:var(--gbc-ink); background:color-mix(in srgb,var(--gbc-paper) 90%,transparent); }
    .board[data-gym-display=gbc] .overlay h2,.board[data-gym-display=gbc] .overlay p,.board[data-gym-display=gbc] .overlay small { color:var(--gbc-ink); }
    .board[data-gym-display=gbc] .hud,.board[data-gym-display=gbc] .score { color:#fff5d4; text-shadow:1px 1px #17243b; }
    .board[data-gym-display=gbc] .hud span { padding:.2em .35em; background:#17243bd9; border:1px solid #617a98; border-radius:2px; }
    .board[data-gym-display=gbc] .score { top:.35em; }
    .board[data-gym-display=gbc] .overlay .btn { background:#354e76; color:#fff5d4; }
  `;
  function mount(canvas, game, redraw) {
    const board = canvas.closest('.board'), palette = palettes[game];
    if (!board || !palette) throw new Error('Unknown Gym display board: ' + game);
    if (!document.getElementById('gym-display-css')) {
      const css = document.createElement('style'); css.id = 'gym-display-css'; css.textContent = style; document.head.append(css);
    }
    const bar = document.createElement('div'); bar.className = 'gym-display-toggle';
    const label = document.createElement('span'); label.textContent = 'Display';
    const button = document.createElement('button'); button.type = 'button'; button.setAttribute('role','switch');
    button.setAttribute('aria-label','Game Boy Color display');
    const original = document.createElement('span'); original.textContent = 'Original';
    const track = document.createElement('span'); track.className = 'track'; track.setAttribute('aria-hidden','true');
    const retro = document.createElement('span'); retro.textContent = 'Game Boy Color';
    button.append(original,track,retro); bar.append(label,button); board.before(bar);
    let enabled = false;
    try { enabled = localStorage.getItem(KEY) === 'gbc'; } catch {}
    for (const [name,value] of Object.entries(palette)) board.style.setProperty('--gbc-' + name,value);
    function apply() {
      board.dataset.gymDisplay = enabled ? 'gbc' : 'original';
      button.setAttribute('aria-checked',String(enabled));
      original.style.opacity = enabled ? '.65' : '1';
      retro.style.opacity = enabled ? '1' : '.65';
    }
    apply();
    button.addEventListener('click', () => {
      enabled = !enabled; apply();
      try { localStorage.setItem(KEY, enabled ? 'gbc' : 'original'); } catch {}
      redraw();
    });
    return {
      get retro() { return enabled; },
      palette(originalColors) { return enabled ? {...originalColors,...palette} : originalColors; },
      fit(virtualWidth = 160) {
        if (!enabled) return false;
        const box = canvas.getBoundingClientRect();
        if (!(box.width > 0 && box.height > 0)) return false;
        const width = virtualWidth, height = Math.max(1,Math.round(width * box.height / box.width));
        if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
        return true;
      }
    };
  }
  root.GymDisplay = {mount};
})(window);
