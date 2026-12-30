import test from 'node:test';
import assert from 'node:assert/strict';
import { createNear } from '../public/app-ext/search-near.js';

const index = 'data/korea-bus-stops.json';
const tile = 'korea/bs_0_0.json';
const labels = 'data/seoul-labels.json';
const sign = 'chunks/shops.json';

function fixture(fetchJson) {
  return createNear({
    pos: { x: 20, z: 30 },
    manifest: { chunks: { '0,0': { sFile: 'shops.json' } } },
    fetchJson
  });
}

for (const bad of [index, tile, labels, sign]) {
  test('retry only the invalid response for ' + bad, async () => {
    const reads = new Map();
    const near = fixture(path => {
      const count = (reads.get(path) || 0) + 1;
      reads.set(path, count);
      if (path === bad && count === 1) return { error: 'temporarily unavailable' };
      if (path === index) return { k: [0, 0] };
      if (path === tile) return [[200, 300, 0, 0, 'Terminal']];
      if (path === labels) return [['park', 'Garden', 20, 30]];
      if (path === sign) return [[20, 30, 0, 1, 'Bakery']];
      throw Error(path);
    });
    await near.ensure('bus stop');
    await near.ensure('bus stop');
    assert.equal(reads.get(bad), 2);
    assert.equal(near.stops.length, 1);
    assert.deepEqual(near.rows.map(r => r[0]), ['Garden', 'Bakery']);
    await near.ensure('bus stop');
    for (const path of [index, tile, labels, sign])
      assert.equal(reads.get(path), path === bad ? 2 : 1);
  });
}

test('a late bus index starts no tile requests after cancellation and is reusable', async () => {
  let resolve;
  const pending = new Promise(done => { resolve = done; });
  let indexes = 0, tiles = 0;
  const near = fixture(path => {
    if (path === index) { indexes++; return pending; }
    if (path === tile) tiles++;
    return [];
  });
  const abandoned = near.ensure('bus stop');
  await Promise.resolve();
  near.cancel();
  resolve({ k: [0, 0] });
  assert.deepEqual(await abandoned, []);
  assert.equal(tiles, 0);
  await near.ensure('bus stop');
  assert.equal(tiles, 1);
  assert.equal(indexes, 1);
});
