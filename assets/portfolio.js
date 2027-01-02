'use strict';

const page = document.documentElement;
const toggle = document.querySelector('#theme');
function themeLabel() {
  const label = page.dataset.theme === 'dark' ? 'Use light theme' : 'Use dark theme';
  toggle.title = label;
  toggle.setAttribute('aria-label', label);
}
themeLabel();
toggle.addEventListener('click', () => {
  page.dataset.theme = page.dataset.theme === 'dark' ? 'light' : 'dark';
  themeLabel();
  try { localStorage.setItem('portfolio-theme', page.dataset.theme); } catch {}
});

const menu = document.querySelector('#menu');
const nav = document.querySelector('#nav');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('shown', open);
  measure();                       // the bar changes height, so links must land below its new size
}
menu.addEventListener('click', () => setMenu(!nav.classList.contains('shown')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target) && (!nav.contains(event.target) || event.target.closest('a'))) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('shown')) {
    setMenu(false);
    menu.focus();
  }
});
// The name bar is pinned: share its height so links and sticky side columns land below it
const mast = document.querySelector('.mast');
const measure = () => page.style.setProperty('--mast', mast.offsetHeight + 'px');
measure();
if ('ResizeObserver' in window) new ResizeObserver(measure).observe(mast);
const stuck = () => mast.classList.toggle('stuck', scrollY > 0);
addEventListener('scroll', stuck, {passive: true});
stuck();
document.querySelector('.mast').addEventListener('focusout', event => {
  if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMenu(false);
});

// Keep case studies linkable, including repeated clicks on a collapsed deep link.
function reveal(hash) {
  const target = document.getElementById(hash.slice(1));
  if (target instanceof HTMLDetailsElement) {
    target.open = true;
    requestAnimationFrame(() => target.scrollIntoView({block: 'start'}));
  }
}
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', () => reveal(link.hash));
});
window.addEventListener('hashchange', () => reveal(location.hash));
if (location.hash) reveal(location.hash);

const projects = Array.from(document.querySelectorAll('[data-category]'));
const filters = document.querySelectorAll('[data-show]');
const count = document.getElementById('result-count');
function showProjects(category) {
  filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.show === category)));
  let shown = 0;
  projects.forEach(project => {
    const match = category === 'all' || project.dataset.category.split(' ').includes(category);
    project.hidden = !match;
    if (match) shown++;
  });
  count.textContent = shown + ' of ' + projects.length + ' projects shown';
}
filters.forEach(filter => filter.addEventListener('click', () => showProjects(filter.dataset.show)));

const phase = document.getElementById('phase');
function plotWaves() {
  const shift = Number(phase.value) * Math.PI / 180;
  const paths = [[], [], []];
  for (let x = 0; x <= 400; x += 2) {
    const a = 35 * Math.sin(x * Math.PI / 100);
    const b = 35 * Math.sin(x * Math.PI / 100 + shift);
    [a, b, a + b].forEach((value, i) => paths[i].push((x ? 'L' : 'M') + x + ' ' + (82 - value).toFixed(2)));
  }
  ['one', 'two', 'sum'].forEach((id, i) => document.getElementById(id).setAttribute('d', paths[i].join('')));
  document.getElementById('angle').value = phase.value + '°';
  phase.setAttribute('aria-valuetext', phase.value + ' degrees');
}
phase.addEventListener('input', plotWaves);
plotWaves();

document.querySelectorAll('.papers article').forEach(paper => {
  const link = paper.querySelector('a');
  const authors = paper.querySelector('p:last-of-type').textContent.split(' · ')[0];
  const reference = authors + ' “' + link.textContent + '.” ' + paper.querySelector('.eyebrow').textContent + '. ' + link.href;
  const copy = document.createElement('button');
  copy.className = 'copy';
  copy.textContent = 'Copy citation';
  copy.setAttribute('aria-live', 'polite');
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(reference);
      copy.textContent = 'Copied';
      setTimeout(() => { copy.textContent = 'Copy citation'; }, 2000);
    } catch {
      const field = document.createElement('textarea');
      field.readOnly = true;
      field.setAttribute('aria-label', 'Citation to copy');
      field.value = reference;
      copy.replaceWith(field);
      field.focus();
      field.select();
    }
  });
  paper.append(copy);
});

