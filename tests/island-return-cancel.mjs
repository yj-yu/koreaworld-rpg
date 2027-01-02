import assert from 'node:assert/strict';
import { createIslandReturn, planReturn, RETURN_STATUS } from '../public/traffic-ext/island-return.js';

const ports = {
  jeju: { id: 'jeju-port', busStop: 'jeju-stop', walkMinutes: 10 },
  wando: { id: 'wando-port', busStop: 'wando-stop', walkMinutes: 8 },
};
const buses = {
  'jeju-stop': [{ id: 'jeju-local', to: 'home', departures: [13 * 60], rideMinutes: 30 }],
  'wando-stop': [{ id: 'wando-local', to: 'home', departures: [14 * 60], rideMinutes: 40 }],
};
const cancelled = {
  id: 'island-jeju', from: 'island', to: 'jeju', sailMinutes: 90, boardingMinutes: 5,
  services: [{ id: 'cancelled-ferry', departures: [8 * 60] }], cancelled: true,
  alternatives: ['island-wando'],
};
const main = {
  ...cancelled, cancelled: false,
  services: [{ id: 'main-ferry', departures: [8 * 60] }],
};
const fallback = {
  id: 'island-wando', from: 'island', to: 'wando', sailMinutes: 100, boardingMinutes: 5,
  services: [{ id: 'fallback-ferry', departures: [9 * 60] }],
};
assert.equal(planReturn({ routes: [cancelled, fallback], ports, buses, now: 7 * 60, day: 2, finalStop: 'home' }).routeId, 'island-wando');

const run = createIslandReturn({ routes: [main, fallback], ports, buses });
run.select({ routeId: 'island-jeju', now: 7 * 60, day: 2, finalStop: 'home' });
assert.equal(run.snapshot().status, RETURN_STATUS.BOARDING);
const switched = run.cancel(7 * 60 + 1, 'ferry-cancelled');
assert.equal(switched.status, RETURN_STATUS.BOARDING);
assert.equal(switched.plan.routeId, 'island-wando');
assert.equal(switched.cancelledReason, 'ferry-cancelled');
run.depart(switched.plan.departure);
run.arrive(switched.plan.arrival);
run.reachStop(switched.plan.arrival + switched.plan.walkMinutes);
run.boardBus(run.snapshot().plan.bus.at);
run.complete(run.snapshot().now + 40);
assert.equal(run.snapshot().status, RETURN_STATUS.COMPLETE);
assert.equal(run.snapshot().completed.length, 1);
assert.equal(run.snapshot().rewardGranted, true);

const duplicateCancel = run.cancel(run.snapshot().now, 'second-cancel');
assert.equal(duplicateCancel.status, RETURN_STATUS.COMPLETE);
assert.equal(duplicateCancel.rewardGranted, false);
console.log('island-return-cancel: route cancellation, fallback boarding and duplicate-cancel guard passed');