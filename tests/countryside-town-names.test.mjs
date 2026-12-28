import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createVillages } from '../public/countryside/villages.js';
import { decodeVillages } from '../public/countryside/village-format.js';

const read = file => readFileSync(new URL('../public/data/country/' + file, import.meta.url));
const index = JSON.parse(read('index.json'));
Object.freeze(index.towns);

test('every village resolves the original town, including names shared across tile borders', async t => {
  const requests = [];
  const store = createVillages(async file => {
    requests.push(file);
    return index;
  });
  // Initial request only. Looking up a name must not open a village tile.
  store.near(0, 0, 100);
  await Promise.resolve();
  const seen = new Map();
  let count = 0;
  for (const key of index.tiles) {
    const [x, z] = key.split('_').map(Number);
    for (const v of decodeVillages(x, z, read('v_' + key + '.bin'))) {
      const name = store.town(v);
      if (seen.has(v.town)) assert.equal(name, seen.get(v.town));
      else {
        const [sido, county, town] = index.towns[v.town].split('|');
        assert.deepEqual(name, { sido, county, town });
        seen.set(v.town, name);
      }
      count++;
    }
  }
  assert.equal(store.town({ town: index.towns.length }), null);
  assert.deepEqual(requests, ['index.json']);
  t.diagnostic(JSON.stringify({ count, towns: seen.size, tiles: index.tiles.length }));
});

test('a shared index remains unmodified across scenes and a return from Seoul', async () => {
  const first = createVillages(async () => index);
  const second = createVillages(async () => index);
  const v = { town: 0 }; // used by the hill theme as a readiness probe
  for (const store of [first, second]) store.near(0, 0, 100);
  await Promise.resolve();
  const a = first.town(v), b = second.town(v);
  assert.ok(a);
  assert.deepEqual(a, b);
  assert.notEqual(a, b);
  first.away();
  assert.equal(first.town(v), null);
  assert.equal(second.town(v), b);
  first.near(0, 0, 100);
  await Promise.resolve();
  assert.notEqual(first.town(v), a);
  assert.deepEqual(first.town(v), a);
});

test('a malformed town does not leave a partly readable index or prevent retry', async () => {
  let clock = 0;
  const store = createVillages(async () => clock ? index : { tiles: [], towns: ['a|b|c', null] }, () => clock);
  store.near(0, 0, 100);
  await Promise.resolve();
  assert.equal(store.stats.failed, 1);
  assert.equal(store.town({ town: 0 }), null);
  clock = 3000;
  store.near(0, 0, 100);
  await Promise.resolve();
  assert.ok(store.town({ town: 0 }));
});
