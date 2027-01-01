import { readFileSync } from 'node:fs';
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
  function route(no, from, to, days = [4, 3, 2], estimate = 0, via = []) {
    const stops = [from, ...via, to].map(([name, , , x, z]) =>
      tile.s.push([10 * x, 10 * z, 0, 0, name]) - 1);
    tile.r.push(['route-' + tile.r.length, no, 4, '', '', stops.length - 1, estimate,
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

for (const incoming of [true, false]) test('retain a named shared stop beside a coincident platform on the ' +
    (incoming ? 'first' : 'second') + ' leg', async t => {
  const { route, search, requests } = fixture(t);
  const shared = pin('Market', 4400), other = pin('Depot', 4400);
  // The nearest call to the middle pin is too far to change. The closer
  // platform by hop count has the same location but a different name.
  if (incoming) {
    route('1', a, b, undefined, 0, [other, shared, shared]);
    route('2', shared, c);
  } else {
    route('1', a, shared);
    route('2', b, c, undefined, 0, [shared, shared, other]);
  }
  const { pairs, partial } = await search();
  assert.equal(partial, false);
  assert.equal(pairs.length, 1);
  const [{ first, second, gap }] = pairs;
  assert.equal(first.to[0], 'Market');
  assert.equal(second.from[0], 'Market');
  assert.equal(gap, 0);
  assert.equal((incoming ? first : second).hops, 2);
  assert.deepEqual(requests, ['grid', 'tile']);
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

test('Yeosu 115-1 changes at Seosijang without an extra walk or more stops', async t => {
  const urls = new Set();
  t.mock.method(globalThis, 'fetch', async url => {
    assert.ok(!urls.has(url.href));
    urls.add(url.href);
    return new Response(readFileSync(url));
  });
  const { pairs } = await findTransfer(pin('현대산업아파트', 64104, 312600),
    pin('한마음교회', 65810, 313267), pin('전남대국동캠퍼스_임시별관', 65061, 314827),
    { signal: new AbortController().signal });
  for (const [line, hops] of [['국동 방면', 22], ['신월금호아파트 방면', 22],
    ['국동라인아파트 방면', 22], ['연육교낚시 방면', 17]]) {
    const pair = pairs.find(p => p.first.no === '115-1' && p.second.no === line);
    assert.ok(pair, line);
    assert.equal(pair.first.to[0], '서시장 건너');
    assert.equal(pair.second.from[0], pair.first.to[0]);
    assert.equal(pair.gap, 0);
    assert.ok(pair.first.hops + pair.second.hops <= hops);
  }
});

for (const incoming of [true, false]) test('a differently named call beside the nearest stop can meet the other line on the ' +
    (incoming ? 'first' : 'second') + ' leg', async t => {
  const { route, search } = fixture(t);
  const shared = pin('Market', 4200), nearest = pin('Depot', 4200), across = pin('Other', 3950);
  if (incoming) {
    route('1', a, shared, undefined, 0, [nearest]);
    route('2', across, c, undefined, 0, [shared]);
  } else {
    route('1', a, across, undefined, 0, [shared]);
    route('2', shared, c, undefined, 0, [nearest]);
  }
  const { pairs } = await search();
  assert.equal(pairs.length, 1);
  const [{ first, second, gap }] = pairs;
  assert.equal(first.to[0], 'Market');
  assert.equal(second.from[0], 'Market');
  assert.equal(gap, 0);
  assert.equal((incoming ? first : second).hops, 2);
});

for (const incoming of [true, false]) for (const gap of [180, 300]) for (const count of [6, 7]) {
  test(`report truncated interchange calls on leg ${incoming ? 1 : 2} with a ${gap} m initial gap and ${count} alternatives`, async t => {
    const { route, search } = fixture(t);
    const shared = pin('Market', 4000 + gap);
    const calls = Array.from({ length: count - 1 }, (_, i) => pin('Bay ' + i, 4000 + gap));
    calls.push(shared);
    if (incoming) {
      route('1', a, b, undefined, 0, calls);
      route('2', shared, c);
    } else {
      route('1', a, shared);
      route('2', b, c, undefined, 0, calls);
    }
    const { pairs, partial } = await search();
    assert.equal(partial, count > 6);
    assert.deepEqual(pairs.map(p => p.gap), count <= 6 ? [0] : gap <= 200 ? [gap] : []);
  });
}

// The closest dozen can all be school-day buses. Preserve each calendar
// without joining the frequencies or stop lists of unrelated lines.
for (const incoming of [true, false]) for (const early of [true, false]) {
  test(`keep weekend buses on the ${incoming ? 'first' : 'second'} leg, rare routes added ${early ? 'first' : 'last'}`, async t => {
    const { route, search, requests } = fixture(t);
    const add = (no, x, counts) => incoming
      ? route(no, pin('Start', 1600 + x), b, counts)
      : route(no, b, pin('End', 6400 - x), counts);
    function weekend() {
      add('Sun', 90, [0, 0, 2]);
      add('Sat', 80, [0, 3, 0]);
    }
    if (early) weekend();
    for (let i = 0; i < 20; i++) add('W' + i, i, [5, 0, 0]);
    if (!early) weekend();
    route('Link', incoming ? b : a, incoming ? c : b, [0, 1, 1]);
    const { pairs, partial } = await search();
    assert.deepEqual(requests, ['grid', 'tile']);
    assert.equal(partial, true);
    assert.deepEqual(pairs.map(p => [incoming ? p.first.no : p.second.no, p.days]), [
      ['Sat', [false, true, false]], ['Sun', [false, false, true]]
    ]);
  });
}

test('a full list of weekday transfers leaves room for the shortest Sunday connection', async t => {
  const { route, search } = fixture(t);
  for (let i = 0; i < 4; i++) {
    route('A' + i, pin('Start', 1600 + i), b, [2, 0, 0]);
    route('B' + i, b, pin('End', 6400 - i), [1, 0, 0]);
  }
  route('Sunday', pin('Weekend', 1700), b, [0, 0, 1]);
  route('Long', b, pin('Far', 6100), [0, 0, 2]);
  route('Short', b, pin('Near', 6300), [0, 0, 2]);
  const { pairs, partial } = await search();
  assert.equal(partial, true);
  assert.equal(pairs.length, 12);
  assert.equal(pairs[11].second.no, 'Short');
  assert.deepEqual(pairs[11].days, [false, false, true]);
  assert.ok(pairs.slice(0, 11).every(p => p.days[0]));
});

for (const count of [11, 12]) test('alternate bays keep Saturday and Sunday at ' + count + ' nearest pairs', async t => {
  const { route, search, requests } = fixture(t);
  // Two weekday arrivals meet six lines. With one shared line number
  // the no-self-transfer rule leaves just eleven combinations.
  const weekday = [5, 0, 0];
  route('A', a, b, weekday);
  route('B', a, b, weekday);
  for (let i = 0; i < 6; i++) route(count === 11 && !i ? 'A' : 'W' + i, b, c, weekday);
  const west = pin('West', 3800), east = pin('East', 4200);
  for (const [name, x, days] of [['Sat', 4600, [0, 2, 0]], ['Sun', 4800, [0, 0, 1]]]) {
    const bay = pin(name, x);
    route(name + ' in', a, west, days, 0, [bay]);
    route(name + ' out', east, c, days, 0, [bay]);
  }
  const { pairs, partial } = await search();
  assert.equal(pairs.length, 12);
  assert.equal(partial, true);
  assert.deepEqual(requests, ['grid', 'tile']);
  assert.equal(pairs.filter(p => p.days[0]).length, 10);
  for (const [day, name] of [[1, 'Sat'], [2, 'Sun']]) {
    const pair = pairs.find(p => p.days[day]);
    assert.equal(pair.first.to[0], name);
    assert.equal(pair.second.from[0], name);
    assert.equal(pair.gap, 0);
  }
});
