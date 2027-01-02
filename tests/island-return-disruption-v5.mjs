import assert from 'node:assert/strict';
import { createIslandReturn, planReturn, RETURN_STATUS } from '../public/traffic-ext/island-return.js';

const route = { id: 'island-mainland', from: 'island', to: 'mainland',
  sailMinutes: 120, boardingMinutes: 5,
  services: [{ id: 'late-ferry', departures: [23 * 60], sailMinutes: 120 }] };
const ports = { mainland: { id: 'mainland-port', busStop: 'mainland-stop', walkMinutes: 12 } };
const buses = { 'mainland-stop': [
  { id: 'night', to: 'home', departures: [23 * 60 + 40], rideMinutes: 30 },
  { id: 'next-day', to: 'home', departures: [7 * 60], rideMinutes: 30 },
] };

const p = planReturn({ routes: [route], ports, buses, routeId: route.id, now: 22 * 60, day: 10, finalStop: 'home' });
assert.equal(p.departureDay, 10);
assert.equal(p.arrivalDay, 11);
assert.equal(p.bus.busId, 'next-day');
assert.equal(p.bus.day, 11);
assert.equal(p.reason, 'next-day-connection');

const run = createIslandReturn({ routes: [route], ports, buses });
run.select({ routeId: route.id, now: 22 * 60, day: 10, finalStop: 'home' });
run.depart(23 * 60);
const arrived = run.arrive(25 * 60, 120);
assert.equal(arrived.plan.arrivalDay, 11);
assert.equal(arrived.plan.bus.busId, 'next-day');
run.reachStop(25 * 60 + 12);
assert.equal(run.snapshot().status, RETURN_STATUS.BUS_WAIT);
run.boardBus(run.snapshot().plan.bus.at);
run.complete(run.snapshot().now + 30);
const saved = run.save();
const restored = createIslandReturn({ routes: [route], ports, buses });
restored.restore(saved);
assert.equal(restored.snapshot().completed.length, 1);
assert.equal(restored.snapshot().rewardGranted, false);
restored.complete();
assert.equal(restored.snapshot().completed.length, 1);
assert.equal(restored.snapshot().rewardGranted, false);

console.log('island-return-disruption-v5: midnight delay, next-day bus and restore idempotency passed');