import assert from 'node:assert/strict';
import { gameStore } from '../js/checkpoint.js';
let raw = '{"money":40}', retired = false, full = false, writes = 0;
const storage = () => ({
  getItem: () => raw,
  setItem(k, s) {
    assert.equal(k, 'madrid-libre');
    if (full) throw Error('Quota');
    raw = s; writes++;
  }
});
const alerts = [], open = () => gameStore(storage, () => retired, e => alerts.push(e), 5);
const a = open();
a.set({ job: 1 }); a.set({ money: 160 });
await new Promise(r => setTimeout(r, 20));
assert.equal(writes, 1);
assert.deepEqual(open().get(), { money: 160, job: 1 });
full = true;
a.set({ money: 180 });
assert.equal(a.flush(), false);
assert.equal(a.flush(), false);
assert.equal(open().get().money, 160);
full = false;
assert.equal(a.flush(), true);
assert.equal(open().get().money, 180);
assert.deepEqual(alerts, [true, false]);
retired = true;
a.set({ money: 900 }); a.flush();
assert.equal(open().get().money, 180);
retired = false;
for (const bad of ['{', 'null', '[]', '1']) {
  raw = bad;
  const b = open();
  b.set({ money: 40 });
  assert.equal(b.flush(), false);
  assert.equal(raw, bad);
}
console.log('Checkpoint batching, write recovery, retired lives and malformed saves passed.');
