import assert from 'node:assert/strict';
import { progress, recordVisit, resumeJourney, selectJourney } from '../public/journey/rail-expedition-state.js';

const records = new Map();
const storage = {
  getItem: key => records.get(key) ?? null,
  setItem: (key, value) => records.set(key, value),
};
const first = { id: 'one', stops: ['A', 'B', 'C'].map(name => ({ name })) };
const second = { id: 'two', stops: first.stops.slice(1) };
const routes = [first, second];
assert.equal(resumeJourney(storage, routes), undefined);
selectJourney(storage, first);
assert.equal(resumeJourney(storage, routes), first);
assert.equal(resumeJourney(storage, [second]), undefined);
assert.equal(recordVisit(storage, first, 1), false);
assert.equal(recordVisit(storage, first, 0), true);
assert.equal(recordVisit(storage, first, 0), false);
assert.deepEqual(progress(storage, first), { completed: 1, badge: 0 });
selectJourney(storage, second);
assert.equal(recordVisit(storage, second, 0), true);
assert.equal(resumeJourney(storage, routes), second);
assert.equal(recordVisit(storage, first, 1), true);
assert.equal(progress(storage, second).completed, 1);
assert.equal(recordVisit(storage, first, 2), true);
const badge = progress(storage, first).badge;
assert(badge > 0);
assert.equal(recordVisit(storage, first, 2), false);
assert.equal(recordVisit(storage, first, 3), false);
assert.equal(progress(storage, first).badge, badge);
assert.deepEqual(progress(storage, { ...first, stops: first.stops.toReversed() }), { completed: 0, badge: 0 });
const changed = { ...first, stops: [first.stops[0], ...first.stops.slice(1).reverse()] };
assert.deepEqual(progress(storage, changed), { completed: 1, badge: 0 });
const broken = { ...storage, setItem() { throw new DOMException('Full', 'QuotaExceededError'); } };
assert.throws(() => recordVisit(broken, second, 1), { name: 'QuotaExceededError' });
assert.equal(progress(storage, second).badge, 0);
const key = [...records.keys()].find(k => k.endsWith('one.1'));
for (const invalid of ['{', 'null', '[]', '{"path":"A/B","time":-1}', '{"path":"A/B","time":1e20}']) {
  records.set(key, invalid);
  assert.deepEqual(progress(storage, first), { completed: 1, badge: 0 });
}
console.log('Rail expedition checkpoints, resume, badge, stale tabs and storage failures passed');
