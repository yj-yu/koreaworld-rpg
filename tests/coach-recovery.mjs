import assert from 'node:assert/strict';
import { createCoachRecovery, recoveryKey } from '../public/traffic-ext/coach-recovery.js';

let clock = 1000;
const store = new Map();
const make = () => createCoachRecovery({
  now: () => clock,
  read: key => store.get(key),
  write: (key, value) => store.set(key, value),
  remove: key => store.delete(key),
  ttl: 300,
});

const first = make();
assert.equal(first.select({
  origin: '청주공항',
  target: '김해공항',
  point: { x: 10, z: 20 },
  serviceKey: 'airport:cheongju',
}), true);
assert.equal(first.status().state, 'selected');
assert.equal(first.quarantine({
  bus: 'CJU-1',
  stop: '청주공항',
  until: 1090,
  reason: '결행',
}), true);
assert.equal(first.blocked('CJU-1', '청주공항'), true);
assert.equal(first.blocked('CJU-1', '김해공항'), false);
assert.equal(recoveryKey('CJU-1', '청주공항'), 'CJU-1@청주공항');

const restored = make();
assert.equal(restored.selection.target, '김해공항');
assert.equal(restored.failedCount, 1);
const picked = restored.rebook([
  { bus: 'CJU-1', target: '김해공항', min: 2 },
  { bus: 'CJU-2', target: '김해공항', min: 5 },
], { stop: '청주공항', clock });
assert.equal(picked.status, 'rebooked');
assert.equal(picked.choice.bus, 'CJU-2');
assert.equal(restored.status().state, 'rebooked');

const next = restored.failAndRebook({
  bus: 'CJU-2',
  stop: '청주공항',
  until: 1120,
  reason: '환승 실패',
  alternatives: [{ bus: 'CJU-3', target: '김해공항', min: 8 }],
});
assert.equal(next.choice.bus, 'CJU-3');
assert.equal(restored.failedCount, 2);

assert.equal(restored.cancel('사용자 취소'), true);
assert.equal(restored.selection, null);
assert.equal(restored.failedCount, 0);
clock = 1401;
const expired = make();
assert.equal(expired.selection, null);
assert.equal(expired.failedCount, 0);
assert.equal(store.has('kw.coach.recovery.v1'), false);
console.log('coach recovery selection, quarantine, rebooking, cancel and restore ok');