// Animate the headline results once they scroll into view. Starting values stay put; each result
// number moves from its starting value to the result (2 to 10 people, 1 to 6 times faster, 5 min down
// to 20 s) in step with its green bar. Without JavaScript, or with reduced motion, the final values simply show.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// The bars' CSS easing, cubic-bezier(.2,.7,.2,1), so numbers and bars move together
function ease(x) {
  const bz = (t, a, b) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  let lo = 0, hi = 1, t = x;
  for (let i = 0; i < 24; i++) { t = (lo + hi) / 2; if (bz(t, .2, .2) < x) lo = t; else hi = t; }
  return bz(t, .7, 1);
}
// A duration in seconds: whole minutes while a minute or more, then seconds
const show = (el, v) => {
  if (el.dataset.format !== 'duration') return String(Math.round(v));
  return v >= 60 ? Math.ceil(v / 60 - 1e-9) + ' min' : Math.round(v) + ' s';
};
const reset = el => { el.textContent = show(el, Number(el.dataset.from)); };
function countTo(el, delay, duration) {
  const from = Number(el.dataset.from), to = Number(el.dataset.count), start = performance.now() + delay;
  const step = now => {
    const t = Math.max(0, Math.min((now - start) / duration, 1));
    el.textContent = show(el, from + (to - from) * ease(t));
    if (t < 1) requestAnimationFrame(step);
  };
  reset(el);
  requestAnimationFrame(step);
}
function play(group) {
  group.classList.remove('play');
  group.classList.add('armed');
  void group.offsetWidth;                            // let the bars sit at their starting values for a frame
  requestAnimationFrame(() => {
    group.classList.add('play');
    group.classList.remove('armed');
    group.querySelectorAll('[data-count]').forEach(el => countTo(el, 250, 1300));     // same delay and length as the green bars
  });
}
if (!calm && 'IntersectionObserver' in window) {
  const highlights = document.querySelector('.highlights');
  if (highlights) {
    highlights.classList.add('armed');
    highlights.querySelectorAll('[data-count]').forEach(reset);
    const watch = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) { watch.disconnect(); play(highlights); }
    }, {threshold: 0.4});
    watch.observe(highlights);
  }
  document.querySelectorAll('details').forEach(detail => {
    const chart = detail.querySelector('.comparison, .readiness');
    if (chart) detail.addEventListener('toggle', () => { if (detail.open) play(chart); });
  });
}

// Release check: which measures matter depends on what the agent does. Gates block a release; targets are
// tuned after launch. Measures run in the order the agent works, so the advice names the earliest failing gate.
const check = document.querySelector('.readiness');
if (check) {
  const presets = JSON.parse(document.getElementById('rd-presets').textContent);
  const grid = check.querySelector('.rd-grid');
  const status = check.querySelector('.rd-status');
  const verdict = check.querySelector('.rd-verdict');
  const about = check.querySelector('.rd-about');
  const tabs = check.querySelectorAll('.rd-tabs button');
  let measures = [];
  const unit = m => m.unit === 's' ? ' s' : '%';
  const passes = (m, v) => m.lower ? v <= m.bar : v >= m.bar;
  const place = (m, v) => (v - (m.min ?? 80)) / ((m.max ?? 100) - (m.min ?? 80)) * 100 + '%';
  const list = names => names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names.at(-1) : names[0];
  const named = ids => ids.map(i => measures[i].name.toLowerCase());
  function judge() {
    const cells = Array.from(grid.children);
    const values = cells.map(cell => Number(cell.querySelector('input').value));
    const ok = values.map((v, i) => passes(measures[i], v));
    cells.forEach((cell, i) => {
      const m = measures[i], v = values[i];
      cell.style.setProperty('--p', place(m, v));
      cell.classList.toggle('short', !ok[i]);
      cell.querySelector('output').innerHTML = v.toFixed(1) + '<small>' + unit(m).trim() + '</small>';
      cell.querySelector('.rd-need').textContent = (ok[i] ? '✓ ' : '✕ ') + (m.lower ? 'max ' : 'needs ') + m.bar + unit(m);
      cell.querySelector('input').setAttribute('aria-valuetext',
        v.toFixed(1) + unit(m) + (ok[i] ? ', meets' : ', misses') + ' the ' + (m.gate ? 'gate' : 'target') + ' of ' + m.bar + unit(m));
    });
    const gates = measures.flatMap((m, i) => m.gate && !ok[i] ? [i] : []);
    const targets = measures.flatMap((m, i) => !m.gate && !ok[i] ? [i] : []);
    const met = ok.filter(Boolean).length + ' of ' + measures.length;
    let text;
    if (gates.length) {
      status.textContent = 'Not ready · ' + met;
      text = '<b>Not ready: fix ' + named(gates)[0] + ' first.</b> ' + measures[gates[0]].advice;
      if (gates.length > 1) text += ' Then recheck ' + list(named(gates.slice(1))) + ': later steps often improve once an earlier one is fixed.';
      const pct = measures.flatMap((m, i) => m.unit || m.lower ? [] : [i]);
      const mean = xs => xs.reduce((a, b) => a + b) / xs.length;
      const average = mean(pct.map(i => values[i]));
      if (average >= mean(pct.map(i => measures[i].bar)))
        text += '<span class="rd-avg">Averaged together, these scores come to ' + average.toFixed(1) + '%, which would look like a pass.</span>';
    } else if (targets.length) {
      status.textContent = 'Release and tune · ' + met;
      text = '<b>Release, and keep tuning ' + list(named(targets)) + '.</b> Every gate is met. ' + measures[targets[0]].advice;
    } else {
      status.textContent = 'Ready · ' + met;
      text = '<b>Release.</b> Every measure clears its bar. Keep running the same tests after launch to catch drift.';
    }
    status.classList.toggle('ok', !gates.length);
    verdict.classList.toggle('ok', !gates.length);
    verdict.innerHTML = text;
  }
  function render(preset) {
    measures = preset.measures;
    about.textContent = preset.about + ' Drag any measure to see how the decision changes.';
    grid.innerHTML = measures.map((m, i) => `<div class="rd-cell${m.lower ? ' lower' : ''}${m.gate ? '' : ' target'}" style="--tp:${place(m, m.bar)}">
      <p class="rd-how">${m.how} · ${m.gate ? 'Gate' : 'Target'}</p>
      <div class="rd-top"><label class="rd-name" for="rd-${i}">${m.name}</label><output class="rd-num" for="rd-${i}"></output></div>
      <div class="rd-track"><i class="rd-zone"></i><i class="rd-dot"></i><input type="range" id="rd-${i}" min="${m.min ?? 80}" max="${m.max ?? 100}" step="${m.step ?? 0.5}" value="${m.value}"></div>
      <div class="rd-sub"><span>${m.sub}</span><span class="rd-need"></span></div></div>`).join('');
    judge();
  }
  tabs.forEach((tab, k) => tab.addEventListener('click', () => {
    tabs.forEach(other => other.setAttribute('aria-pressed', String(other === tab)));
    render(presets[k]);
    if (!calm) play(check);
  }));
  check.addEventListener('input', () => { check.classList.remove('play', 'armed'); judge(); });
  render(presets[0]);
}

