import assert from 'node:assert/strict';
import { createBoundaryTourSession } from '../public/journey/boundary-tour-session.js';

const stop = (name, x, z = 0) => ({ name, x, z, kind: 'hub', icon: '📍' });
const route = {
  id: 'district:link:강원 A군 ↔ 충북 B군',
  name: '강원 A군 ↔ 충북 B군',
  stops: [stop('서쪽 거점', 0), stop('경계 마을', 300), stop('중간 거점', 600), stop('동쪽 거점', 900)],
  boundary: { type: 'province-boundary' },
};
const saved = {
  boundary: {
    routes: {
      [route.id]: {
        visited: ['서쪽 거점', '중간 거점'],
        active: { direction: -1, hub: '중간 거점', detours: [] },
      },
    },
    closed: {},
    done: {},
  },
};
const bag = new Map();
const storage = {
  getItem: key => bag.get(key) ?? null,
  setItem: (key, value) => bag.set(key, value),
  removeItem: key => bag.delete(key),
};
const session = createBoundaryTourSession({ routes: [route], saved, storage, key: 'journey' });
assert.equal(session.snapshot().active, null, 'saved progress stays idle until the user resumes from the journey card');
assert.equal(session.routeRecord(route.id).visited.length, 2);
assert.ok(session.resumeSaved(route.id, { direction: -1, hub: '중간 거점' }));
assert.equal(session.snapshot().active.direction, -1);
assert.equal(session.snapshot().next.stop.name, '중간 거점');
assert.equal(session.step(600, 0, 10).done, false);
assert.equal(session.snapshot().next.stop.name, '경계 마을');
assert.equal(session.step(300, 0, 20).done, false);
assert.equal(session.snapshot().next.stop.name, '동쪽 거점');
assert.equal(session.step(900, 0, 30).done, true);
assert.equal(session.open(route.id), null, 'replay cannot mint a second completion');
assert.deepEqual(session.routeRecord(route.id).missing, []);
assert.ok(JSON.parse(bag.get('journey')).boundary.done[route.id]);

const partial = {
  boundary: {
    routes: { [route.id]: { visited: ['서쪽 거점', '중간 거점'], active: { direction: 1, hub: '서쪽 거점', detours: [] } } },
    closed: {},
    done: {},
  },
};
const reverse = createBoundaryTourSession({ routes: [route], saved: partial, storage: { getItem: () => null, setItem: () => {}, removeItem: () => {} } });
assert.ok(reverse.resumeSaved(route.id, { direction: 1, hub: '서쪽 거점' }));
assert.ok(reverse.resumeAt('중간 거점', -1));
assert.equal(reverse.snapshot().active.direction, -1);
assert.equal(reverse.snapshot().next.stop.name, '중간 거점');
assert.ok(reverse.revisit(route.id));
assert.equal(reverse.snapshot().next.stop.name, '경계 마을');
console.log('boundary-tour-live-resume: saved card resume, reverse continuation, persistence, missing-section revisit, and no-reward replay passed');
