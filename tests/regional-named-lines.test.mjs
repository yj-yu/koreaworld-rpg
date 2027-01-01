import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { preparePack } from '../public/phone/transit/catalog.js';
import { findStops } from '../public/phone/transit/directory.js';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';

const project = (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950];
const names = s => s;
const match = (s, q) => s.toLowerCase().replace(/\s+/g, '').includes(q);
const search = (pack, text, role = 'board', minute = 480, filter = '', from = pack.stops[0]) =>
  findStops(pack, from, text, names, match, filter, role, minute).map(([s]) => s.index);
const route = (name, stops, departures = [480]) => ({ name, stops, departures });
const area = (...routes) => ({
  stops: Array.from({ length: 10 }, (_, i) => ({
    name: i === 4 ? '정읍역' : '승강장 ' + i, id: 'n' + i, index: i, x: i * 90, z: 0
  })),
  routes
});

test('whole labels pool branches without changing punctuation or direction', () => {
  const pack = area(route('인제-01', [0, 2, 4]), route('인제-01', [1, 3, 1]),
    route('인제-010', [5, 6]), route('인제01', [7, 8]), route('인제-01', [9, 8], []));
  assert.deepEqual(search(pack, '인제 - 01'), [0, 1, 2, 3]);
  assert.deepEqual(search(pack, '인제-01번', 'exit'), [1, 2, 3, 4]);
  assert.deepEqual(search(pack, '인제-01', 'exit', 480, 'rail'), [4]);
  assert.deepEqual(search(pack, '인제01'), [7]);
  assert.deepEqual(search(pack, '인제-0'), []);
  assert.deepEqual(search(pack, '01'), []);
});

test('exact platform codes, native and displayed names retain priority and role', () => {
  const pack = area(route('인제-01', [0, 1]), route('다른 노선', [2, 3, 4, 5]));
  pack.stops[2].name = '인제-01';
  pack.stops[3].id = '인제-01';
  pack.stops[5].name = '인제-01';
  const translated = s => s === '정읍역' ? '인제-01' : s;
  const hits = findStops(pack, pack.stops[0], '인제-01', translated, match, '', 'board');
  assert.deepEqual(hits.map(([s]) => s.index), [3, 2, 4, 0]);
  assert.deepEqual(search(pack, '인제-01', 'exit'), [3, 5, 1]);
});

test('a real village sign wins; an explicit suffix or an empty place search can open the line', () => {
  const pack = area(route('용두', [0, 1, 4]), route('다른 노선', [6, 7]));
  pack.stops[6].name = '용두마을';
  const hits = q => findStops(pack, pack.stops[0], q, names, match, '', 'board', 480, true)
    .map(([s,, key]) => [s.index, key]);
  assert.deepEqual(hits('용두'), [[6, undefined]]);
  assert.deepEqual(hits('용두번'), [[0, '용두'], [1, '용두']]);
  assert.deepEqual(search(pack, '용두', 'exit', 480, 'rail'), [4]);
  assert.deepEqual(search(pack, '용두', 'board', 480, 'rail'), []);
  const id = 'kr-jeolla-sinan';
  const json = readFileSync(new URL('../public/data/regional-transit/' + id + '.json', import.meta.url));
  const island = preparePack(JSON.parse(json), id, project);
  const signs = findStops(island, island.stops[0], '안좌두리', names, match, '', 'board', 480, true);
  assert.ok(signs.length);
  assert.ok(signs.every(([, , key]) => key === '안좌두리'));
  assert.deepEqual(search(island, '안좌두리'), search(island, '안좌두리번'));
});

test('previous-day last call never borrows a daytime branch', () => {
  const pack = area({
    ...route('해제 방면', [0, 1, 2], []), offsets: [0, 15, 30],
    previousDepartures: [1430], nextDepartures: [120]
  }, route('해제 방면 연장', [0, 1, 2]));
  assert.deepEqual(search(pack, '해제방면', 'board', 5), [1]);
  assert.deepEqual(search(pack, '해제 방면', 'exit', 5), [2]);
  assert.deepEqual(search(pack, '해제 방면', 'board', 6), []);
  assert.deepEqual(search(pack, '해제 방면', 'board', 1260), [0, 1]);
});

test('line-only queries skip other timetables, walking links and partial signs', () => {
  const pack = area(route('2-S', [0, 1]), route('2S', [2, 3]), route('9-9-2', [4, 5]),
    route('206-5(A)', [6, 7]), { name: 'unrelated', get stops() { assert.fail('other timetable'); } });
  Object.defineProperty(pack, 'hubs', { get() { assert.fail('walking links'); } });
  const noPartial = () => assert.fail('partial match');
  for (const [text, expected] of [['2-s', 0], ['2S', 2], ['9-9-2', 4], ['206-5(a)', 6]]) {
    const hits = findStops(pack, pack.stops[0], text, names, noPartial, '', 'board');
    assert.deepEqual(hits.map(([s]) => s.index), [expected]);
  }
});

test('actual rural endpoints can be selected for boarding and exiting the advertised line', () => {
  for (const [area, label] of [
    ['gangwon-yeongwol', '영월~공기'], ['gangwon-inje', '인제-01'], ['gangwon-hoengseong', '강림1'],
    ['jeolla-sunchang', '쌍치-북흥-정읍'], ['jeolla-sinan', '안좌두리'], ['jeolla-muan', '해제 방면'],
    ['jeolla-jangseong', '마령100'], ['gangwon-chuncheon', '2-S']
  ]) {
    const id = 'kr-' + area;
    const json = readFileSync(new URL('../public/data/regional-transit/' + id + '.json', import.meta.url));
    const pack = preparePack(JSON.parse(json), id, project);
    const line = pack.routes.find(r => r.name === label);
    assert.ok(line, id + ' ' + label);
    const start = line.stops[0], end = line.stops.at(-1);
    assert.ok(search(pack, label, 'board', 480, '', pack.stops[start]).includes(start), id + ' boarding');
    assert.ok(search(pack, label, 'exit', 480, '', pack.stops[end]).includes(end), id + ' exit');
    assert.ok(createPlanner(pack).board(start, 480).some(row =>
      !row.ended && pack.routes[row.route].name === label), id + ' outbound departure');
  }
});
