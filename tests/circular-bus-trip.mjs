import assert from 'node:assert/strict';
import { createCircularBusTrip } from '../public/journey/circular-bus-trip.js';

const route = { id: 'kw07-loop', stops: [
  { id: 'depot', name: '차고지' },
  { id: 'market', name: '시장' },
  { id: 'station', name: '역' },
  { id: 'market', name: '시장' },
] };
let clock = 100;
const t = createCircularBusTrip(null, { now: () => ++clock });
assert.equal(t.start([route], { routeId: route.id, direction: 1, startVisit: 0, busKey: 'bus-7' }).status, 'active');
assert.deepEqual(t.upcoming([route], 4).map(s => [s.name, s.visit, s.repeated]), [
  ['시장', 1, false], ['역', 2, false], ['시장', 3, false], ['차고지', 4, true],
], 'same-name stops remain separate occurrences');
assert.equal(t.reserve(3), true);
assert.equal(t.arrive(1), 'passed');
assert.equal(t.arrive(2), 'passed');
assert.equal(t.cancelReservation(), true);
assert.equal(t.reserve(3), true, 'reservation can be changed before the next stop');
assert.equal(t.arrive(3), 'reserved');
assert.equal(t.alight(), true);
assert.equal(t.state.status, 'alighted');
assert.equal(t.reboard([route], { routeId: route.id, direction: 1, visit: 3, busKey: 'bus-7b' }).status, 'active');
assert.equal(t.state.currentVisit, 3, 'wrong-exit recovery reboards at the exact occurrence');
assert.equal(t.reserve(4), true);
const saved = t.snapshot();
const restored = createCircularBusTrip(saved, { now: () => 999 });
assert.equal(restored.restore([route]).status, 'active', 'active boarding survives restore');
assert.equal(restored.state.reservedVisit, 4);
assert.equal(restored.arrive(4), 'reserved');

const reverse = createCircularBusTrip(null, { now: () => 1 });
reverse.start([route], { routeId: route.id, direction: -1, startVisit: 1 });
assert.deepEqual(reverse.upcoming([route], 3).map(s => s.name), ['시장', '차고지', '시장'], 'opposite direction has its own visit order');
console.log({ checks: 10, snapshot: saved });
