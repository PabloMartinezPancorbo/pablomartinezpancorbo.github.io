const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), R = path.join(__dirname, '..') + '/', at = f => fs.readFileSync(R + f, 'utf8'), HOME = 'http://x/';
test('every file the app stores on the phone exists: one missing file would stop every later update', () => {
  const sw = at('sw.js'), NAMES = eval(sw.match(/const NAMES = (.+);/)[1]), named = eval('(' + sw.match(/function named\(text, base\) \{.+\}/)[0] + ')'), queue = named(at('index.html'), HOME), seen = new Set(), missing = [];
  while (queue.length) { const u = queue.shift(); if (seen.has(u)) continue; seen.add(u); const f = u.slice(HOME.length).split('?')[0]; if (!fs.existsSync(R + f)) { missing.push(f); continue } if (f.endsWith('.js')) queue.push(...named(at(f), u)) }
  assert.ok(seen.size > 100); assert.deepEqual(missing, []);
});
test('the app looks for a new version when it opens, when it comes back and when the connection returns', () => { const a = at('jlpt/app.js'), sw = at('sw.js'); assert.match(sw, /ready: true, needs: named\(html, HOME\)/); for (const x of ['.then(T.look)', "'visibilitychange'", "addEventListener('online'", "'jj-renewed'"]) assert.ok(a.includes(x), x) });
test('a rider casts his shadow from the saddle: nothing in it is borrowed from another scene', () => { const w = at('jlpt/world.js'), l = w.split('\n').find(x => x.includes('const bodies = ')); assert.ok(l); assert.doesNotMatch(l, /\bSEAT\b/) });
