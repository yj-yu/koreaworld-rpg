import assert from 'node:assert/strict';
import {
  BAGGAGE_LOCATIONS,
  BAGGAGE_STATES,
  createBaggageRecovery,
} from '../public/airports/baggage-recovery.js';

let now = 1000;
const flight = { slot: 4, number: 'KW12', dest: { code: 'RSU' } };
const bags = createBaggageRecovery({ clock: () => now, defaultReward: 25 });

const first = bags.accepted({
  tag: 'KO123456',
  flight,
  ownerId: 'traveller-1',
  delegateCode: 'D-4421',
  delegateExpiresAt: 8000,
  rewardAmount: 25,
  checkInClosesAt: 1200,
});
assert.equal(first.state, BAGGAGE_STATES.accepted);
assert.equal(first.flight.to, 'RSU');
assert.equal(first.location, BAGGAGE_LOCATIONS.arrivalBelt);
assert.equal(bags.size(), 1);

bags.delay('KO123456', { until: 5000, reason: 'belt-delay' });
assert.equal(bags.notice('KO123456').kind, 'delay');
assert.equal(bags.pollNotices().items.length, 1);
assert.equal(bags.claim('KO123456', { ownerId: 'traveller-1' }).reason, 'delayed');

const savedWhileDelayed = JSON.stringify(bags.exportState());
const restored = createBaggageRecovery({ clock: () => now });
assert.equal(restored.restoreState(savedWhileDelayed), 1);
assert.equal(restored.revisit('KO123456').delayed, true);
assert.equal(restored.pollNotices().items.length, 1);

now = 5000;
assert.equal(restored.revisit('KO123456').canClaim, true);
assert.equal(restored.revisit('KO123456').nextAction, 'claim-at-location');
assert.equal(restored.notice('KO123456'), null);
assert.equal(restored.claim('KO123456', {
  ownerId: 'wrong-owner',
}).reason, 'owner-not-verified');
assert.equal(restored.claim('KO123456', {
  ownerId: 'traveller-1',
  location: BAGGAGE_LOCATIONS.arrivalBelt,
}).rewardGranted, true);
assert.equal(restored.rewardStatus('KO123456').granted, true);
assert.equal(restored.claim('KO123456', {
  ownerId: 'traveller-1',
}).reason, 'already-claimed');
assert.equal(restored.accepted({ tag: 'KO123456', flight }).state, BAGGAGE_STATES.claimed);

restored.accepted({
  tag: 'KO999999',
  flight,
  ownerId: 'traveller-2',
  delegateCode: 'D-99',
  delegateExpiresAt: 2000,
});
now = 2000;
assert.equal(restored.claim('KO999999', {
  recipient: 'delegate',
  delegateCode: 'D-99',
}).reason, 'delegate-expired', 'delegate code expires at the exact boundary');
now = 3000;
assert.equal(restored.claim('KO999999', {
  recipient: 'delegate',
  delegateCode: 'D-99',
}).reason, 'delegate-expired');
assert.equal(restored.claim('KO999999', {
  ownerId: 'traveller-2',
}).ok, true);

const closed = restored.accepted({
  tag: 'KO-TOO-LATE',
  flight,
  acceptedAt: 3001,
  checkInClosesAt: 3000,
});
assert.equal(closed.ok, false);
assert.equal(closed.reason, 'intake-closed');
assert.equal(restored.size(), 2);

restored.accepted({ tag: 'KO-MOVED', flight });
const moved = restored.move('KO-MOVED', {
  location: BAGGAGE_LOCATIONS.recoveryDesk,
  reason: 'belt-closed',
});
assert.equal(moved.location, BAGGAGE_LOCATIONS.recoveryDesk);
assert.equal(restored.claim('KO-MOVED', {
  ownerId: 'traveller-1',
  location: BAGGAGE_LOCATIONS.arrivalBelt,
}).reason, 'wrong-location');

restored.accepted({ tag: 'KO-DELAY', flight });
assert.equal(restored.move('KO-DELAY', {
  location: BAGGAGE_LOCATIONS.alternateTerminal,
  until: 9000,
}).state, BAGGAGE_STATES.delayed);
assert.equal(restored.revisit('KO-DELAY').delayed, true);
now = 9000;
assert.equal(restored.revisit('KO-DELAY').canClaim, true);

for (let index = 0; index < 40; index += 1) {
  restored.move('KO-DELAY', {
    location: index % 2 ? BAGGAGE_LOCATIONS.recoveryDesk : BAGGAGE_LOCATIONS.alternateTerminal,
    reason: `reroute-${index}`,
  });
}
assert.equal(restored.exportState().find(row => row.tag === 'KO-DELAY').notifications.length, 32);

const noticePage = restored.pollNotices({ afterId: 0, limit: 2 });
assert.equal(noticePage.items.length, 2);
assert.equal(noticePage.hasMore, true);
assert.equal(restored.acknowledgeNotice(noticePage.items[0].id), true);
assert.equal(restored.acknowledgeNotice(noticePage.items[0].id), true);
assert.equal(restored.acknowledgeNotice(0), false);

const duplicate = createBaggageRecovery({ clock: () => now });
assert.equal(duplicate.restoreState(restored.exportState()), 4);
assert.equal(duplicate.restoreState(restored.exportState()), 0);
assert.equal(duplicate.rewardStatus('KO123456').granted, true);

assert.equal(restored.revisit('missing').found, false);
console.log('[PASS] baggage intake cutoff, delay notices, handoff, ownership, delegate expiry and one-time reward');

const perf = createBaggageRecovery({ clock: () => 5000, defaultReward: 10 });
const start = performance.now();
for (let index = 0; index < 5000; index += 1) {
  perf.accepted({
    tag: `PERF-${index}`,
    flight,
    ownerId: `owner-${index}`,
    rewardAmount: 10,
  });
}
const elapsed = performance.now() - start;
assert.equal(perf.size(), 5000);
assert.ok(elapsed < 1000, `5,000 baggage records took ${elapsed.toFixed(1)}ms`);
const payload = JSON.stringify(perf.exportState());
assert.ok(payload.length < 5_000_000, `snapshot grew to ${payload.length} bytes`);
console.log(`[PASS] 5,000-record insert and snapshot budget: ${elapsed.toFixed(1)}ms, ${payload.length} bytes`);
