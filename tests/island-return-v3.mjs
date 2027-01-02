import assert from 'node:assert/strict';
import { createIslandReturn, RETURN_STATUS } from '../public/traffic-ext/island-return.js';
import { nearestPortStop, pathValid, straightPortPath, walkMinutes } from '../public/traffic-ext/island-return-path.js';

const routes = [{
  id: 'island-mainland', from: 'island', to: 'mainland', sailMinutes: 90, boardingMinutes: 10,
  services: [{ id: 'day', departures: [480] }], alternatives: ['island-alt'],
}, { id: 'island-alt', from: 'island', to: 'mainland', sailMinutes: 110, boardingMinutes: 10,
  services: [{ id: 'alt-day', departures: [540] }],
}];
const ports = { mainland: { id: 'main-port', busStop: 'main-stop', walkMinutes: 15 } };
const buses = { 'main-stop': [{ id: 'last', to: 'home', departures: [600], rideMinutes: 30 }] };

const path = straightPortPath({ x: 0, z: 0 }, { x: 75, z: 0 });
assert.ok(pathValid(path));
assert.equal(path.meters, 75);
assert.equal(path.minutes, walkMinutes(75));
assert.equal(nearestPortStop({ x: 0, z: 0 }, [{ x: 200, z: 0 }, { x: 20, z: 0 }]).stop.x, 20);

const runtime = createIslandReturn({ routes, ports, buses });
runtime.select({ routeId: 'island-mainland', now: 470, day: 8, finalStop: 'home' });
assert.equal(runtime.snapshot().status, RETURN_STATUS.BOARDING);
runtime.advance(480);
assert.equal(runtime.snapshot().status, RETURN_STATUS.SAILING);
runtime.advance(570);
assert.equal(runtime.snapshot().status, RETURN_STATUS.PORT_WALK);
// The port walk reaches the stop after the last service; this is an explicit
// interruption, not an accidental completion or a stuck boarding state.
runtime.interrupt(575, 'closed-tab');
runtime.resume();
runtime.reachStop(610);
assert.equal(runtime.snapshot().status, RETURN_STATUS.INTERRUPTED);
assert.equal(runtime.snapshot().reason, 'next-day-connection');

const saved = runtime.save();
const reopened = createIslandReturn({ routes, ports, buses });
reopened.restore(saved);
assert.equal(reopened.snapshot().status, RETURN_STATUS.INTERRUPTED);
reopened.resume();
assert.equal(reopened.snapshot().status, RETURN_STATUS.PORT_WALK);
const refreshed = reopened.refreshConnection(580);
assert.equal(refreshed.status, RETURN_STATUS.PORT_WALK);
assert.equal(refreshed.plan.bus.busId, 'last');
reopened.reachStop(580);
reopened.boardBus(600);
reopened.complete(630);
assert.equal(reopened.snapshot().status, RETURN_STATUS.COMPLETE);
assert.equal(reopened.snapshot().rewardGranted, true);
assert.equal(reopened.complete(640).rewardGranted, false);

const cancelled = createIslandReturn({ routes, ports, buses });
cancelled.select({ routeId: 'island-mainland', now: 450, day: 8, finalStop: 'home' });
assert.equal(cancelled.cancel(460, 'weather').plan.routeId, 'island-alt');
assert.equal(cancelled.snapshot().interruptedFrom, 'island-mainland');

console.log('island-return-v3: live clock advance, port walk path, missed last bus recovery, cancel alternative, save/restore and idempotent reward passed');
