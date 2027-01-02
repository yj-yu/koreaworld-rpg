import assert from 'node:assert/strict';
import { createBoundaryTourSession } from '../public/journey/boundary-tour-session.js';

const stop = (name, x, z = 0) => ({ name, x, z, kind: 'l', icon: '📍' });
const route = { id: 'district:link:전남 A군 ↔ 충북 B군', name: '전남 A군 ↔ 충북 B군',
  stops: [stop('서쪽 거점', 0), stop('경계 거점', 500), stop('중간 거점', 1000), stop('동쪽 거점', 1500)] };
const bag = new Map();
const storage = { getItem: k => bag.get(k) ?? null, setItem: (k, v) => bag.set(k, v), removeItem: k => bag.delete(k) };
const game = createBoundaryTourSession({ routes: [route], storage, key: 'boundary' });

assert.ok(game.open(route.id, { hub: '서쪽 거점' }));
assert.equal(game.step(0, 0, 1).done, false);
assert.equal(game.snapshot().active.hub, '서쪽 거점');
assert.equal(game.step(500, 0, 2).done, false);
assert.equal(game.snapshot().active.hub, '경계 거점');

const next = game.snapshot().next;
assert.equal(next.stop.name, '중간 거점');
assert.equal(game.close(1, '임시 폐쇄', [
  { id: 'north', label: '북쪽 우회', stops: [stop('북쪽 우회 거점', 750, 90)] },
  { id: 'south', label: '남쪽 우회', stops: [stop('남쪽 우회 거점', 750, -90)] },
]), true);
assert.equal(game.snapshot().next.type, 'closure');
assert.ok(game.choose('north'));
assert.equal(game.step(750, 90, 3).done, false);

const restored = createBoundaryTourSession({ routes: [route], storage, key: 'boundary' });
assert.equal(restored.routeRecord(route.id).active.hub, '경계 거점');
assert.ok(restored.resumeAt('경계 거점', -1));
assert.equal(restored.snapshot().active.direction, -1);
assert.equal(restored.snapshot().next.stop.name, '경계 거점');

assert.ok(restored.revisit(route.id));
assert.ok(restored.snapshot().missing.includes('중간 거점'));
assert.equal(restored.snapshot().next.stop.name, '중간 거점');
console.log('KW15 boundary map resume, detour, reverse hub, and missing-stop replay passed');