// Cards with two pictures (.duo) fade between them only while they are on screen, and not at all when less motion is asked for.
if (!calm && 'IntersectionObserver' in window) {
  const seen = new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.classList.toggle('on', entry.isIntersecting);
  }, { threshold: .35 });
  document.querySelectorAll('.duo').forEach(card => seen.observe(card));
}

// Cards that hold several pages (.trio) turn through their pictures twice while on screen, then rest.
// Pointing at a link, or swiping the picture, shows that page's picture. With less motion asked for, pictures change without moving.
document.querySelectorAll('.trio').forEach(card => {
  const stage = card.querySelector('.stage');
  const pictures = Array.from(stage.querySelectorAll('img'));
  const links = Array.from(card.querySelectorAll('li a'));
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let now = 0, turns = pictures.length * 2, timer = 0, seen = false, start = null, swiped = false;
  const show = next => {
    next = (next + pictures.length) % pictures.length;
    if (next !== now) {
      pictures.forEach((picture, i) => { picture.className = i === now ? 'was' : ''; });
      pictures[next].style.setProperty('--from', links[next].dataset.from || '50% 50%');
      pictures[next].className = still.matches ? 'on' : 'on open';
      now = next;
    }
    links.forEach((link, i) => link.classList.toggle('on', i === now));
    stage.href = links[now].href;
  };
  const wait = () => {
    clearTimeout(timer);
    const go = seen && turns > 0 && !still.matches;
    card.classList.toggle('run', go);
    if (go) timer = setTimeout(() => { turns--; show(now + 1); wait(); }, 4500);
  };
  const choose = i => { turns = 0; wait(); show(i); };
  links.forEach((link, i) => {
    link.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') choose(i); });
    link.addEventListener('focus', () => choose(i));
  });
  stage.draggable = false;
  pictures.forEach(picture => { picture.draggable = false; });
  stage.addEventListener('pointerdown', event => { start = event.clientX; swiped = false; });
  stage.addEventListener('pointerup', event => {
    const moved = start === null ? 0 : event.clientX - start;
    start = null;
    if (Math.abs(moved) > 30) { swiped = true; choose(now + (moved < 0 ? 1 : -1)); }
  });
  stage.addEventListener('pointercancel', () => { start = null; });
  stage.addEventListener('click', event => { if (swiped) { event.preventDefault(); swiped = false; } });
  still.addEventListener('change', wait);
  show(0);
  if ('IntersectionObserver' in window) new IntersectionObserver(entries => {
    seen = entries[entries.length - 1].isIntersecting;
    wait();
  }, { threshold: .5 }).observe(stage);
});
