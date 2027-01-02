import assert from 'node:assert/strict';
import { DEFAULT_BUFFER, REGIONAL_LATE_SERVICES, clearNightPlan, clockMinutes, missedTrain, planNightAlternatives, restoreNightPlan, saveNightPlan, serviceDay } from '../public/journey/rail-night-planner.js';

const leg = (line, from, to, seconds = 1800) => ({ line: { id: line, name: line }, from: { name: from }, to: { name: to }, seconds });
const route = { start: { name: '봉양' }, end: { name: '제천' }, fast: false, legs: [leg('chungbuk', '봉양', '제천', 1500)] };
const storage = {}; const store = { getItem: key => storage[key] ?? null, setItem: (key, value) => { storage[key] = value; }, removeItem: key => { delete storage[key]; } };

assert.equal(clockMinutes(23, 58), 1438);
assert.deepEqual(serviceDay(1, 5), { weekday: 4, kind: 'weekday', previous: true, label: '평일' });
assert.equal(serviceDay(12, 6).kind, 'weekend');
const chosen = planNightAlternatives(route, 1400, { weekday: 5, buffer: DEFAULT_BUFFER, access: 5 });
assert.ok(chosen.best && !chosen.best.missed);
assert.equal(chosen.best.legs[0].departure, 1448);
assert.equal(chosen.best.legs[0].rollover, true);
assert.ok(chosen.best.legs[0].arrival > 1448);
assert.equal(saveNightPlan(chosen, store), true);
const restored = restoreNightPlan(store, 1400);
assert.equal(restored.next.id, chosen.best.legs[0].id);
assert.equal(restored.stale, false);
clearNightPlan(store);
assert.equal(restoreNightPlan(store, 0), null);

const missed = planNightAlternatives({ ...route, legs: [leg('chungbuk', '봉양', '제천', 1500), leg('taebaek', '제천', '태백', 2400)] }, 1435, { weekday: 5, access: 1, buffer: 12, schedule: { chungbuk: REGIONAL_LATE_SERVICES.chungbuk } });
assert.ok(missed.missed.length || missed.viable.length);
if (missed.missed.length) {
  const failure = missedTrain({ ...missed.missed[0], now: 1435, schedule: REGIONAL_LATE_SERVICES });
  assert.ok(failure.station && typeof failure.replacementRequired === 'boolean');
}
const weekend = planNightAlternatives(route, 1300, { weekday: 6, access: 2, buffer: 8 });
assert.equal(weekend.best.day.kind, 'weekend');
console.log('[PASS] rail night planner', { weekdayRollover: chosen.best.legs[0].rollover, saved: !!restored, weekend: weekend.best.day.kind, missedBranches: missed.missed.length });
