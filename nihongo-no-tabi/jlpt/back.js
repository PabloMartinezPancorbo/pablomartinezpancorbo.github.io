// The phone's back button goes up one level: out of a lesson, a menu or a tab, and only from the road itself out of the app, on the second press.
// A page alone in its window has nothing to go back to, so a few steps are kept in reserve. They are laid down on a touch, because browsers pass over steps that a page adds by itself.
const KEEP = 8;
// levels: from the top down, functions that go up one level and return true, or return false when there is nothing of theirs open. hint(): the word before leaving. win: the window
export function backward({ levels, hint, win = window }) {
  const H = win.history, S = { get n() { return n } }; let n = H.state?.tabi || 0, leaving = 0; try { H.scrollRestoration = 'manual' } catch { }
  const fill = e => { if (leaving || !e.isTrusted) return; while (n < KEEP) H.pushState({ tabi: ++n }, '') };
  S.up = () => levels.some(f => f());
  win.addEventListener('click', fill, true); win.addEventListener('keyup', fill, true);
  win.addEventListener('popstate', e => {
    const to = e.state?.tabi || 0, down = to < n; n = to; if (!down) return; if (leaving) { leaving = 0; return }
    if (S.up()) return; hint(); if (n) { leaving = 1; H.go(-n) } // the next press leaves
  });
  return S;
}
// Which menu a sheet was opened from. menus: the title of each menu, and how to open it again
export function menus(list) {
  let from = '', now = ''; return { on(title, fresh) { if (fresh) from = ''; if (list[title]) from = title; now = title }, up() { if (!from || from === now) return null; const f = list[from]; return f } };
}
