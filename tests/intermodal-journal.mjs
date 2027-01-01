import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { journal } from '../public/phone/intermodal/journal.js';

function memory() {
  const data = new Map();
  return {
    getItem(key) { return data.get(key) ?? null; },
    setItem(key, value) { data.set(key, value); },
    removeItem(key) { data.delete(key); },
    data,
  };
}
const directory = JSON.parse(readFileSync(new URL('../public/data/intermodal/directory.json', import.meta.url)));
const base = directory.modes[1].base;
const [coach, rail] = directory.walks.find(([a, b]) => a < base && b >= base);
const position = id => ({ x: directory.stops[id][1], z: directory.stops[id][2] });
const now = Date.UTC(2026, 8, 8, 14, 44), windowMs = 90 * 60000;
const store = memory(), book = journal(directory, store);
const here = position(coach);
assert.equal(book.visit(coach, { ...here, x: here.x + 201 }, now), 'far');
assert.equal(book.visit(coach, { x: NaN, z: here.z }, now), 'far');
assert.equal(book.visit(coach, null, now), 'far');
assert.equal(book.visit(-1, here, now), 'unavailable');
assert.equal(book.visit(coach, here, Infinity), 'unavailable');
assert.equal(store.data.size, 0);
assert.equal(book.visit(coach, { ...here, x: here.x - 200 }, now), 'ok');
assert.equal(book.visit(coach, here, now + 1), 'duplicate');
assert.equal(book.visit(rail, position(rail), now + windowMs), 'ok');
assert.equal(book.visit(coach, here, now + windowMs), 'duplicate');
assert.deepEqual(book.stats(), { terminals: 1, stations: 1, changes: 1 });
const expected = [{ id: rail, when: now + windowMs }, { id: coach, when: now }];
const copy = book.entries();
copy[0].id = -1;
assert.deepEqual(book.entries(), expected);
const other = journal(directory, store);
assert.deepEqual(other.entries(), expected);
assert.equal(other.visit(coach, here, now + windowMs + 1), 'ok');
assert.equal(book.stats().changes, 2);
assert.equal(book.visit(rail, position(rail), now + 2 * windowMs + 2), 'ok');
assert.equal(book.stats().changes, 2);
assert.ok(other.clear());
assert.deepEqual(book.entries(), []);

// A new edition prepends a coach terminal sharing a name with the old one.
// Only full, mode-qualified site identities should resolve.
assert.equal(book.visit(rail, position(rail), now), 'ok');
assert.equal(book.visit(coach, here, now + 1), 'ok');
const added = {
  stops: [[directory.stops[coach][0], 123, 456], ...directory.stops],
  walks: [[coach + 1, rail + 1, 100]], modes: [{ base: 0 }, { base: base + 1 }],
};
const migrated = journal(added, store);
assert.deepEqual(migrated.entries(), [{ id: coach + 1, when: now + 1 }, { id: rail + 1, when: now }]);
assert.equal(migrated.stats().changes, 1);
assert.equal(journal({ ...added, walks: [] }, store).stats().changes, 0);
added.stops[rail + 1] = ['other', 3, 4];
assert.deepEqual(journal(added, store).entries(), [{ id: coach + 1, when: now + 1 }]);
const [[key, raw]] = store.data;
store.setItem(key, JSON.stringify([null, ...JSON.parse(raw), [], ...JSON.parse(raw)]));
assert.deepEqual(book.entries(), [{ id: coach, when: now + 1 }, { id: rail, when: now }]);
for (const invalid of ['{', '{}', 'null', ' '.repeat(33000)]) {
  store.setItem(key, invalid);
  assert.deepEqual(book.entries(), []);
  assert.equal(book.visit(coach, here, now), 'ok');
}
for (let i = 1; i <= 80; i++) {
  assert.equal(book.visit(coach, here, now + i * (windowMs + 1)), 'ok');
}
assert.equal(book.entries().length, 64);
assert.equal(journal(directory, store).entries().length, 64);
assert.equal(book.stats().terminals, 1);
const fail = () => { throw Error('storage disabled'); };
for (const storage of [null, { getItem: fail }, { ...memory(), setItem: fail }, { ...memory(), setItem() {} }]) {
  const unavailable = journal(directory, storage);
  assert.equal(unavailable.visit(coach, here, now), 'unavailable');
  assert.deepEqual(unavailable.entries(), []);
}
assert.equal(journal(directory, { ...store, removeItem: fail }).clear(), false);
assert.equal(journal(directory, { ...store, removeItem() {} }).clear(), false);
assert.equal(book.entries().length, 64);
console.log('Intermodal journal: proximity, transfers, retention, edition changes and storage failures passed');
