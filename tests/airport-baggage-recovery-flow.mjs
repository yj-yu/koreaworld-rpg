import assert from 'node:assert/strict';
import {
  BAGGAGE_DELAY_NOTICE_MS,
  BAGGAGE_FLOW_STEPS,
  createBaggageRecoveryFlow,
} from '../public/airports/baggage-recovery-flow.js';
import { BAGGAGE_LOCATIONS, createBaggageRecovery } from '../public/airports/baggage-recovery.js';

let now = 1000;
const flight = { slot: 12, number: 'KW12', dest: { code: 'RSU' } };
const recovery = createBaggageRecovery({ clock: () => now, defaultReward: 30 });
const flow = createBaggageRecoveryFlow({ recovery, clock: () => now });

recovery.accepted({
  tag: 'FLOW-1',
  flight,
  ownerId: 'owner-1',
  delegateCode: 'delegate-1',
});
let screen = flow.begin({ tag: 'FLOW-1' });
assert.equal(screen.step, BAGGAGE_FLOW_STEPS.choice);
assert.deepEqual(screen.options.map(item => item.id), ['owner', 'delegate', 'move', 'cancel']);
assert.equal(screen.options[0].label.ko, '본인이 수하물 찾기');
assert.equal(screen.options[0].label.en, 'Claim the bag yourself');

recovery.delay('FLOW-1', { until: 5000, reason: 'belt-delay' });
screen = flow.revisit('FLOW-1');
assert.equal(screen.step, BAGGAGE_FLOW_STEPS.waiting);
assert.equal(screen.options[0].id, 'wait');
assert.equal(flow.choose('FLOW-1', 'wait').step, BAGGAGE_FLOW_STEPS.waiting);

now = 5000;
screen = flow.revisit('FLOW-1');
assert.equal(screen.step, BAGGAGE_FLOW_STEPS.choice);
assert.equal(flow.choose('FLOW-1', 'owner', {
  ownerId: 'wrong',
}).reason, 'owner-not-verified');
const claimed = flow.choose('FLOW-1', 'owner', {
  ownerId: 'owner-1',
  location: BAGGAGE_LOCATIONS.arrivalBelt,
});
assert.equal(claimed.step, BAGGAGE_FLOW_STEPS.complete);
assert.equal(claimed.rewardGranted, true);
assert.equal(flow.revisit('FLOW-1').step, BAGGAGE_FLOW_STEPS.complete);
assert.equal(flow.choose('FLOW-1', 'owner', { ownerId: 'owner-1' }).reason, 'already-claimed');

recovery.accepted({
  tag: 'FLOW-2',
  flight,
  ownerId: 'owner-2',
  delegateCode: 'delegate-2',
});
assert.equal(flow.choose('FLOW-2', 'delegate', {
  delegateCode: 'bad',
}).reason, 'delegate-not-authorized');
const delegated = flow.choose('FLOW-2', 'delegate', {
  delegateCode: 'delegate-2',
  location: BAGGAGE_LOCATIONS.arrivalBelt,
});
assert.equal(delegated.step, BAGGAGE_FLOW_STEPS.complete);
assert.equal(delegated.record.claimedBy, 'delegate');

recovery.accepted({ tag: 'FLOW-3', flight });
const moved = flow.choose('FLOW-3', 'move', {
  newLocation: BAGGAGE_LOCATIONS.recoveryDesk,
});
assert.equal(moved.location, BAGGAGE_LOCATIONS.recoveryDesk);
assert.equal(flow.choose('FLOW-3', 'owner', {
  location: BAGGAGE_LOCATIONS.arrivalBelt,
}).reason, 'wrong-location');
assert.equal(flow.choose('FLOW-3', 'owner', {
  location: BAGGAGE_LOCATIONS.recoveryDesk,
}).step, BAGGAGE_FLOW_STEPS.complete);

recovery.accepted({ tag: 'FLOW-4', flight });
assert.equal(flow.choose('FLOW-4', 'cancel').step, BAGGAGE_FLOW_STEPS.cancelled);
assert.equal(flow.revisit('FLOW-4').step, BAGGAGE_FLOW_STEPS.cancelled);
assert.equal(flow.choose('FLOW-4', 'owner').reason, 'cancelled');

recovery.accepted({ tag: 'FLOW-5', flight, ownerId: 'owner-5' });
screen = flow.begin({ tag: 'FLOW-5', context: { allowDelay: true } });
assert.ok(screen.options.some(item => item.id === 'delay'));
const delayed = flow.choose('FLOW-5', 'delay', {
  location: BAGGAGE_LOCATIONS.recoveryDesk,
  reason: 'belt-delay',
});
assert.equal(delayed.step, BAGGAGE_FLOW_STEPS.waiting);
assert.equal(delayed.location, BAGGAGE_LOCATIONS.recoveryDesk);
const flow5Notice = recovery.pollNotices().items.find(item => item.tag === 'FLOW-5');
assert.equal(flow5Notice?.reason, 'belt-delay');
assert.equal(recovery.acknowledgeNotice(flow5Notice?.id), true);
assert.equal(recovery.pollNotices().items.some(item => item.tag === 'FLOW-5'), false);
assert.equal(flow.revisit('FLOW-5').step, BAGGAGE_FLOW_STEPS.waiting);
now += BAGGAGE_DELAY_NOTICE_MS;
assert.equal(flow.revisit('FLOW-5').step, BAGGAGE_FLOW_STEPS.choice);

assert.equal(flow.begin({ tag: 'MISSING' }).step, BAGGAGE_FLOW_STEPS.blocked);
console.log('[PASS] baggage entry, choices, results, revisit, delegate and location flow');
