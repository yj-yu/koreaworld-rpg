import assert from 'node:assert/strict';
import { BAGGAGE_STATES, createBaggageRecovery } from '../public/airports/baggage-recovery.js';

let now = 1000;
const flight = { slot: 4, number: 'KW12', dest: { code: 'RSU' } };
const bags = createBaggageRecovery({ clock: () => now });

const first = bags.accepted({ tag: 'KO123456', flight });
assert.equal(first.state, BAGGAGE_STATES.accepted);
assert.equal(first.flight.to, 'RSU');
assert.equal(bags.size(), 1);
assert.equal(bags.revisit('KO123456').canClaim, true);

bags.delay('KO123456', { until: 5000, reason: 'belt-delay' });
assert.equal(bags.revisit('KO123456').delayed, true);
assert.equal(bags.claim('KO123456').reason, 'delayed');

const savedWhileDelayed = JSON.stringify(bags.exportState());
const restored = createBaggageRecovery({ clock: () => now });
assert.equal(restored.restoreState(savedWhileDelayed), 1);
assert.equal(restored.revisit('KO123456').delayed, true);

now = 5000;
const returned = restored.revisit('KO123456');
assert.equal(returned.canClaim, true);
assert.equal(returned.record.reason, null);
assert.equal(restored.claim('KO123456').ok, true);
assert.equal(restored.claim('KO123456').reason, 'already-claimed');
assert.equal(restored.accepted({ tag: 'KO123456', flight }).state, BAGGAGE_STATES.claimed);

restored.accepted({ tag: 'KO999999', flight });
assert.equal(restored.cancel('KO999999', { reason: 'flight-change' }).state, BAGGAGE_STATES.cancelled);
assert.equal(restored.revisit('KO999999').cancelled, true);
assert.equal(restored.claim('KO999999').reason, 'cancelled');
assert.equal(restored.accepted({ tag: 'KO999999', flight }).state, BAGGAGE_STATES.cancelled);

assert.equal(restored.revisit('missing').found, false);
console.log('[PASS] baggage recovery preserves delay, save/restore, cancellation and one-time claims');
