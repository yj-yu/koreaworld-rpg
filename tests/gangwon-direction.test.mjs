import assert from 'node:assert/strict';
import test from 'node:test';
import { platformRoutes } from '../scripts/bus/cities/gangwon-platforms.mjs';

const point = (id, name, lat) => ({ id, name, lat, lon: 128.98558, city: '강원특별자치도 태백시' });
const first = point('out', '태백터미널', 37.177024);
const last = point('in', '태백터미널', 37.176932);
const coach = point('coach', '태백시외버스터미널', 37.176667);
const far = point('far', '양지연립', 37.1);
const service = {
  id: '254000003', no: '1', city: '태백시', fromId: first.id, toId: last.id,
  from: first.name, to: last.name
};
const line = {
  id: service.id, no: '1', from: coach.name, to: far.name, est: ['stops'],
  turn: 3, stops: [coach, first, last, far, first, last, coach], wd: ['06:30', '22:10', 46]
};
const fix = (row = line, records = [service], stops = [first, last]) =>
  platformRoutes('taebaek', [row], records, stops)[0];

test('a return journey keeps its turn and intermediate visits while dropping duplicate ends', () => {
  const result = fix();
  assert.deepEqual(result.stops, [first, last, far, first, last]);
  assert.equal(result.turn, 2);
  assert.equal(result.to, far.name);
  assert.equal(result.from, first.name);
  assert.equal(result.wd, line.wd);
  assert.equal(result.est, line.est);
  assert.equal(fix(result), result);
  assert.equal(line.stops.length, 7);
});

test('ambiguous registry entries and mismatched terminals cannot redirect a bus', () => {
  for (const rows of [[], [service, service], [{ ...service, no: '1-1' }],
    [{ ...service, city: '다른 시' }], [{ ...service, toId: first.id }]]) {
    assert.equal(fix(line, rows), line);
  }
  for (const stops of [[first], [first, last, last], [first, { ...last, lat: 37.3 }],
    [first, { ...last, name: '다른 승강장' }], [first, { ...last, city: '다른 시' }]]) {
    assert.equal(fix(line, [service], stops), line);
  }
  for (const row of [{ ...line, est: [] }, { ...line, turn: 1 },
    { ...line, stops: [coach, first, far] }]) assert.equal(fix(row), row);
  assert.throws(() => platformRoutes('taebaek', [line, line], [service], [first, last]), /Duplicate/);
  assert.equal(platformRoutes('other', [line], [service], [first, last])[0], line);
});
