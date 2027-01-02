import assert from 'node:assert/strict';
import { busArrivalEvent } from '../public/journey/bus-ride-core.js';
import { createBusTripStateStore } from '../public/journey/bus-trip-state.js';

const edge = { sn: '환승센터', stopS: 40, dead: false };
const riding = { showNo: '순환12', direction: '북쪽', seq: [edge], i: 0, e: edge, s: 40, loop: 0 };
const trip = { bus: { active: true, edge, doorAt: 10, motion: [40, 0, 6] }, stops: 3 };

const first = busArrivalEvent(riding, trip);
assert.deepEqual(first, {
  key: '0:0:환승센터:40', index: 0, name: '환승센터', raw: '환승센터', at: 40, loop: 0,
});
assert.equal(busArrivalEvent(riding, trip).key, first.key, 'polling keeps one visit identity');
const repeated = { ...riding, loop: 1 };
assert.notEqual(busArrivalEvent(repeated, trip).key, first.key, 'the next loop visit gets a new identity');
trip.bus.motion[2] = 0;
assert.equal(busArrivalEvent(riding, trip), null, 'closed doors are not an arrival event');

const mem = new Map();
const storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
const S = createBusTripStateStore(storage);
trip.lastArrival = first;
const saved = S.write(S.capture(trip, riding, null));
assert.equal(saved.route.direction, '북쪽');
assert.equal(saved.arrival.index, 0);
assert.equal(S.matches(saved, { showNo: '순환12', direction: '북쪽' }), true);
assert.equal(S.matches(saved, { showNo: '순환12', direction: '남쪽' }), false, 'opposite direction cannot resume');
const reboard = S.armReboard(trip, riding, 1000);
assert.equal(reboard.reboard, true);
assert.equal(S.restore(S.readReboard(1000), { bus: {} }, riding, [], { restore: () => null })?.resumed, true, 'same direction can resume after a wrong alight');
assert.equal(S.readReboard(1200).history.length, 0);
assert.equal(S.readReboard(1000 + 10 * 60 * 1000 + 1), null, 'reboard expires instead of leaking to a later ride');
const arrivals = [];
for (let i = 0; i < 10; i++) arrivals.push({ key: `0:${i}:stop:${i}`, name: `stop-${i}`, raw: `stop-${i}`, at: i, index: i, loop: 0 });
for (const arrival of arrivals) S.rememberArrival(trip, arrival);
assert.equal(trip.arrivals.length, 8, 'arrival history is bounded for mobile storage');
assert.equal(trip.arrivals[0].name, 'stop-2');
assert.equal(trip.lastArrival.name, 'stop-9');
const captured = S.capture(trip, riding, null);
assert.equal(captured.history.length, 8);
assert.equal(captured.arrival.key, '0:9:stop:9');
const restoredHistory = S.restore(captured, { bus: {} }, riding, [], { restore: () => null });
assert.equal(restoredHistory.history[0].name, 'stop-2');
assert.equal(restoredHistory.arrival.loop, 0);
S.consumeReboard();
assert.equal(S.readReboard(1000), null);
console.log('bus stop arrival event and directional resume ok');

// Regression matrix: a physical loop visit is distinct even when the public stop
// label, route index and distance are the same. Reservation and arrival state
// must stay bounded and must reject a direction change before it reaches UI.
const samePhysical = { sn: '환승센터', stopS: 40, dead: false };
const visit = loop => ({ showNo: '순환12', direction: '북쪽', seq: [samePhysical], i: 0, e: samePhysical, s: 40, loop });
assert.notEqual(busArrivalEvent(visit(0), trip).key, busArrivalEvent(visit(1), trip).key);
assert.equal(S.matches(captured, { showNo: '순환12', direction: '북쪽' }), true);
assert.equal(S.matches(captured, { showNo: '순환12', direction: '남쪽' }), false);
assert.equal(S.capture(trip, visit(0), null).history.length, 8);
console.log('bounded repeated-stop history and direction guard ok');

// Storage and idempotency guards: malformed records never revive a ride, and
// polling the same physical arrival cannot grow history or duplicate progress.
const broken = new Map([['koreaBusTripState', '{bad json'], ['koreaBusTripState:reboard', JSON.stringify({ v: 1, route: {} })]]);
const Broken = createBusTripStateStore({ getItem: k => broken.get(k) ?? null, setItem() {}, removeItem(k) { broken.delete(k); } });
assert.equal(Broken.read(), null, 'malformed saved trip is ignored');
assert.equal(Broken.readReboard(), null, 'incomplete reboard route is ignored');
const before = trip.arrivals.length;
S.rememberArrival(trip, arrivals[9]);
S.rememberArrival(trip, arrivals[9]);
assert.equal(trip.arrivals.length, before, 'same arrival key is idempotent');
assert.equal(trip.lastArrival.key, arrivals[9].key);
assert.equal(S.restore({ v: 1, route: captured.route, stops: 3, history: [] }, { bus: {} },
  { showNo: '순환12', direction: '동쪽' }, [], { restore: () => null }), null,
  'opposite direction cannot revive even without a reservation');
assert.equal(S.restore({ v: 1, route: captured.route, stops: 3, history: [] }, { bus: {} },
  { showNo: '다른12', direction: '북쪽' }, [], { restore: () => null }), null,
  'different line cannot revive an old ride');
console.log('malformed storage and duplicate arrival guards ok');
