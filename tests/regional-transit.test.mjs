import test from 'node:test';
import assert from 'node:assert/strict';
import { busPlaces, transit } from '../scripts/regional-services/transit.mjs';

const row = (x, z, name) => [x, z, 0, 1000, name, '123', '45;46'];
const tile = (...rows) => ({ gx: 0, gz: 0, rows });

test('bus pairs across a tile boundary keep a single actual shelter', () => {
  const west = { gx: -1, gz: 0, rows: [row(-185, 453, ' 남쪽 마을 ')] };
  const east = tile(row(200, 443, '남쪽마을'), row(200, 443, '북쪽마을'));
  assert.deepEqual([...busPlaces([west, east])], [
    { name: '남쪽 마을', x: -18.5, z: 45.3, kind: 'bus', source: 'busStops' },
    { name: '북쪽마을', x: 20, z: 44.3, kind: 'bus', source: 'busStops' },
  ]);
});

test('same village names at distinct locations remain discoverable', () => {
  const rows = [0, 600, 1200, 98000].map(x => row(x, 0, '신촌'));
  assert.deepEqual([...busPlaces([tile(...rows)])].map(p => p.x), [0, 120, 9800]);
});

test('skip route lists, missing names, closed stops and non-stopping waypoints', () => {
  const labels = ['', null, '90', '22. 24. 27', '버스 정류장', '송정(폐쇄)',
    'IC(미정차)', '미사용정류장', '임시정류장', 'Bus stop', '<b>시장</b>', '장미상회', '오일장'];
  const stops = [...busPlaces([tile(...labels.map(n => row(10, 10, n)))])];
  assert.deepEqual(stops.map(p => p.name), ['장미상회', '오일장']);
});

test('permit a short road snap across tile edge but catch bad units and coordinates', () => {
  assert.equal([...busPlaces([tile(row(-99, 100, 'A'))])].length, 1);
  for (const x of [NaN, Infinity, null, '3', 1600000]) {
    assert.throws(() => [...busPlaces([tile(row(x, 100, 'A'))])], /bs_0_0/);
  }
});

test('checked-in bus manifest covers inland villages and Jeju', async () => {
  let count = 0, island = 0, village = false;
  for await (const p of transit()) {
    count++;
    if (p.z > 440000 && p.x > -100000 && p.x < 0) island++;
    if (p.name === '부교마을' && Math.abs(p.x - 105) < 60 && Math.abs(p.z - 193591) < 60) village = true;
  }
  assert.ok(count > 50000);
  assert.ok(island > 2000);
  assert.ok(village);
});
