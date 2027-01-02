import assert from 'node:assert/strict';
import {
  empty, request, requestBatch, schedule, scheduleBatch, depart, display, extend, extendBundle, cancel, returnLoan, visit, restore, summary, bundleSummary, resumeLoanId,
} from './loan-relay-core.js';

const day = 86400000;
const at = n => n * day;
const input = {id:'gimhae-bronze-01', title:'Bronze mirror', owner:'Gimhae National Museum',
  origin:'Gimhae', destination:'Mokpo', requestedAt:at(1), dueAt:at(15)};

let state = empty('jeonnam');
assert.deepEqual(summary(state), {region:'jeonnam', total:0,
  counts:{requested:0, scheduled:0, inTransit:0, displayed:0, extended:0, returned:0, cancelled:0},
  visits:0, released:0, bundles:0, active:0});

state = request(state, input);
assert.equal(state.loans[0].state, 'requested');
assert.equal(request(state, input), null, 'duplicate requests must not create a second loan');
assert.equal(schedule(state, input.id, at(1), at(2), 'van-1').loans[0].state, 'scheduled');
assert.equal(schedule(state, input.id, at(1), at(2), 'van-1').loans[0].events.at(-1).arrivalAt, at(2));

// A cancellation before departure releases the reservation and cannot be displayed later.
let cancelled = schedule(state, input.id, at(1), at(2), 'van-1');
cancelled = cancel(cancelled, input.id, at(1.5), 'weather');
assert.equal(cancelled.loans[0].state, 'cancelled');
assert.equal(depart(cancelled, input.id, at(2)), null);
assert.deepEqual(cancelled.released.at(-1), {id:input.id, at:at(1.5), reason:'cancelled-before-departure', slot:'van-1'});
let cancelledBundle = empty('gyeongnam');
cancelledBundle = requestBatch(cancelledBundle, [input, {...input, id:'cancel-peer', title:'Peer'}]);
cancelledBundle = scheduleBatch(cancelledBundle, [input.id, 'cancel-peer'], at(1), at(2), 'van-1');
cancelledBundle = cancel(cancelledBundle, input.id, at(1.5), 'weather');
assert.deepEqual(cancelledBundle.released.at(-1).remainingLoanIds, ['cancel-peer'], 'bundle cancellation keeps the peer reservation');

state = schedule(state, input.id, at(1), at(2), 'van-1');
assert.equal(depart(state, input.id, at(0.5)), null, 'departure cannot happen before the booked slot');
state = depart(state, input.id, at(2));
assert.equal(display(state, input.id, at(1.5), 'south-gallery'), null, 'arrival must be complete');
state = display(state, input.id, at(3), 'south-gallery');
assert.equal(state.loans[0].state, 'displayed');
assert.equal(visit(state, input.id, 'school-7', at(4), 'visit-1').visits.length, 1);
state = visit(state, input.id, 'school-7', at(4), 'visit-1');
assert.equal(state.visits.length, 1, 'the same visitor token is idempotent');
state = extend(state, input.id, at(10), 5, 'regional school programme');
assert.equal(state.loans[0].dueAt, at(20));
assert.equal(extend(state, input.id, at(10), 10, 'too much'), null);
state = returnLoan(state, input.id, at(21), 'minor crate scuff');
assert.equal(state.loans[0].state, 'returned');
assert.equal(state.loans[0].events.at(-1).late, true);
assert.equal(state.released.length, 1);
assert.equal(visit(state, input.id, 'next-county', at(22), 'visit-2').visits.length, 2);

const encoded = JSON.stringify(state);
const restored = restore(encoded, 'jeonnam');
assert.deepEqual(restored, state, 'save/restore must preserve the completed relay');
assert.equal(restore(encoded, 'gyeongnam'), null, 'a region cannot restore another region');
assert.equal(restore('{bad', 'jeonnam'), null);
assert.equal(summary(state).counts.returned, 1);
assert.equal(resumeLoanId(state), input.id, 're-entry resumes the latest saved loan');

// Two same-route requests can share one schedule, but different destinations cannot.
let batchState = empty('gyeongnam');
const batchInputs = [
  {...input, id:'batch-a', origin:'Gimhae', destination:'Mokpo', requestedAt:at(1), dueAt:at(15)},
  {...input, id:'batch-b', title:'Stone vessel', origin:'Gimhae', destination:'Mokpo', requestedAt:at(1), dueAt:at(15)},
];
batchState = requestBatch(batchState, batchInputs);
assert.equal(batchState.loans.length, 2);
assert.equal(requestBatch(empty('gyeongnam'), [...batchInputs, {...batchInputs[1], id:'batch-c', destination:'Jinju'}]), null);
batchState = scheduleBatch(batchState, ['batch-a', 'batch-b'], at(2), at(3), 'sealed-van');
assert.equal(batchState.bundles.length, 1);
assert.deepEqual(bundleSummary(batchState, batchState.bundles[0].id).states, ['scheduled', 'scheduled']);
assert.equal(scheduleBatch(batchState, ['batch-a', 'batch-b'], at(2), at(3), 'other-van'), null);
batchState = depart(batchState, 'batch-a', at(2));
batchState = depart(batchState, 'batch-b', at(2));
batchState = display(batchState, 'batch-a', at(3), 'regional-gallery-a');
batchState = display(batchState, 'batch-b', at(3), 'regional-gallery-a');
batchState = extendBundle(batchState, batchState.bundles[0].id, at(4), 2, 'regional school programme');
assert.equal(batchState.loans[0].dueAt, at(17));
assert.equal(batchState.loans[1].dueAt, at(17));
assert.equal(extendBundle(batchState, batchState.bundles[0].id, at(16), 14, 'over limit'), null, 'bundle extension rejects atomically over the cap');
assert.equal(batchState.loans[0].dueAt, at(17));
batchState = returnLoan(batchState, 'batch-a', at(4), 'intact');
assert.deepEqual(bundleSummary(batchState, batchState.bundles[0].id).states, ['returned', 'displayed'], 'partial return keeps the other bundle item on display');
assert.equal(bundleSummary(batchState, batchState.bundles[0].id).complete, false);
assert.deepEqual(batchState.released.at(-1), {id:'batch-a', at:at(4), bundleId:batchState.bundles[0].id, partial:true, remainingLoanIds:['batch-b']});
batchState = returnLoan(batchState, 'batch-b', at(4), 'intact');
assert.equal(bundleSummary(batchState, batchState.bundles[0].id).complete, true, 'bundle closes only after every item is returned');
assert.equal(batchState.released.at(-1).partial, false);
assert.deepEqual(restore(JSON.stringify(batchState), 'gyeongnam').bundles, batchState.bundles);
assert.equal(resumeLoanId(batchState), 'batch-b', 're-entry selects the remaining active bundle item');

console.log('museum loan relay: 30 assertions passed');
