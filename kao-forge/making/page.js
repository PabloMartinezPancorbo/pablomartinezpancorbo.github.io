// Two things to try: what a cast costs in time, and what each note fixed.
const $ = id => document.getElementById(id);
const span = d => d < 21 ? [d, 'days'] : d < 250 ? [Math.round(d / 21), 'months'] : [+(d / 250).toFixed(d < 2500 ? 1 : 0), 'years'];
const cost = () => { const n = +$('n').value, [a, u] = span(n * 10), [b, v] = span(n * 20); $('c').textContent = n; $('c').nextSibling.textContent = n === 1 ? ' character' : ' characters'; $('t').textContent = u === v ? `${a} to ${b} ${v}` : `${a} ${a === 1 ? u.slice(0, -1) : u} to ${b} ${b === 1 ? v.slice(0, -1) : v}`; const k = Math.max(1, Math.round(n * 10 / 21)), box = $('cal'); while (box.children.length > k) box.lastChild.remove(); while (box.children.length < k) box.append(document.createElement('i')) };
$('n').addEventListener('input', cost); cost();

const NOTE = {
  final: ['As it is now', 'A low nose bridge, clean cheeks and one smooth line from ear to chin.'],
  nose: ['“Less nose bridge”', 'I asked for a softer nose and a rounder profile. From the front you hardly notice. From the side, the undone version looks like someone else.'],
  cheek: ['“A shadow there means extremely skinny”', 'In anime, that mark tells you someone is starving. We had it on everybody.'],
  jaw: ['“Jawline and chin should be a smooth line”', 'The jaw had a heavy corner by the ear. Now it runs clean from ear to chin.'] };
const IMG = {}, load = k => IMG[k] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `img/turn-${k}.webp` });
let now = 'final'; const g = $('face').getContext('2d');
const draw = async () => { const k = now, i = await load(k).catch(() => null), a = +$('a').value; if (k !== now || !i) return; g.imageSmoothingQuality = 'high'; g.clearRect(0, 0, 512, 512); g.drawImage(i, a % 3 * 512, (a / 3 | 0) * 512, 512, 512, 0, 0, 512, 512); $('a').setAttribute('aria-valuetext', `${Math.round(a / 8 * 93)} degrees`) };
$('a').addEventListener('input', draw);
document.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { now = b.dataset.k; document.querySelectorAll('[data-k]').forEach(x => x.setAttribute('aria-pressed', x === b)); [$('nt').textContent, $('nd').textContent] = NOTE[now]; if (now !== 'final') $('a').value = now === 'nose' ? 8 : 4; draw() }));
[$('nt').textContent, $('nd').textContent] = NOTE.final; draw();
