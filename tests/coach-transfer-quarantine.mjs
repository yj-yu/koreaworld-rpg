import assert from 'node:assert/strict';
import { createCoachRecovery } from '../public/traffic-ext/coach-recovery.js';

let clock = 2000;
const store = new Map();
const make = () => createCoachRecovery({
  now: () => clock,
  read: key => store.get(key),
  write: (key, value) => store.set(key, value),
  remove: key => store.delete(key),
  ttl: 300,
});

const recovery = make();
recovery.select({ origin: '청주공항', target: '김해공항' });
recovery.beginTransfer({
  connectionId: 'CJU-XFER-2',
  fromStop: '청주공항',
  toStop: '김해공항',
  departAt: 2000,
  target: '김해공항',
});
recovery.rebook([{ bus: 'CJU-9', target: '김해공항', min: 1 }], {
  stop: '청주공항',
  target: '김해공항',
  clock,
});
const failed = recovery.markTransferFailed({
  clock: 2001,
  reason: '환승 실패',
  alternatives: [
    { bus: 'CJU-9', target: '김해공항', min: 1 },
    { bus: 'CJU-10', target: '김해공항', min: 3 },
  ],
});
assert.equal(failed.choice.bus, 'CJU-10');
assert.equal(recovery.blocked('CJU-9', '김해공항', 2001), true,
  'the missed replacement is blocked at the handoff stop');

const restored = make();
assert.equal(restored.blocked('CJU-9', '김해공항', 2001), true,
  'the quarantine survives a reload');
assert.equal(restored.alternatives([
  { bus: 'CJU-9', target: '김해공항', min: 1 },
  { bus: 'CJU-10', target: '김해공항', min: 3 },
], { stop: '김해공항', target: '김해공항', clock: 2001 }).map(row => row.bus).join(','), 'CJU-10',
'the rebooking board removes only the missed vehicle');
console.log('transfer failure quarantines the missed coach across reload');
