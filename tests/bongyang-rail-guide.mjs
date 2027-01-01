import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { BONGYANG, bongyangCalls, bongyangDepartures, bongyangGuide, bongyangWaypoints, isBongyang } from '../public/app-ext/regional/access/bongyang-guide.js';

const source = JSON.parse(readFileSync('data/transit/regional-trains.json'));
const game = JSON.parse(readFileSync('public/data/regional-trains.json'));
const gameByName = new Map(game.stations.map(([name, x, z]) => [name, [name, x, z]]));
const sourceBongyang = source.stations.findIndex(([name]) => name === BONGYANG.name);
const places = source.stations.filter(([, , , en]) => en !== BONGYANG.en)
  .map(([name]) => gameByName.get(name));
const ids = new Map(places.map((place, id) => [place[0], id]));
const page = {
  v: 1,
  from: [BONGYANG.name, '기차역', 'p', BONGYANG.x, BONGYANG.z],
  places,
  trips: source.trains.flatMap(([type, number, mask, , stops]) => {
    const at = stops.findIndex(([id]) => id === sourceBongyang);
    if (at < 0 || at === stops.length - 1) return [];
    const after = stops.slice(at + 1);
    return [[mask, type, number, stops[at][2], ...after.flatMap(([id, arrival]) => [ids.get(source.stations[id][0]), arrival])]];
  }),
};

test('봉양역의 기준 핀과 실제 시간표 보드가 일치한다', () => {
  assert.equal(isBongyang(page.from), true);
  assert.deepEqual(BONGYANG, { name: '봉양', en: 'Bongyang', x: 101694, z: 48441, latitude: 37.1299, longitude: 128.1305 });
  assert.equal(page.trips.length, 10);
});

test('요일 마스크를 적용하고 출발 시각과 경유지 순서를 보존한다', () => {
  const rows = bongyangDepartures(page, 1);
  assert.equal(rows.length, 10);
  assert.deepEqual(rows.map(row => row.number), [1652, 1662, 1601, 1751, 1182, 1673, 1674, 1760, 1757, 1651]);
  const long = rows.find(row => row.number === 1601);
  assert.equal(long.destination, '부전');
  assert.deepEqual(long.via.slice(0, 3).map(stop => stop.name), ['제천', '단양', '풍기']);
  assert.equal(long.via.some(stop => stop.name === '봉양'), false);
});

test('봉양역 경유지 요약은 중복 정차를 합치고 운행하지 않는 요일을 제외한다', () => {
  const monday = bongyangWaypoints(page, 1, 64);
  // Three Cheongnyangni trains call at each of these intermediate stations.
  // The three Jecheon-terminating trains have no onward via stop and do not count.
  assert.deepEqual(monday.filter(stop => stop.count === 3).map(stop => stop.name), [
    '덕소', '매곡', '삼산', '서원주', '석불', '양동', '양평', '용문', '원주', '일신', '지평',
  ]);
  assert.equal(monday[0].name, '덕소');
  assert.equal(monday[0].count, 3);
  assert.deepEqual(monday.filter(stop => stop.name === '제천').map(stop => stop.count), [2]);
  const terminators = bongyangDepartures(page, 1).filter(row => [1651, 1751, 1757].includes(row.number));
  assert.deepEqual(terminators.map(row => row.via), [[], [], []]);
  assert.deepEqual(bongyangWaypoints(page, 0, 64).filter(stop => stop.name === '덕소').map(stop => stop.count), [2]);
  assert.equal(bongyangDepartures(page, 0).length, 8);
  const guide = bongyangGuide(page, 1, 3);
  assert.equal(guide.station.name, '봉양');
  assert.equal(guide.waypoints.length, 3);
  assert.equal(Object.isFrozen(guide), true);
});

test('봉양역 안내에서 출발편을 다시 읽지 않고 경유지를 집계한다', () => {
  const trips = page.trips.slice();
  let reads = 0;
  Object.defineProperty(trips, 0, { get() { reads++; return page.trips[0]; } });
  const guide = bongyangGuide({ ...page, trips }, 1, 3);
  assert.equal(reads, 1);
  assert.deepEqual(guide.departures, bongyangDepartures(page, 1));
  assert.deepEqual(guide.waypoints, bongyangWaypoints(page, 1, 3));
});

test('봉양역 목적지 호출은 이름과 좌표가 모두 일치해야 한다', () => {
  const calls = bongyangCalls(page, 1, ['제천', ...gameByName.get('제천').slice(1)]);
  assert.deepEqual(calls.map(call => call[1]), [1652, 1662, 1601, 1751, 1182, 1673, 1674, 1760, 1757, 1651]);
  assert.deepEqual(bongyangCalls(page, 1, ['제천', 0, 0]), []);
  assert.throws(() => bongyangCalls(page, 1, ['제천', NaN, 0]), /목적지/);
});

test('잘못된 봉양역 보드와 입력 제한을 거부한다', () => {
  assert.throws(() => bongyangDepartures({ ...page, from: ['제천', 0, 0] }, 1), /봉양역/);
  assert.throws(() => bongyangDepartures(page, 7), /요일/);
  assert.throws(() => bongyangGuide(page, 7, 0), /요일/);
  assert.throws(() => bongyangGuide(page, 1, 0), /경유지 제한/);
  assert.throws(() => bongyangWaypoints(page, 1, 0), /경유지 제한/);
});
