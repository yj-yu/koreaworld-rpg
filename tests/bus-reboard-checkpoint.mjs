import assert from 'node:assert/strict';
import { createBusAlightReservation } from '../public/journey/bus-alight.js';
import { createBusTripStateStore } from '../public/journey/bus-trip-state.js';
import { persistBusTripCheckpoint } from '../public/journey/bus-trip-state.js';
import { busArrivalEvent } from '../public/journey/bus-ride-core.js';

const mem = new Map();
const storage = {
  getItem: key => mem.get(key) ?? null,
  setItem: (key, value) => mem.set(key, String(value)),
  removeItem: key => mem.delete(key),
};
const store = createBusTripStateStore(storage);
const alight = createBusAlightReservation();
const stop = { edge: { sn: '부산진구청' }, at: 140, raw: '부산진구청', name: '부산진구청', index: 4, loop: 0 };
const route = {
  showNo: '순환12',
  showName: '서면 ~ 시청',
  direction: '남쪽',
  loop: 0,
  i: 4,
  e: { sn: '부산진구청', stopS: 140 },
};
const trip1 = { stops: 5, lastArrivalKey: '0:4:부산진구청:140' };
const reservation = alight.reserve(trip1, stop);

assert.equal(persistBusTripCheckpoint(store, trip1, route, reservation), true);
assert.equal(store.read().alight.name, '부산진구청');

// Wrongly getting off clears the active reservation but preserves the
// same-route reboard checkpoint; a later cleanup with no trip is a no-op.
assert.equal(alight.cancel(trip1), true);
assert.equal(persistBusTripCheckpoint(store, trip1, route, null), true);
const checkpoint = store.read();
assert.equal(checkpoint.alight, null);
assert.equal(checkpoint.arrivalKey, trip1.lastArrivalKey);
assert.equal(checkpoint.reboardable, true);
assert.equal(persistBusTripCheckpoint(store, null, null, null), false);
assert.deepEqual(store.read(), checkpoint);

// A new bus on the same direction resumes the ride state; a different route
// cannot inherit it.
const trip2 = {};
const resumed = store.restore(checkpoint, trip2, { ...route }, [], alight);
assert.ok(resumed?.resumed);
assert.equal(resumed.reservation, null);
assert.equal(resumed.arrivalKey, trip1.lastArrivalKey);
// A loop transition must not discard a same-route reboard checkpoint.
assert.ok(store.restore(checkpoint, {}, { ...route, loop: 1 }, [], alight)?.resumed);
assert.equal(store.restore(checkpoint, {}, { ...route, showNo: '순환99' }, [], alight), null);
// A saved reservation is tied to its physical loop visit, not just its name.
const looped = { ...route, loop: 1, i: 4, e: { sn: '부산진구청', stopS: 140 } };
const loopStops = [{ name: '부산진구청', raw: '부산진구청', at: 140, index: 4, loop: 1, edge: looped.e }];
assert.equal(store.restore({ ...checkpoint, alight: { ...checkpoint.route, name: '부산진구청', raw: '부산진구청', at: 140, index: 4, loop: 0 } }, {}, looped, loopStops, alight), null);

// The arrival event is keyed by loop + route index, so passing the same named
// stop on a later loop is a distinct physical visit.
const bus = { active: true, edge: route.e, doorAt: 1, motion: [0, 0, 1] };
const event0 = busArrivalEvent(route, { bus });
const event1 = busArrivalEvent({ ...route, loop: 1 }, { bus });
assert.notEqual(event0.key, event1.key);
assert.equal(event0.name, '부산진구청');

console.log('bus reboard checkpoint and physical arrival identity ok');
