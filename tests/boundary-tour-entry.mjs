import assert from 'node:assert/strict';
import { createBoundaryTourSession } from '../public/journey/boundary-tour-session.js';

const stop = (name, x, z = 0) => ({ name, x, z, kind: 'l', icon: '📍' });
const routes = [{
  id: 'district:link:전북 A군 ↔ 충남 B군',
  name: '전북 A군 ↔ 충남 B군',
  stops: [stop('서쪽 거점', 0), stop('경계 마을', 500), stop('중간 거점', 1000), stop('동쪽 거점', 1500)],
  boundary: { type: 'province-boundary' },
}];
const makeStorage = () => {
  const bag = new Map();
  return { getItem: key => bag.get(key) ?? null, setItem: (key, value) => bag.set(key, value), removeItem: key => bag.delete(key) };
};

// This is the same contract used by the J journey card: start, location poll,
// closure choice, checkpoint, reload, reverse resume, and stop.
const storage = makeStorage();
const first = createBoundaryTourSession({ routes, storage, key: 'game' });
assert.ok(first.open(routes[0].id, { direction: 1, hub: '서쪽 거점' }));
assert.equal(first.snapshot().next.stop.name, '서쪽 거점');
assert.equal(first.step(0, 0, 1).done, false);
assert.equal(first.snapshot().next.stop.name, '경계 마을');

assert.equal(first.close(1, '경계 도로 임시 폐쇄', [
  { id: 'river', label: '강변 우회', stops: [stop('강변 우회 거점', 500, 120)] },
  { id: 'village', label: '마을길 우회', stops: [stop('마을길 우회 거점', 500, -120)] },
]), true);
assert.equal(first.snapshot().next.type, 'closure');
assert.equal(first.cancelChoice(), true);
assert.equal(first.snapshot().next.type, 'closure');
assert.ok(first.choose('river'));
assert.equal(first.step(500, 120, 2).done, false);
assert.equal(first.routeRecord(routes[0].id).visited.includes('강변 우회 거점'), true);

const handoff = first.checkpoint();
assert.equal(handoff.schema, 1);
const restored = createBoundaryTourSession({ routes, storage, key: 'game' });
assert.ok(restored.restore(handoff));
assert.deepEqual(restored.routeRecord(routes[0].id).visited, first.routeRecord(routes[0].id).visited);
assert.equal(restored.revisit(routes[0].id).missing.includes('경계 마을'), true);
assert.equal(restored.snapshot().next.stop.name, '경계 마을');

// Completing the missed original stop and remaining stops must close the route
// exactly once; a second open is rejected and cannot mint another completion.
assert.equal(restored.step(500, 0, 3).done, false);
assert.equal(restored.step(1000, 0, 4).done, false);
assert.equal(restored.step(1500, 0, 5).done, true);
assert.equal(restored.open(routes[0].id), null);
assert.deepEqual(restored.routeRecord(routes[0].id).missing, []);

// A separate device can contribute visited hubs and a closure option. Merging
// is additive by stop identity and de-duplicates the route/option ledger.
const other = createBoundaryTourSession({ routes, saved: {
  boundary: {
    routes: { [routes[0].id]: { visited: ['서쪽 거점', '중간 거점'], active: { direction: -1, hub: '중간 거점', detours: ['river'] } } },
    closed: { [routes[0].id]: { '1': { reason: '경계 도로 임시 폐쇄', options: [
      { id: 'river', label: '강변 우회', stops: [stop('강변 우회 거점', 500, 120)] },
    ] } } },
    done: {},
  },
} });
const merged = first.core.merge(other.saved);
assert.ok(merged.boundary.routes || merged.boundary.done);
assert.ok(merged.boundary.closed[routes[0].id]['1'].options.some(o => o.id === 'river'));

console.log('boundary-tour-entry: game start, detour, reload, reverse revisit, merge, and no-reward replay passed');

// A fresh browser controller rehydrates the active route from local storage.
const autoStorage = makeStorage();
const autoFirst = createBoundaryTourSession({ routes, storage: autoStorage, key: 'auto' });
autoFirst.open(routes[0].id, { direction: 1, hub: '서쪽 거점' });
autoFirst.step(0, 0, 10);
const autoReload = createBoundaryTourSession({ routes, storage: autoStorage, key: 'auto' });
assert.equal(autoReload.core.active.id, routes[0].id);
assert.equal(autoReload.snapshot().visited[0], '서쪽 거점');
assert.equal(autoReload.snapshot().next.stop.name, '경계 마을');
console.log('boundary-tour-entry: automatic reload resume passed');

// Merge recomputes completion and exposes all route records for the picker.
const mergeStorage = makeStorage();
const mergeSession = createBoundaryTourSession({ routes, storage: mergeStorage, key: 'merge' });
const mergeOther = { boundary: { routes: { [routes[0].id]: { visited: routes[0].stops.map(s => s.name), active: null } }, closed: {}, done: {} } };
const mergedResult = mergeSession.merge(mergeOther);
assert.ok(mergedResult.boundary.done[routes[0].id]);
assert.equal(mergeSession.routeRecords()[0].done, true);
console.log('boundary-tour-entry: merged completion index passed');

const optionStorage = makeStorage();
const optionSession = createBoundaryTourSession({ routes, storage: optionStorage, key: 'options' });
optionSession.open(routes[0].id, { hub: '중간 거점', direction: -1 });
optionSession.step(1000, 0, 1);
assert.deepEqual(optionSession.resumeOptions(routes[0].id).map(item => item.direction), [1, -1]);
assert.equal(optionSession.resumeOptions(routes[0].id)[0].hub, '중간 거점');
console.log('boundary-tour-entry: explicit resume options passed');
