// The course as an app: installing it on the phone, and keeping a copy that works with no connection.
(function () {
  const T = window.jjApp = { on: 'serviceWorker' in navigator && /^https?:$/.test(location.protocol), ready: false, core: null, sound: null, failed: '', prompt: null, inside: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, watch: new Set() };
  const keep = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v) } catch { return null } }, tell = () => { for (const f of T.watch) f() };
  if (!T.on) return; T.ready = keep('jj-offline') === '1'; T.heard = keep('jj-sound') === '1';
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); T.prompt = e; tell() }); addEventListener('appinstalled', () => { T.prompt = null; T.inside = true; tell() });
  const send = m => navigator.serviceWorker.ready.then(r => r.active.postMessage(m));
  // What this page was opened with is noted down at once: later the fox changes the icon, and that isn’t a new version
  // ---------- new versions. The stored copy is renewed in the background; this page then opens again by itself if nothing is going on, or offers to
  const have = new Set([...document.querySelectorAll('script[src],link[href]')].map(e => e.src || e.href)); let touched = false, asked = 0;
  for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => touched = true, { once: true, capture: true });
  const quiet = () => !document.querySelector('.jj-sheet:not([hidden]),.jj-talk,.jj-film,.sh:not([hidden])') && !window.JJW?.busy?.();
  T.renew = () => { try { sessionStorage.setItem('jj-renewed', T.fresh) } catch { } location.reload() };
  const renewed = () => { try { return sessionStorage.getItem('jj-renewed') } catch { return '' } };
  const offer = () => { if (!T.fresh || T.fresh === renewed() || document.querySelector('.jj-new')) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'jj-new'; b.append(Object.assign(document.createElement('span'), { textContent: 'A new version is ready' }), Object.assign(document.createElement('b'), { textContent: 'Update now' })); b.onclick = T.renew; document.body.append(b) };
  // by itself only once for each version, so it can never go round in circles
  const turn = () => { let did = ''; try { did = sessionStorage.getItem('jj-renewed') } catch { did = T.fresh } if (T.fresh && did !== T.fresh && quiet()) T.renew(); else offer() };
  const judge = needs => { T.asking = false; const v = needs.filter(u => /\?v=/.test(u)); T.fresh = v.every(u => have.has(u)) ? '' : v.join(); if (T.fresh) { if (!touched || document.hidden) turn(); else offer() } };
  T.look = () => { asked = Date.now(); T.asking = true; T.failed = ''; tell(); navigator.serviceWorker.ready.then(r => r.update()).catch(() => { }); send('stock') };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (T.fresh) turn(); return } if (Date.now() - asked > 6e4) { touched = false; T.look() } }); addEventListener('online', () => T.look()); setInterval(() => { if (!document.hidden && Date.now() - asked > 18e5) T.look() }, 6e4);
  navigator.serviceWorker.addEventListener('message', ({ data: m }) => { if (m.ready) { T.ready = true; T.core = null; keep('jj-offline', '1'); if (m.needs) judge(m.needs) } else if (m.core) T.core = [m.core, m.of]; else if (m.sound) { T.sound = m.sound === m.of ? null : [m.sound, m.of]; if (m.sound === m.of) { T.heard = true; keep('jj-sound', '1') } } else if (m.failed) { T.failed = m.failed; T.asking = false; T.sound = T.core = null } tell() });
  T.sounds = () => { T.failed = ''; T.sound = [0, 1]; tell(); navigator.storage?.persist?.(); send('sounds') };
  T.install = async () => { const p = T.prompt; if (!p) return false; p.prompt(); const r = await p.userChoice; T.prompt = null; tell(); if (r.outcome === 'accepted') navigator.storage?.persist?.(); return r.outcome === 'accepted' };
  addEventListener('load', () => setTimeout(() => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(T.look).catch(() => { }), 1200));
  // the panel: what works without a connection, and the button that puts it on the phone. el, btn: the page's own makers
  T.panel = (el, btn, small) => { const box = el('div', 'jj-app'), ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1; const draw = () => { if (!box.isConnected && box.dataset.in) { T.watch.delete(draw); return } box.innerHTML = ''; if (small && T.inside) { box.hidden = true; return }
      box.append(el('b', '', T.inside ? 'Installed on this device' : 'Play it as an app, even offline')); if (!T.inside) { if (T.prompt) box.append(btn('jj-go', 'Install the app', T.install)); else box.append(el('p', '', ios ? 'In Safari, tap Share, then “Add to Home Screen”.' : 'In your browser’s menu, choose “Add to Home screen” or “Install app”.')) }
      if (small) return; box.append(el('p', '', T.ready ? 'Ready offline: lessons, games, the whole road and your progress.' : T.core ? `Saving for offline use: ${T.core[0]} of ${T.core[1]} files` : T.failed === 'core' ? 'Couldn’t save everything. It will try again next time you’re online.' : 'Saving for offline use…'));
      box.append(T.fresh ? btn('jj-link', 'A new version is ready. Update now', T.renew) : T.asking || T.core ? el('p', '', 'Looking for a new version…') : btn('jj-link', T.ready && T.failed !== 'core' ? 'You have the latest version. Check again' : 'Check for a new version', T.look));
      if (T.heard) box.append(el('p', '', 'The listening recordings are saved too.')); else if (T.sound) box.append(el('p', '', `Saving the recordings: ${T.sound[0]} of ${T.sound[1]}`)); else box.append(btn('jj-link', 'Save the listening recordings too (23 MB)', T.sounds)); box.append(el('small', '', 'Spoken words use your device’s Japanese voice. Offline, that voice has to be installed on the device.')) }; T.watch.add(draw); draw(); setTimeout(() => box.dataset.in = 1, 50); return box };
})();
