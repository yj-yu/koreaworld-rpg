import assert from 'node:assert/strict';
import { createIslandReturn, RETURN_STATUS, planReturn } from '../public/traffic-ext/island-return.js';

const routes = [
  {
    id: 'island-port-a', from: 'island', to: 'port-a', sailMinutes: 60, boardingMinutes: 5,
    alternatives: ['island-port-b'], services: [{ id: 'morning', departures: [100] }],
  },
  {
    id: 'island-port-b', from: 'island', to: 'port-b', sailMinutes: 40, boardingMinutes: 5,
    alternatives: ['island-port-a'], services: [{ id: 'backup', departures: [120] }],
  },
];
const ports = {
  'port-a': { id: 'port-a-terminal', busStop: 'port-a-stop', walkMinutes: 15 },
  'port-b': { id: 'port-b-terminal', busStop: 'port-b-stop', walkMinutes: 5 },
};
const buses = {
  'port-a-stop': [{ id: 'port-a-last', to: 'home', departures: [180], rideMinutes: 30 }],
  'port-b-stop': [{ id: 'port-b-evening', to: 'home', departures: [180], rideMinutes: 25 }],
};

const flow = createIslandReturn({ routes, ports, buses });
let s = flow.select({ routeId: 'island-port-a', now: 80, day: 0, finalStop: 'home' });
assert.equal(s.status, RETURN_STATUS.BOARDING);
s = flow.depart();
assert.equal(s.status, RETURN_STATUS.SAILING);

// Arrival at 200 means the 180-minute bus is gone. Walking and the next-day
// connection must be represented explicitly, not silently turned into completion.
s = flow.arrive(200, 40);
assert.equal(s.status, RETURN_STATUS.PORT_WALK);
assert.equal(s.plan.delayMinutes, 40);
s = flow.reachStop(215);
assert.equal(s.status, RETURN_STATUS.INTERRUPTED);
assert.equal(s.reason, 'next-day-connection');
assert.equal(s.plan.bus.day, 1);

const savedInterrupted = flow.save();
const restored = createIslandReturn({ routes, ports, buses });
s = restored.restore(savedInterrupted);
assert.equal(s.status, RETURN_STATUS.INTERRUPTED);
assert.equal(s.rewardGranted, false);

s = restored.resume();
assert.equal(s.status, RETURN_STATUS.PORT_WALK);
s = restored.reachStop(1620);
assert.equal(s.status, RETURN_STATUS.BUS_WAIT);
s = restored.boardBus(1620);
assert.equal(s.status, RETURN_STATUS.BUS_RIDE);
s = restored.complete(1650);
assert.equal(s.status, RETURN_STATUS.COMPLETE);
assert.equal(s.rewardGranted, true);
s = restored.restore(restored.save());
assert.equal(s.rewardGranted, false);
assert.equal(restored.complete(1980).status, RETURN_STATUS.COMPLETE);

const fallback = createIslandReturn({ routes, ports, buses });
fallback.select({ routeId: 'island-port-a', now: 80, day: 0, finalStop: 'home' });
s = fallback.cancel(80, 'cancelled-by-player');
assert.equal(s.status, RETURN_STATUS.BOARDING);
assert.equal(s.plan.routeId, 'island-port-b');

const noService = planReturn({
  routes: [{ id: 'cancelled', from: 'island', to: 'port-a', services: [{ id: 'x', departures: [100], cancelled: true }] }],
  ports, buses, routeId: 'cancelled', now: 0, day: 0, finalStop: 'home',
});
assert.equal(noService.reason, 'next-day-ferry');
assert.deepEqual(noService.candidates, []);

console.log('island-return-flow: PASS');

const disruption = createIslandReturn({ routes, ports, buses });
disruption.select({ routeId: 'island-port-a', now: 80, day: 0, finalStop: 'home' });
s = disruption.setDisruption({
  routeId: 'island-port-a', serviceId: 'morning', cancelled: true, reason: 'weather',
});
assert.equal(s.disruptions[0].reason, 'weather');
s = disruption.replanAfterDisruption(80);
assert.equal(s.status, RETURN_STATUS.BOARDING);
assert.equal(s.plan.routeId, 'island-port-b');
assert.equal(disruption.save().disruptions[0].cancelled, true);

const delayUpdate = createIslandReturn({ routes, ports, buses });
delayUpdate.select({ routeId: 'island-port-a', now: 80, day: 0, finalStop: 'home' });
delayUpdate.setDisruption({ routeId: 'island-port-a', serviceId: 'morning', delayMinutes: 25 });
assert.equal(delayUpdate.save().disruptions[0].delayMinutes, 25);

console.log('island-return-disruption: PASS');
