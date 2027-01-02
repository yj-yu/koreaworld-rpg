import assert from 'node:assert/strict';
import { createCoachRecovery } from '../public/traffic-ext/coach-recovery.js';

let clock = 2000;
const storage = new Map();
const make = () => createCoachRecovery({
  now: () => clock,
  read: key => storage.get(key),
  write: (key, value) => storage.set(key, value),
  remove: key => storage.delete(key),
  ttl: 600,
});

const recovery = make();
assert.equal(recovery.select({
  origin: '청주공항',
  target: '김해공항',
  point: { x: 128, z: 64 },
  serviceKey: 'airport:cheongju',
}), true);
recovery.beginTransfer({
  connectionId: 'CJU-GIM-01',
  fromStop: '청주공항',
  toStop: '김해공항',
  departAt: 2010,
  target: '김해공항',
});
clock = 2011;
const missed = recovery.checkTransfer(clock, [
  { bus: 'CJU-1', target: '김해공항', min: 1, available: true },
  { bus: 'CJU-2', target: '김해공항', min: 4, available: true },
]);
assert.equal(missed.transfer.status, 'rebooked');
assert.equal(missed.choice.bus, 'CJU-1');
assert.equal(recovery.status().transfer.rebookedAs, 'CJU-1');

// The missed vehicle must stay out at the same airport stop, while a
// different airport stop may still expose the same vehicle.
recovery.quarantine({ bus: 'CJU-1', stop: '청주공항', until: 2090, reason: '재결행' });
assert.equal(recovery.alternatives([
  { bus: 'CJU-1', target: '김해공항', min: 2 },
  { bus: 'CJU-2', target: '김해공항', min: 4 },
], { stop: '청주공항' }).map(row => row.bus).join(','), 'CJU-2');
assert.equal(recovery.alternatives([
  { bus: 'CJU-1', target: '김해공항', min: 2 },
], { stop: '김해공항' }).length, 1);

// Re-entering the game keeps the replacement and lets the player board it.
const restored = make();
assert.equal(restored.status().transfer.rebookedAs, 'CJU-1');
assert.equal(restored.boardTransfer('CJU-1'), true);
assert.equal(restored.status().transfer.status, 'boarded');
assert.equal(restored.completeTransfer(), true);
assert.equal(restored.status().selected, false);

// Explicit cancellation is terminal and removes stale local recovery state.
const second = make();
assert.equal(second.select({ origin: '김해공항', target: '청주공항' }), true);
second.beginTransfer({ connectionId: 'GIM-CJU-01', fromStop: '김해공항', toStop: '청주공항', departAt: 3000, target: '청주공항' });
assert.equal(second.cancel('사용자 취소'), true);
assert.equal(second.status().state, 'idle');
assert.equal(storage.has('kw.coach.recovery.v1'), false);
console.log('airport coach rebooking survives missed transfer, same-stop quarantine, reload, boarding and explicit cancel');
