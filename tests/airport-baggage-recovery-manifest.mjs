import assert from 'node:assert/strict';
import { BAGGAGE_LOCATIONS, BAGGAGE_STATES, createBaggageRecovery } from '../public/airports/baggage-recovery.js';
import { createBaggageRecoveryFlow } from '../public/airports/baggage-recovery-flow.js';

let now = 10_000;
const recovery = createBaggageRecovery({ clock: () => now, defaultReward: 30 });
const tag = 'KW12-MANIFEST';
recovery.accepted({
  tag,
  flight: { terminal: 'RSU-REGIONAL', slot: 12, number: 'KW12', dest: { code: 'CJU' } },
  ownerId: 'player',
  delegateCode: 'DELEGATE-1234',
  delegateExpiresAt: now + 100,
  checkInClosesAt: now + 20,
  handoffAt: [18, 24],
  rewardAmount: 30,
});
const flow = createBaggageRecoveryFlow({ recovery, clock: () => now });
let opened = flow.openDesk({ tag, now });
assert.equal(opened.screen.manifest.canClaim, true);
assert.equal(opened.screen.manifest.canDelegate, true);
assert.deepEqual(opened.screen.manifest.handoffAt, [18, 24]);
assert.equal(opened.screen.locationLabel.ko, '도착 수하물 벨트');

const moved = flow.submitDesk(opened.token, 'move', {
  now,
  newLocation: BAGGAGE_LOCATIONS.recoveryDesk,
  handoffAt: [30, 36],
});
assert.equal(moved.location, BAGGAGE_LOCATIONS.recoveryDesk);
opened = flow.openDesk({ tag, now });
assert.equal(opened.screen.manifest.location, BAGGAGE_LOCATIONS.recoveryDesk);
assert.deepEqual(opened.screen.manifest.handoffAt, [30, 36]);

const delayed = recovery.delay(tag, { until: now + 50, reason: 'belt-transfer' });
assert.equal(delayed.state, BAGGAGE_STATES.delayed);
const delayedManifest = recovery.manifest(tag, now);
assert.equal(delayedManifest.canClaim, false);
assert.equal(delayedManifest.canDelegate, false);
assert.equal(delayedManifest.remainingMs, 50);
now += 50;
assert.equal(recovery.manifest(tag, now).canClaim, true);
assert.equal(recovery.manifest(tag, now).canDelegate, true);
const claim = flow.revisit(tag, now);
assert.equal(claim.manifest.canClaim, true);
const done = flow.choose(tag, 'delegate', { now, delegateCode: 'DELEGATE-1234', location: BAGGAGE_LOCATIONS.recoveryDesk });
assert.equal(done.rewardGranted, true);
const after = recovery.manifest(tag, now);
assert.equal(after.payoutGranted, true);
assert.equal(after.canClaim, false);
assert.equal(after.claimedBy, 'delegate');
assert.equal(recovery.manifest(tag, now).reward.id, done.reward.id);
console.log('[PASS] KW12 desk manifest preserves physical handoff, bilingual location, delayed eligibility and one-time delegate reward');
