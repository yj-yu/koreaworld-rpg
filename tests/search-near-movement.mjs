// Cross 500 m sign boundaries while typing. Check actual tile reads,
// not just fetch counts: a warm pack can still decode text repeatedly.
import assert from 'node:assert/strict';
import { createNear } from '../public/app-ext/search-near.js';

function fixture(korea, manifest = {}) {
  const pos = { x: 0, z: 0 }, streamer = { korea };
  const near = createNear({ manifest, pos, streamer, fetchJson: () => [] });
  return { near, pos, streamer, async at(x, z, query = 'street') {
    pos.x = x;
    pos.z = z;
    return (await near.ensure(query)).map(row => row[0]);
  } };
}
const sign = (i, j) => [[500 * i, 500 * j, 0, 0, i + ',' + j]];
const expected = (x, z) => Array.from({ length: 9 }, (_, n) =>
  [Math.floor(x / 500) + Math.floor(n / 3) - 1, Math.floor(z / 500) + n % 3 - 1].join(','));

{
  let reads = 0;
  const search = fixture({ searchShops(i, j) { reads++; return sign(i, j); } });
  for (const [x, z, count] of [
    [0, 0, 9], [499, 30, 0], [500, 10, 3], [500, -1, 3],
    [0, -501, 5], [-500, -500, 5], [-1500, -500, 6],
    [7500, 3400, 9], [-1500, -500, 9]
  ]) {
    reads = 0;
    assert.deepEqual(await search.at(x, z), expected(x, z));
    assert.equal(reads, count);
  }
  search.streamer.korea = { searchShops() { return []; } };
  assert.deepEqual(await search.at(-1000, -500), []);
}

// A delayed shared slot belongs to both visits. A failure must let the
// newer visit retry even if the original query has already been retired.
for (const fail of [false, true]) {
  let resolve, reads = 0;
  const pending = new Promise(done => { resolve = done; });
  const search = fixture({ searchShops(i, j) {
    if (!i && !j && ++reads === 1) return pending;
    return sign(i, j);
  } });
  const old = search.at(0, 0);
  const moved = search.at(500, 0);
  resolve(fail ? null : sign(0, 0));
  assert.deepEqual(await old, []);
  const names = expected(500, 0);
  assert.deepEqual(await moved, fail ? names.filter(s => s !== '0,0') : names);
  assert.equal(reads, 1);
  assert.deepEqual(await search.at(500, 0), names);
  assert.equal(reads, fail ? 2 : 1);
}

// Crossing into a mapped area can leave only reused regional tiles.
// Missing trades must still use the regional provider beyond those tiles.
{
  const chunks = { '2,-1': {}, '2,0': {}, '2,1': {} };
  const search = fixture({ searchShops(i, j) {
    return i === 4 && j === 0 ? [[2000, 0, 0, 2, '가람약국']] : [];
  } }, { origin: {}, chunks });
  await search.at(0, 0);
  assert.deepEqual(await search.at(500, 0, 'pharmacy'), ['가람약국']);
}

// A temporarily unavailable streamer must not pin an empty result.
{
  const search = fixture(null);
  let calls = 0;
  search.streamer.enableKorea = async () => ++calls === 1 ? null : { searchShops: sign };
  assert.deepEqual(await search.at(0, 0), []);
  assert.deepEqual(await search.at(0, 0), expected(0, 0));
  assert.equal(calls, 2);
}
console.log('moving sign search ok');
