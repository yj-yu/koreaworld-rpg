import assert from 'node:assert/strict';
import { BAGGAGE_STATES, createBaggageRecovery } from '../public/airports/baggage-recovery.js';

let now = 1000;
const bags = createBaggageRecovery({ clock: () => now });
const flight = { slot: 4, number: 'KW12', dest: { code: 'RSU' } };

const first = bags.accepted({ tag: 'KO123456', flight });
assert.equal(first.state, BAGGAGE_STATES.accepted);
assert.equal(bags.size(), 1);
assert.equal(bags.revisit('KO123456').canClaim, true);

bags.delay('KO123456', { until: 5000, reason: 'belt-delay' });
assert.equal(bags.revisit('KO123456').delayed, true);
assert.equal(bags.claim('KO123456').reason, 'delayed');

now = 5000;
const returned = bags.revisit('KO123456');
assert.equal(returned.canClaim, true);
assert.equal(returned.record.reason, null);
assert.equal(bags.claim('KO123456').ok, true);
assert.equal(bags.claim('KO123456').reason, 'already-claimed');

// A late callback or a second terminal visit cannot create a second claim.
assert.equal(bags.accepted({ tag: 'KO123456', flight }).state, BAGGAGE_STATES.claimed);
assert.equal(bags.revisit('missing').found, false);
console.log('[PASS] baggage recovery preserves delayed and revisited claims');
