import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { findStops } from '../public/phone/transit/directory.js';
import { preparePack } from '../public/phone/transit/catalog.js';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';

const project = (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950];
function load(id) {
  const data = JSON.parse(readFileSync(new URL('../public/data/regional-transit/' + id + '.json', import.meta.url)));
  return preparePack(data, id, project);
}
const match = (name, q) => name.toLowerCase().replace(/\s+/g, '').includes(q);
const search = (pack, q, filter, use = 'board', origin = pack.stops[0]) =>
  findStops(pack, origin, q, s => s, match, filter, use, 480).map(([s]) => s);

test('Uljin station and coach searches return the mapped stops and preserve the two kerbs', () => {
  const pack = load('osm-ec9ab8eca784');
  const planner = createPlanner(pack);
  for (const [query, mode] of [['울진역', 'rail'], ['울 진 터미널', 'coach']]) {
    const bays = search(pack, query, mode);
    assert.deepEqual(bays.map(s => s.id).sort(), ['n13253758574', 'n13253758575']);
    for (const bay of bays) assert.ok(planner.board(bay.index, 480).some(row => !row.ended));
    assert.deepEqual(search(pack, query, ''), bays);
  }
  assert.deepEqual(search(pack, '후포역', 'rail', 'exit').map(s => s.id), ['n11694506130']);
  assert.deepEqual(search(pack, '후포역', 'coach'), []);
});

test('Gyeongju keeps the terminal exit separate and does not substitute West Gyeongju', () => {
  const pack = load('osm-eab2bdeca3bc');
  const exitOnly = 'n12290911899';
  const board = search(pack, '경주터미널', 'coach');
  assert.ok(board.length >= 2);
  assert.ok(board.every(s => s.id !== exitOnly));
  assert.ok(search(pack, '경주터미널', 'coach', 'exit').some(s => s.id === exitOnly));
  const west = search(pack, '서경주역', 'rail');
  assert.ok(west.length);
  const main = search(pack, '경주역', 'rail', 'board', west[0]);
  assert.ok(main.some(s => s.name.includes('KTX')));
  assert.ok(!main.some(s => west.includes(s)));
});

const point = (x, name, index) => ({ x, z: 0, name, index, id: 'p' + index });
const hub = (type, name, x, reach) => [type, name, 37.5665, 126.978 + x / 88237.38064104556, -1, reach];

test('only linked facilities supply aliases, respecting type, reach and directional names', () => {
  for (const dir of '동서남북') {
    const pack = {
      stops: [point(0, dir + '신성역입구', 0), point(200, '마을', 1), point(400, '학교', 2)],
      routes: [{ stops: [0, 1, 2, 0] }],
      hubs: [hub('station', dir + '신성', 0), hub('coach', dir + '신성시외버스터미널', 200),
        hub('coach', '신성종합버스터미널', 440, 30), hub('port', '신성여객터미널', 400)]
    };
    assert.deepEqual(search(pack, '신성역', 'rail'), []);
    assert.deepEqual(search(pack, '신성터미널', ''), []);
    assert.deepEqual(search(pack, dir + '신성역', 'rail'), [pack.stops[0]]);
    assert.deepEqual(search(pack, dir + '신성터미널', 'coach'), [pack.stops[1]]);
    assert.deepEqual(search(pack, '신성여객터미널', 'port'), [pack.stops[2]]);
    assert.ok(search(pack, '신성', '').includes(pack.stops[0]), 'partial place search remains broad');
  }
});

test('exact code and name precede aliases, which outrank closer partial signs', () => {
  const stops = Array.from({ length: 18 }, (_, i) => point(i * 100, '온정역입구', i));
  stops[15].name = '다리';
  stops[16].name = '온정역';
  stops[17].id = '온정역';
  const pack = { stops, routes: [{ stops: [...stops.keys(), 0] }], hubs: [hub('station', '온정', 1500)] };
  const found = search(pack, '온정역', '');
  assert.equal(found.length, 14);
  assert.deepEqual(found.slice(0, 3), [stops[17], stops[16], stops[15]]);
});

test('rail filters keep numbered station exits on regional boarding and arrival signs', () => {
  for (const [id, name, code] of [
    ['kr-chungcheong-gongju', '현충원역1번출구', 'gongju-GOB186011037'],
    ['kr-gyeongbuk-daegu', '서부정류장역1(1번출구)', 'daegu-DGB7041026800'],
    ['kr-jeolla-gwangju', '학동증심사입구역3번출구', 'gwangju-KJB1428']
  ]) {
    const pack = load(id);
    for (const role of ['board', 'exit']) {
      assert.ok(search(pack, name, 'rail', role).some(s => s.id === code), name + ' ' + role);
    }
  }
});

test('exit numbers preserve other facilities, directions and non-station village signs', () => {
  const stops = ['상동역1번출구.부천터미널소풍', '입석역3리앞', '자유무역지역2공구',
    '경서3구역입구', '탄방역1번출구', '모란역6.7번출구'].map((name, i) => point(i, name, i));
  const pack = { stops, routes: [{ stops: [...stops.keys()] }] };
  assert.deepEqual(search(pack, '', 'rail'), [stops[0], stops[4]]);
  assert.deepEqual(search(pack, '', 'rail', 'exit'), [stops[4], stops[5]]);
  assert.deepEqual(search(pack, '', 'coach'), [stops[0]]);
});
