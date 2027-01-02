import assert from 'node:assert/strict';
import { createBoundaryTourSession } from '../public/journey/boundary-tour-session.js';

const stop = (name, x, z = 0) => ({ name, x, z, kind: 'l', icon: '📍' });
const routes = [{
  id: 'district:link:전남 A군 ↔ 전북 B군',
  stops: [stop('서쪽 거점', 0), stop('경계 거점', 300), stop('중간 거점', 600), stop('동쪽 거점', 900)],
}];

const makeStorage = () => {
  const bag = new Map();
  return { getItem: k => bag.get(k) ?? null, setItem: (k, v) => bag.set(k, v), removeItem: k => bag.delete(k) };
};

// The browser session is the public map entry point: reverse resume must not
// require callers to reach into .core.
const source = createBoundaryTourSession({ routes, storage: makeStorage() });
assert.ok(source.open(routes[0].id, { hub: '서쪽 거점' }));
source.step(0, 0, 1);
assert.equal(source.resumeAt('중간 거점', -1).stops[0].name, '서쪽 거점');
assert.equal(source.snapshot().active.direction, -1);
assert.equal(source.snapshot().next.stop.name, '중간 거점');

// Transfer a pending closure to a completely fresh save. The pending options
// must survive even though the destination has no prior closure ledger.
source.close(2, '중간 구간 통제', [
  { id: 'river', label: '강변 우회', stops: [stop('강변 우회', 600, 100)] },
  { id: 'village', label: '마을길 우회', stops: [stop('마을길 우회', 600, -100)] },
]);
const handoff = source.checkpoint();
assert.equal(handoff.pending.options.length, 2);

const destination = createBoundaryTourSession({ routes, storage: makeStorage() });
assert.ok(destination.restore(handoff));
assert.equal(destination.snapshot().pending.options.length, 2);
assert.equal(destination.snapshot().pending.reason, '중간 구간 통제');
assert.equal(destination.cancelChoice(), true);
assert.equal(destination.snapshot().pending, null);

// The closure can be re-opened and chosen after cancellation, then survives
// another session recreation and cannot mint a second completion reward.
destination.close(2, '중간 구간 통제', [
  { id: 'river', label: '강변 우회', stops: [stop('강변 우회', 600, 100)] },
]);
assert.ok(destination.choose('river'));
destination.step(600, 100, 2);
const afterChoice = destination.saved;
const reload = createBoundaryTourSession({ routes, saved: afterChoice, storage: makeStorage() });
assert.equal(reload.routeRecord(routes[0].id).visited.includes('강변 우회'), true);
assert.equal(reload.revisit(routes[0].id).missing.includes('중간 거점'), true);
assert.equal(reload.stop(), undefined);
assert.equal(reload.snapshot().active, null);

console.log('boundary-tour-session handoff, public reverse resume, cancellation, and detour persistence passed');
