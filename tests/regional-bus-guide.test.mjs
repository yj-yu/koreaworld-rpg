import { roads } from '../scripts/regional-bus-guide/roads.mjs';
import { callGaps } from '../scripts/regional-bus-guide/call-gaps.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shelters } from '../scripts/regional-bus-guide/collect.mjs';
import { bucket, COUNT } from '../public/app-ext/regional/access/bus-page.js';
import { busGuide, decodeBoard } from '../public/app-ext/regional/access/bus.js';

const read = file => readFileSync(new URL('../public/' + file + '.json', import.meta.url));
const json = file => JSON.parse(read(file));
const pin = ([name, x, z]) => [name, '버스 정류장, 추정 위치', 'p', x, z];
const key = ([name, x, z]) => JSON.stringify([name, x, z]);

test('equal-distance matches stay unresolved and a missing board never substitutes its neighbour', () => {
  const match = shelters([['동 리', 0, 10], ['동리', 0, -10], ['동리', 10, 0]]);
  assert.equal(match({ name: '동리', x: 0, z: 0 }), undefined);
  assert.equal(match({ name: '동리', x: 0, z: 70 })[2], 10);
  assert.equal(match({ name: '동리', x: 0, z: 71 }), undefined);
  assert.equal(match({ name: '서리', x: 0, z: 10 }), undefined);
  assert.deepEqual(decodeBoard([['동리', 0, 10, []]], pin(['동리', 0, 9])), []);
});

test('all projected links resolve to exact shelter pins and respect mobile budgets', t => {
  const shelters = new Map(), seen = new Set(), districts = new Set();
  const catalog = json('app-ext/regional-index');
  for (const box of catalog.nearby.bus) {
    for (const row of json('korea/regional-pages/' + box.at(-1))) shelters.set(key(row), row[4]);
  }
  let count = 0, numbers = 0, estimated = 0;
  for (let i = 0; i < COUNT; i++) {
    const bytes = read('korea/bus-links/' + i);
    assert.ok(bytes.length <= 32768);
    const rows = JSON.parse(bytes);
    for (const source of rows) {
      assert.equal(bucket(source[1], source[2]), i);
      assert.ok(shelters.has(key(source)) && !seen.has(key(source)));
      seen.add(key(source));
      const district = shelters.get(key(source));
      if (district) districts.add(district);
      const links = decodeBoard(rows, pin(source));
      assert.ok(links.length);
      for (const { row, lines, confirmed } of links) {
        if (row[6]?.roadOnly) {
          assert.equal(confirmed, lines.length);
          assert.ok(!shelters.has(key([row[0], row[3], row[4]])));
        } else assert.ok(shelters.has(key([row[0], row[3], row[4]])));
        assert.equal(new Set(lines).size, lines.length);
        numbers += lines.length;
        estimated += lines.length - confirmed;
        count++;
      }
    }
  }
  t.diagnostic(JSON.stringify({ stops: seen.size, count, numbers, estimated, districts: districts.size }));
  assert.ok(seen.size > 80000 && count > 150000 && districts.size > 200);
});

test('route labels cannot inject markup or exceed the bounded list', () => {
  const source = ['마을', 10, 10], anchor = pin(source);
  for (const link of [['<a>', 1, 1, ['A'], []], ['학교', 1, 1, [], ['<img>']],
    ['학교', 1, 1, ['A\u202e'], []], ['학교', 1, 1, Array(513).fill('1'), []],
    ['학교', 0, 0, ['1'], []], ['학교', 1, Infinity, ['1'], []]]) {
    assert.throws(() => decodeBoard([[...source, [link]]], anchor));
  }
});

test('Jeongseon route numbers paginate locally and are discarded on itinerary change', async () => {
  const s = ['정선버스터미널', 147591, 20821];
  const rows = json('korea/bus-links/' + bucket(s[1], s[2]));
  const origin = pin(s), context = { enN: s => s, signal: new AbortController().signal };
  const start = { base: {}, stops: [origin], links: decodeBoard(rows, origin) };
  const choice = await busGuide('busnext', '0', start, context);
  assert.match(choice.head, /읍사무소앞/);
  assert.match(choice.head, /정류장 순서가 추정/);
  const more = await busGuide('buslines', '1', choice.access, context);
  assert.match(more.head, /2 \/ 3/);
  const next = await busGuide('busadd', undefined, more.access, context);
  assert.equal(next.access.links, undefined);
  assert.equal(next.access.stops[1][0], '읍사무소앞');
  await assert.rejects(busGuide('busnext', '-1', start, context));
});

