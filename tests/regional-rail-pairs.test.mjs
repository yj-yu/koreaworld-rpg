import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { directRail } from '../scripts/regional-trains/direct.mjs';
import { stations, visitDay, arrivals } from '../public/app-ext/regional/access/rail-pairs.js';
import { trainGuide } from '../public/app-ext/regional/access/train-guide.js';
import { trainStop } from '../public/app-ext/regional/access/rail-data.js';

const read = file => readFileSync('public/korea/rail-links/' + file, 'utf8').replaceAll('\r\n', '\n');
const text = read('direct.json');
const { places, rows } = stations(JSON.parse(text));
const key = ([, x, z]) => x + '_' + z + '.json';
const boards = new Map(places.map(p => [key(p), read(key(p))]));

test('transfer station pages respect distance, day masks, cancellation and selected offsets', async t => {
  const controller = new AbortController();
  const context = { signal: controller.signal, enN: s => s };
  const near = Array.from({ length: 9 }, (_, i) => ['역' + i, i * 3750, 0]);
  const stops = [trainStop(near[0]), trainStop(['도착', 100000, 0])];
  const rows = near.map(([name, x]) => [name, x + 100000, 0]);
  let reads = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    reads++;
    assert.match(String(url), /to-30000_0\.json$/);
    return Response.json([...rows, ['화요일', 100001, 0, 4], ['먼 역', 130001, 0]]);
  });
  const start = { stops, leg: 0, day: 1, data: { places: [...near, ['먼 역', 30001, 0]] } };
  const page = await trainGuide('trainxfrompage', '1', start, context);
  assert.match(page.head, /trainxfrom:8/);
  assert.doesNotMatch(page.head, /먼 역/);
  const targets = await trainGuide('trainxfrom', '8', page.access, context);
  assert.deepEqual(targets.access.targets, rows);
  const end = await trainGuide('trainxtopage', '1', targets.access, context);
  assert.match(end.head, /trainxto:8/);
  assert.match(end.head, /trainxfrompage:1/);
  await assert.rejects(trainGuide('trainxtopage', '2', end.access, context), /Unknown/);
  controller.abort();
  await assert.rejects(trainGuide('trainxto', '8', end.access, context), { name: 'AbortError' });
  assert.equal(reads, 1);
});

test('both transfer pickers include oblique 30 km boundaries and keep ties stable', async t => {
  const stops = [trainStop(['start', 0, 0]), trainStop(['end', 100000, 0])];
  const origins = [['A', 8400, 28800], ['B', 30000, 0], ['C', 8401, 28800]];
  const targets = [['가', 71200, -8400], ['나', 70000, 0], ['다', 71200, -8401]];
  const context = { signal: new AbortController().signal, enN: s => s };
  t.mock.method(globalThis, 'fetch', async url => {
    assert.match(String(url), /to-8400_28800\.json$/);
    return Response.json(targets);
  });
  const state = { stops, leg: 0, day: 1, data: { places: origins } };
  const page = await trainGuide('trainx', '', state, context);
  assert.match(page.head, /A, 30\.0 km.*B, 30\.0 km/);
  assert.doesNotMatch(page.head, /C, /);
  const result = await trainGuide('trainxfrom', '0', page.access, context);
  assert.deepEqual(result.access.targets, targets.slice(0, 2));
});

test('one-change trips fit between existing pins without replacing either endpoint', async t => {
  const station = name => trainStop(places.find(p => p[0] === name));
  const from = station('동대구역'), to = station('가남역');
  const calls = [];
  let fail = true;
  t.mock.method(globalThis, 'fetch', async url => {
    calls.push(String(url));
    if (fail && String(url).includes('/rail-inbound/to-')) {
      fail = false;
      return new Response('', { status: 503 });
    }
    return new Response(readFileSync(url));
  });
  const context = { signal: new AbortController().signal, enN: s => s };
  const run = (command, result, value = '0') => trainGuide(command, value, result.access, context);
  const start = await run('trainleg', { access: { stops: [from, to] } });
  const origins = await run('trainx', start);
  assert.equal(calls.length, 1);
  assert.match(origins.head, /동대구역, 0 m/);
  const failed = await run('trainxfrom', origins);
  assert.match(failed.head, /role=alert/);
  const targets = await run('trainxfrom', failed);
  assert.equal(calls[1], calls[2]);
  assert.match(targets.head, /가남역, 0 m/);
  const choices = await run('trainxto', targets);
  assert.match(choices.head, /충주역.*05:37.*09:37.*10:52.*11:18/);
  assert.equal(calls.length, 5);
  const trip = await run('trainxadd', choices);
  assert.deepEqual(trip.access.stops, [from, station('충주역'), to]);
  await run('trainxtopage', choices);
  await run('trainxfrompage', targets);
  await assert.rejects(run('trainxadd', choices, '999'), /Unknown/);
  assert.equal(calls.length, 5);
  const a = ['공원', '', 'p', from[3] + 15, from[4]];
  const b = ['시장', '', 'p', to[3], to[4] - 35];
  const route = async stops => {
    const leg = await run('trainleg', { access: { stops } });
    const next = await run('trainxfrom', await run('trainx', leg));
    return run('trainxto', next);
  };
  const other = await run('trainxadd', await route([a, b]));
  assert.deepEqual(other.access.stops, [a, from, station('충주역'), to, b]);
  const full = await route([a, b, station('대전역')]);
  assert.doesNotMatch(full.head, /trainxadd:/);
  await assert.rejects(run('trainxadd', full), /Too many/);
  const repeated = await route([from, to, station('충주역')]);
  assert.doesNotMatch(repeated.head, /trainxadd:0/);
  await assert.rejects(run('trainxadd', repeated), /Repeated/);
});

