import assert from 'node:assert/strict';
import { createBusAlightReservation } from '../public/journey/bus-alight.js';
import { createBusTripStateStore } from '../public/journey/bus-trip-state.js';

const api = createBusAlightReservation();
const edge = name => ({ sn: name, stopS: 40 });
const first = { edge: edge('환승센터'), at: 40, raw: '환승센터', name: '환승센터', index: 2, loop: 0 };
const repeat = { edge: first.edge, at: 40, raw: '환승센터', name: '환승센터', index: 8, loop: 1 };
const later = { edge: edge('중앙시장'), at: 140, raw: '중앙시장', name: '중앙시장', index: 4, loop: 0 };

const trip = { stops: 4 };
assert.equal(api.reserve(trip, first).name, '환승센터');
assert.equal(api.replace(trip, later).name, '중앙시장', 'a change replaces the active destination atomically');
assert.equal(api.consume(trip, first), null, 'the old destination cannot consume after a change');
assert.equal(api.consume(trip, repeat), null, 'a repeated name on a later loop is not the selected visit');
assert.equal(api.consume(trip, later).name, '중앙시장', 'the changed physical stop consumes the reservation');
assert.equal(api.current(trip), null);

const memory = new Map();
const storage = {
  getItem: key => memory.get(key) ?? null,
  setItem: (key, value) => memory.set(key, String(value)),
  removeItem: key => memory.delete(key),
};
const store = createBusTripStateStore(storage);
const ride = {
  showNo: '순환12',
  showName: '서면 ~ 시청',
  direction: '남쪽',
  loop: 0,
  i: later.index,
  e: later.edge,
};
const savedTrip = { stops: 5 };
store.write(store.capture(savedTrip, ride, later));
const checkpoint = store.read();
assert.equal(checkpoint.alight.index, later.index);
assert.equal(checkpoint.route.direction, '남쪽');

const resumedTrip = {};
const restored = store.restore(
  checkpoint,
  resumedTrip,
  { ...ride, i: later.index, e: later.edge },
  [later],
  { restore: (targetTrip, stops, target) => api.restore(targetTrip, stops, target) },
);
assert.equal(restored.reservation.name, '중앙시장', 'save/re-entry keeps the changed destination');
assert.equal(api.consume(resumedTrip, later).name, '중앙시장', 'arrival after re-entry consumes only the restored stop');
assert.equal(store.matches(checkpoint, { ...ride, direction: '북쪽' }), false, 'wrong direction cannot resume the ride');

console.log('bus alight live change, repeat-stop identity and save re-entry ok');
