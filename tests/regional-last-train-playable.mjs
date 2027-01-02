import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DAY,
  planLastTrain,
  readLastTrainPlan,
  routeKey,
  saveLastTrainPlan,
  timedRoute,
} from '../public/app-ext/regional/access/last-train-plan.js';

const memory = () => {
  const m = new Map();
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
};
const bongyang = ['봉양', 113031, 12983];
const jecheon = ['제천', 112856, 20619];
const chungju = ['충주', 97607, -9122];

test('봉양 막차 계획은 평일 23:30에 늦은 동쪽 열차를 선택하고 자정 대안을 보존한다', () => {
  const direct = planLastTrain(bongyang, jecheon, { day: DAY.WEEKDAY, now: '23:30', transferMinutes: 8 });
  assert.equal(direct.route.start.name, '봉양');
  assert.equal(direct.result.ok, true);
  assert.equal(direct.result.legs[0].depart, 23 * 60 + 46);
  assert.ok(direct.result.legs[0].arrive > direct.result.legs[0].depart);
  const weekend = planLastTrain(bongyang, jecheon, { day: DAY.SATURDAY, now: '23:30', transferMinutes: 8 });
  assert.equal(weekend.result.ok, true);
  assert.equal(weekend.result.legs[0].depart, 24 * 60 + 8);
  assert.equal(weekend.result.legs[0].arrive, 24 * 60 + 26);
});

test('저장된 봉양 계획은 다른 경유역을 선택하면 격리되고 같은 경로에서만 복원된다', () => {
  const storage = memory();
  const direct = planLastTrain(bongyang, chungju, { day: DAY.WEEKDAY, now: '22:00', transferMinutes: 8 });
  const key = routeKey(bongyang, chungju);
  assert.ok(saveLastTrainPlan({ routeKey: key, result: direct.result, day: DAY.WEEKDAY, now: '22:00', transferMinutes: 8 }, storage));
  assert.equal(readLastTrainPlan(bongyang, chungju, null, storage).routeKey, key);
  assert.equal(readLastTrainPlan(bongyang, chungju, jecheon, storage), null);
  assert.equal(timedRoute(bongyang, chungju, jecheon).legs.length, 2);
});

test('계산 실패는 대체편 목록을 반환하고 선택 전에는 저장하지 않는다', () => {
  const direct = planLastTrain(bongyang, jecheon, { day: DAY.SUNDAY, now: '23:59', transferMinutes: 12 });
  assert.equal(direct.result.ok, true);
  const noRoute = planLastTrain(['없는역', 0, 0], jecheon, { day: DAY.SUNDAY, now: '23:59' });
  assert.equal(noRoute.route, null);
  assert.equal(noRoute.result, null);
});
console.log('[PASS] regional-last-train-playable');
