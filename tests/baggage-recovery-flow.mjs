import assert from 'node:assert/strict';
import { createBaggageRecovery } from '../public/airports/baggage-recovery.js';
import { BAGGAGE_FLOW_STEPS, canClaimAtScene, createBaggageRecoveryFlow } from '../public/airports/baggage-recovery-flow.js';

let now = 1000;
const recovery = createBaggageRecovery({ clock: () => now, defaultReward: 30 });
const flow = createBaggageRecoveryFlow({ recovery, clock: () => now });
const bag = recovery.accepted({
  tag: 'KO120001',
  ownerId: 'player',
  delegateCode: 'DELEGATE-0001',
  delegateExpiresAt: 5000,
  flight: { terminal: 'GMP', slot: 12, number: '7C120', dest: { code: 'CJU' } },
  acceptedAt: now,
});
assert.equal(bag.revision, 1);
assert.equal(flow.begin({ tag: bag.tag }).step, BAGGAGE_FLOW_STEPS.choice);

const physical = { at: [2, 3] };
assert.equal(canClaimAtScene({ action: 'owner', bag: physical, sceneBag: physical, x: 2, z: 3 }), true);
assert.equal(canClaimAtScene({ action: 'owner', bag: physical, sceneBag: {}, x: 2, z: 3 }), false);

const dialog = flow.begin({ tag: bag.tag, returning: true });
assert.equal(dialog.revision, 1);
const staleFlow = createBaggageRecoveryFlow({ recovery, clock: () => now });
staleFlow.begin({ tag: bag.tag, returning: true });
const moved = flow.choose(bag.tag, 'move', { newLocation: 'baggage-desk' });
assert.equal(moved.step, BAGGAGE_FLOW_STEPS.choice);
assert.equal(moved.location, 'baggage-desk');
assert.equal(moved.revision, 2);

// The first dialog from another session is now stale: it cannot claim or award the record.
const stale = staleFlow.choose(bag.tag, 'owner', { ownerId: 'player' });
assert.equal(stale.step, BAGGAGE_FLOW_STEPS.blocked);
assert.equal(stale.reason, 'stale-request');
assert.equal(recovery.rewardStatus(bag.tag).granted, false);

const fresh = flow.begin({ tag: bag.tag, returning: true });
const delegated = flow.choose(bag.tag, 'delegate', {
  ownerId: 'wrong-owner',
  delegateCode: 'DELEGATE-0001',
  location: 'baggage-desk',
});
assert.equal(delegated.step, BAGGAGE_FLOW_STEPS.complete);
assert.equal(delegated.rewardGranted, true);
assert.equal(recovery.rewardStatus(bag.tag).granted, true);
assert.equal(recovery.rewardStatus(bag.tag).amount, 30);

// A second click and a restored session are both idempotent.
const duplicate = flow.choose(bag.tag, 'delegate', {
  delegateCode: 'DELEGATE-0001',
  location: 'baggage-desk',
});
assert.equal(duplicate.reason, 'already-claimed');
const restored = createBaggageRecovery({ clock: () => now });
assert.equal(restored.restoreState(recovery.exportState()), 1);
assert.equal(restored.rewardStatus(bag.tag).granted, true);
assert.equal(restored.revisit(bag.tag).claimed, true);

now = 2000;
const delayed = restored.accepted({
  tag: 'KO120002',
  ownerId: 'player',
  acceptedAt: now,
  availableAt: now,
});
const delayedFlow = createBaggageRecoveryFlow({ recovery: restored, clock: () => now });
delayedFlow.begin({ tag: delayed.tag });
const report = delayedFlow.choose(delayed.tag, 'delay', { location: 'baggage-desk' });
assert.equal(report.step, BAGGAGE_FLOW_STEPS.waiting);
assert.equal(report.location, 'baggage-desk');
const cancel = delayedFlow.choose(delayed.tag, 'cancel');
assert.equal(cancel.step, BAGGAGE_FLOW_STEPS.cancelled);
assert.equal(delayedFlow.choose(delayed.tag, 'owner', { ownerId: 'player' }).reason, 'cancelled');

console.log('[PASS] baggage recovery flow: scene identity, stale dialog, delegate claim, one-time reward, restore, delay and cancel');
