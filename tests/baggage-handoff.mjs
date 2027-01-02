import assert from 'node:assert/strict';
import { baggageHandoffDistance, baggageHandoffPoint } from '../public/airports/baggage-handoff.js';

const view = {
  spots: [
    { kind: 'counter', d: -30, k: 12, y: 0 },
    { kind: 'drop', d: 18, k: 12, y: 0 },
    { kind: 'counter', d: 44, k: 12, y: 0 },
    { kind: 'counter', d: 5, k: 12, y: 2 },
  ],
};
const belt = [-6, 0];
assert.deepEqual(baggageHandoffPoint('arrival-belt', view, belt), belt);
assert.deepEqual(baggageHandoffPoint('baggage-desk', view, belt), [-30, 12]);
assert.deepEqual(baggageHandoffPoint('alternate-terminal', view, belt), [44, 12]);
assert.ok(baggageHandoffDistance('alternate-terminal', view, belt) >
  baggageHandoffDistance('baggage-desk', view, belt));
assert.deepEqual(
  baggageHandoffPoint('baggage-desk', { spots: [] }, belt),
  belt,
  'cached/legacy terminal falls back to the physical belt',
);
assert.equal(baggageHandoffDistance('baggage-desk', { spots: [] }, null), 0);
console.log('[PASS] baggage handoff locations resolve to real terminal targets and preserve legacy fallback');
