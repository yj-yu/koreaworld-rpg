import assert from 'node:assert/strict';
import { BAGGAGE_STATES, BAGGAGE_LOCATIONS, createBaggageRecovery } from '../public/airports/baggage-recovery.js';

let now = 1000;
const flight = { slot: 4, number: 'KW12', dest: { code: 'RSU' } };
const bags = createBaggageRecovery({ clock: () => now });

assert.equal(bags.accepted({
  tag: 'KO123456', flight, ownerId: 'traveller-1', delegateCode: 'D-4421',
}).state, BAGGAGE_STATES.accepted);
assert.equal(bags.revisit('KO123456').location, BAGGAGE_LOCATIONS.arrivalBelt);

bags.delay('KO123456', { until: 5000, reason: 'belt-delay' });
assert.equal(bags.notice('KO123456').kind, 'delay');
assert.equal(bags.claim('KO123456').reason, 'delayed');

const saved = JSON.stringify(bags.exportState());
const restored = createBaggageRecovery({ clock: () => now });
assert.equal(restored.restoreState(saved), 1);
assert.equal(restored.revisit('KO123456').delayed, true);

now = 5000;
assert.equal(restored.revisit('KO123456').canClaim, true);
assert.equal(restored.move('KO123456', {
  location: BAGGAGE_LOCATIONS.recoveryDesk, reason: 'belt-closed',
}).location, BAGGAGE_LOCATIONS.recoveryDesk);
assert.equal(restored.claim('KO123456', {
  ownerId: 'traveller-1', location: BAGGAGE_LOCATIONS.arrivalBelt,
}).reason, 'wrong-location');
assert.equal(restored.claim('KO123456', {
  recipient: 'delegate', delegateCode: 'bad', location: BAGGAGE_LOCATIONS.recoveryDesk,
}).reason, 'delegate-not-authorized');
assert.equal(restored.claim('KO123456', {
  recipient: 'delegate', delegateCode: 'D-4421', location: BAGGAGE_LOCATIONS.recoveryDesk,
}).rewardGranted, true);
assert.equal(restored.claim('KO123456', { recipient: 'delegate', delegateCode: 'D-4421' }).reason, 'already-claimed');
assert.equal(restored.accepted({ tag: 'KO123456', flight }).state, BAGGAGE_STATES.claimed);

restored.accepted({ tag: 'KO999999', flight });
assert.equal(restored.cancel('KO999999', { reason: 'flight-change' }).state, BAGGAGE_STATES.cancelled);
assert.equal(restored.claim('KO999999').reason, 'cancelled');
assert.equal(restored.accepted({ tag: 'KO999999', flight }).state, BAGGAGE_STATES.cancelled);

restored.accepted({ tag: 'KO-DELAY', flight });
assert.equal(restored.move('KO-DELAY', {
  location: BAGGAGE_LOCATIONS.alternateTerminal, until: 9000,
}).state, BAGGAGE_STATES.delayed);
assert.equal(restored.revisit('KO-DELAY').location, BAGGAGE_LOCATIONS.alternateTerminal);
assert.equal(restored.claim('KO-DELAY').reason, 'delayed');
now = 9000;
assert.equal(restored.revisit('KO-DELAY').canClaim, true);
assert.equal(restored.size(), 3);
assert.equal(restored.revisit('missing').found, false);
console.log('[PASS] baggage handoff, delay notice, delegated claim and one-time reward guard');
