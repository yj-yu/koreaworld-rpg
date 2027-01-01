import assert from 'node:assert/strict';
import { ACTIONS, STATIONS, freshState, encode, decode, reduce, shiftFor, evaluation } from '../public/railway/crew-duty-core-v2.js';

const completeDuty = () => {
  let state = freshState('daejeon');
  state = reduce(state, ACTIONS.SIGN_ON, { shiftId: shiftFor(STATIONS[0]).id });
  state = reduce(state, ACTIONS.ACCEPT);
  for (const ticket of ['general', 'transfer', 'child', 'transfer', 'general', 'child', 'child', 'general', 'transfer']) {
    state = reduce(state, ACTIONS.CHECK_TICKET, { ticket });
  }
  state = reduce(state, ACTIONS.GUIDE, { destination: 'transfer' });
  state = reduce(state, ACTIONS.REPORT_DELAY, { minutes: 5 });
  state = reduce(state, ACTIONS.HANDOVER, { note: '다음 승무원에게 지연 상황을 인계함' });
  return reduce(state, ACTIONS.FINISH);
};

const first = completeDuty();
assert.equal(first.history.length, 1);
assert.equal(first.history[0].delayMinutes, 5);
assert.equal(first.history[0].handedOver, true);
assert.equal(first.lastShiftSummary.grade, evaluation(first).grade);
const restored = decode(encode(first));
assert.deepEqual(restored.history, first.history);
assert.equal(restored.lastShiftSummary.id, first.lastShiftSummary.id);
const cancelled = reduce(restored, ACTIONS.CANCEL);
assert.deepEqual(cancelled.history, first.history);
console.log('railway duty journal: completed history, summary persistence and cancel preservation OK');
