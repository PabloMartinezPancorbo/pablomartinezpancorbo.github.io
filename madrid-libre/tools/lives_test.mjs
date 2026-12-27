import assert from 'node:assert/strict';
import { Lives } from '../js/lives.js';
import { gameStore } from '../js/checkpoint.js';

const key = 'madrid-libre', roster = key + '-lives';
const active = { money: 120, firstDelivery: 2, lang: 'es' };
const other = { money: 75, job: 3 };
let fail, reloads = 0, writes = 0;
const storage = new Map([[key, JSON.stringify(active)], [roster, JSON.stringify({
  cur: 1, next: 3, list: [{id:1}, {id:2, data:other}]
})]]);
globalThis.localStorage = {
  getItem: k => storage.get(k) ?? null,
  setItem(k, v) {
    if (++writes === fail) throw Error('Quota');
    storage.set(k,v);
  },
  removeItem: k => storage.delete(k)
};
globalThis.location = { reload() { reloads++ } };
globalThis.document = { getElementById: () => ({}) };
const load = () => {
  const G = {tr: s => s};
  G.store = gameStore(() => localStorage, () => G.gone, () => {});
  G.store.get();
  return new Lives(G, 70);
};
const before = [...storage];
for (fail of [1,2,3]) {
  const life = load();
  writes = 0;
  life.to(2);
  assert.deepEqual([...storage], before);
  assert.equal(life.cur.id, 1);
  assert.equal(reloads, 0);
  assert.ok(!life.G.gone);
}
fail = 0;
load().to(2);
assert.deepEqual(JSON.parse(storage.get(key)), {...other,lang:'es'});
load().to(1);
assert.deepEqual(JSON.parse(storage.get(key)), active);
load().to(0);
assert.deepEqual(JSON.parse(storage.get(key)), {lang:'es'});
assert.equal(reloads,3);
console.log('Three failed write stages, return to checkpoint and clean new life passed.');
