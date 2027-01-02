import assert from 'node:assert/strict';
import {
  BAGGAGE_LOCATIONS,
  BAGGAGE_STATES,
  baggageTag,
  createBaggageRecovery,
} from '../public/airports/baggage-recovery.js';
import {
  baggageHandoffTarget,
  canClaimAtScene,
  createBaggageRecoveryFlow,
} from '../public/airports/baggage-recovery-flow.js';

let now = 1_000_000;
const clock = { now: () => now };
const recovery = createBaggageRecovery({ clock: clock.now, defaultReward: 30 });
const tag = baggageTag({ airport: 'GMP', terminal: 'GMPINTL', slot: 7 });
assert.equal(tag, 'KO-GMP-GMPINTL-0007');

const accepted = recovery.accepted({
  tag,
  flight: { terminal: 'GMPINTL', slot: 7, number: 'KW007', dest: { code: 'CJU' } },
  ownerId: 'player',
  delegateCode: 'DELEGATE-0007',
  delegateExpiresAt: now + 600,
  acceptedAt: now,
  checkInClosesAt: now + 30,
  handoffAt: [4, 8],
  rewardAmount: 30,
});
assert.equal(accepted.state, BAGGAGE_STATES.accepted);
assert.deepEqual(accepted.handoffAt, [4, 8]);
assert.equal(recovery.accepted({ tag, acceptedAt: now + 1 }).revision, accepted.revision, 'repeated intake is idempotent');
assert.equal(recovery.accepted({ tag: 'closed', acceptedAt: now + 30, checkInClosesAt: now + 30 }).reason, 'intake-closed');

const flow = createBaggageRecoveryFlow({ recovery, clock: clock.now });
const opened = flow.openDesk({ tag, now });
assert.equal(opened.screen.location, BAGGAGE_LOCATIONS.arrivalBelt);
assert.equal(opened.screen.record.revision, 1);

const moved = flow.submitDesk(opened.token, 'move', {
  now,
  newLocation: BAGGAGE_LOCATIONS.recoveryDesk,
  handoffAt: [12, 16],
});
assert.equal(moved.action, 'move');
assert.equal(moved.record.location, BAGGAGE_LOCATIONS.recoveryDesk);
assert.deepEqual(moved.record.handoffAt, [12, 16]);
assert.equal(moved.record.notifications.at(-1).kind, 'location-change');

const stale = flow.submitDesk(opened.token, 'owner', {
  now,
  ownerId: 'player',
  location: BAGGAGE_LOCATIONS.arrivalBelt,
});
assert.equal(stale.reason, 'unknown-desk-session', 'a submitted desk token is one-shot');

const secondDesk = flow.openDesk({ tag, now });
const changedBehindDialog = recovery.delay(tag, {
  now,
  until: now + 45,
  reason: 'belt-not-ready',
  handoffAt: [12, 16],
});
const staleSubmit = flow.submitDesk(secondDesk.token, 'owner', {
  now,
  ownerId: 'player',
  location: BAGGAGE_LOCATIONS.recoveryDesk,
  handoffAt: [12, 16],
});
assert.equal(changedBehindDialog.state, BAGGAGE_STATES.delayed);
assert.equal(staleSubmit.reason, 'stale-request');
assert.equal(staleSubmit.rewardGranted, false);

now += 45;
const waiting = flow.revisit(tag, now);
assert.equal(waiting.step, 'choice');
assert.equal(waiting.notice, null, 'ready transition clears stale delay notice');
assert.deepEqual(baggageHandoffTarget(waiting.record), {
  location: BAGGAGE_LOCATIONS.recoveryDesk,
  point: [12, 16],
  restored: true,
});

const wrongScene = canClaimAtScene({
  action: 'owner',
  bag: { at: [12, 16] },
  sceneBag: { at: [12, 16] },
  x: 12,
  z: 16,
});
assert.equal(wrongScene, false, 'physical identity must match the live scene object');
const sceneBag = { at: [12, 16] };
assert.equal(canClaimAtScene({
  action: 'owner', bag: sceneBag, sceneBag, x: 12, z: 16,
}), true);

const claim = flow.choose(tag, 'owner', {
  now,
  ownerId: 'player',
  location: BAGGAGE_LOCATIONS.recoveryDesk,
});
assert.equal(claim.step, 'complete');
assert.equal(claim.rewardGranted, true);
assert.equal(claim.reward.amount, 30);
assert.equal(recovery.rewardStatus(tag).granted, true);

const duplicate = flow.choose(tag, 'owner', {
  now,
  ownerId: 'player',
  location: BAGGAGE_LOCATIONS.recoveryDesk,
});
assert.equal(duplicate.reason, 'already-claimed');
assert.equal(duplicate.rewardGranted, false);
assert.equal(recovery.rewardStatus(tag).id, claim.reward.id);

const restored = createBaggageRecovery({ clock: clock.now, defaultReward: 30 });
assert.equal(restored.restoreState(recovery.exportState()), 1);
assert.equal(restored.rewardStatus(tag).granted, true);
assert.equal(restored.status(tag, now).state, BAGGAGE_STATES.claimed);

const delegate = createBaggageRecovery({ clock: clock.now });
delegate.accepted({
  tag: 'delegate-case',
  ownerId: 'player',
  delegateCode: 'D-1',
  delegateExpiresAt: now + 10,
});
assert.equal(delegate.claim('delegate-case', {
  now: now + 10, recipient: 'delegate', delegateCode: 'D-1',
}).reason, 'delegate-expired');

const notices = createBaggageRecovery({ clock });
notices.accepted({ tag: 'notice-case', ownerId: 'player' });
notices.delay('notice-case', { until: now + 20, reason: 'late-belt' });
const polled = notices.pollNotices();
assert.equal(polled.items.length, 1);
assert.equal(notices.acknowledgeNotice(polled.items[0].id), true);
assert.equal(notices.pollNotices().items.length, 0);

console.log('[PASS] KW12 baggage recovery v2: intake cutoff, stale desk, reroute, delayed revisit, physical claim, restore, delegate expiry, and one-time reward');
