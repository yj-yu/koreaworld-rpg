import assert from 'node:assert/strict';
import { marketCircuits, report } from '../scripts/journey/market-circuits.mjs';
import { REACH_M } from '../public/journey/tour-core.js';

const id = '경남 고성군';
const city = { id, regions: [[0, 0, 2]], spots: [
  ['too close', 'l', 0, REACH_M],
  ['A', 'l', 500, 0],
  ['neighbour of A', 'p', 520, 0],
  ['B', 'p', 0, 700],
  ['station', 's', 0, 320],
  ['outside', 'l', -1700, 0],
] };
const market = ['고성시장', '경남', 0, 0, [1, 6]];
const run = (override = {}) => marketCircuits({ cities: [city], markets: [market],
  tours: [], ...override }, (a, b) => [a, b]);
const example = run();
assert.equal(example.length, 1);
assert.deepEqual(example[0].stops.map(s => s.name), ['고성시장', 'A', 'B']);
assert.deepEqual(example[0].legs, [500, Math.hypot(500, 700), 700]);
assert.equal(example[0].source, 'name');
assert.deepEqual(run({ tours: [{ id }] }), [], 'do not replace an existing tour');
assert.deepEqual(run({ cities: [{ ...city, id: '강원 고성군' }] }), [], 'same name in another province');
assert.deepEqual(run({ cities: [{ ...city, regions: [[0, 0, 0.6]] }] }), [], 'outside the book circle');
assert.deepEqual(run({ markets: [['읍내장', ...market.slice(1)]] }), [], 'do not guess from proximity');

const row = ['읍내장', id, '', 0, 0];
const explicit = { markets: [['읍내장', ...market.slice(1)]], directory: [row] };
assert.equal(run(explicit)[0].source, 'directory');
assert.deepEqual(run({ ...explicit, directory: [row, ['읍내장', '경남 하동군', '', 0, 0]] }), []);
assert.deepEqual(run({ ...explicit, directory: [['읍내장', id, '', 1, 0]] }), []);
assert.deepEqual(run({ cities: [{ ...city, spots: [['West', 'p', -1400, 0], ['East', 'l', 1400, 0]] }] }),
  [], 'long circuit despite two short spokes');
const competing = [...market];
competing[0] = '고성다른시장';
competing[2] = -100;
assert.deepEqual(run({ markets: [competing, market] }), example, 'shortest candidate wins');

const actual = report();
assert.equal(new Set(actual.map(c => c.id)).size, actual.length);
for (const c of actual) {
  assert.ok(c.id.endsWith('군'));
  assert.equal(new Set(c.stops.map(s => s.name)).size, 3);
  assert.ok(c.legs.every(m => m >= 2 * REACH_M));
  assert.ok(c.length <= 4000);
  assert.equal(c.days.length, 2);
}
console.log('[PASS] County market candidates:', actual.length, 'without duplicate bookings or overlapping stops');
