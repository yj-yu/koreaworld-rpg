import assert from 'node:assert/strict';
import { createIslandReturn, RETURN_STATUS } from '../public/traffic-ext/island-return.js';

const routes = [
  { id: 'island-main', from: 'island', to: 'main', sailMinutes: 60, boardingMinutes: 5, alternatives: ['island-alt'], services: [{ id: 'day', departures: [600] }] },
  { id: 'island-alt', from: 'island', to: 'alt', sailMinutes: 40, boardingMinutes: 5, services: [{ id: 'alt-day', departures: [630] }] },
];
const ports = {
  main: { id: 'main-port', busStop: 'main-stop', walkMinutes: 12, stopLat: 1, stopLon: 2 },
  alt: { id: 'alt-port', busStop: 'alt-stop', walkMinutes: 4, stopLat: 3, stopLon: 4 },
};
const buses = {
  'main-stop': [{ id: 'main-bus', to: 'home', departures: [680], rideMinutes: 30 }],
  'alt-stop': [{ id: 'alt-bus', to: 'home', departures: [720], rideMinutes: 25 }],
};
const stops = [];
const c = createIslandReturn({ routes, ports, buses, onPortStop: p => stops.push(p) });
let s = c.select({ routeId: 'island-main', now: 500, day: 0, finalStop: 'home' });
assert.equal(s.status, RETURN_STATUS.BOARDING);
assert.equal(s.plan.bus.busId, 'main-bus');
s = c.depart(s.plan.departure); assert.equal(s.status, RETURN_STATUS.SAILING);
s = c.arrive(s.plan.arrival + 20, 20); assert.equal(s.status, RETURN_STATUS.PORT_WALK);
assert.equal(s.plan.bus, null, 'delay must miss the same-day last bus');
s = c.reachStop(s.now + s.plan.walkMinutes); assert.equal(s.status, RETURN_STATUS.INTERRUPTED);
assert.equal(s.reason, 'next-day-connection');
s = c.refreshConnection(s.now + 60); assert.equal(s.status, RETURN_STATUS.PORT_WALK);
assert.equal(s.plan.bus.busId, 'main-bus');
s = c.reachStop(s.plan.bus.at - 1); assert.equal(s.status, RETURN_STATUS.BUS_WAIT);
assert.deepEqual(stops.at(-1), { lat: 1, lon: 2, label: 'main-port 정류장' });
s = c.boardBus(s.plan.bus.at); assert.equal(s.status, RETURN_STATUS.BUS_RIDE);
s = c.complete(s.now + s.plan.bus.rideMinutes); assert.equal(s.rewardGranted, true);
s = c.complete(s.now + 1); assert.equal(s.rewardGranted, false, 'duplicate completion must not grant again');
const saved = c.save(); const restored = createIslandReturn({ routes, ports, buses });
assert.equal(restored.restore(saved).status, RETURN_STATUS.COMPLETE);
const alt = createIslandReturn({ routes, ports, buses });
alt.select({ routeId: 'island-main', now: 500, day: 0, finalStop: 'home' });
assert.equal(alt.cancel(501).plan.routeId, 'island-alt');
console.log('island-return: delay, port walk, next-day connection, alternative, restore checks passed');
