import assert from 'node:assert/strict';
import { createCoachRecovery } from '../public/traffic-ext/coach-recovery.js';

let clock = 2000;
const store = new Map();
const recovery = createCoachRecovery({
  now: () => clock, read: key => store.get(key),
  write: (key, value) => store.set(key, value), remove: key => store.delete(key), ttl: 600,
});

assert.equal(recovery.select({ origin: '청주공항', target: '김해공항' }), true);
recovery.beginTransfer({ connectionId: 'CJU-GIM-1', fromStop: '청주공항', toStop: '김해공항', departAt: 1990, target: '김해공항' });
const options = recovery.rebookOptions([
  { bus: 'CJU-OLD', target: '김해공항', min: 1, available: false },
  { bus: 'CJU-3', target: '김해공항', min: 8 },
  { bus: 'CJU-2', target: '김해공항', min: 4 },
], { stop: '김해공항', clock });
assert.deepEqual(options.map(row => row.bus), ['CJU-2', 'CJU-3']);
const picked = recovery.rebook([options[1]], { stop: '김해공항', clock });
assert.equal(picked.choice.bus, 'CJU-3');
assert.equal(recovery.status().transfer.status, 'rebooked');
assert.equal(recovery.status().transfer.rebookedAs, 'CJU-3');
assert.equal(recovery.boardTransfer('CJU-2'), false);
assert.equal(recovery.boardTransfer('CJU-3'), true);
const restored = createCoachRecovery({ now: () => clock, read: key => store.get(key), write: (key, value) => store.set(key, value), remove: key => store.delete(key), ttl: 600 });
assert.equal(restored.status().transfer.status, 'boarded');
assert.equal(restored.completeTransfer(), true);
assert.equal(restored.status().transfer, null);
console.log('airport recovery choice screen state and selected-coach restore ok');
