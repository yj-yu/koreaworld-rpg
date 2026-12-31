import assert from 'node:assert/strict';
import test from 'node:test';
import { registeredPlatforms } from '../scripts/bus/cities/gyeongbuk-platforms.mjs';

const point = (id, name, lat) => ({ id, name, lat, lon: 128.1, city: '경상북도 상주시' });
const terminal = point('A', '상주터미널', 36.35);
const village = point('B', '신흥2리', 36.26);
const other = point('C', '신흥2리', 36.54);
const via = point('D', '중간 정류장', 36.3);
const record = { city: '상주시', id: '358000123', no: '721', fromId: 'A', toId: 'B',
  from: terminal.name, to: village.name };
const group = { tag: 'off', via: [terminal.name, village.name], no: '721', days: [null], record };
const byId = new Map([terminal, village, other].map(s => [s.id, s]));
const original = [terminal, other];
const resolve = (row, fill = assert.fail) => registeredPlatforms('상주시', row, original, byId, fill);

test('a homonymous village needs a road path between the registered stops', () => {
  assert.deepEqual(resolve(group, (a, b) => [a, via, b]), [terminal, via, village]);
  for (const bad of [null, original, [terminal, other, village], [terminal, terminal, village],
    [terminal, { ...via, lat: NaN }, village],
    [terminal, via, terminal, village], [terminal, via, via, village]]) {
    assert.equal(resolve(group, () => bad), original);
  }
  assert.deepEqual(original, [terminal, other]);
});

test('pooled, renamed and incomplete services do not gain inferred identities', () => {
  for (const change of [{ tag: 'hand' }, { via: [...group.via, '마을'] }, { days: [null, null] },
    { record: undefined }, { no: '930' }]) assert.equal(resolve({ ...group, ...change }), original);
  for (const change of [{ id: '' }, { toId: 'absent' }, { toId: 'A' }, { city: '다른 시' },
    { from: '다른 기점' }, { toId: 'D' }]) {
    assert.equal(resolve({ ...group, record: { ...record, ...change } }), original);
  }
});

test('nearby bays keep intermediate calls and an unchanged cross-border destination is allowed', () => {
  const near = point('near', village.name, village.lat + 0.0002);
  const current = [terminal, via, near];
  assert.deepEqual(registeredPlatforms('상주시', group, current, byId, assert.fail), [terminal, via, village]);
  const outside = { ...terminal, city: '인접 시' };
  const next = new Map(byId).set(outside.id, outside);
  assert.deepEqual(registeredPlatforms('상주시', group, current, next, assert.fail), [outside, via, village]);
  next.set(village.id, { ...village, city: '인접 시' });
  assert.equal(registeredPlatforms('상주시', group, current, next, assert.fail), current);
});
