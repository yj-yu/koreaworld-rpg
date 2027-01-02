import assert from 'node:assert/strict';
import { createBusJourneyState } from '../public/journey/bus-journey-state.js';

const clock = { t: 10 };
const trip = { spawn: 701 };
const nextTrip = { spawn: 702 };
const stops = [
  { edge: { sn: '서면역' }, raw: '서면역', name: '서면역', at: 80, index: 4 },
  { edge: { sn: '시장입구' }, raw: '시장입구', name: '시장입구', at: 160, index: 5 },
  { edge: { sn: '서면역' }, raw: '서면역', name: '서면역', at: 80, index: 12 },
];

const journey = createBusJourneyState({ now: () => clock.t });
assert.deepEqual(journey.board(trip), { ok: true, action: 'board' });
assert.equal(journey.reserve(trip, stops[0]).index, 4);
clock.t = 20;
assert.equal(journey.arrive(trip, stops[0]).action, 'alight');
assert.equal(journey.arrive(trip, stops[0]).action, 'ignored', 'door arrival is consumed only once');
assert.equal(journey.phase(), 'alighted');

const savedOffBus = journey.snapshot();
const restoredOffBus = createBusJourneyState({ now: () => 30 });
assert.deepEqual(
  restoredOffBus.restore(trip, stops, savedOffBus),
  { ok: true, action: 'restore', reserved: false, alighted: true },
);
assert.equal(restoredOffBus.phase(), 'alighted');
assert.equal(restoredOffBus.current(), null);
assert.equal(restoredOffBus.arrivals().at(-1).stop.index, 4);

assert.deepEqual(restoredOffBus.reboard(nextTrip), { ok: true, action: 'reboard', count: 1 });
assert.equal(restoredOffBus.reserve(nextTrip, stops[2]).index, 12);
clock.t = 50;
assert.equal(restoredOffBus.arrive(nextTrip, stops[0]).action, 'ignored', 'first loop pass cannot consume second visit');
assert.equal(restoredOffBus.arrive(nextTrip, stops[2]).action, 'alight');

const restoredAfterLoop = createBusJourneyState();
const loopSnapshot = restoredOffBus.snapshot();
assert.equal(restoredAfterLoop.restore(nextTrip, stops, loopSnapshot).alighted, true);
assert.deepEqual(restoredAfterLoop.arrivals().map(item => item.stop.index), [4, 12]);

const riding = createBusJourneyState();
riding.board(trip);
riding.reserve(trip, stops[1]);
const ridingSnapshot = riding.snapshot();
const resumed = createBusJourneyState();
assert.deepEqual(resumed.restore(trip, stops, ridingSnapshot), {
  ok: true, action: 'restore', reserved: true,
});
assert.equal(resumed.current().index, 5);
assert.equal(resumed.replan(trip, [stops[1]]), true);
assert.equal(resumed.current().index, 5);
assert.equal(resumed.replan(trip, [stops[0], stops[2]]), false);
assert.equal(resumed.current(), null, 'stale reservation is cancelled instead of moving to same-name visit');

const events = restoredOffBus.events().map(item => item.action);
assert.deepEqual(events, ['board', 'reserve', 'alight', 'restore', 'reboard', 'reserve', 'alight']);
assert.equal(new Set(restoredOffBus.arrivals().map(item => item.stop.index)).size, 2);
console.log('bus journey resume integration ok');