test('a confirmed gap needs an exact, unambiguous origin and consecutive stop indices', () => {
  const source = ['마을', -11, 2], destination = { name: '새터', x: -8123, z: 453, i: 9 };
  const start = { name: '마을', x: -11.1, z: 1.8, i: 8 };
  function recover({ a = start, b = destination, est = 0, shelter, other } = {}) {
    const gaps = callGaps();
    const route = { no: '12', est, stops: [a, b] };
    gaps.observe('gangwon', route, [source, shelter]);
    if (other) gaps.observe(other, route, [source, shelter]);
    const rows = [];
    gaps.append(rows, new Map());
    return rows;
  }
  for (const item of [
    { a: { ...start, x: -10 } }, { a: { ...start, name: '마 을' } },
    { b: { ...destination, i: 11 } }, { b: { ...destination, x: -8000 } },
    { b: { ...destination, name: '<b>' } }, { b: { ...destination, name: start.name } },
    { b: { ...destination, x: -10, z: 5 } }, { shelter: null },
    { shelter: ['새터', -8122, 453] }, { est: 1 }, { other: 'jeolla' }
  ]) assert.deepEqual(recover(item), []);
  const hit = recover({ other: 'gangwon', est: 6 });
  const next = decodeBoard(hit, pin(source));
  assert.deepEqual(next, [{
    row: [...pin(['새터', -8123, 453]), '', { bus: 'gangwon/-2_0', roadOnly: true }],
    lines: ['12'], confirmed: 1
  }]);
  const road = [...pin(source), '', { bus: 'gangwon/-1_0' }];
  assert.deepEqual(decodeBoard(hit, road), [], 'legacy road fallback remains available');
});

test('combined lists keep the original limits, presentation order and operator guard', () => {
  const source = ['남쪽', 20, 30], existing = ['학교', 50, 50, ['11'], []];
  const next = ['북쪽', 110, 54, ['13'], []];
  const list = (legacy, extra, operator = 0) => [[...source, legacy, [operator, extra]]];
  const normal = pin(source);
  const both = decodeBoard(list([existing], [next]), normal);
  assert.deepEqual(both.map(t => t.lines), [['11'], ['13']]);
  assert.deepEqual(both.slice(0, 1), decodeBoard([[...source, [existing]]], normal));
  const foreign = [...normal, '', { bus: 'jeolla/0_0' }];
  assert.deepEqual(decodeBoard(list([existing], [next]), foreign), both.slice(0, 1));
  for (const invalid of [
    list([], [next], 8), list([], [next], '0'), list([], []),
    list([], [['북쪽', 110, 54, [], ['13']]]),
    list([], [['북쪽', -20, 54, ['13'], []]]),
    list(Array(40).fill(existing), [next]),
    list([existing], [['북쪽', 110, 54, Array(512).fill('13'), []]])
  ]) assert.throws(() => decodeBoard(invalid, normal));
});

test('each recovered exit appears in the independent road graph at the same recorded pin', t => {
  const needed = new Map();
  const examples = [];
  const identity = (name, x, z) => JSON.stringify([name, x, z]);
  let directions = 0, choices = 0, fresh = 0;
  for (let i = 0; i < COUNT; i++) {
    const board = json('korea/bus-links/' + i);
    for (const source of board) {
      if (!source[4]) continue;
      const [name, x, z, older] = source;
      const rows = decodeBoard(board, pin(source));
      const extras = rows.slice(older.length);
      const prior = new Set(rows.slice(0, older.length).flatMap(link => link.lines));
      assert.ok(extras.length);
      if (!older.length) fresh++;
      for (const { row, lines, confirmed } of extras) {
        assert.ok(row[6].roadOnly);
        assert.equal(confirmed, lines.length);
        assert.ok(lines.every(n => !prior.has(n)));
        choices += lines.length;
        directions++;
      }
      needed.set(identity(name, x, z), extras);
    }
  }
  const expected = needed.size;
  for (const [name, x, z, links, source] of roads([])) {
    const id = identity(name, x, z);
    const extras = needed.get(id);
    if (!extras) continue;
    for (const { row, lines } of extras) {
      assert.equal(row[6].bus.split('/')[0], source.split('/')[0]);
      const target = links.find(([n, dx, dz]) => n === row[0] && dx === row[3] - x && dz === row[4] - z);
      assert.ok(target, name + ' to ' + row[0]);
      for (const line of lines) assert.ok(target[3].includes(line), name + ' on ' + line);
      if (examples.length < 3) examples.push([name, row[0], lines[0]]);
    }
    needed.delete(id);
  }
  assert.equal(needed.size, 0);
  assert.ok(expected > 1000 && directions > 1200 && choices > 3000 && fresh > 400);
  t.diagnostic(JSON.stringify({ expected, directions, choices, fresh, examples }));
});
