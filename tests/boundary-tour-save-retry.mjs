import assert from 'node:assert/strict';
import { createBoundaryTourSession } from '../public/journey/boundary-tour-session.js';

const stop = (name, x) => ({ name, x, z: 0, kind: 'l', icon: '📍' });
const routes = [{
  id: 'district:link:저장 테스트 ↔ 재진입 테스트',
  stops: [stop('서쪽 거점', 0), stop('경계 마을', 500), stop('동쪽 거점', 1000)],
}];

const bag = new Map();
let failures = 2;
const storage = {
  getItem: key => bag.get(key) ?? null,
  setItem: (key, value) => {
    if (failures > 0) {
      failures--;
      throw new Error('storage temporarily unavailable');
    }
    bag.set(key, value);
  },
  removeItem: key => bag.delete(key),
};

const session = createBoundaryTourSession({ routes, storage, key: 'boundary' });
assert.ok(session.open(routes[0].id, { hub: '서쪽 거점' }));
assert.deepEqual(session.saveStatus(), {
  status: 'pending', attempts: 1, pending: true, lastError: 'storage temporarily unavailable',
});
assert.equal(session.retrySave(), false);
assert.equal(session.saveStatus().attempts, 2);
assert.equal(session.retrySave(), true);
assert.deepEqual(session.saveStatus(), {
  status: 'saved', attempts: 0, pending: false, lastError: null,
});

assert.equal(session.step(0, 0, 10).done, false);
assert.equal(session.step(500, 0, 20).done, false);
assert.equal(session.routeRecord(routes[0].id).visited.length, 2);
assert.ok(JSON.parse(bag.get('boundary')).boundary.routes[routes[0].id]);

const restored = createBoundaryTourSession({ routes, storage, key: 'boundary' });
assert.equal(restored.routeRecord(routes[0].id).visited.length, 2);
assert.equal(restored.snapshot().active, null);
assert.ok(restored.resumeSaved(routes[0].id, { hub: '경계 마을' }));
assert.equal(restored.snapshot().next.stop.name, '동쪽 거점');

console.log('boundary-tour-save-retry: failed writes stay resumable and retry to a durable reload');
