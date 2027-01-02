import assert from 'node:assert/strict';
import { BAGGAGE_LOCATIONS, BAGGAGE_STATES, createBaggageRecovery } from '../public/airports/baggage-recovery.js';
import { BAGGAGE_FLOW_STEPS, canClaimAtScene, createBaggageRecoveryFlow } from '../public/airports/baggage-recovery-flow.js';

let now = 1000;
const recovery = createBaggageRecovery({ clock: () => now, defaultReward: 30 });
const flow = createBaggageRecoveryFlow({ recovery, clock: () => now });

recovery.accepted({
  tag: 'KW12-FLOW',
  flight: { slot: 9, number: 'KW12', dest: { code: 'RSU' } },
  ownerId: 'player',
  delegateCode: 'D-12',
  delegateExpiresAt: 8000,
  location: BAGGAGE_LOCATIONS.arrivalBelt,
});

let screen = flow.begin({ tag: 'KW12-FLOW', context: { allowDelay: true } });
assert.equal(screen.step, BAGGAGE_FLOW_STEPS.choice);
assert.deepEqual(screen.options.map(item => item.id), ['delay', 'owner', 'delegate', 'move', 'cancel']);

let delayed = flow.choose('KW12-FLOW', 'delay');
assert.equal(delayed.step, BAGGAGE_FLOW_STEPS.waiting);
assert.equal(delayed.reason, 'player-reported-delay');
assert.equal(flow.revisit('KW12-FLOW').options.some(item => item.id === 'cancel'), true);

const cancelled = flow.choose('KW12-FLOW', 'cancel');
assert.equal(cancelled.step, BAGGAGE_FLOW_STEPS.cancelled);
assert.equal(recovery.revisit('KW12-FLOW').cancelled, true);
assert.equal(flow.choose('KW12-FLOW', 'owner').reason, 'cancelled');

recovery.accepted({
  tag: 'KW12-MOVE',
  flight: { slot: 10, number: 'KW13', dest: { code: 'CJU' } },
  ownerId: 'player',
  rewardAmount: 30,
});
const moved = flow.begin({ tag: 'KW12-MOVE' });
const movedResult = flow.choose('KW12-MOVE', 'move', {
  newLocation: BAGGAGE_LOCATIONS.recoveryDesk,
});
assert.equal(moved.step, BAGGAGE_FLOW_STEPS.choice);
assert.equal(movedResult.location, BAGGAGE_LOCATIONS.recoveryDesk);
assert.equal(recovery.claim('KW12-MOVE', {
  ownerId: 'player',
  location: BAGGAGE_LOCATIONS.arrivalBelt,
}).reason, 'wrong-location');

const claimed = flow.choose('KW12-MOVE', 'owner', {
  ownerId: 'player',
  location: BAGGAGE_LOCATIONS.recoveryDesk,
});
assert.equal(claimed.step, BAGGAGE_FLOW_STEPS.complete);
assert.equal(claimed.rewardGranted, true);
const duplicate = flow.choose('KW12-MOVE', 'owner', {
  ownerId: 'player',
  location: BAGGAGE_LOCATIONS.recoveryDesk,
});
assert.equal(duplicate.reason, 'already-claimed');
assert.equal(recovery.rewardStatus('KW12-MOVE').granted, true);
assert.equal(recovery.rewardStatus('KW12-MOVE').id, claimed.reward.id);

const saved = JSON.stringify(recovery.exportState());
const restored = createBaggageRecovery({ clock: () => now });
assert.equal(restored.restoreState(saved), 2);
assert.equal(restored.rewardStatus('KW12-MOVE').id, claimed.reward.id);
assert.equal(restored.revisit('KW12-FLOW').cancelled, true);

now = 9000;
assert.equal(restored.claim('KW12-FLOW', { ownerId: 'player' }).reason, 'cancelled');
console.log('[PASS] flow choices, delayed cancellation, moved handoff, restore and one-time reward');


const sceneBag = { at: [10, 20] };
assert.equal(canClaimAtScene({
  action: 'owner', bag: sceneBag, sceneBag, x: 10, z: 20,
}), true);
assert.equal(canClaimAtScene({
  action: 'delegate', bag: sceneBag, sceneBag, x: 13.19, z: 20,
}), true);
assert.equal(canClaimAtScene({
  action: 'owner', bag: sceneBag, sceneBag, x: 13.2, z: 20,
}), false);
assert.equal(canClaimAtScene({
  action: 'owner', bag: sceneBag, sceneBag: { at: [10, 20] }, x: 10, z: 20,
}), false);
assert.equal(canClaimAtScene({
  action: 'move', bag: null, sceneBag: null, x: NaN, z: NaN,
}), true);
console.log('[PASS] physical scene identity and proximity gate');


const duplicate = createBaggageRecovery({ clock: () => now, defaultReward: 30 });
const first = duplicate.accepted({
  tag: 'KW12-DUP',
  ownerId: 'player',
  flight: { terminal: 'GMPINTL', slot: 3, number: 'KW003', dest: { code: 'CJU' } },
  acceptedAt: now,
  location: 'arrival-belt',
});
now += 100;
const repeated = duplicate.accepted({
  tag: 'KW12-DUP',
  ownerId: 'player',
  flight: { terminal: 'GMPINTL', slot: 3, number: 'KW003', dest: { code: 'CJU' } },
  acceptedAt: now,
  location: 'baggage-desk',
});
assert.equal(repeated.acceptedAt, first.acceptedAt);
assert.equal(repeated.location, 'arrival-belt');
assert.equal(duplicate.activeFor('player', 'GMPINTL').tag, 'KW12-DUP');
assert.equal(duplicate.activeFor('player', 'ICN-T1'), null);
console.log('[PASS] duplicate intake is idempotent and saved baggage is terminal-scoped');


// A second rendered desk invalidates the first token, and a paused dialog
// cannot submit an old claim after the short-lived capability expires.
const sessionRecovery = createBaggageRecovery({ clock: () => now, defaultReward: 30 });
const sessionFlow = createBaggageRecoveryFlow({ recovery: sessionRecovery, clock: () => now, deskTtlMs: 500 });
sessionRecovery.accepted({ tag: 'KW12-DESK', ownerId: 'player', rewardAmount: 30 });
const firstDesk = sessionFlow.openDesk({ tag: 'KW12-DESK', now });
const secondDesk = sessionFlow.openDesk({ tag: 'KW12-DESK', now });
assert.equal(sessionFlow.submitDesk(firstDesk.token, 'owner', { ownerId: 'player', now }).reason, 'unknown-desk-session');
now += 501;
const expiredDesk = sessionFlow.submitDesk(secondDesk.token, 'owner', { ownerId: 'player', now });
assert.equal(expiredDesk.reason, 'desk-expired');
assert.equal(sessionRecovery.rewardStatus('KW12-DESK').granted, false);
console.log('[PASS] one active desk token per bag and expired dialog rejection');
