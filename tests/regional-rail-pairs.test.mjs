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