test('weekday reachability equals downstream calls at every station', t => {
  assert.equal(directRail(boards), text);
  assert.ok(Buffer.byteLength(text) <= 32768);
  const ids = new Map(places.map((p, i) => [key(p), i]));
  let daily = 0, limited = 0;
  for (const [from, station] of places.entries()) {
    const board = JSON.parse(boards.get(key(station)));
    assert.deepEqual(board.from, station);
    const targets = board.places.map(p => ids.get(key(p)));
    const days = Array.from({ length: 7 }, () => new Set());
    for (const trip of board.trips) {
      for (let i = 4; i < trip.length; i += 2) {
        days.forEach((destinations, d) => {
          if (trip[0] & (1 << d)) destinations.add(targets[trip[i]]);
        });
      }
    }
    days.forEach((expected, d) => {
      const actual = [];
      visitDay(rows[from], d, to => actual.push(to));
      assert.equal(actual.length, expected.size);
      assert.deepEqual(new Set(actual), expected);
    });
    for (const id of targets) {
      if (days.every(day => day.has(id))) daily++;
      else limited++;
    }
  }
  assert.ok(limited > 0);
  t.diagnostic(JSON.stringify({ origins: places.length, daily, limited }));
});

test('a later express can arrive first, including after midnight', () => {
  const trains = Object.freeze([[1, 1, 1250, 1470], [0, 2, 1300, 1450], [0, 3, 1440, 1450]]);
  assert.deepEqual(arrivals(trains, 0).map(row => row[1]), [3, 2, 1]);
  assert.deepEqual(arrivals(trains, 21).map(row => row[1]), [3, 2]);
  assert.deepEqual(arrivals(trains, 24), [trains[2]]);
  assert.throws(() => arrivals(trains, 25));
});

test('reject loops, stale bit positions and contradictory day masks', () => {
  const sample = row => stations({ v: 1, places: places.slice(0, 2), links: [row, ['AA==']] });
  for (const row of [['AQ=='], ['BA=='], ['Ag==', 1, 65], ['AA==', 0, 1],
    ['AA==', 1, 127], ['AA==', 1, 1, 1, 2], ['AA==', 2, 32], ['']]) {
    assert.throws(() => sample(row));
  }
  assert.throws(() => visitDay(rows[0], 7, () => {}));
});

test('a failed page retries without losing the selected leg or refetching on time changes', async t => {
  const controller = new AbortController();
  const context = { signal: controller.signal, enN: v => v };
  const stops = [trainStop(places[0]), ['평창터미널', '', 'p', 124867, 22188],
    trainStop(places.find(p => p[0] === '강릉역'))];
  const queries = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const file = url.pathname.split('/').pop();
    queries.push(file);
    if (queries.length === 2) return new Response('', { status: 503 });
    return new Response(read(file));
  });
  const run = (action, previous, value = '0') => trainGuide(action, value, previous.access, context);
  const leg = await run('trainleg', { access: { stops } }, '1');
  const failed = await run('trainpair', leg);
  assert.match(failed.head, /role=alert/);
  const result = await run('trainpair', failed);
  assert.match(result.head, /평창역 → 강릉역/);
  const late = await run('trainhour', result, '7');
  assert.doesNotMatch(late.head, /access:trainadd/);
  const list = await run('trainlist', late);
  assert.equal(list.access.calls, undefined);
  assert.equal(list.access.leg, 1);
  assert.equal(queries.length, 3);
  assert.equal(queries[1], queries[2]);
  controller.abort();
  await assert.rejects(run('trainpair', list), { name: 'AbortError' });
});
