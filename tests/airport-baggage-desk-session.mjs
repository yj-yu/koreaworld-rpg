import assert from 'node:assert/strict';
import { createBaggageRecovery } from '../public/airports/baggage-recovery.js';
import { BAGGAGE_FLOW_STEPS, createBaggageRecoveryFlow } from '../public/airports/baggage-recovery-flow.js';

let now = 10_000;
const recovery = createBaggageRecovery({ clock: () => now, defaultReward: 30 });
const flow = createBaggageRecoveryFlow({ recovery, clock: () => now });

recovery.accepted({
  tag: 'KW12-DESK-SESSION',
  ownerId: 'player',
  delegateCode: 'DELEGATE-0001',
  acceptedAt: now,
  checkInClosesAt: now + 60,
  location: 'arrival-belt',
  handoffAt: [8, 12],
});

const first = flow.openDesk({
  tag: 'KW12-DESK-SESSION',
  context: { allowDelay: true },
});
assert.ok(first.token);
assert.equal(first.screen.step, BAGGAGE_FLOW_STEPS.choice);
assert.equal(first.screen.record.revision, 1);

const moved = recovery.move('KW12-DESK-SESSION', {
  location: 'baggage-desk',
  handoffAt: [20, 24],
  reason: 'desk-relocation',
});
const stale = flow.submitDesk(first.token, 'owner', {
  now,
  ownerId: 'player',
  location: 'arrival-belt',
});
assert.equal(stale.step, BAGGAGE_FLOW_STEPS.blocked);
assert.equal(stale.reason, 'stale-request');
assert.equal(stale.rewardGranted, false);
assert.equal(recovery.rewardStatus('KW12-DESK-SESSION').granted, false);
assert.equal(moved.location, 'baggage-desk');

const second = flow.openDesk({ tag: 'KW12-DESK-SESSION' });
assert.equal(second.screen.location, 'baggage-desk');
const wrongPlace = flow.submitDesk(second.token, 'owner', {
  now,
  ownerId: 'player',
  location: 'arrival-belt',
});
assert.equal(wrongPlace.reason, 'wrong-location');
assert.equal(recovery.rewardStatus('KW12-DESK-SESSION').granted, false);

const claimed = flow.submitDesk(flow.openDesk({ tag: 'KW12-DESK-SESSION' }).token, 'owner', {
  now,
  ownerId: 'player',
  location: 'baggage-desk',
});
assert.equal(claimed.step, BAGGAGE_FLOW_STEPS.complete);
assert.equal(claimed.rewardGranted, true);
const duplicate = flow.submitDesk(flow.openDesk({ tag: 'KW12-DESK-SESSION' }).token, 'owner', {
  now,
  ownerId: 'player',
  location: 'baggage-desk',
});
assert.equal(duplicate.reason, 'already-claimed');
assert.equal(recovery.rewardStatus('KW12-DESK-SESSION').granted, true);

const deadline = createBaggageRecovery({ clock: () => now });
const closed = deadline.accepted({
  tag: 'KW12-CUTOFF',
  acceptedAt: now + 60,
  checkInClosesAt: now + 60,
});
assert.equal(closed.ok, false);
assert.equal(closed.reason, 'intake-closed');

console.log('[PASS] KW12 desk capability rejects stale UI, preserves physical location, and keeps reward idempotent');