import assert from 'node:assert/strict';
import { BAGGAGE_LOCATIONS, BAGGAGE_STATES, createBaggageRecovery } from '../public/airports/baggage-recovery.js';

let now = 1_000;
const flight = { slot: 12, number: 'KW12', dest: { code: 'RSU' }, terminal: 'RSU-REGIONAL' };
const recovery = createBaggageRecovery({ clock: () => now, defaultReward: 30 });

recovery.accepted({
  tag: 'KW12-READY-MOVE',
  flight,
  ownerId: 'player',
  delegateCode: 'DELEGATE-READY',
  acceptedAt: now,
  handoffAt: [10, 20],
});
const delayed = recovery.delay('KW12-READY-MOVE', {
  until: now + 45_000,
  reason: 'belt-delay',
  handoffAt: [10, 20],
});
assert.equal(delayed.state, BAGGAGE_STATES.delayed);
now += 45_000;

// This is the direct runtime path used by a restored handoff desk. It must
// normalize the expired timer before moving the physical handoff.
const moved = recovery.move('KW12-READY-MOVE', {
  location: BAGGAGE_LOCATIONS.recoveryDesk,
  handoffAt: [30, 40],
  reason: 'desk-ready',
});
assert.equal(moved.state, BAGGAGE_STATES.accepted);
assert.equal(moved.location, BAGGAGE_LOCATIONS.recoveryDesk);
assert.deepEqual(moved.handoffAt, [30, 40]);
assert.equal(moved.notice.kind, 'location-change');

// The same state must survive a save/re-entry cycle and remain claimable only
// at the newly recorded desk, with one reward after a duplicate claim attempt.
const restored = createBaggageRecovery({ clock: () => now, defaultReward: 30 });
assert.equal(restored.restoreState(JSON.stringify(recovery.exportState())), 1);
assert.equal(restored.claim('KW12-READY-MOVE', {
  ownerId: 'player',
  location: BAGGAGE_LOCATIONS.arrivalBelt,
}).reason, 'wrong-location');
const claimed = restored.claim('KW12-READY-MOVE', {
  ownerId: 'player',
  location: BAGGAGE_LOCATIONS.recoveryDesk,
});
assert.equal(claimed.ok, true);
assert.equal(claimed.rewardGranted, true);
assert.equal(restored.claim('KW12-READY-MOVE', {
  ownerId: 'player',
  location: BAGGAGE_LOCATIONS.recoveryDesk,
}).reason, 'already-claimed');
assert.equal(restored.rewardStatus('KW12-READY-MOVE').granted, true);

// A traveller can leave before the belt timer expires. Re-entry and autosave
// must normalize the elapsed timer without requiring a stale desk window.
recovery.accepted({
  tag: 'KW12-REENTRY-READY',
  flight,
  ownerId: 'player',
  acceptedAt: now,
  handoffAt: [50, 60],
});
recovery.delay('KW12-REENTRY-READY', { until: now + 5_000, reason: 'late-belt' });
now += 5_000;
assert.equal(recovery.activeFor('player', 'RSU-REGIONAL').state, BAGGAGE_STATES.accepted);
const snapshot = recovery.exportState().find(row => row.tag === 'KW12-REENTRY-READY');
assert.equal(snapshot.state, BAGGAGE_STATES.accepted);
assert.equal(snapshot.notice, null);

console.log('[PASS] KW12 expired delay normalizes before direct reroute, re-entry and autosave');
