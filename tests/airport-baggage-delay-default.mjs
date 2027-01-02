import assert from 'node:assert/strict';
import { BAGGAGE_DELAY_NOTICE_MS, BAGGAGE_FLOW_STEPS, createBaggageRecoveryFlow } from '../public/airports/baggage-recovery-flow.js';
import { createBaggageRecovery } from '../public/airports/baggage-recovery.js';

let now = 50_000;
const recovery = createBaggageRecovery({ clock: () => now, defaultReward: 30 });
const flow = createBaggageRecoveryFlow({ recovery, clock: () => now });
recovery.accepted({
  tag: 'KW12-DELAY-DEFAULT',
  ownerId: 'player',
  location: 'arrival-belt',
  acceptedAt: now,
  handoffAt: [10, 20],
});

const opened = flow.begin({ tag: 'KW12-DELAY-DEFAULT', context: { allowDelay: true } });
assert.ok(opened.options.some(item => item.id === 'delay' && item.enabled));

// This is the payload produced by the actual desk action: no custom until.
// It must use the product's 45-second return window.
const delayed = flow.choose('KW12-DELAY-DEFAULT', 'delay', {
  reason: 'belt-transfer',
  handoffAt: [12, 22],
});
assert.equal(delayed.step, BAGGAGE_FLOW_STEPS.waiting);
assert.equal(delayed.record.availableAt, now + BAGGAGE_DELAY_NOTICE_MS);
assert.equal(delayed.notice.until, now + BAGGAGE_DELAY_NOTICE_MS);

now += BAGGAGE_DELAY_NOTICE_MS - 1;
assert.equal(flow.revisit('KW12-DELAY-DEFAULT').step, BAGGAGE_FLOW_STEPS.waiting);
now += 1;
assert.equal(flow.revisit('KW12-DELAY-DEFAULT').step, BAGGAGE_FLOW_STEPS.choice);
const claim = flow.choose('KW12-DELAY-DEFAULT', 'owner', {
  ownerId: 'player',
  location: 'baggage-desk',
});
assert.equal(claim.step, BAGGAGE_FLOW_STEPS.complete);
assert.equal(claim.rewardGranted, true);
assert.equal(flow.choose('KW12-DELAY-DEFAULT', 'owner', {
  ownerId: 'player',
  location: 'baggage-desk',
}).reason, 'already-claimed');

console.log('[PASS] KW12 default desk delay keeps the 45-second return window through revisit and duplicate-claim guard');
