// Which level each stretch of the road belongs to, and how the road says so: a strip along the top, a plate beside the name of the stop, the colour of the signpost, and a card on arrival.
export const LEVELS = [
  { id: 'kana', jp: 'かな', en: 'Kana', from: 0, first: 1, to: 10, c: '#b8326a', road: 'Tokaido, Edo to Hakone' },
  { id: 'n5', jp: 'N5', en: 'N5', from: 11, first: 11, to: 31, c: '#1a7a4c', road: 'Tokaido, on to Arai' },
  { id: 'n4', jp: 'N4', en: 'N4', from: 32, first: 32, to: 53, c: '#1b66b4', road: 'Tokaido, on to Kyoto' },
  { id: 'n3', jp: 'N3', en: 'N3', from: 54, first: 55, to: 123, c: '#7438ae', road: 'Nakasendo, the mountain road to Edo' },
  { id: 'n2', jp: 'N2', en: 'N2', from: 124, first: 125, to: 191, c: '#ad4a08', road: 'Bashō’s Narrow Road through the north' },
  { id: 'n1', jp: 'N1', en: 'N1', from: 192, first: 193, to: 279, c: '#b01c2a', road: 'Hiroshima to Tokyo' }];
export const levelAt = s => LEVELS.findLast(l => s >= l.from) || LEVELS[0];
export const count = l => l.to - l.first + 1;
// where a stop lies within its level, from 0 (the way in) to the last one
export const within = s => { const l = levelAt(s); return Math.max(0, Math.min(count(l), s - l.first + 1)) };
// the next door on the road from here. regions: those of the engine, each ending at a door
export const doorOf = (s, regions) => regions.find(r => s <= r.to);

export function levels({ el, btn, road, where, show, close, get, stand, look, regions, names }) {
  const plate = (l, cls = '') => { const b = el('b', 'lv-plate ' + l.id + ' ' + cls, l.jp); if (l.id === 'kana') b.lang = 'ja'; b.style.setProperty('--lv', l.c); return b };
  const strip = btn('lv-strip', '', () => S.open()), S = { plate }; road.append(strip); const spot = el('span', 'lv-spot'); where.prepend(spot); let was = '';
  // s: the stop on show. The dot is where the traveller really stands
  S.draw = s => { const l = levelAt(s), n = within(s), t = count(l), me = stand(); strip.innerHTML = ''; strip.setAttribute('aria-label', `Level ${l.en}${n ? `, stop ${n} of ${t}` : ''}. See all levels`);
    for (const x of LEVELS) { const on = x === l, p = me > x.to ? 1 : me < x.first ? 0 : within(me) / count(x), e = el('span', on ? 'on' : me > x.to ? 'past' : ''); e.style.setProperty('--lv', x.c); e.style.setProperty('--p', p * 100 + '%'); const b = el('b', '', x.jp); if (x.id === 'kana') b.lang = 'ja'; e.append(b); if (on) e.append(el('small', '', n ? `${n} of ${t}` : 'starts here')); strip.append(e) }
    spot.replaceChildren(plate(l, was && was !== l.id ? 'pop' : '')); was = l.id };
  // on arrival: the plate, and at the first stop of a level, that it begins
  S.card = (to, from) => { const l = levelAt(to), d = el('div', 'lv-card'); d.append(plate(l)); const fresh = levelAt(from) !== l; if (fresh) d.append(el('span', '', `${l.en} begins`)); else d.append(el('small', '', `Stop ${within(to)} of ${count(l)}`)); d.fresh = fresh; return d };
  S.open = () => { const st = show('Levels'), h = el('div', 'jj-panel lv-list'), me = stand(), here = levelAt(me), P = get(); h.append(el('h2', '', 'The road, level by level')); for (const l of LEVELS) { const d = el('div', 'lv-row' + (l === here ? ' here' : '')), t = el('div'), n = me > l.to ? count(l) : l === here ? within(me) : 0, doors = regions.filter(r => r.to >= l.first && r.to <= l.to); d.style.setProperty('--lv', l.c); t.append(el('b', '', l === here ? 'You are here' : me > l.to ? 'Walked' : 'Ahead'), el('p', '', `${l.road}. ${l === here && n ? `Stop ${n} of ${count(l)}.` : `${count(l)} stops.`}`)); const m = el('div', 'lv-bar'), i = el('i'); i.style.width = n / count(l) * 100 + '%'; m.append(i); t.append(m); for (const r of doors) { const open = P.gates.includes(r.id), left = r.to - me; t.append(el('small', open ? 'open' : '', `${open ? '✓ ' : ''}${r.gate} door: ${open ? 'open' : l.id === 'kana' ? 'kana test' : `${/a$/.test(r.id) ? 'half' : 'full'} ${l.en} exam${l === here && left > 0 ? `, ${left} ${left === 1 ? 'stop' : 'stops'} ahead` : ''}`}`)) } t.append(btn('jj-link', l === here ? `Look at ${names[me].en}` : `Look at the start, ${names[l.first].en}`, () => { close(); look(l === here ? null : l.first) })); d.append(plate(l), t); h.append(d) } st.append(h); h.querySelector('.here')?.scrollIntoView({ block: 'center' }) };
  return S;
}
