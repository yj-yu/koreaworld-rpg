import assert from 'node:assert/strict';
import { BAGGAGE_LOCATIONS, createBaggageRecovery } from '../public/airports/baggage-recovery.js';
import { BAGGAGE_FLOW_STEPS, createBaggageRecoveryFlow } from '../public/airports/baggage-recovery-flow.js';

let now = 100;
const recovery = createBaggageRecovery({ clock: () => now, defaultReward: 30 });
const flow = createBaggageRecoveryFlow({ recovery, clock: () => now });
const flight = { slot: 4, number: 'KW04', dest: { code: 'RSU' } };

assert.equal(recovery.accepted({ tag: 'DESK-1', flight, ownerId: 'player', delegateCode: 'DELEGATE-1', acceptedAt: 100, checkInClosesAt: 120 }).state, 'accepted');
let screen = flow.begin({ tag: 'DESK-1' });
assert.equal(screen.step, BAGGAGE_FLOW_STEPS.choice);
assert.deepEqual(screen.options.map(item => item.id), ['owner', 'delegate', 'move', 'cancel']);

const moved = flow.choose('DESK-1', 'move', { newLocation: BAGGAGE_LOCATIONS.recoveryDesk });
assert.equal(moved.location, BAGGAGE_LOCATIONS.recoveryDesk);
assert.equal(flow.choose('DESK-1', 'owner', { ownerId: 'player', location: BAGGAGE_LOCATIONS.arrivalBelt }).reason, 'wrong-location');
assert.equal(flow.choose('DESK-1', 'owner', { ownerId: 'player', location: BAGGAGE_LOCATIONS.recoveryDesk }).rewardGranted, true);
assert.equal(flow.revisit('DESK-1').step, BAGGAGE_FLOW_STEPS.complete);
assert.equal(flow.choose('DESK-1', 'owner', { ownerId: 'player' }).reason, 'already-claimed');

recovery.accepted({ tag: 'DESK-2', flight, ownerId: 'player', delegateCode: 'DELEGATE-2', acceptedAt: 100 });
recovery.delay('DESK-2', { until: 300, reason: 'belt-delay' });
assert.equal(flow.revisit('DESK-2').step, BAGGAGE_FLOW_STEPS.waiting);
assert.equal(flow.choose('DESK-2', 'wait').step, BAGGAGE_FLOW_STEPS.waiting);
now = 300;
assert.equal(flow.revisit('DESK-2').step, BAGGAGE_FLOW_STEPS.choice);
assert.equal(flow.choose('DESK-2', 'delegate', { delegateCode: 'bad' }).reason, 'delegate-not-authorized');
assert.equal(flow.choose('DESK-2', 'delegate', { delegateCode: 'DELEGATE-2', location: BAGGAGE_LOCATIONS.arrivalBelt }).step, BAGGAGE_FLOW_STEPS.complete);

const saved = recovery.exportState();
const restored = createBaggageRecovery({ clock: () => now });
assert.equal(restored.restoreState(saved), 2);
assert.equal(restored.rewardStatus('DESK-1').granted, true);
assert.equal(restored.rewardStatus('DESK-2').granted, true);
assert.equal(restored.restoreState(saved), 0);
assert.equal(restored.claim('DESK-1', { ownerId: 'player' }).reason, 'already-claimed');

recovery.accepted({ tag: 'DESK-3', flight, acceptedAt: 300 });
assert.equal(flow.choose('DESK-3', 'cancel').step, BAGGAGE_FLOW_STEPS.cancelled);
assert.equal(flow.revisit('DESK-3').step, BAGGAGE_FLOW_STEPS.cancelled);
console.log('[PASS] KW12 terminal handoff, delay, move, delegate, restore and duplicate reward guards');