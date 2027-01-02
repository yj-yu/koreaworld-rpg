import assert from 'node:assert/strict';
import { createIslandReturn, planReturn, RETURN_STATUS } from '../public/traffic-ext/island-return.js';

const port = { id: 'main-port', busStop: 'main-stop', walkMinutes: 20 };
const ports = { main: port };
const buses = { 'main-stop': [{ id: 'last-local', to: 'home', departures: [22 * 60], rideMinutes: 30 }] };
const routes = [{
  id: 'island-main', from: 'island', to: 'main', sailMinutes: 90, boardingMinutes: 10,
  services: [{ id: 'late', departures: [20 * 60] }],
}];

{
  const p = planReturn({ routes, ports, buses, routeId: 'island-main', now: 18 * 60, day: 40, finalStop: 'home' });
  assert.equal(p.departureDay, 40);
  assert.equal(p.arrivalDay, 40);
  assert.equal(p.bus.day, 40);
  assert.equal(p.reason, 'connected');
  assert.equal(p.baseDay, 40);
}

{
  const delayed = [{
    ...routes[0],
    services: [{ id: 'late', departures: [20 * 60], delayMinutes: 40 }],
  }];
  const p = planReturn({ routes: delayed, ports, buses, routeId: 'island-main', now: 18 * 60, day: 40, finalStop: 'home' });
  assert.equal(p.arrivalDay, 40);
  assert.equal(p.bus.day, 41, 'a missed terminal bus must roll to the next day');
  assert.equal(p.reason, 'next-day-connection');
}

{
  const alternate = [{
    ...routes[0], alternatives: ['island-alt'],
  }, {
    id: 'island-alt', from: 'island', to: 'main', sailMinutes: 80, boardingMinutes: 10,
    services: [{ id: 'backup', departures: [21 * 60] }],
  }];
  const c = createIslandReturn({ routes: alternate, ports, buses });
  c.select({ routeId: 'island-main', now: 18 * 60, day: 40, finalStop: 'home' });
  assert.equal(c.snapshot().status, RETURN_STATUS.BOARDING);
  c.cancel(18 * 60, 'cancelled');
  assert.equal(c.snapshot().status, RETURN_STATUS.BOARDING);
  assert.equal(c.snapshot().plan.routeId, 'island-alt');
  assert.equal(c.snapshot().reason, 'cancelled');
}

{
  const c = createIslandReturn({ routes, ports, buses });
  c.select({ routeId: 'island-main', now: 18 * 60, day: 40, finalStop: 'home' });
  c.depart(20 * 60);
  c.arrive(21 * 60);
  c.reachStop(21 * 60 + 20);
  c.boardBus(22 * 60);
  const first = c.complete(22 * 60 + 30);
  assert.equal(first.rewardGranted, true);
  const saved = c.save();
  const restored = createIslandReturn({ routes, ports, buses });
  restored.restore(saved);
  assert.equal(restored.snapshot().rewardGranted, false);
  const replay = restored.complete(23 * 60);
  assert.equal(replay.status, RETURN_STATUS.COMPLETE);
  assert.equal(replay.rewardGranted, false);
}
console.log('KW11 island return schedule, cancellation, restore, and reward idempotency passed');
