import assert from 'node:assert/strict';
import { createCoachRecovery } from '../public/traffic-ext/coach-recovery.js';

let clock = 1000;
let stored = '';
const recovery = createCoachRecovery({
  now: () => clock,
  read: () => stored,
  write: (_key, value) => { stored = value; },
  remove: () => { stored = ''; },
});

assert.equal(recovery.select({
  origin: '청주공항',
  target: '김해공항',
  point: { x: 12, z: -4 },
  serviceKey: 'CJJ-GIM',
}), true);
assert.equal(recovery.beginTransfer({
  connectionId: 'coach:청주공항:김해공항',
  fromStop: '청주공항',
  toStop: '대전복합',
  departAt: 1000,
  target: '김해공항',
}).status, 'planned');
assert.equal(recovery.status().transfer.status, 'planned');
const plan = recovery.failAndRebook({
  bus: 'CJJ-OLD',
  stop: '대전복합',
  until: 1090,
  reason: '결행',
  alternatives: [
    { bus: 'CJJ-OLD', target: '김해공항', min: 1, available: true },
    { bus: 'CJJ-NEXT', target: '김해공항', min: 5, available: true },
    { bus: 'CJJ-WRONG', target: '서울', min: 2, available: true },
  ],
});
assert.equal(plan.status, 'rebooked');
assert.equal(plan.choice.bus, 'CJJ-NEXT');
assert.equal(recovery.status().transfer.status, 'rebooked');
assert.equal(recovery.selection.replacement, 'CJJ-NEXT');
assert.equal(recovery.boardTransfer('CJJ-OLD'), false);
assert.equal(recovery.boardTransfer('CJJ-NEXT'), true);
assert.equal(recovery.status().transfer.status, 'boarded');
assert.equal(recovery.selection.status, 'boarded');
assert.equal(recovery.completeTransfer(), true);
assert.equal(recovery.status().selected, false);
assert.equal(recovery.status().transfer, null);

const restored = createCoachRecovery({
  now: () => clock,
  read: () => stored,
  write: (_key, value) => { stored = value; },
  remove: () => { stored = ''; },
});
assert.equal(restored.status().selected, false, 'completed trip is removed from storage');
console.log('coach recovery flow persists planned -> missed -> rebooked -> boarded -> completed');
