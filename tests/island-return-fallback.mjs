import assert from 'node:assert/strict';
import { createIslandReturn, planReturn, RETURN_STATUS } from '../public/traffic-ext/island-return.js';

const ports = { mokpo: { id: 'mokpo-terminal', busStop: 'mokpo-stop', walkMinutes: 10 } };
const buses = { 'mokpo-stop': [{ id: 'mokpo-local', to: 'home', departures: [700], rideMinutes: 30 }] };
const routes = [{
  id: 'jeju-mokpo', from: 'jeju', to: 'mokpo', sailMinutes: 120, boardingMinutes: 15,
  services: [{ id: 'morning', departures: [390], delayMinutes: 80 }],
}];

const delayed = planReturn({ routes, ports, buses, routeId: 'jeju-mokpo', now: 350, day: 0, finalStop: 'home' });
assert.equal(delayed.departure, 390);
assert.equal(delayed.arrival, 590);
assert.equal(delayed.bus.at, 700);
assert.equal(delayed.reason, 'connected');

const controller = createIslandReturn({ routes, ports, buses });
let s = controller.select({ routeId: 'jeju-mokpo', now: 350, day: 0, finalStop: 'home' });
assert.equal(s.status, RETURN_STATUS.BOARDING);
s = controller.cancelFerry(350);
assert.equal(s.status, RETURN_STATUS.INTERRUPTED);
assert.equal(s.reason, 'next-day-ferry');
assert.equal(s.sourceIsland, 'jeju');
assert.equal(s.cancelledServices.length, 1);

const savedInterrupted = controller.save();
const restored = createIslandReturn({ routes, ports, buses });
restored.restore(savedInterrupted);
s = restored.planNextDay();
assert.equal(s.status, RETURN_STATUS.BOARDING);
assert.equal(s.plan.departureDay, 1);
assert.equal(s.plan.routeId, 'jeju-mokpo');

restored.depart(s.plan.departure);
restored.arrive(s.plan.arrival);
restored.reachStop(s.plan.arrival + s.plan.walkMinutes);
restored.boardBus(s.plan.bus.at);
const completed = restored.complete(s.plan.bus.at + s.plan.bus.rideMinutes);
assert.equal(completed.rewardGranted, true);
const duplicate = restored.complete();
assert.equal(duplicate.rewardGranted, false);
const reloaded = createIslandReturn({ routes, ports, buses });
reloaded.restore(completed);
assert.equal(reloaded.snapshot().rewardGranted, false);
assert.equal(reloaded.snapshot().completed.length, 1);

console.log('KW11 ferry fallback flow passed');
