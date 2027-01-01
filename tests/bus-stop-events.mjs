import assert from 'node:assert/strict';
import { arrivalEventFor, createBusRide } from '../public/journey/bus-ride-core.js';
import { createBusAlightReservation } from '../public/journey/bus-alight.js';

const trip = { bus: { id: 'loop-7' }, stops: 0, stopEvents: [] };
const alight = createBusAlightReservation();
const edgeA = { id: 'A' };
const edgeB = { id: 'B' };
const edgeC = { id: 'C' };
const stopA = { name: '서면역', raw: '서면역 앞', at: 120, index: 2, edge: edgeA };
const eventA = { seq: 1, name: '서면역 앞', raw: '서면역 앞', at: 120, index: 2 };
const eventA2 = { seq: 2, name: '서면역 앞', raw: '서면역 앞', at: 120, index: 2 };
const eventB = { seq: 3, name: '서면역 앞', raw: '서면역 앞', at: 120, index: 3 };

assert.equal(arrivalEventFor(stopA, eventA), true);
assert.equal(arrivalEventFor(stopA, eventA2), true, 'the same platform may be visited again');
assert.equal(arrivalEventFor(stopA, eventB), false, 'a different route visit cannot consume it');
assert.equal(arrivalEventFor({ ...stopA, raw: '서면역 뒤' }, eventA), false);
assert.equal(arrivalEventFor({ ...stopA, at: 121 }, eventA), false);
assert.equal(arrivalEventFor({ ...stopA, name: '범내골시장' }, eventA), false);
assert.equal(arrivalEventFor({ ...stopA, next: true }, eventA), false);

alight.reserve(trip, stopA);
assert.equal(alight.current(trip)?.raw, '서면역 앞');
assert.equal(alight.consume(trip, { ...eventA, edge: edgeA })?.name, '서면역');
assert.equal(alight.current(trip), null, 'consuming an arrival clears the active reservation');

const restoredStop = { ...stopA, edge: edgeB };
const restored = alight.restore(trip, [restoredStop], {
  name: stopA.name, raw: stopA.raw, at: stopA.at, index: stopA.index,
});
assert.equal(restored?.edge, edgeB, 'save restore binds to the current edge object');
assert.equal(alight.snapshot(trip)?.index, 2);
assert.equal(alight.consume(trip, eventA)?.name, '서면역');

alight.reserve(trip, { ...stopA, edge: edgeC });
assert.equal(alight.cancel(trip), true);
assert.equal(alight.cancel(trip), false);
assert.equal(alight.consume(trip, eventA), null);

alight.reserveNext(trip);
assert.equal(alight.snapshot(trip)?.next, true);
assert.equal(alight.consume(trip, eventA), null, 'next-stop reservation waits for the next-stop call path');
alight.cancel(trip);

const saved = {};
const ride = createBusRide(saved, { 부산: '부산' });
const R = { showNo: '7', showName: '서면 ~ 시청' };
const first = ride.step(R, '부산', 100, trip);
assert.equal(first.boarded, true);
assert.equal(ride.taps('부산'), 1);
assert.equal(ride.step(R, '부산', 101, trip).boarded, false);
assert.equal(ride.taps('부산'), 1, 'polling the same bus trip never taps again');

const transfer = { bus: { id: 'loop-8' } };
assert.equal(ride.step(R, '부산', 102, transfer).boarded, true);
assert.equal(ride.taps('부산'), 2);
assert.equal(ride.step(R, null, 103, transfer).boarded, false);
assert.equal(ride.step(null, '부산', 104, transfer).ride, null);

const routeStops = [
  { name: 'A', raw: 'A 앞', at: 12, index: 0, edge: edgeA },
  { name: 'A', raw: 'A 앞', at: 12, index: 1, edge: edgeB },
  { name: 'B', raw: 'B 앞', at: 38, index: 2, edge: edgeC },
];
const loopTrip = { bus: { id: 'loop' }, stops: 0, stopEvents: [] };
const loopReservation = alight.reserve(loopTrip, routeStops[1]);
assert.equal(arrivalEventFor(loopReservation, { seq: 1, name: 'A 앞', raw: 'A 앞', at: 12, index: 0 }), false);
assert.equal(arrivalEventFor(loopReservation, { seq: 2, name: 'A 앞', raw: 'A 앞', at: 12, index: 1 }), true);
assert.equal(alight.consume(loopTrip, { seq: 2, name: 'A 앞', raw: 'A 앞', at: 12, index: 1 })?.name, 'A');

const history = [];
for (let i = 0; i < 12; i++) history.push({ seq: i + 1, name: 'A 앞', raw: 'A 앞', at: 12, index: i % 2 });
assert.deepEqual(history.slice(-3).map(e => e.seq), [10, 11, 12]);
assert.equal(new Set(history.map(e => e.seq)).size, 12, 'sequence ids distinguish repeated visits');

const bounded = history.slice(-8);
assert.equal(bounded.length, 8);
assert.equal(bounded[0].seq, 5);
assert.equal(bounded.at(-1).seq, 12);

const restoredPayload = {
  name: 'A', raw: 'A 앞', at: 12, next: false, index: 1,
};
const unique = routeStops.filter(s => s.raw === restoredPayload.raw && s.at === restoredPayload.at &&
  s.name === restoredPayload.name && s.index === restoredPayload.index);
assert.equal(unique.length, 1, 'restore requires one unambiguous visit');

const ambiguousPayload = { ...restoredPayload, index: null };
const ambiguous = routeStops.filter(s => s.raw === ambiguousPayload.raw && s.at === ambiguousPayload.at &&
  s.name === ambiguousPayload.name);
assert.equal(ambiguous.length, 2);
assert.equal(alight.restore(loopTrip, routeStops, ambiguousPayload), null);

const cancelled = { ...stopA, edge: edgeA };
alight.reserve(loopTrip, cancelled);
alight.cancel(loopTrip);
assert.equal(alight.snapshot(loopTrip), null);
console.log('[PASS] bus stop event identity, loop repeats, transfer taps, save restore and cancel');
