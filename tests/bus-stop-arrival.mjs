import assert from 'node:assert/strict';
import { busArrivalEvent, dropState } from '../public/journey/bus-ride-core.js';
import { createBusAlightReservation } from '../public/journey/bus-alight.js';
import { createBusTripStateStore } from '../public/journey/bus-trip-state.js';

const edge = { sn: '환승센터', stopS: 40, dead: false };
const riding = { showNo: '순환12', direction: '북쪽', seq: [edge], i: 0, e: edge, s: 40, loop: 0 };
const trip = { bus: { active: true, edge, doorAt: 10, motion: [40, 0, 6] }, stops: 3 };

const first = busArrivalEvent(riding, trip);
assert.deepEqual(first, {
  key: '0:0:환승센터:40', index: 0, name: '환승센터', raw: '환승센터', at: 40, loop: 0,
});
assert.equal(busArrivalEvent(riding, trip).key, first.key, 'polling keeps one visit identity');
const repeat = busArrivalEvent({ ...riding, loop: 1 }, trip);
assert.notEqual(repeat.key, first.key, 'the second loop visit is a new physical arrival');
trip.bus.motion[2] = 0;
assert.equal(busArrivalEvent(riding, trip), null, 'closed doors are not an arrival event');

const mem = new Map();
const storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
const S = createBusTripStateStore(storage);
const A = createBusAlightReservation();
trip.bus.motion[2] = 6;
const reservation = A.reserve(trip, { edge, at: 40, raw: edge.sn, name: edge.sn, index: 0, loop: 0 });
assert.equal(A.replace(trip, { edge, at: 40, raw: edge.sn, name: edge.sn, index: 0, loop: 0 }), reservation, 'same visit is idempotent');
assert.equal(A.consume(trip, { ...first, loop: 1 }), null, 'a later loop cannot consume an earlier reservation');
assert.equal(A.consume(trip, first).name, '환승센터', 'arrival consumes only its matching visit');

trip.lastArrival = first;
const saved = S.write(S.capture(trip, riding, null));
assert.equal(saved.route.direction, '북쪽');
assert.equal(saved.arrival.index, 0);
assert.equal(saved.route.loop, 0);
assert.equal(S.matches(saved, { showNo: '순환12', direction: '북쪽', loop: 0 }), true);
assert.equal(S.matches(saved, { showNo: '순환12', direction: '남쪽', loop: 0 }), false, 'opposite direction cannot resume');
assert.equal(S.matches(saved, { showNo: '순환12', direction: '북쪽', loop: 1 }), false, 'different loop checkpoint cannot resume');
const checkpoint = S.capture(trip, riding, null);
S.write(checkpoint);
const resumedTrip = { bus: { active: true, edge, doorAt: 10, motion: [40, 0, 6] }, stops: 0 };
const resumed = S.restore(S.read(), resumedTrip, riding, [], A);
assert.equal(resumed.resumed, true, 'an accidental alight checkpoint resumes on the next same-direction bus');
assert.equal(resumed.reservation, null, 'reboarding does not resurrect the old alight reservation');
assert.equal(resumed.arrival.name, '환승센터', 'the last physical stop remains available after reload');
assert.equal(S.matches(S.read(), { showNo: '순환12', direction: '남쪽', loop: 0 }), false, 'wrong-direction reboarding stays blocked');


const future = { sn: '다음', stopS: 80, dead: false };
const ride2 = { ...riding, e: future, seq: [future], s: 70 };
const trip2 = { bus: { active: true, edge: future, doorAt: 10, motion: [80, 0, 6] }, stops: 0 };
const reserved = A.replace(trip2, { edge: future, at: 80, raw: future.sn, name: future.sn, index: 0, loop: 0 });
assert.equal(dropState(reserved, ride2, trip2, [reserved]), 'open', 'reserved stop opens on arrival');
console.log('bus stop arrival, repeat-loop identity, reservation change, and directional resume ok');
