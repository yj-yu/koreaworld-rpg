import assert from 'node:assert/strict';
import { busPath } from '../public/traffic-ext/regional.js';

// A moved junction makes the geometric distance longer than a legal trip.
// A raw straight-line heuristic would settle the 300 m route too soon.
const nodes = [[0, 0], [900, 0], [300, 0]];
let seed = 21078;
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
while (nodes.length < 52) nodes.push([random() * 1200, random() * 900]);
for (const n of nodes) n.push(0, []);
const size = nodes.length;
const edges = [];
const best = nodes.map((_, u) => nodes.map((_, v) => u === v ? 0 : Infinity));
function add(u, v, length, c = 1, dead = false) {
  nodes[u][3].push(edges.length);
  edges.push({ u, v, L: length, c, dead });
  if (!dead) best[u][v] = Math.min(best[u][v], length * (c >= 4 ? 1.6 : 1));
}
add(0, 2, 300);
add(0, 1, 100);
add(1, 2, 100);
add(0, 2, 1, 1, true);
for (let u = 3; u < size; u++) {
  for (let i = 0; i < 4; i++) {
    const v = Math.floor(random() * size);
    if (v !== u) add(u, v, 200 + random() * 500, i + 1, random() < .16);
  }
}
// All live edges cost at least a tenth of the distance between their nodes.
const heap = { nodes, edges, e0: 0, base: 0, stamp: 0, estimate: .1,
  seen: new Uint32Array(size), prev: new Int32Array(size), dist: new Float64Array(size),
  costs: new Float64Array(edges.length + 1), ids: new Int32Array(edges.length + 1) };
for (let k = 0; k < size; k++) for (let i = 0; i < size; i++) for (let j = 0; j < size; j++)
  best[i][j] = Math.min(best[i][j], best[i][k] + best[k][j]);
for (const cap of [200, 900, 4000]) {
  heap.cap = cap;
  for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) {
    const path = busPath({ v: i }, { u: j }, heap);
    if (best[i][j] > cap) { assert.equal(path, null); continue; }
    let cost = 0, at = i;
    for (const e of path) {
      assert.equal(e.u, at);
      assert.ok(!e.dead);
      at = e.v;
      cost += e.L * (e.c >= 4 ? 1.6 : 1);
    }
    assert.equal(at, j);
    assert.ok(Math.abs(cost - best[i][j]) < 1e-8);
  }
}
console.log('[PASS] directed regional bus costs match all-pairs distances under three ranges');
