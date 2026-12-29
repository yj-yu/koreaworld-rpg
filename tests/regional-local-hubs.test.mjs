import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { automatic, cell, pageFor, PAGES, LIMIT, CENTRES } from '../public/app-ext/regional/access/local-hubs.js';
import { planTiles, transferPlanner } from '../public/app-ext/regional/access/local-cells.js';
import { localGuide } from '../public/app-ext/regional/access/local-guide.js';

const root = new URL('../public/', import.meta.url);
const pin = (x, z) => ['Place', '', 'p', x, z];
const trips = [
  [88029, 11803, 75731, -1447, '10', '23'],
  [-4483, -43147, -461, 930, '92-1', 'M7106'],
  [-34382, -4118, -6864, -1394, '90-1', 'G6004'],
  [-57091, 92255, -63561, 82426, '92', '323'],
  [108287, 107076, 79091, 100431, '111', '840'],
  [91423, 226938, 75371, 189371, '420', '51'],
  [-32594, 332368, -79755, 273595, '133', '3004'],
  [-63830, 461732, -22718, 475517, '102', '121']
];

test('each cell pair belongs to one bounded hint page', () => {
  const origins = new Set();
  for (let page = 0; page < PAGES; page++) {
    const raw = readFileSync(new URL('korea/bus-hubs/' + page + '.json', root));
    assert.ok(raw.length <= LIMIT);
    const { v, cells } = JSON.parse(raw);
    assert.equal(v, 2);
    for (const [key, [points, groups]] of Object.entries(cells)) {
      assert.equal(pageFor(+key), page);
      assert.ok(!origins.has(key));
      origins.add(key);
      const targets = new Set();
      assert.equal(points.length % 2, 0);
      for (let i = 0; i < points.length; i += 2) assert.ok(Number.isInteger(cell(points[i], points[i + 1])));
      for (const [ends, ids] of groups) {
        assert.ok(ids.length && ids.length <= CENTRES);
        assert.equal(new Set(ids).size, ids.length);
        assert.ok(ids.every(id => Number.isInteger(id) && id >= 0 && id < points.length / 2));
        assert.ok(ends.length);
        for (const id of ends) {
          assert.ok(Number.isSafeInteger(id) && !targets.has(id));
          targets.add(id);
        }
      }
    }
  }
  assert.ok(origins.size > 1500);
});

test('two endpoints suffice for local bus changes across all eight operators', async t => {
  let pages = 0, reads = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    reads++;
    if (url.pathname.includes('/bus-hubs/')) pages++;
    return new Response(readFileSync(url));
  });
  const context = { signal: new AbortController().signal, enN: s => s, assetUrl: path => new URL(path, root) };
  for (const [x, z, u, v, first, second] of trips) {
    const stops = [pin(x, z), pin(u, v)];
    const original = structuredClone(stops);
    const direct = await localGuide('localleg', '0', { stops }, context);
    assert.equal(direct.access.rides.length, 0);
    assert.match(direct.head, /access:localauto:0/);
    pages = reads = 0;
    const list = await localGuide('localauto', '0', direct.access, context);
    assert.equal(pages, 1);
    assert.ok(reads <= 10);
    assert.ok(list.access.pairs.length <= 12);
    const pair = list.access.pairs[0];
    assert.deepEqual([pair.first.no, pair.second.no], [first, second]);
    assert.ok(pair.gap <= 200 && pair.days.some(Boolean));
    assert.deepEqual(pair.days, pair.first.counts.map((n, i) => n > 0 && pair.second.counts[i] > 0));
    reads = 0;
    const detail = await localGuide('localpair', '0', list.access, context);
    const again = await localGuide('localpairs', '', detail.access, context);
    assert.deepEqual(again.access.pairs, list.access.pairs);
    assert.deepEqual(detail.rows[0], pair.first.from);
    assert.deepEqual(detail.rows.at(-1), pair.second.to);
    const add = detail.head.includes('access:localroute:0') ? 'localroute' : 'localchange';
    const updated = await localGuide(add, '0', detail.access, context);
    assert.deepEqual(updated.access.stops[0], original[0]);
    assert.deepEqual(updated.access.stops.at(-1), original[1]);
    assert.ok(updated.access.stops.length > 2 && updated.access.stops.length <= 5);
    assert.deepEqual(stops, original);
    assert.equal(reads, 0);
  }
});

test('a centre alone never implies service, and failed or cancelled reads are distinct', async t => {
  const a = pin(-1, -1), b = pin(24000, 24000);
  const abort = new AbortController(), context = { signal: abort.signal, enN: s => s };
  let page = { v: 2, cells: {} };
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify(page)));
  assert.deepEqual((await automatic(a, b, context)).pairs, []);
  page = { v: 2, cells: { [cell(-1, -1)]: [[900000, 0], [[[cell(24000, 24000)], [0]]]] } };
  await assert.rejects(automatic(a, b, context), /location/);
  const error = await localGuide('localauto', '0', { stops: [a, b] }, context);
  assert.match(error.head, /role=alert/);
  assert.match(error.head, /access:localauto:0/);
  await assert.rejects(localGuide('localauto', '1', { stops: [a, b] }, context), /selection/);
  abort.abort();
  await assert.rejects(automatic(a, b, context), { name: 'AbortError' });
});

