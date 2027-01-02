import assert from 'node:assert/strict';
import { createIslandReturn, planReturn, RETURN_STATUS } from '../public/traffic-ext/island-return.js';

const routes = [
  {
    id: 'primary',
    from: 'island',
    to: 'port-a',
    alternatives: ['backup'],
    services: [{ id: 'cancelled', departures: [600], cancelled: true }],
    sailMinutes: 100,
  },
  {
    id: 'backup',
    from: 'island',
    to: 'port-b',
    services: [{ id: 'usable', departures: [660] }],
    sailMinutes: 100,
  },
];
const ports = {
  'port-a': { id: 'port-a', busStop: 'stop-a', walkMinutes: 10 },
  'port-b': { id: 'port-b', busStop: 'stop-b', walkMinutes: 10 },
};
const buses = {
  'stop-a': [{ id: 'bus-a', to: 'home', departures: [720], rideMinutes: 30 }],
  'stop-b': [{ id: 'bus-b', to: 'home', departures: [780], rideMinutes: 30 }],
};

const fallback = planReturn({ routes, ports, buses, routeId: 'primary', now: 500, day: 10, finalStop: 'home' });
assert.equal(fallback.candidates.length, 0, 'the cancelled primary service must not produce a ferry candidate');

const flow = createIslandReturn({ routes, ports, buses });
let state = flow.select({ routeId: 'primary', now: 500, day: 10, finalStop: 'home' });
assert.equal(state.status, RETURN_STATUS.BOARDING);
assert.equal(state.plan.reason, 'alternative-route');
assert.equal(state.plan.routeId, 'backup');
assert.equal(state.plan.requestedRouteId, 'primary');

state = flow.depart(state.plan.departure);
state = flow.arrive(state.plan.arrival, 0);
assert.equal(state.status, RETURN_STATUS.PORT_WALK);
state = flow.reachStop(state.plan.arrival + state.plan.walkMinutes);
assert.equal(state.status, RETURN_STATUS.BUS_WAIT);
state = flow.boardBus(state.plan.bus.at);
state = flow.complete(state.now + state.plan.bus.rideMinutes);
assert.equal(state.status, RETURN_STATUS.COMPLETE);
assert.equal(state.rewardGranted, true);

const saved = flow.save();
const restored = createIslandReturn({ routes, ports, buses });
restored.restore(saved);
assert.equal(restored.snapshot().completed.length, 1);
assert.equal(restored.snapshot().rewardGranted, false);

const duplicate = restored.snapshot();
assert.equal(duplicate.status, RETURN_STATUS.COMPLETE);
assert.equal(duplicate.completed.length, 1);

console.log('island-return-flow: ok');


const delayed = createIslandReturn({ routes, ports, buses });
let delayedState = delayed.select({ routeId: 'backup', now: 500, day: 10, finalStop: 'home' });
delayedState = delayed.depart(delayedState.plan.departure);
delayedState = delayed.arrive(delayedState.plan.arrival + 100, 100);
delayedState = delayed.reachStop(delayedState.plan.arrival + delayedState.plan.walkMinutes);
assert.equal(delayedState.status, RETURN_STATUS.INTERRUPTED);
assert.equal(delayedState.reason, 'next-day-connection');
delayedState = delayed.refreshConnection(delayedState.now);
assert.equal(delayedState.status, RETURN_STATUS.INTERRUPTED);
delayedState = delayed.resume();
assert.equal(delayedState.status, RETURN_STATUS.BUS_WAIT);
delayedState = delayed.boardBus(delayedState.plan.bus.at);
delayedState = delayed.complete(delayedState.now + delayedState.plan.bus.rideMinutes);
assert.equal(delayedState.status, RETURN_STATUS.COMPLETE);
