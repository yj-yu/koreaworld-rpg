import assert from 'node:assert/strict';
import { createBoundaryTourSession } from '../public/journey/boundary-tour-session.js';

const stop = (name, x) => ({ name, x, z: 0, kind: 'l', icon: '📍' });
const route = {
  id: 'district:link:전남 A군 ↔ 경남 B군',
  name: 'A군 ↔ B군',
  stops: [stop('서쪽 거점', 0), stop('경계 마을', 100), stop('중간 거점', 200), stop('동쪽 거점', 300)],
};
const bag = new Map();
const storage = {
  getItem: key => bag.get(key) ?? null,
  setItem: (key, value) => bag.set(key, value),
  removeItem: key => bag.delete(key),
};
const first = createBoundaryTourSession({ routes: [route], storage, key: 'kw15' });
assert.ok(first.open(route.id, { direction: 1, hub: '서쪽 거점' }));
first.step(0, 0, 1);
first.step(100, 0, 2);
first.step(200, 0, 3);
assert.equal(first.snapshot().next.stop.name, '동쪽 거점');
assert.ok(first.resumeAt('중간 거점', -1));
assert.deepEqual(first.snapshot().active, { id: route.id, direction: -1, hub: '중간 거점' });
assert.equal(first.snapshot().next.stop.name, '동쪽 거점');

const second = createBoundaryTourSession({ routes: [route], storage, key: 'kw15' });
assert.deepEqual(second.snapshot().active, { id: route.id, direction: -1, hub: '중간 거점' });
assert.equal(second.snapshot().next.stop.name, '동쪽 거점');
assert.deepEqual(second.routeRecord(route.id).visited, ['서쪽 거점', '경계 마을', '중간 거점']);
console.log('boundary-tour reload and reverse hub resume passed');
