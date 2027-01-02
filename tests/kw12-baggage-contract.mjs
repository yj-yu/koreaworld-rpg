import assert from 'node:assert/strict';
import { baggageTag, createBaggageRecovery, BAGGAGE_LOCATIONS, BAGGAGE_STATES } from '../public/airports/baggage-recovery.js';
import { createBaggageRecoveryFlow, baggageHandoffTarget, baggageLocationLabel } from '../public/airports/baggage-recovery-flow.js';

{
  const intl = baggageTag({ airport: 'GMP', terminal: 'GMPINTL', slot: 7 });
  const domestic = baggageTag({ airport: 'GMP', terminal: 'GMPDOM', slot: 7 });
  assert.notEqual(intl, domestic, 'same timetable slot must not collide across terminals');
  assert.equal(intl, 'KO-GMP-GMPINTL-0007');
  assert.equal(baggageTag({ airport: 'CJU', terminal: 'T1', slot: 3 }), 'KO-CJU-T1-0003');
}
let now = 10_000;
const clock = () => now;
const make = (overrides = {}) => createBaggageRecovery({ clock, defaultReward: 50, ...overrides });

{
  const recovery = make();
  const closed = recovery.accepted({
    tag: 'CLOSED',
    acceptedAt: 1_000,
    checkInClosesAt: 999,
    ownerId: 'player',
  });
  assert.equal(closed.ok, false);
  assert.equal(closed.reason, 'intake-closed');
  assert.equal(recovery.status('CLOSED'), null);
}

{
  const recovery = make();
  const first = recovery.accepted({
    tag: 'DUP',
    acceptedAt: now,
    ownerId: 'player',
    delegateCode: 'DUP-CODE',
    location: BAGGAGE_LOCATIONS.arrivalBelt,
    handoffAt: [1, 2],
  });
  const second = recovery.accepted({
    tag: 'DUP',
    acceptedAt: now + 1,
    ownerId: 'other',
    delegateCode: 'OTHER-CODE',
    location: BAGGAGE_LOCATIONS.alternateTerminal,
    handoffAt: [9, 9],
  });
  assert.equal(first.tag, second.tag);
  assert.equal(second.ownerId, 'player');
  assert.equal(second.location, BAGGAGE_LOCATIONS.arrivalBelt);
  assert.deepEqual(second.handoffAt, [1, 2]);
}

{
  const recovery = make();
  recovery.accepted({
    tag: 'AUTH',
    ownerId: 'player',
    delegateCode: 'VALID',
    delegateExpiresAt: now + 20,
    location: BAGGAGE_LOCATIONS.recoveryDesk,
    handoffAt: [4, 8],
  });
  const flow = createBaggageRecoveryFlow({ recovery, clock });
  assert.equal(flow.revisit('AUTH').step, 'choice');
  const wrongOwner = flow.choose('AUTH', 'owner', {
    ownerId: 'stranger',
    location: BAGGAGE_LOCATIONS.recoveryDesk,
  });
  assert.equal(wrongOwner.step, 'blocked');
  assert.equal(wrongOwner.reason, 'owner-not-verified');
  const wrongPlace = flow.choose('AUTH', 'owner', {
    ownerId: 'player',
    location: BAGGAGE_LOCATIONS.arrivalBelt,
  });
  assert.equal(wrongPlace.reason, 'wrong-location');
  now += 30;
  const expired = flow.choose('AUTH', 'delegate', {
    delegateCode: 'VALID',
    location: BAGGAGE_LOCATIONS.recoveryDesk,
  });
  assert.equal(expired.reason, 'delegate-expired');
  assert.equal(recovery.status('AUTH').state, BAGGAGE_STATES.accepted);
}

{
  const recovery = make();
  recovery.accepted({
    tag: 'CANCEL',
    ownerId: 'player',
    location: BAGGAGE_LOCATIONS.arrivalBelt,
    handoffAt: [7, 11],
  });
  const flow = createBaggageRecoveryFlow({ recovery, clock });
  const cancelled = flow.choose('CANCEL', 'cancel', { reason: 'left-airport' });
  assert.equal(cancelled.step, 'cancelled');
  assert.equal(cancelled.record.state, BAGGAGE_STATES.cancelled);
  assert.equal(flow.revisit('CANCEL').step, 'cancelled');
  const retry = flow.choose('CANCEL', 'retry');
  assert.equal(retry.reason, 'cancelled');
  const claim = recovery.claim('CANCEL', { ownerId: 'player', location: BAGGAGE_LOCATIONS.arrivalBelt });
  assert.equal(claim.ok, false);
  assert.equal(claim.reason, 'cancelled');
}

{
  const recovery = make();
  recovery.accepted({
    tag: 'SAVE',
    ownerId: 'player',
    delegateCode: 'SAVE-CODE',
    location: BAGGAGE_LOCATIONS.alternateTerminal,
    handoffAt: [31, 42],
  });
  const flow = createBaggageRecoveryFlow({ recovery, clock });
  const moved = flow.choose('SAVE', 'move', { newLocation: BAGGAGE_LOCATIONS.recoveryDesk, handoffAt: [51, 62] });
  assert.equal(moved.step, 'choice');
  const saved = recovery.exportState();
  const restored = make();
  assert.equal(restored.restoreState(saved), 1);
  const restoredView = restored.revisit('SAVE');
  assert.equal(restoredView.location, BAGGAGE_LOCATIONS.recoveryDesk);
  assert.deepEqual(restoredView.record.handoffAt, [51, 62]);
  assert.deepEqual(baggageHandoffTarget(restoredView.record).point, [51, 62]);
  assert.equal(baggageLocationLabel(restoredView.location), '수하물 인수 데스크');
  assert.equal(baggageLocationLabel(restoredView.location, true), 'baggage recovery desk');
  const restoredFlow = createBaggageRecoveryFlow({ recovery: restored, clock });
  const claimed = restoredFlow.choose('SAVE', 'owner', {
    ownerId: 'player',
    location: BAGGAGE_LOCATIONS.recoveryDesk,
  });
  assert.equal(claimed.step, 'complete');
  assert.equal(claimed.rewardGranted, true);
  assert.equal(restored.claim('SAVE', {
    ownerId: 'player',
    location: BAGGAGE_LOCATIONS.recoveryDesk,
  }).reason, 'already-claimed');
  assert.equal(restored.status('SAVE').reward.granted, true);
}

console.log('[PASS] KW12 baggage contract: cutoff, idempotent intake, identity, location, expiry, cancel, restore and reward');
