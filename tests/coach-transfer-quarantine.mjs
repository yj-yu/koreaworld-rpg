import assert from 'node:assert/strict';
import { createCoachRecovery } from '../public/traffic-ext/coach-recovery.js';

let clock = 3000;
const store = new Map();
const make = () => createCoachRecovery({
  now: () => clock,
  read: key => store.get(key),
  write: (key, value) => store.set(key, value),
  remove: key => store.delete(key),
  ttl: 300,
});

const recovery = make();
recovery.select({ origin: '청주공항', target: '김해공항', serviceKey: 'airport:cheongju-gimhae' });
recovery.beginTransfer({
  connectionId: 'CJU-GIM-XFER',
  fromStop: '청주공항',
  toStop: '김해공항',
  departAt: 3000,
  target: '김해공항',
});
recovery.rebook([{ bus: 'CJU-GIM-1', target: '김해공항', min: 1 }], {
  stop: '청주공항',
  target: '김해공항',
  clock,
});
const failed = recovery.markTransferFailed({
  clock: 3001,
  reason: '환승 실패',
  alternatives: [
    { bus: 'CJU-GIM-1', target: '김해공항', min: 1 },
    { bus: 'CJU-GIM-2', target: '김해공항', min: 4 },
  ],
});
assert.equal(failed.choice.bus, 'CJU-GIM-2');
assert.equal(recovery.blocked('CJU-GIM-1', '김해공항', 3001), true);
assert.equal(recovery.blocked('CJU-GIM-1', '청주공항', 3001), false);

const reentered = make();
assert.equal(reentered.status().transfer.status, 'rebooked');
assert.deepEqual(
  reentered.alternatives([
    { bus: 'CJU-GIM-1', target: '김해공항', min: 1 },
    { bus: 'CJU-GIM-2', target: '김해공항', min: 4 },
  ], { stop: '김해공항', target: '김해공항', clock: 3001 }).map(row => row.bus),
  ['CJU-GIM-2'],
);
assert.equal(reentered.boardTransfer('CJU-GIM-2'), true);
assert.equal(reentered.completeTransfer(), true);
assert.equal(reentered.status().transfer, null);
assert.equal(reentered.selection, null);
assert.equal(store.has('kw.coach.recovery.v1'), false);

console.log('airport transfer failure quarantines the missed coach across reload and clears after boarding');
