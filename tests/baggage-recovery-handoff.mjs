import assert from 'node:assert/strict';
import { createBaggageRecovery } from '../public/airports/baggage-recovery.js';
import { createBaggageRecoveryFlow } from '../public/airports/baggage-recovery-flow.js';

let now = 1000;
const recovery = createBaggageRecovery({ clock: () => now, defaultReward: 30 });
const flow = createBaggageRecoveryFlow({ recovery, clock: () => now });

const accepted = recovery.accepted({
  tag: 'KW12-HANDOFF',
  flight: { terminal: 'GMPINTL', slot: 4, number: 'KW12', dest: { code: 'CJU' } },
  ownerId: 'player',
  delegateCode: 'DELEGATE-OFF',
  handoffAt: [12.5, -8.25],
  acceptedAt: now,
});
assert.deepEqual(accepted.handoffAt, [12.5, -8.25]);

const opened = flow.begin({ tag: accepted.tag, returning: true });
assert.equal(opened.location, 'arrival-belt');
const moved = flow.choose(accepted.tag, 'move', {
  newLocation: 'baggage-desk',
  handoffAt: [44.25, 19.5],
});
assert.equal(moved.location, 'baggage-desk');
assert.deepEqual(moved.record.handoffAt, [44.25, 19.5]);

const saved = JSON.stringify(recovery.exportState());
const restored = createBaggageRecovery({ clock: () => now, defaultReward: 30 });
assert.equal(restored.restoreState(saved), 1);
assert.deepEqual(restored.revisit(accepted.tag).record.handoffAt, [44.25, 19.5]);

const restoredFlow = createBaggageRecoveryFlow({ recovery: restored, clock: () => now });
const claim = restoredFlow.begin({ tag: accepted.tag, returning: true });
assert.equal(claim.location, 'baggage-desk');
const wrongDesk = restoredFlow.choose(accepted.tag, 'owner', {
  ownerId: 'player',
  location: 'arrival-belt',
});
assert.equal(wrongDesk.reason, 'wrong-location');
assert.equal(restored.revisit(accepted.tag).claimed, false);

const claimed = restoredFlow.choose(accepted.tag, 'owner', {
  ownerId: 'player',
  location: 'baggage-desk',
});
assert.equal(claimed.step, 'complete');
assert.equal(claimed.rewardGranted, true);
assert.deepEqual(claimed.record.handoffAt, [44.25, 19.5]);

const duplicate = restoredFlow.choose(accepted.tag, 'owner', {
  ownerId: 'player',
  location: 'baggage-desk',
});
assert.equal(duplicate.reason, 'already-claimed');
assert.equal(restored.rewardStatus(accepted.tag).granted, true);
console.log('baggage-handoff persistence: ok');
