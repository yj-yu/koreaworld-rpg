import assert from 'node:assert/strict';
import { ACTIONS, STATIONS, freshState, encode, decode, reduce, canReward, evaluation, shiftFor } from '../public/railway/crew-duty-core-v3.js';

const start = (stationId = 'daejeon', shiftId = null) => {
  let s = freshState(stationId);
  s = reduce(s, ACTIONS.SIGN_ON, { shiftId: shiftId || shiftFor(STATIONS.find(x => x.id === stationId)).id });
  return reduce(s, ACTIONS.ACCEPT);
};
const ticketRun = (stationId = 'daejeon') => {
  let s = start(stationId);
  const tickets = ['general', 'transfer', 'child', 'transfer', 'general', 'child', 'child', 'general', 'transfer'];
  const seats = ['2A', '5C', '7D'];
  for (let i = 0; i < tickets.length; i++) s = reduce(s, ACTIONS.CHECK_TICKET, { ticket: tickets[i], seat: seats[i % 3] });
  return s;
};

let state = ticketRun();
assert.equal(state.phase, 'service-check');
assert.equal(state.checked, 9);
assert.equal(state.correctChecks, 9);
assert.equal(state.seatConflicts, 0);
state = reduce(state, ACTIONS.CHANGE_TRAIN, { trainId: 'KTX 901' });
assert.equal(state.trainChanged, true);
assert.equal(state.delayMinutes, 8);
state = reduce(state, ACTIONS.REPORT_DELAY, { minutes: 5 });
assert.equal(state.delayMinutes, 13);
state = reduce(state, ACTIONS.HANDOVER, { note: '지연 13분, 열차 변경과 승객 좌석 확인 완료' });
assert.equal(state.handedOver, true);
state = reduce(state, ACTIONS.FINISH);
assert.equal(state.phase, 'off-duty');
assert.equal(state.completed, 1);
assert.equal(canReward(state), false);

let conflict = start();
conflict = reduce(conflict, ACTIONS.CHECK_TICKET, { ticket: 'general', seat: '5C' });
assert.equal(conflict.seatConflicts, 1);
assert.equal(conflict.correctChecks, 0);
assert.match(conflict.lastResult, /좌석 중복/);

let wrongHandover = ticketRun('busan');
wrongHandover = reduce(wrongHandover, ACTIONS.REPORT_DELAY, { minutes: 0 });
wrongHandover = reduce(wrongHandover, ACTIONS.HANDOVER, { note: '승객 상황만 전달' });
assert.equal(wrongHandover.handedOver, false);
assert.equal(wrongHandover.phase, 'complete');
assert.equal(wrongHandover.handoverAttempts, 1);

let cancelled = reduce(start('suncheon'), ACTIONS.CANCEL);
assert.equal(cancelled.phase, 'off-duty');
assert.equal(cancelled.completed, 0);
assert.equal(cancelled.rewardedShifts.length, 0);

let restored = decode(encode(reduce(start('dongdaegu'), ACTIONS.CHANGE_TRAIN, { trainId: 'SRT 700' })));
assert.equal(restored.v, 3);
assert.equal(restored.trainChanged, true);
assert.equal(restored.trainId, 'SRT 700');
assert.equal(restored.phase, 'on-board');
assert.equal(decode('{bad-json'), null);

const secondShift = STATIONS.find(x => x.id === 'daejeon').shifts[1];
assert.equal(shiftFor(STATIONS.find(x => x.id === 'daejeon'), secondShift.id).train, 'KTX 223');
assert.equal(evaluation(state).checks, '9/9');
console.log('railway crew duty v3: roster selection, train change, carriage tickets, seat conflict, delay handover, cancel, restore and reward guards OK');
