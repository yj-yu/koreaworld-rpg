import assert from 'node:assert/strict';
import { createBaggageRecovery } from '../public/airports/baggage-recovery.js';
import { BAGGAGE_FLOW_STEPS, createBaggageRecoveryFlow } from '../public/airports/baggage-recovery-flow.js';

let now = 2_000;
const recovery = createBaggageRecovery({ clock: () => now, defaultReward: 30 });
const flow = createBaggageRecoveryFlow({ recovery, clock: () => now });

recovery.accepted({
  tag: 'KW12-TIMELINE',
  ownerId: 'player',
  location: 'arrival-belt',
  acceptedAt: now,
  handoffAt: [10, 20],
});

let screen = flow.begin({ tag: 'KW12-TIMELINE', returning: true, context: { allowDelay: true } });
assert.equal(screen.notifications.length, 0);

const delayed = flow.choose('KW12-TIMELINE', 'delay', {
  until: now + 45,
  reason: 'belt-transfer',
  handoffAt: [12, 22],
});
assert.equal(delayed.step, BAGGAGE_FLOW_STEPS.waiting);
assert.deepEqual(delayed.notifications.map(item => item.kind), ['delay']);

const moved = flow.choose('KW12-TIMELINE', 'move', {
  newLocation: 'baggage-desk',
  until: now + 45,
  reason: 'desk-relocation',
  handoffAt: [14, 24],
});
assert.equal(moved.step, BAGGAGE_FLOW_STEPS.waiting);
assert.deepEqual(moved.notifications.map(item => item.kind), ['delay', 'location-change']);

const saved = recovery.exportState();
const restored = createBaggageRecovery({ clock: () => now });
assert.equal(restored.restoreState(saved), 1);
const resumedFlow = createBaggageRecoveryFlow({ recovery: restored, clock: () => now });
const resumed = resumedFlow.revisit('KW12-TIMELINE', now);
assert.deepEqual(resumed.notifications.map(item => item.kind), ['delay', 'location-change']);
assert.deepEqual(resumed.record.handoffAt, [14, 24]);

now += 45;
assert.equal(resumedFlow.choose('KW12-TIMELINE', 'owner', {
  ownerId: 'player',
  location: 'baggage-desk',
}).rewardGranted, true);
assert.equal(resumedFlow.choose('KW12-TIMELINE', 'owner', {
  ownerId: 'player',
  location: 'baggage-desk',
}).reason, 'already-claimed');
assert.equal(restored.rewardStatus('KW12-TIMELINE').granted, true);

console.log('[PASS] KW12 notification timeline survives delay, reroute, save/re-entry and duplicate claim');
