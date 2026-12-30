import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { coverage, decodeTile, GROUPS, mayContain, nearestAny, siteRows, tilesAround, TILE } from '../public/lib/civic-kr-core.js';
import * as civic from '../public/lib/civic-kr.js';

const dir = 'public/data/civic-kr/';
const read = f => readFileSync(dir + f);
const catalog = JSON.parse(read('index.json'));
const raw = read('coverage.bin');
const index = coverage(raw);
const keys = Object.keys(catalog.tiles);
assert.equal(index.n, keys.length);
assert.ok(raw.length < read('index.json').length);
assert.ok(gzipSync(raw).length < gzipSync(read('index.json')).length);
assert.throws(() => coverage(raw.subarray(1)));
assert.throws(() => coverage(raw.subarray(0, -1)));
assert.equal(mayContain(index, '0_900', -1, 0, 0, 0), false);

const tiles = new Map();
let checked = 0, before = 0, after = 0;
for (const key of keys) {
  const tile = decodeTile(key, JSON.parse(read('t_' + key + '.json')));
  tiles.set(key, tile);
  const [x, z] = key.split('_').map(v => Number(v) * TILE);
  assert.ok(mayContain(index, key, -1, x, z, 0));
  for (const [group, kinds] of GROUPS.entries()) {
    for (const kind of kinds) {
      const a = tile[kind] || [];
      for (let i = 0; i < a.length; i += 2) {
        assert.ok(mayContain(index, key, group, a[i], a[i + 1], 0));
        assert.ok(mayContain(index, key, group, a[i] - 3000, a[i + 1] + 4000, 5000));
      }
    }
  }
  // The loader tests the centre of each 500 m chunk. Square edges must
  // align exactly with the chunk lattice, including negative coordinates.
  for (let tx = x / 500; tx < (x + TILE) / 500; tx++) {
    for (let tz = z / 500; tz < (z + TILE) / 500; tz++) {
      const keep = mayContain(index, key, 0, tx * 500 + 250, tz * 500 + 250, 0);
      if (!keep) assert.deepEqual(siteRows(tile, tx, tz), []);
      after += +keep;
      before++;
    }
  }
}
assert.ok(after < before);
console.log('Forecourt candidates, before and after', before, after);

const asked = [];
const original = globalThis.fetch;
globalThis.fetch = async url => {
  const name = new URL(url).pathname.split('/').pop();
  asked.push(name);
  return new Response(read(name));
};
const atlas = JSON.parse(readFileSync('public/data/korea-atlas.json'));
const O = JSON.parse(readFileSync('public/chunks/manifest.json')).origin;
let candidates = 0, kept = 0;
for (const [sido, , lat, lon] of atlas.regions) {
  if (sido === '서울') continue;
  const x = (lon - O.lon) * O.kx, z = (O.lat - lat) * O.kz;
  for (const [kinds, r, group] of [[GROUPS[1], 3000, 1], [GROUPS[2], 1500, 2], [['school'], 5000, 2]]) {
    const near = tilesAround(x, z, r).filter(k => tiles.has(k));
    const expected = nearestAny(near.map(k => tiles.get(k)), kinds, x, z, r);
    candidates += near.length;
    kept += near.filter(k => mayContain(index, k, group, x, z, r)).length;
    assert.deepEqual(await civic.nearestOfAny(kinds, x, z, r), expected);
    assert.ok(civic.held().length <= 9);
    checked++;
  }
}
assert.ok(kept < candidates && checked === atlas.regions.filter(row => row[0] !== '서울').length * 3);
assert.equal(asked.filter(s => s === 'coverage.bin').length, 1);
assert.ok(!asked.includes('index.json'));
console.log('Town lookups, candidate tiles, retained candidates', checked, candidates, kept);
console.log('Compressed index bytes', gzipSync(read('index.json')).length, gzipSync(raw).length);
globalThis.fetch = original;
