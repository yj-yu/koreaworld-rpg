// A two-way corridor with unequal travel times and a fractional starting offset.
import assert from 'node:assert/strict';
import { planSignals, createRegionPlan } from '../public/traffic-ext/signal-plan.js';

function corridor(n, turn = 0) {
  const lights = Array.from({ length: n }, (_, i) => Object.assign(
    [100 * i + turn, 0, 1 - turn, turn, [5.125, 31.25, 13.5, 4.75, 7.125][i], 0, i === 2 ? 1 : 0, 9],
    { est: 1 }));
  const edges = [];
  for (let i = 1; i < n; i++) {
    const length = 60 + i % 4 * 27.7;
    for (const [a, b, w] of [[i - 1, i, 22], [i, i - 1, 15]]) {
      edges.push({ el: -1, w, L: length + 15, ms: [[10, a, turn], [10 + length, b, turn]] });
    }
  }
  return { nodes: [], lights, edges };
}
const offsets = g => g.lights.map(l => l[4]);
const outside = () => false;
const graph = corridor(4);
for (const _ of planSignals(graph, outside)) {}
assert.deepEqual(offsets(graph), [37.5, 30, 21, 9]);

// One sweep outside Seoul. A rebuilt graph swaps both axes and adds a fifth light.
const visit = createRegionPlan(), first = corridor(4), again = corridor(5, 1);
assert.equal(visit(first, outside, 0).kept, 0);
assert.deepEqual(offsets(first), [37.5, 31.25, 21, 9]);
assert.equal(visit(again, outside, 0).kept, 4);
assert.deepEqual(offsets(again), [10, 3.75, 35.5, 23.5, 19.5]);
assert.ok(again.lights.every(l => l.s1 === 14.5));
