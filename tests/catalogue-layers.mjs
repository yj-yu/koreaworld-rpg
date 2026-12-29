import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogueLayers } from '../public/app-ext/catalogue-layers.js';

const atlas = JSON.parse(readFileSync(new URL('../public/data/korea-atlas.json', import.meta.url)));
const fields = ['mTiles', 'lcTiles', 'sgTiles', 'rTiles', 'xwTiles'];
const columns = fields.map(key => atlas[key]);
const lookup = catalogueLayers(columns);
for (const [layer, pairs] of columns.entries()) {
  assert.ok(pairs.length > 0, fields[layer]);
  const simple = new Set();
  for (let i = 0; i < pairs.length; i += 2) {
    simple.add(pairs[i] + '_' + pairs[i + 1]);
    assert.ok(lookup[layer](pairs[i], pairs[i + 1]));
  }
  // Include mainland, islands, northern boundary, missing cells inside each row
  // and wrap-around probes just outside the dense rectangle.
  for (let x = -64; x <= 64; x++) for (let z = -64; z <= 64; z++)
    assert.equal(lookup[layer](x, z), simple.has(x + '_' + z), fields[layer] + ' ' + x + ',' + z);
}
// Shop names, in files of 4 km
const names = atlas.shopTiles, named = new Set(), [has] = catalogueLayers([names]);
assert.ok(names.length > 0);
for (let i = 0; i < names.length; i += 2) named.add(names[i] + '_' + names[i + 1]);
for (let x = -90; x <= 160; x++) for (let z = -90; z <= 160; z++) assert.equal(has(x, z), named.has(x + '_' + z), 'shopTiles ' + x + ',' + z);
const absent = catalogueLayers([[], null, undefined]);
assert.ok(absent.every(test => !test(0, 0)));
const duplicate = catalogueLayers([[1, 3, 1, 3], [1, 3, 0, 4], null]);
assert.deepEqual(duplicate.map(test => test(1, 3)), [true, true, false]);
assert.deepEqual(duplicate.map(test => test(0, 4)), [false, true, false]);
assert.equal(duplicate[1](2, 3), false);
const distant = catalogueLayers([[1, 1, -500000, 850000], [1, 1], [], null]);
assert.deepEqual(distant.map(test => test(-500000, 850000)), [true, false, false, false]);
assert.deepEqual(distant.map(test => test(1, 1)), [true, true, false, false]);
assert.ok(distant.every(test => !test(1, 850000)));
for (const bad of [[1], [NaN, 2], [1, 2.5], [1, '2'], [Infinity, 3], {}, true])
  assert.throws(() => catalogueLayers([[1, 3], bad]), /Invalid regional coordinates/);
assert.throws(() => catalogueLayers(Array(9)), RangeError);
console.log('[PASS] national layer availability including crossings, shops, holes and sparse outliers');
