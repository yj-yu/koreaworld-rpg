import assert from 'node:assert/strict';
import { createIslandReturn, planReturn, RETURN_STATUS } from '../public/traffic-ext/island-return.js';
import { buildReturnTimeline, nextReturnAction, timelineSummary } from '../public/traffic-ext/island-return-timeline.js';

const routes = [
  { id: 'island-main', from: 'island', to: 'port', sailMinutes: 60, boardingMinutes: 10, alternatives: ['island-alt'],
    services: [{ id: 'late', departures: [22 * 60], delayMinutes: 30 }] },
  { id: 'island-alt', from: 'island', to: 'backup', sailMinutes: 40, boardingMinutes: 10,
    services: [{ id: 'backup', departures: [23 * 60] }] },
];
const ports = {
  port: { id: 'port-terminal', busStop: 'port-stop', walkMinutes: 10 },
  backup: { id: 'backup-terminal', busStop: 'backup-stop', walkMinutes: 5 },
};
const buses = {
  'port-stop': [{ id: 'port-morning', to: 'home', departures: [8 * 60 + 30], rideMinutes: 35 }],
  'backup-stop': [{ id: 'backup-night', to: 'home', departures: [23 * 60 + 50], rideMinutes: 20 }],
};

{
  const p = planReturn({ routes, ports, buses, routeId: 'island-main', now: 20 * 60, day: 40, finalStop: 'home' });
  assert.equal(p.departure, 22 * 60);
  assert.equal(p.arrival, 23 * 60 + 30);
  assert.equal(p.departureDay, 40);
  assert.equal(p.arrivalDay, 40);
  assert.equal(p.bus.day, 41);
}
{
  const p = planReturn({ routes, ports, buses, routeId: 'island-main', now: 23 * 60, day: 40, finalStop: 'home' });
  assert.equal(p.departure, 46 * 60);
  assert.equal(p.departureDay, 41);
  assert.equal(p.arrivalDay, 41);
}
{
  const controller = createIslandReturn({ routes, ports, buses });
  let s = controller.select({ routeId: 'island-main', now: 20 * 60, day: 40, finalStop: 'home' });
  assert.equal(s.status, RETURN_STATUS.BOARDING);
  s = controller.depart(s.plan.departure);
  s = controller.arrive(s.plan.arrival, s.plan.delayMinutes);
  assert.equal(s.day, 40, 'state keeps the original journey day');
  assert.equal(s.plan.arrivalDay, 40);
}
{
  const controller = createIslandReturn({ routes, ports, buses });
  let s = controller.select({ routeId: 'island-main', now: 23 * 60, day: 40, finalStop: 'home' });
  assert.equal(s.plan.departureDay, 41);
  s = controller.depart(s.plan.departure);
  s = controller.arrive(s.plan.arrival, s.plan.delayMinutes);
  assert.equal(s.day, 40);
  assert.equal(s.plan.arrivalDay, 41, 'next-day departure arrival remains on its actual day');
}
{
  const controller = createIslandReturn({ routes, ports, buses });
  let s = controller.select({ routeId: 'island-main', now: 20 * 60, day: 40, finalStop: 'home' });
  assert.equal(s.status, RETURN_STATUS.BOARDING);
  s = controller.depart(s.plan.departure);
  s = controller.arrive(s.plan.arrival, s.plan.delayMinutes);
  s = controller.reachStop(s.plan.arrival + s.plan.walkMinutes);
  assert.equal(s.status, RETURN_STATUS.INTERRUPTED);
  assert.equal(s.reason, 'next-day-connection');
  s = controller.refreshConnection(s.now);
  assert.equal(s.status, RETURN_STATUS.PORT_WALK);
  s = controller.resume();
  assert.equal(s.status, RETURN_STATUS.PORT_WALK);
  s = controller.reachStop(s.plan.bus.at);
  s = controller.boardBus(s.plan.bus.at);
  s = controller.complete(s.now + s.plan.bus.rideMinutes);
  assert.equal(s.status, RETURN_STATUS.COMPLETE);
  assert.equal(s.rewardGranted, true);
  const restored = createIslandReturn();
  const r = restored.restore(controller.save());
  assert.equal(r.rewardGranted, false);
  assert.deepEqual(r.completed, s.completed);
}
{
  const controller = createIslandReturn({ routes, ports, buses });
  let s = controller.select({ routeId: 'island-main', now: 20 * 60, day: 40, finalStop: 'home' });
  s = controller.interrupt(s.plan.departure, 'player-paused');
  assert.equal(s.interruptedStatus, RETURN_STATUS.BOARDING);
  s = controller.resume();
  assert.equal(s.status, RETURN_STATUS.BOARDING);
  s = controller.cancel(s.now, 'player-cancel');
  assert.equal(s.status, RETURN_STATUS.BOARDING);
  assert.equal(s.plan.routeId, 'island-alt');
}
{
  const controller = createIslandReturn({ routes, ports, buses });
  let s = controller.select({ routeId: 'island-main', now: 20 * 60, day: 40, finalStop: 'home' });
  s = controller.depart(s.plan.departure);
  s = controller.arrive(s.plan.arrival);
  s = controller.reachStop(s.plan.arrival + s.plan.walkMinutes);
  s = controller.boardBus(s.plan.bus.at);
  s = controller.complete(s.plan.bus.at + s.plan.bus.rideMinutes);
  assert.equal(s.rewardGranted, true);
  s = controller.complete(s.now);
  assert.equal(s.rewardGranted, false);
}

{
  const snapshot = {
    status: RETURN_STATUS.COMPLETE, day: 40, now: 24 * 60 + 8 * 60 + 30 + 35,
    plan: {
      from: 'island', to: 'port', departure: 22 * 60, scheduledArrival: 23 * 60,
      arrival: 23 * 60 + 30, delayMinutes: 30, walkMinutes: 10, busStop: 'port-stop',
      bus: { busId: 'port-morning', at: 24 * 60 + 8 * 60 + 30, rideMinutes: 35, stop: 'port-stop', to: 'home' },
    },
  };
  const timeline = buildReturnTimeline(snapshot);
  assert.deepEqual(timeline.map(x => x.type), ['departure', 'delay', 'arrival', 'port-walk', 'bus-departure', 'bus-arrival', 'complete']);
  assert.equal(timeline.find(x => x.type === 'delay').minutes, 30);
  assert.equal(timeline.find(x => x.type === 'bus-departure').day, 41);
  assert.match(timelineSummary(snapshot), /다음 날/);
  assert.equal(nextReturnAction(RETURN_STATUS.PORT_WALK), '항구 정류장까지 걸어 연계편을 확인하세요.');
}
\nconsole.log('island-return: rollover, delay, missed-bus, cancel, pause/resume, restore, reward idempotency, and timeline passed');
