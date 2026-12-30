import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { choices, directory, ride, ridePoints } from '../public/app-ext/regional/access/coach-data.js';
import { coachGuide } from '../public/app-ext/regional/access/coach.js';

const read = key => readFileSync('public/korea/coach-links/' + key + '.json', 'utf8');
const data = directory(JSON.parse(read('index')));
const boards = data.pages.flatMap(([, hash]) => JSON.parse(read(hash)));
const original = boards.map(rows => choices(data, rows));
const idOf = name => data.places.findIndex(p => p[0] === name);

test('the last free slot can complete a real Andong connection with one board read', async t => {
  const place = data.places[idOf('수원역')];
  let stops = [[place[0], '', 'p', place[1], place[2]]];
  for (const [a, b] of [['수원', '경북도청'], ['경북도청', '안동']]) {
    const from = idOf(a);
    stops = ride(stops, data, from, original[from].find(o => o.id === idOf(b)));
  }
  assert.equal(stops.length, 4);
  const from = idOf('안동'), to = idOf('경주');
  const other = original[from].find(o => o.id === to);
  assert.throws(() => ride(stops, data, from, other), /Too many stops/);
  let requests = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    requests++;
    return new Response(read(url.pathname.split('/').pop().split('.')[0]));
  });
  const ctx = { enN: s => s, signal: new AbortController().signal };
  const open = stops => coachGuide('coachfrom', '0', { stops, data, near: [{ id: from }] }, ctx);
  const menu = await open(stops);
  const selected = menu.access.options.findIndex(o => o.id === to);
  const option = menu.access.options[selected];
  assert.deepEqual(option.row.slice(2, 4), stops.at(-1).slice(3));
  const detail = await coachGuide('coachto', String(selected), menu.access, ctx);
  assert.match(detail.head, /coachadd/);
  const added = await coachGuide('coachadd', '', detail.access, ctx);
  assert.deepEqual(added.access.stops.map(s => s[0]), ['수원역', '수원', '경북도청', '안동', '경주']);
  assert.equal(requests, 1);
  const normal = await open(stops.slice(1));
  assert.deepEqual(normal.access.options, original[from]);
});

test('a nearby but different kerb never qualifies and a matching route keeps its own calls', () => {
  const d = { places: [['A'], ['B'], ['C']] };
  const direct = [9, '1', 11, 20, [[1, 90, 70]], 0];
  const longer = [9, '2', 10, 20, [[2, 30, 40], [1, 80, 60]], 1];
  for (const rows of [[direct, longer], [longer, direct]]) {
    const pin = ['A', '', 'p', 10, 20];
    const match = choices(d, rows, pin)[0];
    assert.equal(match.row, longer);
    assert.equal(match.at, 1);
    assert.deepEqual(ridePoints(d, 0, match)[1].slice(3), [80, 60]);
    assert.equal(choices(d, rows, ['A', '', 'p', 10, 21])[0].row, direct);
    assert.equal(choices(d, rows)[0].row, direct);
  }
});

test('every actual coach arrival can continue on any same-kerb onward destination and type', t => {
  const arrivals = boards.map(() => new Map());
  original.forEach((options, from) => {
    for (const option of options) {
      const [, end] = ridePoints(data, from, option);
      arrivals[option.id].set(end.slice(3).join(','), end);
    }
  });
  const origins = new Set();
  let improved = 0;
  for (const [from, pins] of arrivals.entries()) for (const pin of pins.values()) {
    const rows = boards[from];
    const matches = r => r[2] === pin[3] && r[3] === pin[4];
    const exact = choices(data, rows.filter(matches));
    const expected = new Map(exact.map(o => [o.id * 10 + o.row[0], o]));
    const actual = choices(data, rows, pin);
    assert.equal(actual.length, original[from].length);
    actual.forEach((choice, i) => {
      const old = original[from][i];
      const best = expected.get(old.id * 10 + old.row[0]) || old;
      assert.equal(choice.row, best.row);
      assert.equal(choice.at, best.at);
      if (choice.row !== old.row) {
        assert.ok(!matches(old.row) && matches(choice.row));
        origins.add(from);
        improved++;
      }
    });
  }
  assert.ok(improved > 400 && origins.size > 100);
  t.diagnostic(improved + ' exact onward choices restored at ' + origins.size + ' terminals');
});
