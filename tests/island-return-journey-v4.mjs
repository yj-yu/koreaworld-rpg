import assert from 'node:assert/strict';
import { createIslandReturn, planReturn, RETURN_STATUS } from '../public/traffic-ext/island-return.js';

const routes = [
  { id: 'island-main', from: 'island', to: 'port-a', sailMinutes: 90, boardingMinutes: 10,
    alternatives: ['island-alt'],
    services: [{ id: 'morning', departures: [8 * 60] }] },
  { id: 'island-alt', from: 'island', to: 'port-b', sailMinutes: 70, boardingMinutes: 10,
    services: [{ id: 'fallback', departures: [13 * 60] }] },
];
const ports = {
  'port-a': { id: 'port-a-terminal', busStop: 'port-a-stop', walkMinutes: 18 },
  'port-b': { id: 'port-b-terminal', busStop: 'port-b-stop', walkMinutes: 8 },
};
const buses = {
  'port-a-stop': [{ id: 'a-last', to: 'home', departures: [11 * 60 + 30], rideMinutes: 35 }],
  'port-b-stop': [{ id: 'b-last', to: 'home', departures: [15 * 60], rideMinutes: 30 }],
};

const chosen = planReturn({ routes, ports, buses, routeId: 'island-main', now: 7 * 60, day: 10, finalStop: 'home' });
assert.equal(chosen.reason, 'connected');
assert.equal(chosen.bus.at, 11 * 60 + 30);
assert.equal(chosen.sameDay, true);

const delayed = createIslandReturn({ routes, ports, buses: { 'port-a-stop': [], 'port-b-stop': buses['port-b-stop'] } });
delayed.select({ routeId: 'island-main', now: 7 * 60, day: 10, finalStop: 'home' });
delayed.depart(8 * 60);
delayed.arrive(12 * 60, 180);
const missed = delayed.reachStop(12 * 60 + 18);
assert.equal(missed.status, RETURN_STATUS.INTERRUPTED);
assert.equal(missed.reason, 'missed-last-bus');
assert.equal(missed.plan.bus, null);

const nextBuses = {
  'port-a-stop': [{ id: 'a-next', to: 'home', departures: [8 * 60], rideMinutes: 35 }],
};
const next = createIslandReturn({ routes, ports, buses: nextBuses });
next.select({ routeId: 'island-main', now: 7 * 60, day: 10, finalStop: 'home' });
next.depart(8 * 60);
next.arrive(24 * 60 + 2 * 60, 0);
const nextState = next.reachStop(24 * 60 + 2 * 60 + 18);
assert.equal(nextState.status, RETURN_STATUS.INTERRUPTED);
assert.equal(nextState.reason, 'next-day-connection');
assert.equal(nextState.plan.bus.day, 11);
assert.equal(next.resume().status, RETURN_STATUS.PORT_WALK);
assert.equal(next.refreshConnection(24 * 60 + 2 * 60 + 18).status, RETURN_STATUS.INTERRUPTED);

const alt = createIslandReturn({ routes, ports, buses });
alt.select({ routeId: 'island-main', now: 7 * 60, day: 10, finalStop: 'home' });
const replacement = alt.cancel(7 * 60 + 30, 'weather');
assert.equal(replacement.status, RETURN_STATUS.BOARDING);
assert.equal(replacement.reason, 'weather');
assert.equal(replacement.interruptedFrom, 'island-main');
assert.equal(replacement.plan.routeId, 'island-alt');

alt.depart(13 * 60);
alt.interrupt(13 * 60 + 5, 'closed-tab');
const saved = alt.save();
const restored = createIslandReturn({ routes, ports, buses });
restored.restore(saved);
assert.equal(restored.snapshot().status, RETURN_STATUS.INTERRUPTED);
assert.equal(restored.resume().status, RETURN_STATUS.SAILING);

restored.arrive(14 * 60);
restored.reachStop(14 * 60 + 8);
restored.boardBus(restored.snapshot().plan.bus.at);
const completed = restored.complete(15 * 60);
assert.equal(completed.status, RETURN_STATUS.COMPLETE);
assert.equal(completed.rewardGranted, true);
assert.equal(restored.complete(15 * 60 + 1).rewardGranted, false);
assert.equal(restored.snapshot().completed.length, 1);

console.log('island-return-journey-v4: delay, walking, fallback, next-day, resume, idempotency passed');
