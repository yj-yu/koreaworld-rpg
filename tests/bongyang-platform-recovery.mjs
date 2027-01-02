import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeLatePlan, encodeLatePlan, rankLateTransfers, transferWindow } from '../public/app-ext/regional/access/rail-last.js';

test('승강장 이동 시간이 nominal buffer보다 우선한다', () => {
  const safe = transferWindow({
    arrive: 1430, change: 1445, walkMinutes: 12,
    fromPlatform: '1번 승강장', toPlatform: '3번 승강장',
  }, 10);
  assert.equal(safe.required, 14);
  assert.equal(safe.safe, true);
  assert.match(safe.label, /승강장 이동 12분/);

  const late = transferWindow({ arrive: 1430, change: 1443, walkMinutes: 12 }, 10);
  assert.equal(late.safe, false);
  assert.equal(late.required, 14);
});

test('환승 선택지를 플랫폼 이동과 자정 시각으로 정렬한다', () => {
  const rows = rankLateTransfers([
    { via: 0, arrive: 1438, change: 1450, walkMinutes: 8 },
    { via: 1, arrive: 1438, change: 1449, walkMinutes: 2 },
    { via: 2, arrive: 1438, change: 1447, walkMinutes: 10 },
  ], 1439, 10);
  assert.deepEqual(rows.map(row => [row.via, row.safe]), [[1, true], [0, true], [2, false]]);
  assert.equal(rows[0].wait, 11);
});

test('v2 저장은 승강장 안내를 보존하고 v1 저장도 읽는다', () => {
  const plan = {
    status: 'recovered', missedAt: 1430, buffer: 10,
    next: [{ serviceDay: 2, dayOffset: 1, type: 0, number: 1002,
      departure: 1460, arrival: 1510, to: 3, walkMinutes: 9,
      fromPlatform: '2번', toPlatform: '4번' }],
  };
  const restored = decodeLatePlan(encodeLatePlan(plan));
  assert.equal(restored.v, 2);
  assert.equal(restored.next[0].walkMinutes, 9);
  assert.equal(restored.next[0].toPlatform, '4번');
  const legacy = decodeLatePlan(JSON.stringify({
    v: 1, status: 'unserved', missedAt: 1430, buffer: 10, next: [],
  }));
  assert.equal(legacy.status, 'unserved');
});
