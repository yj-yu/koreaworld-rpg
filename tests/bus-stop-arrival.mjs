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
S.consumeReboard();
assert.equal(S.readReboard(1000), null);
console.log('bus stop arrival event and directional resume ok');
