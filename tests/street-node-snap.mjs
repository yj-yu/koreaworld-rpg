// The road worker snaps atlas points, local Float32 copies and regional pack points
// in input order. Compare against an exhaustive search independent of bucket sizing.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { streetGraph } from '../public/nav/street-graph.js';

function reference(roads) {
  const X = [], Z = [], edges = [];
  const cell = x => Math.floor(x / 4);
  function earlier(i, j) {
    if (cell(X[i]) !== cell(X[j])) return cell(X[i]) < cell(X[j]);
    return cell(Z[i]) < cell(Z[j]); // insertion order within a cell
  }
  for (const r of roads) {
    let a = -1;
    for (let k = 2; k + 1 < r.length; k += 2) {
      const x = r[k], z = r[k + 1];
      let b = -1, best = 4;
      for (let i = 0; i < X.length; i++) {
        if (Math.abs(X[i] - x) > 4 || Math.abs(Z[i] - z) > 4) continue;
        const d = Math.hypot(X[i] - x, Z[i] - z);
        if (d < best || (d === best && b >= 0 && earlier(i, b))) { best = d; b = i; }
      }
      if (b < 0) { b = X.length; X.push(x); Z.push(z); }
      if (a >= 0 && a !== b) edges.push([a, b]);
      a = b;
    }
  }
  return { X, Z, edges };
}

function check(roads) {
  const expected = reference(roads);
  const { X, Z, segs } = streetGraph([{ roads, regional: true, reach: 25 }]);
  assert.deepEqual({ X, Z, edges: segs.map(s => [s.a, s.b]) }, expected);
}
check([]);
// Exact ties across cells, tied points in one cell, 4 m exclusion and negative boundaries.
check([
  [3, 8, 3, 0, -3, 0, 0, 0, 0, 50],
  [3, 8, -16, 3, -16, -3, -16, 0, -16, 50],
  [3, 8, 35, 35, 32, 32, 33.5, 33.5, 50, 50],
  [3, 8, -20, 100, -16, 100, -12.001, 100, -12, 100],
]);
// Cells separated by powers of two can hash to the same bucket. Include a nearby
// return after the chain fills, both across a cell boundary and on the same side.
const long = [];
for (let i = -24; i < 24; i++) long.push([3, 8, 4096 * i - .1, 100, 4096 * i + .1, 110]);
check([...long, ...long.map(([, , x]) => [3, 8, x + .3, 101, x + .1, 111])]);

const { roads } = JSON.parse(fs.readFileSync(new URL('../public/data/korea-atlas.json', import.meta.url)));
const sample = [];
for (let i = 0; i < roads.length; i += Math.ceil(roads.length / 80)) {
  const r = roads[i].slice(0, 22);
  sample.push(r, Float32Array.from(r));
}
check(sample);
console.log('street node snap ok');
