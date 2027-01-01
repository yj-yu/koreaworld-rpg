import assert from 'node:assert/strict';
import test from 'node:test';
import { dangjinPlatforms } from '../scripts/bus/cities/dangjin-platforms.mjs';

const point = (id, name, lat) => ({ id, name, lat, lon: 126.64, city: '충청남도 당진시' });
const start = point('A', '당진버스터미널', 36.9);
const end = point('B', '합덕버스터미널', 36.8);
const middle = point('M', '중간', 36.85);
const line = {
  id: '29020413', no: '523', from: start.name, to: end.name,
  est: ['runs', 'hours', 'stops'], wd: ['07:00', '19:00', 3],
  stops: [{ ...start, id: 'X', lat: 36.9002 }, middle, { ...end, id: 'Y', lat: 36.8004 }]
};
const official = {
  city: '당진시', no: line.no, id: '300000491', from: line.from, to: line.to,
  fromId: start.id, toId: end.id, daily: ['07:05', '07:05', 1]
};
const supply = [start, middle, end];
const run = (r = line, source = official, stops = supply) =>
  dangjinPlatforms([r], [source], stops)[0];

test('only the registered ends change, and refresh is idempotent', () => {
  const result = run();
  assert.deepEqual(result, { ...line, stops: [start, middle, end] });
  assert.equal(run(result), result);
  assert.equal(result.stops[1], middle);
  assert.equal(line.stops[0].id, 'X');
  assert.equal(line.stops.at(-1).id, 'Y');
});

test('missing, duplicate, conflicting and off-county evidence preserves both ends', () => {
  assert.equal(dangjinPlatforms([line, line], [official], supply)[0], line);
  assert.equal(dangjinPlatforms([line], [official, official], supply)[0], line);
  for (const change of [{ city: '타도시' }, { from: '터미널' }, { no: '523-1' },
    { id: '' }, { daily: null }, { fromId: 'Z' }, { toId: start.id }]) {
    assert.equal(run(line, { ...official, ...change }), line);
  }
  for (const change of [{ city: '예산군' }, { lat: 36.82 }, { lat: NaN }, { name: '다른 곳' }]) {
    assert.equal(run(line, official, [start, middle, { ...end, ...change }]), line);
  }
});

test('preserve published schedules, loops and repeated platforms', () => {
  for (const change of [{ id: 'ring-523' }, { turn: 1 }, { est: ['stops'] },
    { dailyId: '300000491' }, { sat: [] }, { stops: [line.stops[0], end, line.stops[2]] }]) {
    const route = { ...line, ...change };
    assert.equal(run(route), route);
  }
});
