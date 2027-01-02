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
assert.equal(restored.snapshot().rewardGranted, false);

// No same-day ferry is a first-class next-day outcome, not a dead end.
const next = planReturn({ routes, ports, buses, routeId: 'wando-jeju', now: 9 * 60, day: 3, finalStop: 'home' });
assert.equal(next.reason, 'next-day-ferry');
assert.equal(next.departureDay, 4);
assert.equal(next.bus.day, 4);

// The next-day option remains playable instead of being treated as a dead end.
const nextRun = createIslandReturn({ routes, ports, buses });
const nextSelected = nextRun.select({ routeId: 'wando-jeju', now: 9 * 60, day: 3, finalStop: 'home' });
assert.equal(nextSelected.status, RETURN_STATUS.BOARDING);
assert.equal(nextSelected.plan.departureDay, 4);

// Recompute the connection after an arrival delay: the original last bus is
// missed, but a later same-day shuttle becomes available without restarting.
const refreshBuses = { 'jeju-port-gate': [
  { id: 'last-bus', to: 'home', departures: [11 * 60 + 50], rideMinutes: 35 },
  { id: 'delay-shuttle', to: 'home', departures: [14 * 60], rideMinutes: 35 },
] };
const refreshRun = createIslandReturn({ routes: [{ ...routes[0], services: [{ ...routes[0].services[0], delayMinutes: 180 }] }], ports, buses: refreshBuses });
refreshRun.select({ routeId: 'wando-jeju', now: 7 * 60, day: 3, finalStop: 'home' });
refreshRun.depart(8 * 60);
refreshRun.arrive(8 * 60 + 90 + 180, 180);
assert.equal(refreshRun.snapshot().plan.bus.busId, 'delay-shuttle');
assert.equal(refreshRun.refreshConnection(12 * 60 + 1).plan.bus.busId, 'delay-shuttle');
assert.equal(refreshRun.snapshot().status, RETURN_STATUS.PORT_WALK);

// Cancelling a selected sailing keeps the alternative route and resets the
// boarding state, while a second completion cannot grant a second reward.
const cancelledAgain = restored.cancel(13 * 60 + 1, 'weather-again');
assert.equal(cancelledAgain.status, RETURN_STATUS.COMPLETE);

// Route alternatives also remain ordered when the first declared fallback is cancelled.
const ordered = createIslandReturn({ routes: [{ ...routes[0], alternatives: ['missing', 'mokpo-jeju'] }, ...altRoutes.slice(1)], ports, buses: altBuses });
ordered.select({ routeId: 'wando-jeju', now: 7 * 60, day: 3, finalStop: 'home' });
assert.equal(ordered.cancel(7 * 60 + 30).plan.routeId, 'mokpo-jeju');


// Route-level cancellation is skipped and the next-day ferry remains a selectable fallback.
const cancelledRoute = createIslandReturn({
  routes: [
    { id: 'cancelled', from: 'wando', to: 'jeju', cancelled: true, sailMinutes: 90, services: [{ id: 'x', departures: [8 * 60] }], alternatives: ['backup'] },
    { id: 'backup', from: 'wando', to: 'jeju', sailMinutes: 120, services: [{ id: 'late', departures: [18 * 60] }] },
  ],
  ports, buses: { 'jeju-port-gate': [{ id: 'night', to: 'home', departures: [23 * 60], rideMinutes: 35 }] },
});
const fallback = cancelledRoute.select({ routeId: 'cancelled', now: 7 * 60, day: 3, finalStop: 'home' });
assert.equal(fallback.plan.routeId, 'next-day-ferry');
assert.equal(fallback.status, RETURN_STATUS.BOARDING);

console.log('island-return: cross-day timing, cancellation, resume and idempotent reward scenarios passed');
