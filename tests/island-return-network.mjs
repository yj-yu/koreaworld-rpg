import assert from 'node:assert/strict';
import { planMultiLegReturn } from '../public/traffic-ext/island-return-network.js';

const routes = [
  { id: 'jeju-wando', from: 'jeju', to: 'wando', sailMinutes: 110, boardingMinutes: 10,
    services: [{ id: 'morning', departures: [7 * 60] }] },
  { id: 'wando-mokpo', from: 'wando', to: 'mokpo', sailMinutes: 80, boardingMinutes: 10,
    services: [{ id: 'afternoon', departures: [15 * 60] }] },
];
const ports = {
  wando: { id: 'wando-port', busStop: 'wando-terminal', walkMinutes: 10 },
  mokpo: { id: 'mokpo-port', busStop: 'mokpo-terminal', walkMinutes: 12 },
};
const buses = {
  'wando-terminal': [{ id: 'wando-transfer', to: 'wando', departures: [9 * 60, 13 * 60], rideMinutes: 20 }],
  'mokpo-terminal': [{ id: 'mokpo-home', to: 'home', departures: [17 * 60 + 30], rideMinutes: 35 }],
};

const ready = planMultiLegReturn({
  routes, ports, buses, routeIds: ['jeju-wando', 'wando-mokpo'],
  now: 6 * 60, day: 4, finalStop: 'home', transferMinutes: 30,
});
assert.equal(ready.status, 'ready');
assert.equal(ready.totalLegs, 2);
assert.equal(ready.legs[0].to, 'wando');
assert.equal(ready.legs[1].from, 'wando');
assert.equal(ready.legs[1].departure, 15 * 60);
assert.equal(ready.legs[1].departureDay, 4);
assert.equal(ready.finalDay, 4);
assert.equal(ready.legs[0].bus.busId, 'wando-transfer');

const cancelled = planMultiLegReturn({
  routes: [{ ...routes[0], services: [{ ...routes[0].services[0], cancelled: true }] }, routes[1]],
  ports, buses, routeIds: ['jeju-wando', 'wando-mokpo'], now: 6 * 60, day: 4,
});
assert.equal(cancelled.status, 'unavailable');
assert.equal(cancelled.failedLeg, 0);
assert.equal(cancelled.reason, 'next-day-ferry');

const disconnected = planMultiLegReturn({
  routes, ports, buses, routeIds: ['jeju-wando', 'mokpo-wando'], now: 6 * 60, day: 4,
});
assert.equal(disconnected.reason, 'disconnected-route');
assert.equal(disconnected.failedLeg, 1);

assert.equal(planMultiLegReturn({ routes, ports, buses }).reason, 'empty-itinerary');
assert.equal(planMultiLegReturn({ routes, ports, buses, routeIds: ['missing'] }).failedRouteId, 'missing');

console.log('island-return-network: 5 scenarios passed');
