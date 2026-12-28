// Compare the worker's compact graph with a direct expansion of every
// segment, including ordering at equal-cost forks and repeated cuts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { streetGraph, findWay } from '../public/nav/street-graph.js';

function verify(sets) {
  const g = streetGraph(sets);
  const { X, Z, segs, out } = g;
  const { offsets, targets, lengths, flags } = out;
  const rows = Array.from(X, () => []);
  for (const s of segs) {
    let a = s.a;
    for (const [, b] of [...(s.cut || []), [1, s.b]]) {
      if (a === b) continue;
      const distance = Math.hypot(X[a] - X[b], Z[a] - Z[b]);
      rows[a].push([b, distance, s.c, s.way >= 0]);
      rows[b].push([a, distance, s.c, s.way <= 0]);
      a = b;
    }
  }
  assert.equal(offsets.length, X.length + 1);
  assert.equal(offsets[0], 0);
  assert.equal(offsets.at(-1), targets.length);
  assert.equal(lengths.length, targets.length);
  assert.equal(flags.length, targets.length);
  assert.equal(offsets.byteLength + targets.byteLength + lengths.byteLength + flags.byteLength,
    4 * (X.length + 1) + 13 * targets.length);
  for (let n = 0; n < X.length; n++) {
    const actual = [];
    for (let i = offsets[n]; i < offsets[n + 1]; i++) {
      actual.push([targets[i], lengths[i], flags[i] & 127, !!(flags[i] & 128)]);
    }
    assert.deepEqual(actual, rows[n]);
  }
  return g;
}

test('empty, isolated, crossing and one-way roads preserve ordered full precision arcs', () => {
  verify([]);
  verify([{ roads: [[3, 8, -80, 30, -80, 30]] }]);
  const g = verify([{ roads: [
    [3, 8, -105.1, 2.2, 98.8, 1.8],
    [4, 7, 13, 4, 12, 93],
    [5, 6, -35, -1, -30, -78],
    [7, 3, -30, -78, -44, -137]
  ], ow: '1200' }]);
  assert.equal(g.segs[0].cut.length, 2);
  assert.ok(g.out.lengths.some(d => Math.fround(d) !== d));
});

test('large parallel road counts survive 16-bit boundaries', () => {
  const roads = Array(65537).fill([3, 8, 0, 0, 100, 0]);
  const g = streetGraph([{ roads, ow: '1'.repeat(roads.length) }]);
  assert.deepEqual([...g.out.offsets], [0, roads.length, 2 * roads.length]);
  assert.equal(g.out.targets.at(-1), 0);
  assert.equal(g.out.flags[65536], 131);
  assert.equal(g.out.flags[65537], 3);
});

test('unknown class values cannot become traversable after byte conversion', () => {
  const g = streetGraph([{ roads: [[259, 8, 0, 0, 100, 0]] }]);
  assert.equal(g.out.flags[0] & 127, 127);
  assert.equal(findWay(g, [0, 0], [100, 0]), null);
});
