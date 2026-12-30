import assert from 'node:assert/strict';
import test from 'node:test';
import { bestRides, collectTile } from '../public/app-ext/regional/access/local-rides.js';
import { MAX_FILES } from '../public/app-ext/regional/access/local-cells.js';

const a = ['A', '', 'p', 0, 0], b = ['B', '', 'p', 4000, 0];
const point = (x, name) => [x * 10, 0, 0, 0, name];
const record = (index, offset = 0, no = '10') =>
  ['line', no, 0, '', '', 0, 0, [120, 375, 9], 0, 0, [[index, 0, offset]]];

test('the full four-tile point budget preserves late stop identities and route order', () => {
  const routes = new Map();
  const n = 1500;
  for (let i = 0; i < MAX_FILES; i++) {
    const last = i === MAX_FILES - 1;
    const s = Array.from({ length: n }, (_, j) => point(last ? 0 : 4000, i + '-' + j));
    const r = [record(last ? 0 : 999 - i, n - 1)];
    collectTile(routes, 'jeju', { s, r }, a, b, i + '_0');
  }
  const route = routes.get('jeju/line');
  assert.deepEqual(route.calls.map(c => c.index), [999, 998, 997, 0]);
  const [ride] = bestRides(routes, a, b);
  assert.equal(ride.hops, 997);
  assert.equal(ride.from[0], '3-1499');
  assert.equal(ride.to[0], '2-1499');
  assert.equal(ride.from[6].bus, 'jeju/3_0');
  assert.deepEqual(ride.counts, [9, 9, 9]);
  assert.deepEqual(route.calls.map(c => c.index), [0, 997, 998, 999]);
  assert.deepEqual(bestRides(routes, a, b), [ride]);
});

test('position zero, out-of-order chunks, repeated indices and incompatible variants', () => {
  const routes = new Map();
  const add = (x, i, no) => collectTile(routes, 'gangwon', {
    s: [point(x, String(i))], r: [record(i, 0, no)]
  }, a, b);
  add(4000, 999);
  add(0, 0);
  assert.equal(bestRides(routes, a, b)[0].hops, 999);
  assert.throws(() => add(0, 1, '20'), /Mixed tiles/);
  add(3000, 999);
  assert.throws(() => bestRides(routes, a, b), /Duplicate route position/);
});

test('explicit service days and inherited counts are preserved without filtering arrays', () => {
  const counts = (week, sat, sun) => {
    const row = record(0);
    row[7] = week;
    row[8] = sat;
    row[9] = sun;
    const routes = new Map();
    collectTile(routes, 'jeolla', { s: [point(0, 'a')], r: [row] }, a, b);
    return routes.get('jeolla/line').counts;
  };
  assert.deepEqual(counts([100, 200, 700, -1], [100, 700, 5], 0), [3, 5, 5]);
  assert.deepEqual(counts([90, 180, 6], 0, [0, 0, 0]), [6, 6, 0]);
  assert.deepEqual(counts([0, 2879, 2880, -1, 2.5], 0, 0), [2, 2, 2]);
  assert.throws(() => counts([1, 2, 3], [0], 0), /Invalid daily runs/);
  assert.throws(() => counts(0, 0, Array(1441).fill(1)), /Invalid daily runs/);
});
