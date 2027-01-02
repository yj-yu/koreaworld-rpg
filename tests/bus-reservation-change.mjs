import assert from 'node:assert/strict';
import { createBusAlightReservation } from '../public/journey/bus-alight.js';
import { createBusTripStateStore } from '../public/journey/bus-trip-state.js';

const api = createBusAlightReservation();
const trip = { stops: 3 };
const A = { edge: { sn: '서면역' }, at: 40, raw: '서면역', name: '서면역', index: 2, loop: 0 };
const B = { edge: { sn: '부산진구청' }, at: 140, raw: '부산진구청', name: '부산진구청', index: 4, loop: 0 };
const C = { edge: { sn: '범내골시장' }, at: 240, raw: '범내골시장', name: '범내골시장', index: 6, loop: 0 };

const first = api.reserve(trip, A);
assert.equal(first.name, '서면역');
const changed = api.replace(trip, B);
assert.equal(changed.name, '부산진구청', 'changing a reservation replaces the old stop atomically');
assert.equal(api.consume(trip, A), null, 'the old stop cannot consume a changed reservation');
assert.equal(api.consume(trip, B).name, '부산진구청');
assert.equal(api.current(trip), null);

const again = api.reserve(trip, B);
assert.equal(api.replace(trip, B), again, 'reselecting the same physical visit is idempotent');
assert.equal(api.replace(trip, C).name, '범내골시장');
assert.equal(api.snapshot(trip).index, 6);
assert.equal(api.cancel(trip), true);
assert.equal(api.cancel(trip), false);

const mem = new Map();
const storage = { getItem:k=>mem.get(k) ?? null, setItem:(k,v)=>mem.set(k,String(v)), removeItem:k=>mem.delete(k) };
const store = createBusTripStateStore(storage);
const riding = { showNo:'순환12', showName:'서면 ~ 시청', direction:'남쪽', loop:0, i:4, e:{sn:'부산진구청',stopS:140} };
const durableTrip = { stops: 5 };
store.write(store.capture(durableTrip, riding, { ...B, edge: undefined }));
const saved = store.read();
assert.equal(saved.alight.name, '부산진구청');
const resumedTrip = {};
const resumed = store.restore(saved, resumedTrip, riding, [{ ...B, index:4 }], {
  restore(t, stops, target) {
    const stop = stops.find(s => s.raw === target.raw && s.at === target.at && s.index === target.index);
    return stop ? api.reserve(t, stop) : null;
  },
});
assert.ok(resumed?.resumed);
assert.equal(resumed.reservation.name, '부산진구청');
assert.equal(api.consume(resumedTrip, { ...B, edge: resumed.reservation.edge }).name, '부산진구청');

console.log('bus reservation change and durable restore ok');
