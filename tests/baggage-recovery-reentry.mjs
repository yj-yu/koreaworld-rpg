import assert from 'node:assert/strict';
import { createBaggageRecovery } from '../public/airports/baggage-recovery.js';
import { createBaggageRecoveryFlow } from '../public/airports/baggage-recovery-flow.js';

let now = 10_000;
const recovery = createBaggageRecovery({ clock: () => now, defaultReward: 30 });
const flow = createBaggageRecoveryFlow({ recovery, clock: () => now });

const accepted = recovery.accepted({
  tag: 'KW12-REENTRY',
  ownerId: 'player',
  delegateCode: 'DELEGATE-ENTRY',
  delegateExpiresAt: now + 10_000,
  location: 'arrival-belt',
  handoffAt: [12, 18],
  acceptedAt: now,
});
assert.deepEqual(accepted.handoffAt, [12, 18]);

// The notification is real state, not just a toast: it survives export/restore.
const delayed = recovery.delay(accepted.tag, {
  until: now + 45,
  location: 'baggage-desk',
  handoffAt: [20, 24],
  reason: 'belt-transfer',
});
assert.deepEqual(delayed.handoffAt, [20, 24]);
assert.equal(recovery.pollNotices().items[0].kind, 'delay');

const saved = recovery.exportState();
const restored = createBaggageRecovery({ clock: () => now, defaultReward: 30 });
assert.equal(restored.restoreState(saved), 1);
assert.deepEqual(restored.activeFor('player', null).handoffAt, [20, 24]);
assert.equal(restored.revisit(accepted.tag).delayed, true);

const restoredFlow = createBaggageRecoveryFlow({ recovery: restored, clock: () => now });
const waiting = restoredFlow.begin({ tag: accepted.tag, returning: true });
assert.equal(waiting.step, 'waiting');
assert.equal(waiting.location, 'baggage-desk');
assert.ok(waiting.notice?.id);

// A return before availability cannot claim, and the UI must remain in waiting.
assert.equal(restoredFlow.choose(accepted.tag, 'owner', {
  ownerId: 'player',
  location: 'baggage-desk',
}).reason, 'delayed');

// After the delay, the same physical handoff point is claimable.
now += 45;
const ready = restoredFlow.begin({ tag: accepted.tag, returning: true });
assert.equal(ready.step, 'choice');
const claim = restoredFlow.choose(accepted.tag, 'owner', {
  ownerId: 'player',
  location: 'baggage-desk',
});
assert.equal(claim.step, 'complete');
assert.equal(claim.rewardGranted, true);
assert.equal(restored.rewardStatus(accepted.tag).granted, true);

// A second click and a fresh save cannot pay twice.
const duplicate = restoredFlow.choose(accepted.tag, 'owner', {
  ownerId: 'player',
  location: 'baggage-desk',
});
assert.equal(duplicate.reason, 'already-claimed');
const restoredAgain = createBaggageRecovery({ clock: () => now });
assert.equal(restoredAgain.restoreState(restored.exportState()), 1);
assert.equal(restoredAgain.rewardStatus(accepted.tag).granted, true);
assert.equal(restoredAgain.revisit(accepted.tag).claimed, true);

console.log('[PASS] KW12 baggage re-entry: handoff restore, delay notice, return gate, one-time reward');
