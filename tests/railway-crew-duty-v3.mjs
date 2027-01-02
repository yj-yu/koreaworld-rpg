import assert from 'node:assert/strict';
import { ACTIONS, STATIONS, freshState, encode, decode, reduce, canReward, evaluation, stationAt, shiftFor } from '../public/railway/crew-duty-core-v3.js';

const run = (stationId = 'daejeon') => {
  let state = freshState(stationId);
  state = reduce(state, ACTIONS.SIGN_ON, { shiftId: shiftFor(STATIONS.find(s => s.id === stationId)).id });
  state = reduce(state, ACTIONS.ACCEPT);
  return state;
};
let state = run();
assert.equal(state.phase, 'on-board');
const expected = ['general', 'transfer', 'child', 'transfer', 'general', 'child', 'child', 'general', 'transfer'];
for (const ticket of expected) state = reduce(state, ACTIONS.CHECK_TICKET, { ticket });
assert.equal(state.phase, 'service-check');
assert.equal(state.checked, 9);
assert.equal(state.correctChecks, 9);
for (const destination of ['board', 'board', 'board', 'transfer', 'board', 'board', 'board', 'board', 'board']) state = reduce(state, ACTIONS.GUIDE, { destination });
assert.equal(state.guided, 9);
assert.equal(state.correctGuidance, 7);
assert.equal(state.segmentHandoffs, 3);
state = reduce(state, ACTIONS.REPORT_DELAY, { minutes: 20 });
assert.equal(state.phase, 'delay-report');
state = reduce(state, ACTIONS.HANDOVER, { note: '다음 승무원에게 지연을 인계함' });
assert.equal(state.handedOver, true);
state = reduce(state, ACTIONS.FINISH);
assert.equal(state.phase, 'off-duty');
assert.equal(state.completed, 1);
assert.equal(canReward(state), false);
assert.equal(decode(encode(state)).completed, 1);

let wrong = run('busan');
wrong = reduce(wrong, ACTIONS.CHECK_TICKET, { ticket: 'transfer' });
assert.equal(wrong.correctChecks, 0);
const cancelled = reduce(wrong, ACTIONS.CANCEL);
assert.equal(cancelled.phase, 'off-duty');
assert.equal(cancelled.completed, 0);
assert.equal(cancelled.rewardedShifts.length, 0);

let restore = run('suncheon');
restore = reduce(restore, ACTIONS.CHECK_TICKET, { ticket: 'general' });
const restored = decode(encode(restore));
assert.equal(restored.phase, 'on-board');
assert.equal(restored.checked, 1);
assert.equal(restored.segmentIndex, 0);

let blockedDelay = run();
for (const ticket of expected) blockedDelay = reduce(blockedDelay, ACTIONS.CHECK_TICKET, { ticket });
assert.equal(blockedDelay.phase, 'service-check');
blockedDelay = reduce(blockedDelay, ACTIONS.REPORT_DELAY, { minutes: 20 });
assert.equal(blockedDelay.phase, 'service-check');

let noReport = run();
for (const ticket of expected) noReport = reduce(noReport, ACTIONS.CHECK_TICKET, { ticket });
noReport = reduce(noReport, ACTIONS.HANDOVER, { note: '충분한 인계 메모' });
assert.equal(noReport.phase, 'service-check');
noReport = reduce(noReport, ACTIONS.REPORT_DELAY, { minutes: 0 });
noReport = reduce(noReport, ACTIONS.HANDOVER, { note: '짧음' });
assert.equal(noReport.handedOver, false);

const duplicate = { ...state, rewardedShifts: [state.shiftId] };
assert.equal(canReward(duplicate), false);
assert.equal(stationAt(36.3327, 127.4348).id, 'daejeon');
assert.equal(stationAt(0, 0), null);
assert.equal(evaluation(state).checks, '9/9');
assert.equal(evaluation(state).segments, '3/3');
assert.equal(decode('{bad-json'), null);
console.log('railway crew duty v2: roster, boarding, section checks, guidance, delay handover, cancel, restore and reward guards OK');
