import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeLatePlan, encodeLatePlan, lateDepartures, rankLateTransfers, recoverMissed } from '../public/app-ext/regional/access/rail-last.js';

const page = {
  v: 1,
  from: ['봉양', 101694, 48441],
  places: [['제천', 10, 10], ['단양', 20, 20]],
  trips: [
    [2, 0, 1001, 1380, 0, 1435],
    [2, 0, 1002, 1430, 0, 1485],
    [1, 1, 2001, 80, 1, 140],
    [64, 1, 2002, 120, 1, 180],
  ],
};

test('평일·주말 마스크와 자정 경계를 유지한다', () => {
  const weekday = lateDepartures(page, 1, 0);
  assert.deepEqual(weekday.map(row => [row.number, row.departure, row.arrival]), [
    [1001, 1380, 1435], [1002, 1430, 1485],
  ]);
  assert.equal(weekday[1].arrival, 1485);
  const weekend = lateDepartures(page, 6, 1);
  assert.deepEqual(weekend.map(row => row.number), [2002, 2001]);
  assert.deepEqual(weekend.map(row => row.dayOffset), [0, 1]);
});

test('놓친 막차 뒤에는 환승 여유를 확보한 다음 운행만 복원한다', () => {
  const recovery = recoverMissed(page, 1, 0, 1380, 10);
  assert.equal(recovery.status, 'recovered');
  assert.deepEqual(recovery.next.map(row => row.number), [1002]);
  assert.equal(recovery.last.number, 1002);
  const none = recoverMissed(page, 1, 0, 1430, 20);
  assert.equal(none.status, 'unserved');
  assert.deepEqual(none.next, []);
});

test('환승 여유시간을 안전성 순위에 반영한다', () => {
  const rows = rankLateTransfers([
    { via: 0, arrive: 1390, change: 1398 },
    { via: 1, arrive: 1390, change: 1400 },
  ], -1, 10);
  assert.equal(rows[0].via, 1);
  assert.equal(rows[0].safe, true);
  assert.equal(rows[1].late, true);
});

test('복원 일정은 작은 JSON으로 저장하고 다시 읽는다', () => {
  const plan = recoverMissed(page, 1, 0, 1380, 10);
  const restored = decodeLatePlan(encodeLatePlan(plan));
  assert.equal(restored.status, 'recovered');
  assert.equal(restored.next[0].number, 1002);
  assert.throws(() => decodeLatePlan('{"v":1}'), /저장/);
});
