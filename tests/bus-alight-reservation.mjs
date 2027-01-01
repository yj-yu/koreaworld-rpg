import assert from 'node:assert/strict';
import { createBusAlightReservation } from '../public/journey/bus-alight.js';

const api = createBusAlightReservation();
const trip = {};
const loopEdge = { sn: '환승센터' };
const first = { edge: loopEdge, at: 40, raw: '환승센터', name: '환승센터', index: 2 };
const second = { edge: loopEdge, at: 40, raw: '환승센터', name: '환승센터', index: 8 };
const third = { edge: { sn: '중앙시장' }, at: 320, raw: '중앙시장', name: '중앙시장' };
const stops = [first, second, third];

assert.equal(api.reserve(trip, first).at, 40);
assert.equal(api.snapshot(trip).raw, '환승센터');
assert.equal(api.consume(trip, second), null, 'same road edge at a later loop index is not the first reservation');
assert.ok(api.current(trip));
assert.equal(api.consume(trip, first).at, 40);
assert.equal(api.current(trip), null);

const saved = api.reserve(trip, third);
const snapshot = api.snapshot(trip);
assert.equal(api.cancel(trip), true);
assert.equal(api.cancel(trip), false);
const restoredTrip = {};
assert.equal(api.restore(restoredTrip, stops, snapshot).name, '중앙시장');
assert.equal(api.consume(restoredTrip, third).name, '중앙시장');

const nextTrip = {};
assert.equal(api.reserveNext(nextTrip).next, true);
assert.equal(api.snapshot(nextTrip).next, true);
assert.equal(api.consume(nextTrip, second).next, true, 'next-stop reservation consumes only on the actual next-stop event');

const missing = {};
assert.equal(api.restore(missing, stops, { name: '환승센터', raw: '환승센터', at: 999 }), null);
console.log('bus alight reservation ok');
assert.equal(api.restore({}, stops, { name: first.name, raw: first.raw, at: first.at }), null);
api.reserve(trip, second);
const resumed = {};
assert.equal(api.restore(resumed, stops, api.snapshot(trip)).index, 8);
assert.equal(api.consume(resumed, first), null);
assert.equal(api.consume(resumed, second).index, 8);
