// Days in a row, and what they pay. The first half is plain arithmetic and knows nothing about the screen, so any app that keeps { day: points } can use it.
// Every day pays, and pays a little more with each full week. Every 7th day, every 30th and every full year bring a bonus on top, and each is larger than the one before.
export const WEEK = 7, MONTH = 30, YEAR = 365, YEARLY = 100000;
export const pay = n => { const week = n % WEEK ? 0 : 50 + 10 * (n / WEEK), month = n % MONTH ? 0 : 300 * (n / MONTH), year = n % YEAR ? 0 : YEARLY * (n / YEAR), day = 10 + Math.floor(n / WEEK); return { n, day, week, month, year, total: day + week + month + year } };
export const run = (days, today) => { let n = 0, d = days[today] ? today : today - 1; while (days[d] > 0) { n++; d-- } return n };
export const longest = days => { let best = 0, n = 0, was = -9; for (const d of Object.keys(days).map(Number).filter(d => days[d] > 0).sort((a, b) => a - b)) { n = d === was + 1 ? n + 1 : 1; was = d; best = Math.max(best, n) } return best };
const whole = x => Number.isInteger(x) && x >= 0 && x < 1e9, read = r => { const o = { paid: 0, coins: 0 }; for (const k in o) if (whole(r?.[k])) o[k] = r[k]; return o };
// call it after every save. Pays each day of the current run once, whatever the number of calls; days earned before this existed are paid at the first call
export function settle(p, today) {
  const s = p.streak = read(p.streak); if (s.paid > today + 1) s.paid = today; // a clock that was once wrong must not stop the pay for good
  if (!(p.days[today] > 0) || s.paid >= today || !p.kit) return null; const n = run(p.days, today), old = []; let sum = 0; for (let k = 1; k <= n; k++) if (today - n + k > s.paid) { const x = pay(k); sum += x.total; if (k < n) old.push(x) }
  s.paid = today; s.coins += sum; p.kit.bonus += sum; const now = pay(n); return { ...now, sum, back: sum - now.total, big: !!(now.week || now.month || now.year) } }
// the bonuses still ahead after n days: the next week, the next months and the next years
export const ahead = n => { const up = (size, i) => (Math.floor(n / size) + i) * size, l = [[up(WEEK, 1), 'week'], ...[1, 2, 3].map(i => [up(MONTH, i), 'month']), ...[1, 2, 3].map(i => [up(YEAR, i), 'year'])]; return l.map(([at, kind]) => ({ at, kind, left: at - n, yen: pay(at)[kind] })) };
// 三日 is みっか, not さんにち: how to read a number of days, up to a hundred, and of years
const ONE = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'], DAYS = { 1: 'いちにち', 2: 'ふつか', 3: 'みっか', 4: 'よっか', 5: 'いつか', 6: 'むいか', 7: 'なのか', 8: 'ようか', 9: 'ここのか', 10: 'とおか', 20: 'はつか', 100: 'ひゃくにち' };
export const reading = n => { if (n % YEAR === 0 && n / YEAR < 10) return (n / YEAR === 4 ? 'よ' : ONE[n / YEAR]) + 'ねん'; if (DAYS[n]) return DAYS[n]; if (n > 100) return ''; const t = Math.floor(n / 10), u = n % 10; return (t > 1 ? ONE[t] : '') + 'じゅう' + (u === 4 ? 'よっか' : (u === 7 ? 'しち' : u === 9 ? 'く' : ONE[u]) + 'にち') };
export const name = n => n % YEAR === 0 ? `${n / YEAR}年連続` : `${n}日連続`, kana = n => { const r = reading(n); return r && r + ' れんぞく' };
export const inWords = n => n % YEAR === 0 ? n === YEAR ? '1 year' : `${n / YEAR} years` : n === 1 ? '1 day' : `${n} days`;

