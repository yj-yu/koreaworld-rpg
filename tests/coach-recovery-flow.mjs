import assert from 'node:assert/strict';
import { createCoachRecovery } from '../public/traffic-ext/coach-recovery.js';

let clock = 100;
const saved = new Map();
const make = () => createCoachRecovery({
  now: () => clock,
  read: key => saved.get(key),
  write: (key, value) => saved.set(key, value),
  remove: key => saved.delete(key),
});

const recovery = make();
assert.equal(recovery.select({
  origin: '청주공항', target: '김해공항', point: { x: 12, z: 34 }, serviceKey: 'airport-cj-gimhae',
}), true, 'the airport destination is persisted before departure');

const failed = recovery.failAndRebook({
  bus: 'cj-10', stop: '청주공항', until: 190, reason: '결행',
  alternatives: [
    { bus: 'cj-10', target: '김해공항', min: 1, available: true },
    { bus: 'cj-12', target: '김해공항', min: 5, available: true },
  ],
});
assert.equal(failed.status, 'rebooked', 'a failed coach immediately chooses a valid replacement');
assert.equal(recovery.status().transfer.status, 'rebooked', 'the HUD-visible transfer event is materialised');
assert.equal(recovery.status().transfer.rebookedAs, 'cj-12', 'the failed departure is excluded from rebooking');
assert.equal(recovery.boardTransfer('cj-10'), false, 'the failed coach cannot be boarded twice');
assert.equal(recovery.boardTransfer('cj-12'), true, 'the replacement coach can be boarded');

const restored = make();
assert.equal(restored.status().transfer.status, 'boarded', 'selection and boarded replacement survive re-entry');
assert.equal(restored.complete('김해공항'), true, 'finishing the destination clears recovery state');
assert.equal(saved.size, 0, 'completed recovery does not leave a duplicate reward state');

clock = 300;
const waiting = make();
waiting.select({ origin: '김해공항', target: '청주공항' });
const noBus = waiting.failAndRebook({
  bus: 'gim-1', stop: '김해공항', until: 390,
  alternatives: [{ bus: 'gim-1', target: '청주공항', available: false }],
});
assert.equal(noBus.status, 'waiting', 'no available replacement keeps the recovery actionable');
assert.equal(waiting.status().transfer.status, 'missed', 'the missed event remains visible while waiting');
assert.equal(waiting.rebook([{ bus: 'gim-2', target: '청주공항', min: 7 }], { stop: '김해공항' }).status, 'rebooked');
assert.equal(waiting.status().transfer.rebookedAs, 'gim-2');
console.log('coach recovery flow ok');
