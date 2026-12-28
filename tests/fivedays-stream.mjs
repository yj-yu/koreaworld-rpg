import assert from 'node:assert/strict';
import { createMarkets } from '../public/fivedays/markets.js';

// Travel between two distant towns while the national pitch file is still in flight.
const index = { markets: [
  ['단양장', '충북|단양군|단양읍', [1, 6], 122688, 64865, 6, 1, []],
  ['구례 오일장', '전남|구례군|구례읍', [3, 8], 43010, 261539, 6, 1, []],
] };
const rows = { pitches: [
  [[10, 20, 0], []],
  [[30, 40, 0], [50, 60, 0]],
] };
let loads = 0;
let resolve;
const markets = createMarkets(index, () => {
  loads++;
  return new Promise(r => { resolve = r; });
});
const [north, south] = markets.list;
const enter = m => markets.near(m.x, m.z, 120);
assert.deepEqual(markets.near(0, 0, 120), []);
assert.equal(markets.onDate(north.x, north.z, 1, 100), north);
assert.equal(markets.onDate(north.x, north.z, 2, 100), null);
assert.equal(loads, 0, 'the travel list uses the index alone');
enter(north);
enter(south);
resolve(rows);
await Promise.resolve();
assert.equal(north.pitches, null);
assert.equal(south.pitches[0].x, south.x + 3);
assert.equal(south.lorries[0].z, south.z + 6);
const seen = south.pitches;
enter(south);
assert.equal(south.pitches, seen, 'no repeat decode inside a town');
south.sites = [{ market: south }];
south.traders.push({ no: 0 });
south.stamp = 'previous quarter';
for (let i = 0; i < 10; i++) {
  enter(north);
  assert.equal(south.pitches, null);
  assert.equal(south.lorries, null);
  assert.equal(south.sites, null);
  assert.equal(south.traders.length, 0);
  assert.equal(south.stamp, '');
  assert.equal(north.pitches[0].x, north.x + 1);
  enter(south);
  assert.equal(north.pitches, null);
}
markets.away();
assert.equal(south.pitches, null);
assert.equal(loads, 1);
const late = createMarkets(index, async () => rows);
late.near(north.x, north.z, 100);
late.away();
await Promise.resolve();
assert(late.list.every(m => !m.pitches));
let attempts = 0;
const retry = createMarkets(index, async () => {
  attempts++;
  if (attempts === 1) throw new Error('offline');
  return attempts === 2 ? { pitches: [] } : rows;
});
for (let i = 1; i <= 3; i++) {
  retry.near(south.x, south.z, 100);
  await Promise.resolve();
  assert.equal(attempts, i);
  assert.equal(Boolean(retry.list[1].pitches), i === 3);
}
console.log('Five-day markets release idle stalls and ignore late visits');
