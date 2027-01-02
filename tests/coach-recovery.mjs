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

// A missed replacement is quarantined at the handoff stop, so a reload
// cannot resurrect it from a stale departure board.
const missedAgain = make();
assert.equal(missedAgain.selection, null, 'completed transfer clears the selection');
const retry = make();
retry.select({ origin: '청주공항', target: '김해공항' });
retry.beginTransfer({ connectionId: 'CJU-XFER-2', fromStop: '청주공항', toStop: '김해공항', departAt: 1200, target: '김해공항' });
clock = 1201;
retry.rebook([{ bus: 'CJU-9', target: '김해공항', min: 1 }], { stop: '청주공항', target: '김해공항', clock });
const failedTransfer = retry.markTransferFailed({
  clock,
  reason: '환승 실패',
  alternatives: [{ bus: 'CJU-9', target: '김해공항', min: 1 }, { bus: 'CJU-10', target: '김해공항', min: 3 }],
});
assert.equal(failedTransfer.choice.bus, 'CJU-10');
assert.equal(retry.blocked('CJU-9', '김해공항', clock), true,
  'the missed replacement is blocked at the handoff stop');
assert.equal(retry.alternatives([{ bus: 'CJU-9', target: '김해공항', min: 1 }], {
  stop: '김해공항', target: '김해공항', clock,
}).length, 0, 'the same missed vehicle is absent after re-entry');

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
console.log('coach recovery selection, quarantine, transfer rebooking, cancel and restore ok');
