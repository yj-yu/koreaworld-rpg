import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';
import { preparePack } from '../public/phone/transit/catalog.js';
import { findStops } from '../public/phone/transit/directory.js';
import { joinAreas } from '../public/phone/transit/network.js';

const project = (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950];
const match = (name, query) => name.toLowerCase().replace(/\s+/g, '').includes(query);
const search = (pack, q, role = 'board', minute = 480, filter = '', from = pack.stops[0]) =>
  findStops(pack, from, q, name => name, match, filter, role, minute).map(([s]) => s.index);
const line = (name, stops, departures = [480]) => ({ name, stops, departures });

function area(id, routes) {
  const stops = Array.from({ length: 20 }, (_, i) => ({
    id: id + '-710-' + i, name: i === 18 ? '기차역' : 'Village ' + i,
    lat: 36, lon: 127 + i * 0.001
  }));
  return preparePack({ id, stops, routes }, id, project);
}

test('exact numbers outrank unrelated platform digits and pool same-number branches', () => {
  const pack = area('west', [
    line('710', [16, 17, 18]), line('710번', [19, 17]), line('710-1', [3, 4]),
    line('710', [12, 13], []), line('A10', [5, 6]), line('710A', [1, 2]),
    line('7', Array.from({ length: 20 }, (_, i) => i))
  ]);
  assert.deepEqual(search(pack, '710'), [16, 17, 19]);
  assert.deepEqual(search(pack, '710 번', 'exit'), [17, 18]);
  assert.deepEqual(search(pack, '710', 'exit', 480, 'rail'), [18]);
  assert.deepEqual(search(pack, '710 - 1'), [3]);
  assert.deepEqual(search(pack, 'a10'), [5]);
  assert.deepEqual(search(pack, '710a'), [1]);
  assert.equal(search(pack, '7').length, 14);
  assert.deepEqual(search(pack, '710'), [16, 17, 19], 'no line state survives another search');
  assert.equal(search(pack, 'west-710-3')[0], 3);
  assert.equal(search(pack, 'Village 11')[0], 11);
});

test('exact platform names and IDs win even when a bus shares the same number', () => {
  const pack = area('west', [line('710', [0, 1]), line('5', [17, 18, 19])]);
  pack.stops[17].name = '710';
  pack.stops[18].id = '710';
  assert.deepEqual(search(pack, '710'), [18, 17, 0]);
});

test('an unrelated daytime service cannot make the night line available', () => {
  const pack = area('east', [
    { ...line('33-4', [0, 1, 2], []), offsets: [0, 15, 30],
      previousDepartures: [1430], nextDepartures: [120] },
    line('10', [2, 1, 0, 2])
  ]);
  assert.deepEqual(search(pack, '33-4', 'board', 5), [1]);
  assert.deepEqual(search(pack, '33-4', 'exit', 5), [2]);
  assert.deepEqual(search(pack, '33-4', 'board', 6), []);
  assert.deepEqual(search(pack, '33-4', 'exit', 1259), []);
  assert.deepEqual(search(pack, '33-4', 'board', 1260), [0, 1]);
  assert.deepEqual(search(pack, '33-4', 'exit', 1260), [1, 2]);
});

test('loops in the second municipality use native positions and joined return indices', () => {
  const west = area('west', [line('710', [0, 1])]);
  const east = area('east', [line('710', [2, 3, 2, 4])]);
  const joined = joinAreas(west, east);
  const view = joined.views[1];
  assert.deepEqual(search(view, '710'), [22, 23]);
  assert.deepEqual(search(view, '710', 'exit'), [22, 23, 24]);
  assert.equal(createPlanner(joined).plan(22, 24, 480).status, 'ok');
});

test('Gyeonggi Gwangju branches are discoverable by number at their actual origin', () => {
  const id = 'osm-eab2bdeab8b020eab491eca3bc';
  const raw = JSON.parse(readFileSync(new URL('../public/data/regional-transit/' + id + '.json', import.meta.url)));
  const pack = preparePack(raw, id, project);
  const planner = createPlanner(pack);
  for (const [number, code] of [['33-4', 'n7030386269'], ['38-52', 'n9027550965']]) {
    const origin = pack.stops.find(s => s.id === code);
    const [first] = search(pack, number, 'board', 480, '', origin);
    assert.equal(first, origin.index);
    assert.ok(planner.board(first, 480).some(row => !row.ended && pack.routes[row.route].name === number));
  }
});

test('regional route signs find their own boarding and exit platforms', () => {
  for (const [area, label, query] of [
    ['jeolla-wanju', '용진52-2', '용진 52-2번'],
    ['jeolla-jangheung', '9-9-2', '9-9-2'],
    ['gyeongnam-miryang', '4퇴로2', '4퇴로2'],
    ['jeolla-imsil', '오수-관기', '오수 - 관기'],
    ['jeolla-yeosu', '율촌 방면', '율촌방면'],
    ['gangwon-yeongwol', '영월~공기', '영월~공기'],
    ['gyeongbuk-yecheon', '용두', '용두번']
  ]) {
    const id = 'kr-' + area;
    const raw = JSON.parse(readFileSync(new URL('../public/data/regional-transit/' + id + '.json', import.meta.url)));
    const pack = preparePack(raw, id, project);
    const routes = pack.routes.filter(r => r.name === label);
    for (const role of ['board', 'exit']) {
      const calls = new Set(routes.flatMap(r => role === 'board' ? r.stops.slice(0, -1) : r.stops.slice(1)));
      const from = pack.stops[[...calls][0]];
      const hits = search(pack, query, role, 480, '', from);
      assert.ok(hits.includes(from.index), query);
      assert.ok(hits.every(i => calls.has(i)), query);
    }
  }
});

test('a bare village remains a place search and similar branches stay separate', () => {
  const pack = area('local', [
    line('용두', [0, 1]), line('용진52', [2, 3]), line('용진52-2', [4, 5]),
    line('9-9-2', [6, 7]), line('9-9', [8, 9]), line('9-9-2', [10, 11], []),
    line('1', [10, 12])
  ]);
  pack.stops[10].name = '용두마을';
  assert.deepEqual(search(pack, '용두'), [10]);
  assert.deepEqual(search(pack, '용두번'), [0]);
  assert.deepEqual(search(pack, '용진52'), [2]);
  assert.deepEqual(search(pack, '9-9-2'), [6]);
  assert.deepEqual(search(pack, '9-9'), [8]);
});
