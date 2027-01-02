import assert from 'node:assert/strict';
import { busArrivalEvent } from '../public/journey/bus-ride-core.js';
import { createBusAlightReservation } from '../public/journey/bus-alight.js';
import { createBusTripStateStore } from '../public/journey/bus-trip-state.js';

const edge = { sn: '서면역', stopS: 40, dead: false };
const riding = {
  showNo: '순환12',
  showName: '서면 ~ 시청',
  direction: '남쪽',
  loop: 0,
  i: 0,
  e: edge,
  s: 40,
  seq: [edge],
};
const arriving = {
  bus: { active: true, edge, doorAt: 1, motion: [0, 0, 1] },
};
const arrival = busArrivalEvent(riding, arriving);
assert.deepEqual(arrival, {
  key: '0:0:서면역:40',
  index: 0,
  name: '서면역',
  raw: '서면역',
  at: 40,
  loop: 0,
});

// The arrival is a physical visit, not just a display-name match.
const laterVisit = { ...riding, i: 1, loop: 1, seq: [edge, edge] };
assert.notEqual(busArrivalEvent(laterVisit, arriving).key, arrival.key);

const memory = new Map();
const storage = {
  getItem: key => memory.get(key) ?? null,
  setItem: (key, value) => memory.set(key, String(value)),
  removeItem: key => memory.delete(key),
};
const store = createBusTripStateStore(storage);
const firstTrip = { stops: 2, lastArrival: arrival };
store.write(store.capture(firstTrip, riding, null));
const saved = store.read();
assert.equal(saved.reboardable, true);
assert.equal(saved.arrival.index, 0);

const resumedTrip = {};
const api = createBusAlightReservation();
const resumed = store.restore(saved, resumedTrip, riding, [], api);
assert.deepEqual(resumed, {
  stops: 2,
  resumed: true,
  reservation: null,
  arrival: { index: 0, name: '서면역', raw: '서면역', at: 40, loop: 0 },
});
assert.equal(resumedTrip.alight, undefined);

console.log('bus arrival identity and reboard restore ok');
