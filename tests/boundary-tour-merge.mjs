import assert from 'node:assert/strict';
import { createBoundaryTourSession } from '../public/journey/boundary-tour-session.js';

const stop = (name, x, z = 0) => ({ name, x, z, kind: 'l', icon: '📍' });
const routes = [{
  id: 'district:link:전북 A군 ↔ 충남 B군',
  name: '전북 A군 ↔ 충남 B군',
  stops: [stop('서쪽 거점', 0), stop('경계 마을', 500), stop('중간 거점', 1000), stop('동쪽 거점', 1500)],
  boundary: { type: 'province-boundary' },
}];
const bag = new Map();
const storage = { getItem: k => bag.get(k) ?? null, setItem: (k, v) => bag.set(k, String(v)), removeItem: k => bag.delete(k) };

const source = createBoundaryTourSession({ routes, storage, key: 'merge' });
assert.ok(source.open(routes[0].id, { direction: 1 }));
source.step(0, 0, 10);
const checkpoint = source.checkpoint();
assert.equal(checkpoint.visited.includes('서쪽 거점'), true);

const target = createBoundaryTourSession({ routes, storage: { getItem: () => null, setItem: () => {}, removeItem: () => {} }, key: 'other' });
assert.ok(target.mergeCheckpoint(checkpoint));
assert.deepEqual(target.routeRecord(routes[0].id).visited, ['서쪽 거점']);
assert.equal(target.mergeCheckpoint(checkpoint).boundary.routes[routes[0].id].visited.length, 1);

const reverse = target.core.resumeSaved(routes[0].id, { direction: -1, hub: '서쪽 거점' });
assert.ok(reverse);
assert.equal(target.snapshot().active.direction, -1);
assert.equal(target.snapshot().next.stop.name, '동쪽 거점');

const invalid = target.mergeCheckpoint({ schema: 1, routeId: routes[0].id, visited: ['서쪽 거점', 'unknown'] });
assert.ok(invalid);
assert.equal(target.routeRecord(routes[0].id).visited.includes('unknown'), false);
console.log('boundary-tour-merge: checkpoint import, additive dedupe, reverse resume, and invalid-stop filtering passed');

assert.equal(target.records().length, 1);
assert.equal(target.records()[0].visited.includes('서쪽 거점'), true);
const second = { ...checkpoint, visited: ['서쪽 거점', '경계 마을'], active: { direction: 1, hub: '경계 마을', detours: [] } };
assert.ok(target.mergeCheckpoints([second, checkpoint]));
assert.deepEqual(target.routeRecord(routes[0].id).visited.slice(0, 2), ['서쪽 거점', '경계 마을']);
assert.ok(target.resumeAt('경계 마을', -1));
assert.equal(target.snapshot().active.direction, -1);
console.log('boundary-tour-merge: multi-checkpoint merge and route inventory passed');
