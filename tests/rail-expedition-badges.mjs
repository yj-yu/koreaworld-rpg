import assert from 'node:assert/strict';
import { observation, inspectObservation, observationBadge, observationState } from '../public/journey/rail-expedition-observation.js';

const makeStorage = () => { const map = new Map(); return { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, String(value)) }; };
const route = id => ({ id, ko: id, en: id, stops: ['A','B','C'].map(name => ({ name: id + '-' + name })) });

for (const id of ['inland','janghang','honam','jeolla','southwest','southeast','donghae','mountains','gyeongbuk']) {
  const storage = makeStorage();
  const current = route(id);
  for (let index = 0; index < current.stops.length; index += 1) {
    const q = observation(current, index);
    assert.equal(inspectObservation(storage, current, index, q.answer).ok, true);
  }
  const badge = observationBadge(storage, current);
  assert.equal(badge.route, id);
  assert.match(badge.ko, /현장 관찰자|분기 여행자|되돌아온 기록가/);
  assert.equal(observationState(storage, current).found, current.stops.length);
}

const storage = makeStorage();
const current = route('inland');
const q = observation(current, 0);
assert.equal(inspectObservation(storage, current, 0, (q.answer + 1) % q.choices.length).retry, true);
assert.equal(observationState(storage, current).value.misses[q.id], 1);
assert.equal(inspectObservation(storage, current, 0, q.answer).ok, true);
assert.equal(observationBadge(storage, current), null);
console.log('[PASS] KW19 route-specific observation badges, missed-clue retry, and persisted atlas state');
