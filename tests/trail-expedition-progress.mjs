import assert from 'node:assert/strict';
import { progress } from '../public/journey/trails/expedition/progress.js';
import { readJournal, saveLeg } from '../public/journey/trails/journal.js';

const revision = '0123456789ab';
const rows = [2, 1, 1].map((views, i) => ({
  key: (i + 1) + '-1-1', revision, length: 600, views
}));
const [a, b, c] = rows.map(row => row.key);
const shared = 12984628784;
const chapters = [
  { id: 'coast', legs: [{ key: a, viewIds: [shared, 32] }, { key: b, viewIds: [shared] }] },
  { id: 'hill', legs: [{ key: c, viewIds: [41] }] }
];
const slots = new Map();
const storage = {
  getItem: key => slots.get(key),
  setItem: (key, value) => slots.set(key, value)
};
const read = actor => progress(chapters, rows, readJournal(actor, storage));
const save = (key, at, day, seen) => {
  assert.ok(saveLeg('walker', key, { revision, at, day, seen }, null, storage));
};

assert.deepEqual(progress(chapters, rows, null), read('walker'));
assert.equal(progress([], rows, null).complete, false);
save(a, 123, null, [shared, shared, 41]);
let coast = read('walker').chapters[0];
assert.deepEqual(coast.legs[0], {
  leg: chapters[0].legs[0], row: rows[0], done: false, at: 123, seen: 1
});
assert.equal(coast.earned, false);

// The decoded length can floor to one metre less than the catalog length.
save(a, 599, 5, []);
save(b, 600, 6, [shared]);
save(c, 600, 7, []);
const partial = read('walker');
coast = partial.chapters[0];
assert.equal(coast.done, 2);
assert.equal(coast.seen, 1);
assert.equal(coast.legs[1].seen, 1);
assert.equal(partial.earned, 1);
assert.equal(partial.chapters[1].done, 1);
assert.equal(partial.complete, false);

// Finding the missed viewpoint on a return visit needs no second certificate.
const book = readJournal('walker', storage);
book.legs[c].seen = [41];
const before = JSON.stringify(book);
const all = progress(chapters, rows, book);
assert.equal(all.earned, 2);
assert.equal(all.complete, true);
assert.equal(JSON.stringify(book), before);
assert.equal(read('visitor').earned, 0);

const missing = progress(chapters, rows.slice(1), book);
assert.equal(missing.chapters[0].legs[0].row, null);
assert.equal(missing.chapters[0].earned, false);
assert.equal(missing.earned, 1);
const hill = patch => progress(chapters, rows, {
  legs: { [c]: { ...book.legs[c], ...patch } }
}).chapters[1];
for (const patch of [{ revision: 'aaaaaaaaaaaa' }, { at: 601 }, { at: -1 }, { at: 599.5 }]) {
  const result = hill(patch);
  assert.equal(result.legs[0].at, 0);
  assert.equal(result.seen, 0);
  assert.equal(result.done, 0);
}
for (const patch of [{ at: 598 }, { day: null }, { day: 0 }, { day: 1000000 }]) {
  assert.equal(hill(patch).earned, false);
}
assert.equal(hill({ seen: [shared, '41', -1] }).earned, false);
const capped = progress([{ legs: [{ key: c }] }], rows, {
  legs: { [c]: { ...book.legs[c], seen: [41, 42, 43] } }
});
assert.equal(capped.chapters[0].seen, 1);
