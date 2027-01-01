import assert from 'node:assert/strict';
import test from 'node:test';
import { formatRecoveryClock, recoverSchedules, missedAlternatives, recoveryKey, makeRecoveryPlan, saveRecoveryPlan, loadRecoveryPlan } from '../public/app-ext/regional/access/rail-missed.js';

const row = (number, departure, arrival, destination = '청량리') => ({ number, departure, arrival, destination });
const memory = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m }; };

test('봉양 막차 복구는 평일·주말 시간표를 분리하고 자정 경계를 보존한다', () => {
  const weekday = [row(1, 1380, 1410), row(2, 1420, 1455), row(3, 1460, 1500)];
  const weekend = [row(11, 1380, 1415), row(12, 1430, 1470)];
  assert.deepEqual(missedAlternatives(weekday, 1411).map(x => x.legs[0].number), [2, 3]);
  assert.deepEqual(missedAlternatives(weekend, 1411).map(x => x.legs[0].number), [12]);
  assert.equal(formatRecoveryClock(1455), '00:15 (+1)');
});
test('두 구간은 환승 여유시간을 지켜 놓친 연결을 제외한다', () => {
  const legs = [
    { from: '봉양', to: '제천', services: [row(10, 1380, 1410), row(11, 1400, 1436)] },
    { from: '제천', to: '청량리', services: [row(20, 1415, 1460), row(21, 1445, 1490)] }
  ];
  const result = recoverSchedules(legs, 1370, 10, 4);
  assert.deepEqual(result.map(x => x.legs.map(y => y.number)), [[10, 21]]);
  assert.equal(result[0].wait, 15);
  assert.equal(result[0].arrive, 1490);
});
test('저장한 선택은 동일 시간표에서만 복원되고 중복 저장은 한 행으로 유지된다', () => {
  const store = memory(), legs = [{ from: '봉양', to: '제천', services: [row(1, 1380, 1410)] }];
  const plan = makeRecoveryPlan({ station: '봉양', day: 1, legs, selected: legs[0].services[0] });
  const key = recoveryKey('봉양', 1);
  saveRecoveryPlan(store, key, plan);
  const restored = loadRecoveryPlan(store, key, plan.fingerprint);
  assert.deepEqual(restored.selected, plan.selected);
  assert.equal(store.m.size, 1);
  assert.equal(loadRecoveryPlan(store, key, 'changed'), null);
  store.setItem(key, '{bad');
  assert.equal(loadRecoveryPlan(store, key, plan.fingerprint), null);
});
test('입력 실패와 취소는 원본과 저장값을 바꾸지 않는다', () => {
  const store = memory();
  assert.throws(() => recoverSchedules([], 0), /입력/);
  assert.throws(() => recoveryKey('봉양', 7), /키/);
  assert.equal(loadRecoveryPlan(store, recoveryKey('봉양', 1), 'x'), null);
});

