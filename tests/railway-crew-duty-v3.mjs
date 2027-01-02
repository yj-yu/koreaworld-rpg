import assert from 'node:assert/strict';
import { ACTIONS, STATIONS, freshState, encode, decode, reduce, canReward, evaluation, stationAt, shiftFor } from '../public/railway/crew-duty-core-v3.js';

const start = (stationId = 'daejeon', shiftId) => {
  let state = freshState(stationId);
  state = reduce(state, ACTIONS.SIGN_ON, { shiftId: shiftId || shiftFor(STATIONS.find(s => s.id === stationId)).id });
  return reduce(state, ACTIONS.ACCEPT);
};
const tickets = [['general', 'transfer', 'child'], ['transfer', 'general', 'child'], ['child', 'general', 'transfer']];

let state = start();
assert.equal(state.phase, 'on-board');
for (const section of tickets) {
  for (const ticket of section) state = reduce(state, ACTIONS.CHECK_TICKET, { ticket });
  if (state.segmentIndex < 2) {
    assert.equal(state.phase, 'section-review');
    state = reduce(state, ACTIONS.GUIDE, { destination: 'transfer' });
    state = reduce(state, ACTIONS.ADVANCE_SEGMENT);
  }
}
assert.equal(state.phase, 'service-check');
assert.equal(state.checked, 9);
assert.equal(state.correctChecks, 9);
assert.deepEqual(state.sectionHandoffs, [0, 1]);
state = reduce(state, ACTIONS.GUIDE, { destination: 'transfer' });
state = reduce(state, ACTIONS.REPORT_DELAY, { minutes: 20 });
assert.equal(state.phase, 'delay-report');
state = reduce(state, ACTIONS.HANDOVER, { note: '지연 시각과 승객 상황을 다음 승무원에게 인계함' });
assert.equal(state.handedOver, true);
state = reduce(state, ACTIONS.FINISH);
assert.equal(state.phase, 'off-duty');
assert.equal(state.completed, 1);
assert.equal(canReward(state), false);
assert.equal(decode(encode(state)).completed, 1);
assert.equal(decode(encode(state)).sectionHandoffs.length, 2);

let wrong = start('busan');
wrong = reduce(wrong, ACTIONS.CHECK_TICKET, { ticket: 'transfer' });
assert.equal(wrong.correctChecks, 0);
assert.equal(reduce(wrong, ACTIONS.CANCEL).phase, 'off-duty');

let restored = reduce(start('suncheon'), ACTIONS.CHECK_TICKET, { ticket: 'general' });
restored = decode(encode(restored));
assert.equal(restored.phase, 'on-board');
assert.equal(restored.checked, 1);
assert.equal(restored.segmentIndex, 0);
assert.equal(restored.passengerIndex, 1);

let short = start();
for (const section of tickets) {
  for (const ticket of section) short = reduce(short, ACTIONS.CHECK_TICKET, { ticket });
  if (short.segmentIndex < 2) short = reduce(short, ACTIONS.ADVANCE_SEGMENT);
}
short = reduce(short, ACTIONS.REPORT_DELAY, { minutes: 5 });
short = reduce(short, ACTIONS.HANDOVER, { note: '지연만 기록함' });
assert.equal(short.handedOver, false);
assert.equal(short.phase, 'complete');

let zeroDelay = start();
for (const section of tickets) for (const ticket of section) zeroDelay = reduce(zeroDelay, ACTIONS.CHECK_TICKET, { ticket });
zeroDelay = reduce(zeroDelay, ACTIONS.REPORT_DELAY, { minutes: 0 });
zeroDelay = reduce(zeroDelay, ACTIONS.HANDOVER, { note: '승객 상황과 지연 없음 인계' });
assert.equal(zeroDelay.handedOver, true);

const secondRoster = reduce(freshState('daejeon'), ACTIONS.SIGN_ON, { shiftId: 'daejeon-evening-v3' });
assert.equal(canReward({ ...secondRoster, rewardedShifts: [state.shiftId] }), true, 'a different roster remains rewardable');

const duplicate = { ...state, rewardedShifts: [state.shiftId] };
assert.equal(canReward(duplicate), false);
assert.equal(stationAt(36.3327, 127.4348).id, 'daejeon');
assert.equal(stationAt(0, 0), null);
assert.equal(evaluation(state).sections, '2/2');
assert.equal(decode('{bad-json'), null);
console.log('railway crew duty v3: roster, boarding, section gates, guidance, delay handover, cancel, restore and one-time reward guards OK');
