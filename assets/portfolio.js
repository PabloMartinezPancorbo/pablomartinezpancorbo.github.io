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
const expand = document.getElementById('more-projects');
const count = document.getElementById('result-count');
function showProjects(category, all) {
  filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.show === category)));
  const matching = projects.filter(project => category === 'all' || project.dataset.category.split(' ').includes(category));
  const visible = all ? matching : matching.slice(0, 3);
  projects.forEach(project => { project.hidden = !visible.includes(project); });
  count.textContent = visible.length + ' of ' + matching.length + ' projects shown';
  expand.hidden = category !== 'all';
  expand.setAttribute('aria-expanded', String(all));
  expand.textContent = all ? 'Show fewer projects' : 'Show all ' + projects.length + ' projects';
}
filters.forEach(filter => filter.addEventListener('click', () => {
  showProjects(filter.dataset.show, true);
}));
expand.addEventListener('click', () => {
  const opening = expand.getAttribute('aria-expanded') !== 'true';
  showProjects('all', opening);
  if (opening) projects[3].focus({preventScroll: true});
  else document.querySelector('.filters').scrollIntoView({block: 'start'});
});
showProjects('all', false);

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
