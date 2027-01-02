import assert from 'node:assert/strict';
import { BAGGAGE_DELAY_NOTICE_MS } from '../public/airports/baggage-recovery-flow.js';
import { createBaggageRecovery } from '../public/airports/baggage-recovery.js';
import { baggageHandoffTarget, baggageLocationLabel, createBaggageRecoveryFlow } from '../public/airports/baggage-recovery-flow.js';

let now = 1000;
const recovery = createBaggageRecovery({ clock: () => now, defaultReward: 30 });
const flow = createBaggageRecoveryFlow({ recovery, clock: () => now });
const accepted = recovery.accepted({
  tag: 'KW12-SEOUL-01',
  ownerId: 'player',
  delegateCode: 'DELEGATE-01',
  delegateExpiresAt: 10000,
  checkInClosesAt: 900,
  acceptedAt: 100,
  handoffAt: [12, 18],
  rewardAmount: 30,
});
assert.equal(accepted.state, 'accepted');
assert.equal(accepted.handoffAt[0], 12);
assert.equal(recovery.accepted({ tag: 'KW12-SEOUL-01', ownerId: 'player' }).state, 'accepted', 'duplicate intake is idempotent');

const first = flow.revisit('KW12-SEOUL-01');
assert.equal(first.step, 'choice');
const moved = flow.choose('KW12-SEOUL-01', 'move', {
  newLocation: 'baggage-desk',
  handoffAt: [44, 55],
});
assert.equal(moved.step, 'choice');
assert.deepEqual(moved.record.handoffAt, [44, 55]);
assert.deepEqual(baggageHandoffTarget(moved.record).point, [44, 55]);
assert.equal(baggageLocationLabel('baggage-desk'), '수하물 인수 데스크');
assert.equal(baggageLocationLabel('baggage-desk', true), 'baggage recovery desk');
assert.equal(baggageLocationLabel('unknown'), 'unknown');

const saved = recovery.exportState();
const restored = createBaggageRecovery({ clock: () => now });
restored.restoreState(saved);
const restoredFlow = createBaggageRecoveryFlow({ recovery: restored, clock: () => now });
const afterReload = restoredFlow.revisit('KW12-SEOUL-01');
assert.equal(afterReload.location, 'baggage-desk');
assert.deepEqual(afterReload.record.handoffAt, [44, 55]);

const delayed = restoredFlow.choose('KW12-SEOUL-01', 'delay', { reason: 'belt-transfer', handoffAt: [44, 55] });
assert.equal(delayed.step, 'waiting');
assert.equal(delayed.notice.reason, 'belt-transfer');
const wait = restoredFlow.choose('KW12-SEOUL-01', 'wait');
assert.equal(wait.step, 'waiting');
now = 1000 + BAGGAGE_DELAY_NOTICE_MS;
const blocked = restoredFlow.choose('KW12-SEOUL-01', 'owner', { ownerId: 'player', location: 'baggage-desk' });
assert.equal(blocked.reason, 'stale-request');
assert.equal(restoredFlow.revisit('KW12-SEOUL-01').step, 'choice');

now = 6000;
const claimed = restoredFlow.choose('KW12-SEOUL-01', 'delegate', {
  delegateCode: 'DELEGATE-01',
  location: 'baggage-desk',
});
assert.equal(claimed.step, 'complete');
assert.equal(claimed.rewardGranted, true);
const again = restoredFlow.choose('KW12-SEOUL-01', 'delegate', {
  delegateCode: 'DELEGATE-01',
  location: 'baggage-desk',
});
assert.equal(again.reason, 'already-claimed');
assert.equal(restored.status('KW12-SEOUL-01').reward.granted, true);
console.log('[PASS] KW12 handoff route, save/reload, delay notice, delegate claim and one-time reward');
