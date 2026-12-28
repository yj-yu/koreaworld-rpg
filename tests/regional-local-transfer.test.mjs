import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REGIONS } from '../public/app-ext/regional/access/local-cells.js';
import { findTransfer } from '../public/app-ext/regional/access/local-transfer.js';

const pin = (label, x, z = 4000) => [label, '', 'p', x, z];
const a = pin('Origin', 1600), b = pin('Interchange', 4000), c = pin('End', 6400);
const day = n => [480, 900, n];
const grid = { v: 2, grid: REGIONS.map((_, i) => [0, 0, 2, i === 0 ? '____' : 'AAAA']) };

// Use the production readers, tile planner and direction matching. A single
// synthetic tile is sufficient to exercise both legs without network access.
function fixture(t, onRead) {
  const tile = { s: [], r: [] };
  function route(no, from, to, days = [4, 3, 2], estimate = 0) {
    const stops = [from, to].map(([name, , , x, z]) =>
      tile.s.push([10 * x, 10 * z, 0, 0, name]) - 1);
    tile.r.push(['route-' + tile.r.length, no, 4, '', '', 1, estimate,
      ...days.map(day), [[0, 0, ...stops]]]);
  }
  const controller = new AbortController();
  const context = { signal: controller.signal, assetUrl: file => '/assets/' + file };
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, { signal }) => {
    assert.equal(signal, controller.signal);
    const index = String(url).endsWith('/bus-cells.json');
    if (!index) assert.ok(['/assets/bus/gangwon/t_0_0.json', '/assets/bus/gangwon/t_1_0.json'].includes(url));
    requests.push(index ? 'grid' : 'tile');
    onRead?.(requests.length, controller);
    return Response.json(index ? grid : tile);
  });
  return { route, requests, controller, search: (end = c) => findTransfer(a, b, end, context) };
}

test('common service days, exact 200 m limit and independent ride metadata', async t => {
  const { route, search, requests } = fixture(t);
  route('31', a, pin('West', 3880, 3840), [2, 0, 4], 1);
  route('32', b, c, [0, 1, 3]);
  route('31', b, c); // same number, different internal ID
  route('33', b, c, [0, 4, 0]);
  route('34', pin('Over', 4001), c);
  route('35', c, b); // opposite direction
  const { pairs, partial } = await search();
  assert.deepEqual(requests, ['grid', 'tile']);
  assert.equal(partial, false);
  assert.equal(pairs.length, 1);
  const [{ first, second, gap, days }] = pairs;
  assert.equal(first.no, '31');
  assert.equal(first.to[0], 'West');
  assert.equal(first.estimate, 1);
  assert.equal(first.hops, 1);
  assert.equal(second.no, '32');
  assert.deepEqual(second.counts, [0, 1, 3]);
  assert.equal(gap, 200);
  assert.deepEqual(days, [false, false, true]);
});

test('walking must improve on direct distance, including both outer walks', async t => {
  const { route, search } = fixture(t);
  route('1', pin('Board', 1650), b);
  route('2', pin('Change', 4100), pin('Alight', 1850));
  // Walking = 50 + 100 + 50. Moving the destination one metre closer to
  // alighting both reduces the walk and increases direct distance.
  assert.deepEqual((await search(pin('Close', 1800))).pairs, []);
  assert.equal((await search(pin('Further', 1801))).pairs.length, 1);
});

test('replace duplicate route pairs by actual walking cost and keep different days', async t => {
  const { route, search } = fixture(t);
  route('1', a, b);
  route('1', a, pin('Best', 4160));
  route('1', a, pin('Saturday', 4160), [0, 1, 0]);
  route('2', pin('Next', 4160), c);
  route('3', pin('Other', 4160), c, [1, 1, 1], 1);
  const { pairs, partial } = await search();
  assert.equal(partial, false);
  assert.deepEqual(pairs.map(p => [p.first.to[0], p.second.no, p.gap]), [
    ['Best', '2', 0], ['Saturday', '2', 0], ['Best', '3', 0], ['Saturday', '3', 0]
  ]);
  assert.deepEqual(pairs[1].days, [false, true, false]);
});

test('twelve best distinct combinations survive even when discovered late', async t => {
  const { route, search } = fixture(t);
  for (let i = 0; i < 12; i++) {
    route('A' + i, a, pin('In', 4000 + 10 * i));
    route('B' + i, pin('Out', 4000 + 10 * i), c);
  }
  const { pairs, partial } = await search();
  assert.equal(partial, true);
  assert.equal(pairs.length, 12);
  assert.equal(new Set(pairs.map(p => p.first.no)).size, 12);
  assert.ok(pairs.every(p => p.gap === 0));
});

for (const leg of [1, 2]) test('respect the twelve-ride limit and partial flag on leg ' + leg, async t => {
  const { route, search } = fixture(t);
  const from = leg === 1 ? a : b, to = leg === 1 ? b : c;
  for (let i = 0; i < 12; i++) route('Same', from, to, [i + 1, 3, 2]);
  route('Thirteenth', from, to);
  route('Same', leg === 1 ? b : a, leg === 1 ? c : b);
  assert.deepEqual(await search(), { pairs: [], partial: true });
});

test('no second search after an empty first leg, malformed stop rejected before fetch', async t => {
  const { requests, search } = fixture(t);
  await assert.rejects(search([]), /Invalid stop/);
  assert.deepEqual(requests, []);
  assert.deepEqual(await search(), { pairs: [], partial: false });
  assert.deepEqual(requests, ['grid', 'tile']);
});

for (const at of [0, 1, 2]) test('cancellation at request ' + at + ' discards all results', async t => {
  const { controller, requests, route, search } = fixture(t, (i, ctrl) => {
    if (i === at) ctrl.abort();
  });
  route('A', a, b);
  route('B', b, c);
  if (!at) controller.abort();
  await assert.rejects(search(), { name: 'AbortError' });
  assert.equal(requests.length, at);
});

test('a failed second leg must not be presented as no connections', async t => {
  const { route, search } = fixture(t, i => {
    if (i === 3) throw Error('offline');
  });
  route('A', a, b);
  await assert.rejects(search(pin('Far side', 12000)), /offline/);
});
