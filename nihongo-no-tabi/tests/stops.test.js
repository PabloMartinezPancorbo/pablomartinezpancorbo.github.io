import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { kinds, landmark } from '../jlpt/landmarks.js';
import { REAL } from '../jlpt/monuments.js';
const lines = fs.readFileSync(new URL('../jlpt/source/stops.txt', import.meta.url), 'utf8').split('\n').filter(l => l && l[0] !== '#').map(l => l.split('|')), world = fs.readFileSync(new URL('../jlpt/world.js', import.meta.url), 'utf8');
test('every one of the 281 stops has a landmark, a light and a line in both languages', () => { assert.equal(lines.length, 281); for (const [head, ja, en] of lines) { const [name, mood] = head.split(' '); assert.ok(name.startsWith('real:') ? REAL[name.slice(5)] : kinds().includes(name.split(':')[0]), name); assert.match(world, new RegExp(`\\n  ${mood}: L\\(`), mood); assert.ok(/[\u3040-\u9fff]/.test(ja) && en.length > 8, head) } });
test('every landmark builds cleanly and stays light enough for a phone', () => { for (const n of new Set(lines.map(l => l[0].split(' ')[0]))) { const g = landmark(n, 7).geometry, p = g.attributes.position; assert.ok(p.array.every(Number.isFinite), n); assert.ok(p.count / 3 < 45000, n + ' ' + p.count / 3) } });
