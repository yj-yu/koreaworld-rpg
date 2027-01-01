import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bestRides } from '../public/app-ext/regional/access/local-rides.js';
import { findLocal } from '../public/app-ext/regional/access/local-search.js';

const pin = (x, z) => ['Pin', '', 'p', x, z];

// Check the actual four-file planner, picking journeys where repeated route
// variants filled the last slot before another number could be displayed.
test('rural service alternatives survive the twelve-choice cutoff', async t => {
  t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync(url)));
  for (const [region, x, z, u, v, no] of [
    ['Pocheon', 19716, -36455, 17457, -33429, '88-1'],
    ['Buyeo', -3396, 140774, -19240, 149864, '106-1'],
    ['Gimcheon', 100596, 160041, 91795, 161047, '83-7'],
    ['Tongyeong', 127042, 298325, 127179, 302280, '240'],
    ['Jeju', -40806, 451248, -41459, 479057, '801']
  ]) {
    const { rides } = await findLocal(pin(x, z), pin(u, v), { signal: new AbortController().signal });
    assert.equal(rides.length, 12, region);
    assert.equal(new Set(rides.map(ride => JSON.stringify(ride))).size, rides.length, region);
    assert.ok(rides.some(r => r.no === no), region + ' ' + no);
  }
});

const a = pin(0, 0), b = pin(5000, 0);
function route(no, { x = 0, name = 'A', counts = [5, 2, 0], estimate = 0, hops = 2 } = {}) {
  const point = (label, u) => ({
    stop: [label, '', 'p', u, 0], start: Math.abs(u), end: Math.abs(5000 - u)
  });
  return { no, turn: 0, counts, estimate, calls: [
    { index: 0, point: point(name, x) }, { index: hops, point: point('B', 5000) }
  ] };
}

test('deduplicate nonadjacent ties without merging platforms or service-day counts', () => {
  const routes = [
    route('1', { x: 10 }), route('2', { x: 10 }), route('1', { x: 10 }),
    route('1', { x: -10 }), route('1', { x: 10, name: 'West' }),
    route('1', { x: 10, counts: [5, 0, 2] }), route('1', { x: 10, estimate: 1 }),
    route('1', { x: 10, hops: 3 })
  ];
  const rides = bestRides(routes, a, b);
  assert.deepEqual(rides, routes.filter((_, i) => i !== 2).flatMap(r => bestRides([r], a, b)));
  assert.deepEqual(rides[0].counts, [5, 2, 0]);
});

test('a late better choice displaces the worst, with one distinct overflow marker', () => {
  const routes = Array.from({ length: 24 }, (_, i) => route(String(i), { x: 23 - i }));
  const ranking = bestRides(routes.flatMap(r => [r, r]), a, b);
  assert.deepEqual(ranking.map(r => r.access), Array.from({ length: 13 }, (_, i) => i));
  const twelve = routes.slice(0, 12);
  assert.equal(bestRides([...twelve, ...twelve], a, b).length, 12);
});
