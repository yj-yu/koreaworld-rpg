import assert from 'node:assert/strict';
import { createCoachRecovery } from '../public/traffic-ext/coach-recovery.js';

let clock = 2000;
const store = new Map();
const recovery = createCoachRecovery({
  now: () => clock,
  read: key => store.get(key),
  write: (key, value) => store.set(key, value),
  remove: key => store.delete(key),
  ttl: 600,
});

assert.equal(recovery.select({ origin: '청주공항', target: '김해공항', serviceKey: 'airport:cheongju' }), true);
recovery.beginTransfer({
  connectionId: 'CJU-GIM-1',
  bus: 'CJU-STALE',
  fromStop: '청주공항 시외버스',
  toStop: '김해공항 시외버스',
  departAt: 2010,
  arriveAt: 2040,
  target: '김해공항',
});
assert.equal(recovery.status().transfer.status, 'planned');
const failed = recovery.checkTransfer(2011, [
  { bus: 'CJU-STALE', target: '김해공항', min: 1 },
  { bus: 'CJU-ALT-1', target: '김해공항', min: 4 },
]);
assert.equal(failed.transfer.status, 'rebooked');
assert.equal(failed.choice.bus, 'CJU-ALT-1');
assert.equal(recovery.blocked('CJU-STALE', '김해공항 시외버스', 2011), true);
assert.equal(recovery.status().target, '김해공항');

const restored = createCoachRecovery({
  now: () => clock,
  read: key => store.get(key),
  write: (key, value) => store.set(key, value),
  remove: key => store.delete(key),
  ttl: 600,
});
assert.equal(restored.restore(), true);
assert.equal(restored.status().transfer.status, 'rebooked');
assert.equal(restored.completeTransfer(), true);
assert.equal(restored.status().transfer, null);
assert.equal(restored.status().selected, false);
console.log('airport coach transfer failure, replacement choice, restore and completion ok');
