import assert from 'node:assert/strict';
import { ACTIONS, STATIONS, VERSION, freshState, encode, decode, reduce, canReward, evaluation, stationAt, shiftFor } from '../public/railway/crew-duty-core-v2.js';

const run = (stationId = 'daejeon') => {
  let state = freshState(stationId);
  state = reduce(state, ACTIONS.SIGN_ON, { shiftId: shiftFor(STATIONS.find(s => s.id === stationId)).id });
  state = reduce(state, ACTIONS.ACCEPT);
  return state;
};
let state = run();
assert.equal(VERSION, 3);
assert.equal(state.phase, 'on-board');
const expected = ['general', 'transfer', 'child', 'transfer', 'general', 'child', 'child', 'general', 'transfer'];
for (const ticket of expected) state = reduce(state, ACTIONS.CHECK_TICKET, { ticket });
assert.equal(state.phase, 'service-check');
assert.equal(state.checked, 9);
assert.equal(state.correctChecks, 9);
assert.equal(state.checkpoints.length, 3);
assert.deepEqual(state.checkpoints.map(x => x.segment), [0, 1, 2]);
for (const destination of ['transfer', 'board', 'board']) state = reduce(state, ACTIONS.GUIDE, { destination });
assert.equal(state.correctGuidance, 3);
const duplicate = reduce(state, ACTIONS.GUIDE, { destination: 'transfer' });
assert.equal(duplicate.guided, 3);
state = reduce(state, ACTIONS.REPORT_DELAY, { minutes: 20 });
assert.equal(state.phase, 'delay-report');
state = reduce(state, ACTIONS.HANDOVER, { note: '다음 승무원에게 지연과 승객 상황을 인계함' });
assert.equal(state.handedOver, true);
state = reduce(state, ACTIONS.FINISH);
assert.equal(state.phase, 'off-duty');
assert.equal(state.completed, 1);
assert.equal(canReward(state), false);
assert.equal(decode(encode(state)).completed, 1);
assert.equal(decode(encode(state)).v, 3);

let wrong = run('busan');
wrong = reduce(wrong, ACTIONS.CHECK_TICKET, { ticket: 'transfer' });
assert.equal(wrong.correctChecks, 0);
const cancelled = reduce(wrong, ACTIONS.CANCEL);
assert.equal(cancelled.phase, 'off-duty');
assert.equal(cancelled.completed, 0);
assert.equal(cancelled.cancelled, 1);
assert.equal(cancelled.rewardedShifts.length, 0);

let restore = run('suncheon');
restore = reduce(restore, ACTIONS.CHECK_TICKET, { ticket: 'general' });
const restored = decode(encode(restore));
assert.equal(restored.phase, 'on-board');
assert.equal(restored.checked, 1);
assert.equal(restored.segmentIndex, 0);
assert.equal(restored.checkHistory.length, 1);
assert.equal(decode(JSON.stringify({ ...restore, v: 2 })).v, 3);

let noReport = run();
for (const ticket of expected) noReport = reduce(noReport, ACTIONS.CHECK_TICKET, { ticket });
noReport = reduce(noReport, ACTIONS.REPORT_DELAY, { minutes: 0 });
assert.equal(noReport.phase, 'service-check');
noReport = reduce(noReport, ACTIONS.GUIDE, { destination: 'transfer' });
assert.equal(noReport.phase, 'service-check');

const duplicateReward = { ...state, rewardedShifts: [state.shiftId] };
assert.equal(canReward(duplicateReward), false);
assert.equal(stationAt(36.3327, 127.4348).id, 'daejeon');
assert.equal(stationAt(0, 0), null);
assert.equal(evaluation(state).checks, '9/9');
assert.equal(evaluation(state).guidance, '3/3');
assert.equal(decode('{bad-json'), null);
console.log('railway crew duty v3: playable roster, boarding, section checkpoints, guidance guard, delay handover, cancel, restore and reward guards OK');