import assert from 'node:assert/strict';
import { ACTIONS, STATIONS, freshState, encode, decode, reduce, canReward, evaluation, stationAt, shiftFor } from '../public/railway/crew-duty-core-v2.js';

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
state = reduce(state, ACTIONS.GUIDE, { destination: 'transfer' });
assert.equal(state.correctGuidance, 1);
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
assert.equal(decode('{bad-json'), null);
console.log('railway crew duty v2: roster, boarding, section checks, guidance, delay handover, cancel, restore and reward guards OK');


// KW24 follow-up: roster choice, short-note failure, persistence, and one-time reward guard.
const second = STATIONS.find(s => s.id === 'daejeon').shifts[1];
assert.ok(second, 'regional crew rooms expose a second roster');
let selected = freshState('daejeon');
selected = reduce(selected, ACTIONS.SIGN_ON, { shiftId: second.id });
assert.equal(selected.shiftId, second.id);
assert.match(shiftFor(STATIONS.find(s => s.id === 'daejeon'), selected.shiftId).route[0], /대전/);
let short = run('daejeon');
for (const ticket of expected) short = reduce(short, ACTIONS.CHECK_TICKET, { ticket });
short = reduce(short, ACTIONS.REPORT_DELAY, { minutes: 5 });
short = reduce(short, ACTIONS.HANDOVER, { note: '지연만 기록함' });
assert.equal(short.handedOver, false);
assert.equal(short.handoverNote, '지연만 기록함');
assert.equal(decode(encode(short)).handoverNote, '지연만 기록함');
let once = run('busan');
for (const ticket of expected) once = reduce(once, ACTIONS.CHECK_TICKET, { ticket });
once = reduce(once, ACTIONS.REPORT_DELAY, { minutes: 0 });
once = reduce(once, ACTIONS.HANDOVER, { note: '지연 시각과 승객 상황을 인계함' });
once = reduce(once, ACTIONS.FINISH);
assert.equal(canReward(once, once.shiftId), false, 'finished shift cannot pay a second time');
console.log('railway-crew-duty-v2 follow-up: ok');