test('a second transfer area connects Hyeon-ri to Wondong without fetching the same tile twice', async t => {
  const a = pin(118182, -43144), b = pin(90264, -38733);
  const requests = new Set(), abort = new AbortController();
  let firstOnly = true, cancel = false;
  t.mock.method(globalThis, 'fetch', async url => {
    assert.ok(!requests.has(url.href), 'repeated request ' + url.pathname);
    requests.add(url.href);
    if (cancel && requests.size === 3) abort.abort();
    const bytes = readFileSync(url);
    if (firstOnly && url.pathname.includes('/bus-hubs/')) {
      const page = JSON.parse(bytes);
      for (const [, ids] of page.cells[cell(a[3], a[4])][1]) ids.splice(1);
      return new Response(JSON.stringify(page));
    }
    return new Response(bytes);
  });
  const context = { signal: abort.signal };
  assert.deepEqual((await automatic(a, b, context)).pairs, []);
  requests.clear();
  firstOnly = false;
  const { pairs } = await automatic(a, b, context);
  assert.deepEqual([pairs[0].first.no, pairs[0].second.no], ['57', '22']);
  assert.ok(requests.size <= 14);
  requests.clear();
  cancel = true;
  await assert.rejects(automatic(a, b, context), { name: 'AbortError' });
});

test('an unavailable transfer area does not hide a verified connection elsewhere', async t => {
  const a = pin(118182, -43144), b = pin(90264, -38733);
  const abort = new AbortController(), context = { signal: abort.signal, enN: s => s };
  let missing = 't_13_-7.json', cancel = false;
  const requests = [];
  t.mock.method(globalThis, 'fetch', async url => {
    requests.push(url.href);
    if (missing && url.pathname.endsWith(missing)) {
      if (cancel) abort.abort();
      return new Response(null, { status: 404 });
    }
    return new Response(readFileSync(url));
  });
  const result = await automatic(a, b, context);
  assert.equal(result.partial, true);
  assert.deepEqual([result.pairs[0].first.no, result.pairs[0].second.no], ['57', '22']);
  assert.ok(requests.length <= 14);
  assert.equal(requests.length, new Set(requests).size);

  // The origin is needed by all four candidates. Do not retry it per hub.
  missing = 't_14_-6.json';
  requests.length = 0;
  const failed = await localGuide('localauto', '0', { stops: [a, b] }, context);
  assert.match(failed.head, /access:localauto:0/);
  assert.equal(requests.length, 3);
  missing = '';
  assert.deepEqual((await automatic(a, b, context)).pairs, result.pairs);

  missing = 't_13_-7.json';
  cancel = true;
  requests.length = 0;
  await assert.rejects(automatic(a, b, context), { name: 'AbortError' });
  assert.ok(requests.at(-1).endsWith(missing));
});

test('a wider outage stops after two distinct failed route reads', async t => {
  const a = pin(118182, -43144), b = pin(90264, -38733);
  const failures = [];
  t.mock.method(globalThis, 'fetch', async url => {
    if (url.pathname.includes('/bus/') && !url.pathname.endsWith('t_14_-6.json')) {
      failures.push(url.href);
      throw TypeError('offline');
    }
    return new Response(readFileSync(url));
  });
  await assert.rejects(automatic(a, b, { signal: new AbortController().signal }), /offline/);
  assert.equal(failures.length, 2);
  assert.notEqual(failures[0], failures[1]);
});

test('plan once across candidates without retaining consumed files or sharing state between legs', () => {
  const data = JSON.parse(readFileSync(new URL('app-ext/regional/bus-cells.json', root)));
  for (const [x,z,u,v] of trips) {
    const a = pin(x,z), b = pin(u,v);
    const plan = transferPlanner(data, a, b);
    const page = JSON.parse(readFileSync(new URL('korea/bus-hubs/' + pageFor(cell(x,z)) + '.json', root)));
    const [points, groups] = page.cells[cell(x,z)];
    const [,ids] = groups.find(([ends]) => ends.includes(cell(u,v)));
    for (const id of ids) {
      const centre = pin(points[id*2], points[id*2 + 1]);
      const expected = { first: planTiles(data,a,centre), next: planTiles(data,centre,b) };
      const trial = plan(centre);
      assert.deepEqual(trial, expected);
      trial.first.files.splice(0);
      assert.deepEqual(trial.next, expected.next);
      trial.next.files.splice(0);
      assert.deepEqual(plan(centre), expected);
    }
  }
});

test('a transfer without a possible onward operator needs no first-leg route download', async t => {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async url => {
    requests.push(url.pathname);
    return new Response(readFileSync(url));
  });
  for (const [x,z,u,v] of [
    [25280,313203,19809,309329], // Singi Hanok Village to Yedang
    [26444,327626,16959,311248], // Haengjeong Village to Deungnyang
    [191697,86228,183560,70309], // Irwol township to Buncheon
  ]) {
    requests.length = 0;
    const result = await automatic(pin(x,z), pin(u,v), { signal: new AbortController().signal });
    assert.deepEqual(result, { pairs: [], partial: true });
    assert.equal(requests.length, 2);
    assert.match(requests[0], /bus-hubs\//);
    assert.match(requests[1], /bus-cells\.json$/);
  }
});
