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

test('Dongdaegu transfer centre keeps both platforms beyond the nearest station kerbs', () => {
  const pack = load('kr-gyeongbuk-daegu');
  for (const use of ['board', 'exit']) {
    const bays = search(pack, '동대구역복합환승센터', 'rail', use);
    assert.deepEqual(bays.map(s => s.id).sort(), ['daegu-DGB7011004000', 'daegu-DGB7011004100']);
    assert.deepEqual(search(pack, '동대구역복합환승센터', '', use), bays);
  }
});

test('a transfer centre sign must match the station and stay inside its own radius', () => {
  const stops = ['가', '나', '다', '라', '동대구역복합환승센터앞', '동대구역복합환승센터건너',
    '서대구역복합환승센터', '동대구역복합환승센터아파트'].map((name, i) => point(i * 50, name, i));
  for (const name of ['동대구', '동대구역']) {
    const pack = { stops, routes: [{ stops: [...stops.keys(), 0] }],
      hubs: [hub('station', name, 0, 225), hub('coach', '서대구', 0)] };
    assert.deepEqual(search(pack, '복합환승센터', 'rail'), [stops[4]]);
  }
});

test('regional station gates, stands and numbered sides retain separate platform IDs', () => {
  for (const [area, name, code] of [
    ['kr-chungcheong-cheongju', '오송역북문', 'cheongju-CJB270000571'],
    ['kr-gyeongbuk-daegu', '서부정류장역북편2', 'daegu-DGB7041057700'],
    ['kr-gyeongbuk-gyeongsan', '하양역1', 'gyeongsan-GYB360016800'],
    ['kr-jeolla-gimje', '김제역3승강장', 'gimje-TSB311001462'],
    ['kr-jeolla-gwangju', '평동역주차장', 'gwangju-NJB1363'],
    ['kr-jeolla-suncheon', '순천역서측', 'suncheon-SCB326010299']
  ]) {
    const pack = load(area);
    for (const role of ['board', 'exit']) {
      const origin = pack.stops.find(s => s.id === code);
      assert.ok(search(pack, name, 'rail', role, origin).includes(origin), name + ' ' + role);
    }
  }
});

test('bare bay labels require the right station within reach and do not match housing or villages', () => {
  const stops = ['가', '나', '다', '라', '하양역1', '하양역A', '하양역2.3', '하양역B',
    '서하양역1', '하양역북문아파트', '하양역3리', '자유무역지역북문', '하양역방향'].map((n, i) => point(i * 50, n, i));
  const pack = { stops, routes: [{ stops: [...stops.keys(), 0] }], hubs: [hub('station', '하양역', 0, 300)] };
  assert.deepEqual(search(pack, '역', 'rail'), [stops[0], stops[1], ...stops.slice(4, 7)]);
  assert.deepEqual(search({ ...pack, hubs: [] }, '역', 'rail'), []);
});

test('station links follow the usable platform when an overnight arrival expires', () => {
  const stops = [point(-2, '시장', 0), point(100, '학교', 1), point(800, '마을', 2)];
  const pack = {
    stops, hubs: [hub('station', '한빛', 0, 120)],
    routes: [
      { stops: [0, 2], departures: [], previousDepartures: [1450], offsets: [0, 5] },
      { stops: [1, 2], departures: [600], offsets: [0, 5] }
    ]
  };
  const at = minute => findStops(pack, stops[0], '한빛역', String, match, 'rail', 'board', minute).map(([s]) => s.id);
  assert.deepEqual(at(10), ['p0']);
  assert.deepEqual(at(11), ['p1']);
  assert.deepEqual(at(10), ['p0']);
});