// ---------- on screen
const num = n => n.toLocaleString('en-GB'), yen = n => '¥' + num(n);
export function streaks({ el, btn, get, today, show, close, settings, say, calm, romaji }) {
  let won = null; const jp = (x, tag = 'b', cls = '') => { const e = el(tag, cls, x); e.lang = 'ja'; return e }, title = n => { const h = el('div', 'st-title'), k = kana(n); h.append(jp(name(n), 'h2', 'jj-min')); if (k) { const p = el('p', 'st-read'); p.append(jp(k, 'span'), el('span', '', romaji(k))); h.append(p) } return h };
  const why = x => [[x.day, x.n === 1 ? 'First day' : `Day ${num(x.n)}`], [x.week, `${num(x.n / WEEK)}${x.n === WEEK ? ' week' : ' weeks'} without a gap`], [x.month, `${num(x.n)} days in a row`], [x.year, x.n === YEAR ? 'A whole year!' : `${x.n / YEAR} whole years!`], [x.back, 'For the days before today']].filter(r => r[0]);
  // what was just earned, as a strip for any screen that ends something
  const strip = x => { const d = el('div', 'st-won' + (x.big ? ' big' : '') + (x.year ? ' year' : '')); d.setAttribute('role', 'status'); const top = el('div', 'st-top'); top.append(jp(name(x.n), 'b', 'jj-min'), el('span', 'st-yen', '+' + yen(x.sum))); d.append(top); const l = why(x); if (l.length > 1) { const u = el('div', 'st-why'); for (const [n, t] of l) { const r = el('p'); r.append(el('span', '', t), el('b', '', '+' + yen(n))); u.append(r) } d.append(u) } if (x.big && !calm) for (let i = 0; i < (x.year ? 46 : x.month ? 30 : 16); i++) { const c = el('i', 'st-coin'); c.setAttribute('aria-hidden', 'true'); c.style.setProperty('--x', `${i * 37 % 100}%`); c.style.setProperty('--w', `${i * 53 % 90 / 100}s`); c.style.setProperty('--r', `${i * 71 % 360}deg`); d.append(c) } return d };
  const S = {
    // after each save: pays, and keeps the news until a screen can show it
    settle() { const x = settle(get(), today()); if (x) won = x; return x },
    // on the closing screen of a lesson, a test or a game
    reward(box) { if (!won) return; const x = won; won = null; box.append(strip(x)); if (x.big) say(name(x.n)) },
    // back on the road with news nobody has shown yet
    home(road) { if (!won || document.querySelector('.jj-talk,.q-cine,.g-on,.nt-film')) return; const x = won; won = null; if (x.big) { const v = show(`${inWords(x.n)} in a row`), e = el('div', 'jj-end'); e.append(strip(x)); const b = btn('jj-go', 'Back to the road', close); e.append(b, btn('jj-go quiet', 'What comes next', S.open)); v.append(e); b.focus({ preventScroll: true }); say(name(x.n)); return } road.querySelector('.st-toast')?.remove(); const d = strip(x); d.classList.add('st-toast'); road.append(d); setTimeout(() => d.remove(), 5200) },
    open() {
      const p = get(), t = today(), n = run(p.days, t), done = p.days[t] > 0, s = read(p.streak), v = show('Days in a row'), b = el('div', 'jj-panel st'); b.append(n ? title(n) : el('h2', '', 'Start a run today'));
      const next = pay(n + 1); b.append(el('p', 'st-now' + (done || !n ? '' : ' risk'), done ? `Today is done. Come back tomorrow for ${yen(next.total)}.` : n ? `Learn or review a card today to keep your run and earn ${yen(next.total)}. Your day ends at 4 in the morning.` : `Learn or review a card today and earn ${yen(next.total)}. Every day in a row pays more.`));
      const from = Math.floor((done ? n - 1 : n) / WEEK) * WEEK, row = el('ol', 'st-week'); for (let k = from + 1; k <= from + WEEK; k++) { const x = pay(k), li = el('li', (k <= n ? 'got' : k === n + 1 && !done ? 'now' : '') + (x.week ? ' gift' : '')); li.append(el('small', '', n + 7 > 99 ? num(k) : `Day ${k}`), el('i', '', k <= n ? '✓' : ''), el('b', '', x.total < 1e4 ? yen(x.total) : `¥${Math.floor(x.total / 1e3)}k`)); li.setAttribute('aria-label', `Day ${k}: ${yen(x.total)}${k <= n ? ', earned' : ''}`); row.append(li) } b.append(row);
      b.append(el('h3', '', 'Coming up')); const list = el('div', 'st-next'); for (const x of ahead(n)) { const r = el('div', x.kind), w = el('div'); w.append(el('b', '', x.kind === 'year' ? x.at === YEAR ? '1 year' : `${x.at / YEAR} years` : `${num(x.at)} days`), el('small', '', x.left === 1 ? done ? 'Tomorrow' : 'Today' : `${num(x.left)} days to go`)); const m = el('div', 'st-bar'), i = el('i'); i.style.width = `${n / x.at * 100}%`; m.append(i); w.append(m); r.append(w, el('span', 'st-yen', yen(x.yen))); list.append(r) } b.append(list, el('p', 'st-rule', `Every day pays, and the daily pay grows by ¥1 with each full week. Every 7 days, every 30 days and every year bring a bonus on top, larger each time. If you miss a day, the count starts again at day 1. The coins you have earned stay yours.`));
      const c = el('div', 'st-sum'); for (const [k, x] of [['Longest run', inWords(Math.max(longest(p.days), n))], ['Earned by coming back', yen(s.coins)]]) { const q = el('p'); q.append(el('b', '', x), el('span', '', k)); c.append(q) } b.append(c, btn('jj-go', 'Back to the road', close), btn('jj-go quiet', 'Change my daily goal', settings)); v.append(b) }
  }; return S }
