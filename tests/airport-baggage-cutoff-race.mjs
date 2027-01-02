import assert from 'node:assert/strict';
import { BAGGAGE_STATES, createBaggageRecovery } from '../public/airports/baggage-recovery.js';

let now = 10_000;
const flight = { slot: 7, number: 'KW12', dest: { code: 'CJU' }, terminal: 'GMPINTL' };
const recovery = createBaggageRecovery({ clock: () => now, defaultReward: 30 });

function intake(tag, acceptedAt, closeAt) {
  return recovery.accepted({
    tag,
    flight,
    ownerId: 'player',
    delegateCode: `DELEGATE-${tag}`,
    acceptedAt,
    checkInClosesAt: closeAt,
    handoffAt: [12, 34],
  });
}

// A check-in dialog can remain open while the clock crosses the cutoff.
// The authoritative model rejects the handoff at the exact boundary.
const rejected = intake('RACE-EXACT', 20_000, 20_000);
assert.equal(rejected.ok, false);
assert.equal(rejected.reason, 'intake-closed');
assert.equal(recovery.size(), 0);

// A handoff one millisecond before close is accepted and remains idempotent.
const accepted = intake('RACE-OPEN', 19_999, 20_000);
assert.equal(accepted.state, BAGGAGE_STATES.accepted);
assert.equal(accepted.handoffAt[0], 12);
assert.equal(accepted.handoffAt[1], 34);
const duplicate = intake('RACE-OPEN', 19_999, 20_000);
assert.equal(duplicate.state, BAGGAGE_STATES.accepted);
assert.equal(duplicate.acceptedAt, 19_999);
assert.equal(duplicate.handoffAt.join(','), '12,34');

// The record survives a leave/reload cycle without becoming claimable at a
// different location or paying twice after a stale dialog is submitted.
const saved = JSON.stringify(recovery.exportState());
const resumed = createBaggageRecovery({ clock: () => now });
assert.equal(resumed.restoreState(saved), 1);
assert.equal(resumed.claim('RACE-OPEN', {
  ownerId: 'player',
  location: 'baggage-desk',
}).reason, 'wrong-location');
const first = resumed.claim('RACE-OPEN', {
  ownerId: 'player',
  location: 'arrival-belt',
});
assert.equal(first.rewardGranted, true);
const stale = resumed.claim('RACE-OPEN', {
  ownerId: 'player',
  location: 'arrival-belt',
});
assert.equal(stale.reason, 'already-claimed');
assert.equal(resumed.rewardStatus('RACE-OPEN').granted, true);
assert.equal(resumed.rewardStatus('RACE-OPEN').id, first.reward.id);

console.log('[PASS] baggage handoff cutoff race, restore, location guard and stale reward replay');
