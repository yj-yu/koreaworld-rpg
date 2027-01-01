import assert from 'node:assert/strict';
import { createBusTripState, routeVisits } from '../public/journey/bus-trip-state.js';

const e = (id, sn) => ({ id, sn, stopS: 20 });
const seq = [e('A','시청'), e('B','시장'), e('A','시청'), e('C','터미널')];
const route = { seq, loop: 0, showNo: '순환 01', direction: 'forward' };

const visits = routeVisits(route);
assert.deepEqual(visits.map(v => v.key), ['A#0','B#0','A#1','C#0']);
assert.equal(visits[0].name, visits[2].name);
assert.equal(routeVisits(route, 'reverse').map(v => v.name).join('/'), '터미널/시청/시장/시청');

const saved = {};
const state = createBusTripState(null, v => { saved.trip = v; });
const trip = { spawn: 7, bus: { spawnN: 7 } };
state.observe({ ...route, e: seq[0], i: 0 }, trip, 1000);
assert.equal(state.phase, 'riding');
assert.equal(state.active.visitKey, 'A#0');

assert.equal(state.reserve(visits[2], 1100), true);
assert.equal(state.reservation.visitKey, 'A#1');
state.observe({ ...route, e: seq[1], i: 1 }, trip, 1200);
assert.equal(state.reservation.visitKey, 'A#1', 'same-name repeat remains a distinct visit');
assert.equal(state.validateReservation([visits[1], visits[3]]), null, 'route change cancels stale reservation');
state.reserve(visits[3], 1300);
state.observe(null, null, 1400);
assert.equal(state.phase, 'alighted');
assert.equal(state.reboard({ ...route, e: seq[3], i: 3 }, { spawn: 8 }, 1500), true);
assert.equal(state.phase, 'riding');
assert.equal(state.active.routeKey, '순환 01');

const restored = createBusTripState(saved.trip);
assert.equal(restored.phase, 'riding');
assert.equal(restored.active.visitKey, 'C#0');

const expired = createBusTripState({ ...restored.snapshot(), phase: 'alighted', alightedAt: 1 });
assert.equal(expired.reboard({ ...route, e: seq[0], i: 0 }, trip, 1 + 10 * 60 * 1000 + 1), false);
console.log('[PASS] circular bus direction, repeated stops, reservation changes, reboard, save/resume');
