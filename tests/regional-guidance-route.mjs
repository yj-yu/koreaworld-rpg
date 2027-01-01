import assert from 'node:assert/strict';
import test from 'node:test';
import { createRegionalRoadControls, filterFromSnapshot } from '../public/nav/road-controls.js';
import { streetGraph, findWay } from '../public/nav/street-graph.js';

const line = (c, ...p) => [c, 10, ...p.flat()];
const roads = [
  line(1, [0, 0], [100, 0]),
  line(1, [100, 0], [200, 0]),
  line(2, [100, 0], [100, 100], [200, 0]),
];

test('regional controls follow their time window and survive reload without stale state', () => {
  let now = Date.parse('2027-01-02T03:00:00Z');
  const store = new Map();
  const a = createRegionalRoadControls({ now: () => now, storage: store, controls: [{
    id: 'morning-work', kind: 'construction', segment: [100, 0, 200, 0],
    start: '2027-01-02T02:00:00Z', end: '2027-01-02T04:00:00Z',
  }] });
  assert.equal(a.current().length, 1);
  assert.equal(a.blocked({ segment: { a: [100, 0], b: [200, 0] } }), true);
  a.persist();
  const b = createRegionalRoadControls({ now: () => now, storage: store });
  assert.equal(b.current().length, 1);
  now = Date.parse('2027-01-02T05:00:00Z');
  assert.equal(b.current().length, 0);
  assert.equal(b.blocked({ segment: { a: [100, 0], b: [200, 0] } }), false);
});

test('closed regional street is removed from the legal route and restored after release', () => {
  const graph = streetGraph([{ roads, regional: true, reach: 4 }]);
  const controls = { version: 1, revision: 4, controls: [{
    id: 'junction-work', kind: 'construction', active: true,
    segment: [100, 0, 200, 0], radius: 2,
  }] };
  const blocked = filterFromSnapshot(controls).blocked;
  const open = findWay(graph, [0, 0], [200, 0], { mode: 'drive' });
  const detour = findWay(graph, [0, 0], [200, 0], { mode: 'drive', blocked });
  assert.ok(open && detour);
  assert.ok(detour.len > open.len + 30, 'legal detour is longer than the closed direct leg');
  assert.ok(detour.pts.some(([x, z]) => z > 50), 'detour uses the alternate regional arm');
  const restored = findWay(graph, [0, 0], [200, 0], { mode: 'drive', blocked: filterFromSnapshot({ revision: 5, controls: [] }).blocked });
  assert.ok(restored && restored.len < detour.len, 'release restores the direct route');
});

test('route updates are idempotent when the same construction set is streamed twice', () => {
  const store = new Map();
  const g = createRegionalRoadControls({ storage: store });
  const first = g.replace([{ id: 'x', kind: 'construction', active: true, segment: [0, 0, 10, 0] }]);
  const second = g.replace([{ id: 'x', kind: 'construction', active: true, segment: [0, 0, 10, 0] }]);
  assert.equal(second.revision, first.revision);
  assert.deepEqual(g.snapshot().controls, first.controls);
});
console.log('[PASS] regional guidance route controls: time windows, detours, restoration, idempotent streaming');
