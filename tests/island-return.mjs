import assert from 'node:assert/strict';
import { createIslandReturn, planReturn, RETURN_STATUS } from '../public/traffic-ext/island-return.js';

const routes = [{ id: 'wando-jeju', from: 'wando', to: 'jeju', sailMinutes: 90, boardingMinutes: 10,
  services: [{ id: 'morning', from: 'wando', to: 'jeju', departures: [8 * 60], sailMinutes: 90 }] }];
const ports = { jeju: { id: 'jeju-port', busStop: 'jeju-port-gate', walkMinutes: 18 } };
const buses = { 'jeju-port-gate': [{ id: 'last-bus', to: 'home', departures: [11 * 60 + 50], rideMinutes: 35 }] };

let p = planReturn({ routes, ports, buses, routeId: 'wando-jeju', now: 7 * 60, day: 3, finalStop: 'home' });
assert.equal(p.reason, 'connected');
assert.equal(p.bus.at, 11 * 60 + 50);
assert.equal(p.sameDay, true);

// Arrival delay pushes the player past the last bus. The ferry remains valid,
// but the engine explicitly reports that the port connection is gone.
const late = createIslandReturn({ routes: [{ ...routes[0], services: [{ ...routes[0].services[0], delayMinutes: 150 }] }], ports, buses });
late.select({ routeId: 'wando-jeju', now: 7 * 60, day: 3, finalStop: 'home' });
late.depart(8 * 60);
late.arrive(8 * 60 + 90 + 150, 150);
assert.equal(late.snapshot().status, RETURN_STATUS.PORT_WALK);
late.reachStop(8 * 60 + 90 + 45 + 18);
assert.equal(late.snapshot().status, RETURN_STATUS.INTERRUPTED);
assert.equal(late.snapshot().reason, 'next-day-connection');

// An explicit alternative sailing can be selected after cancellation.
const altRoutes = [{ ...routes[0], alternatives: ['mokpo-jeju'] }, { id: 'mokpo-jeju', from: 'mokpo', to: 'jeju', sailMinutes: 120, boardingMinutes: 10,
  services: [{ id: 'alt', from: 'mokpo', to: 'jeju', departures: [13 * 60], sailMinutes: 120 }] }];
const altBuses = { 'jeju-port-gate': [{ id: 'late-bus', to: 'home', departures: [16 * 60], rideMinutes: 35 }] };
const run = createIslandReturn({ routes: altRoutes, ports, buses: altBuses });
run.select({ routeId: 'wando-jeju', now: 7 * 60, day: 3, finalStop: 'home' });
const cancelled = run.cancel(7 * 60 + 30, 'weather');
assert.equal(cancelled.status, RETURN_STATUS.BOARDING);
assert.equal(cancelled.plan.routeId, 'mokpo-jeju');

// Save/restore preserves an interrupted trip and completion is idempotent.
run.depart(13 * 60);
run.interrupt(13 * 60 + 5, 'closed-tab');
const saved = run.save();
const restored = createIslandReturn({ routes: altRoutes, ports, buses: altBuses });
restored.restore(saved);
assert.equal(restored.snapshot().status, RETURN_STATUS.INTERRUPTED);
restored.resume();
assert.equal(restored.snapshot().status, RETURN_STATUS.SAILING);
restored.depart(13 * 60);
restored.arrive(15 * 60);
restored.reachStop(15 * 60 + 1);
restored.boardBus(16 * 60);
restored.complete(16 * 60 + 35);
const once = restored.snapshot();
restored.complete(16 * 60 + 40);
assert.deepEqual(restored.snapshot().completed, once.completed);

// No same-day ferry is a first-class next-day outcome, not a dead end.
const next = planReturn({ routes, ports, buses, routeId: 'wando-jeju', now: 9 * 60, day: 3, finalStop: 'home' });
assert.equal(next.reason, 'next-day-connection');

console.log('island-return: 7 scenarios passed');
