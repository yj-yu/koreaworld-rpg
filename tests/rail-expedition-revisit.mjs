import assert from 'node:assert/strict';
import {
  observation, inspectObservation, recordObservationVisit,
  observationState, observationBadge
} from '../public/journey/rail-expedition-observation.js';

const store = new Map();
const db = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)) };
const route = {
  id: 'revisit-route',
  stops: [{ name: '역A' }, { name: '역B' }, { name: '역C' }],
};
for (let index = 0; index < route.stops.length; index++) {
  const q = observation(route, index);
  assert.equal(q.answer, 0, 'the visible correct choice must be the accepted choice');
  const wrong = inspectObservation(db, route, index, 1);
  assert.equal(wrong.ok, false);
  assert.equal(wrong.misses, 1);
  assert.equal(inspectObservation(db, route, index, q.answer).ok, true);
}
assert.equal(observationState(db, route).found, 3);
assert.equal(observationBadge(db, route).ko, 'revisit-route · 분기 여행자');

assert.deepEqual(recordObservationVisit(db, route, 0), { revisit: false, visits: 1 });
assert.deepEqual(recordObservationVisit(db, route, 0), { revisit: true, visits: 2 });
assert.deepEqual(recordObservationVisit(db, route, 1), { revisit: false, visits: 1 });
assert.deepEqual(recordObservationVisit(db, route, 1), { revisit: true, visits: 2 });
assert.equal(observationState(db, route).revisits, 2);
assert.equal(observationBadge(db, route).ko, 'revisit-route · 되돌아온 기록가');

const restored = new Map(store);
const restoredDb = { getItem: key => restored.get(key) ?? null, setItem: (key, value) => restored.set(key, String(value)) };
assert.equal(observationState(restoredDb, route).found, 3);
assert.equal(observationState(restoredDb, route).revisits, 2);
console.log('[PASS] rail observation revisit: missed clue retry, accepted choice, restore, and distinct badges');
