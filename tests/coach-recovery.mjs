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
assert.equal(restored.selection.replacement, 'CJU-2');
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

const deferredStore = new Map();
const deferred = createCoachRecovery({
  now: () => clock,
  read: key => deferredStore.get(key),
  write: (key, value) => deferredStore.set(key, value),
  remove: key => deferredStore.delete(key),
});
deferred.select({ origin: '청주공항', target: '김해공항' });
const pendingChoice = deferred.failAndRebook({
  bus: 'CJU-X',
  stop: '청주공항',
  until: 1090,
  reason: '결행',
  alternatives: [{ bus: 'CJU-Y', target: '김해공항', min: 1 }],
  defer: true,
});
assert.equal(pendingChoice.status, 'missed');
assert.equal(pendingChoice.choice, null);
assert.equal(deferred.status().transfer.status, 'missed');
assert.equal(deferred.selection.status, 'missed');

const transfer = restored.beginTransfer({
  connectionId: 'CJU-XFER-1',
  fromStop: '청주공항',
  toStop: '김해공항',
  departAt: 1100,
  target: '김해공항',
});
assert.equal(transfer.status, 'planned');
clock = 1101;
const missed = restored.checkTransfer(clock, [
  { bus: 'CJU-3', target: '김해공항', min: 1 },
  { bus: 'CJU-4', target: '김해공항', min: 3 },
]);
assert.equal(missed.transfer.status, 'rebooked');
assert.equal(missed.choice.bus, 'CJU-4');
assert.equal(restored.status().state, 'rebooked');
assert.equal(restored.boardTransfer('CJU-4'), true);
assert.equal(restored.status().transfer.status, 'boarded');

const afterReload = make();
assert.equal(afterReload.status().transfer.status, 'boarded');
assert.equal(afterReload.completeTransfer(), true);
assert.equal(afterReload.status().transfer, null);

assert.equal(afterReload.cancel('사용자 취소'), false);
assert.equal(afterReload.selection, null);
assert.equal(afterReload.failedCount, 0);
clock = 1401;
const expired = make();
assert.equal(expired.selection, null);
assert.equal(expired.failedCount, 0);
assert.equal(store.has('kw.coach.recovery.v1'), false);

// A persisted missed transfer can be reopened with no candidates, then rebooked
// after a later timetable refresh without losing the original destination.
clock = 2000;
const lateStore = new Map();
const late = () => createCoachRecovery({
  now: () => clock,
  read: key => lateStore.get(key),
  write: (key, value) => lateStore.set(key, value),
  remove: key => lateStore.delete(key),
  ttl: 300,
});
const pending = late();
pending.select({ origin: '청주공항', target: '김해공항', point: { x: 1, z: 2 } });
pending.beginTransfer({ connectionId: 'late-1', fromStop: '청주공항', toStop: '환승지', departAt: 2000, target: '김해공항' });
const noCoach = pending.checkTransfer(2001, []);
assert.equal(noCoach.transfer.status, 'missed');
assert.equal(noCoach.choice, null);
const resumed = late();
assert.equal(resumed.status().transfer.status, 'missed');
const later = resumed.rebook([
  { bus: 'CJU-9', target: '김해공항', min: 4 },
  { bus: 'CJU-9', target: '김해공항', min: 5 },
  { bus: 'CJU-10', target: '제주공항', min: 1 },
], { stop: '환승지', target: '김해공항', clock: 2002 });
assert.equal(later.status, 'rebooked');
assert.equal(later.choice.bus, 'CJU-9');
assert.equal(resumed.status().transfer.status, 'rebooked');
resumed.cancel('사용자 취소');
assert.equal(resumed.status().transfer, null);
assert.equal(resumed.selection, null);
assert.equal(lateStore.has('kw.coach.recovery.v1'), false);

console.log('coach recovery selection, quarantine, transfer rebooking, cancel and restore ok');
