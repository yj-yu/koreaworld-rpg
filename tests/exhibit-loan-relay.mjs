import assert from 'node:assert/strict';
import {
  empty, request, schedule, depart, display, extend, cancel, returnLoan, visit, restore, summary,
} from './loan-relay-core.js';

const day = 86400000;
const at = n => n * day;
const input = {id:'gimhae-bronze-01', title:'Bronze mirror', owner:'Gimhae National Museum',
  origin:'Gimhae', destination:'Mokpo', requestedAt:at(1), dueAt:at(15)};

let state = empty('jeonnam');
assert.deepEqual(summary(state), {region:'jeonnam', total:0,
  counts:{requested:0, scheduled:0, inTransit:0, displayed:0, extended:0, returned:0, cancelled:0},
  visits:0, released:0, active:0});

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

console.log('museum loan relay: 20 assertions passed');
