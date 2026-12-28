// Boarding at a bend depends on the incoming roads, not on the number
// of main-road continuations represented by two-way edges.
import assert from 'node:assert/strict';
import { planRegionalBuses } from '../public/traffic-ext/regional.js';

function fixture(count, padding) {
  const edges = [], nodes = Array.from({length: 20 + count * 3}, () => [0, 0, 0, []]);
  const edgeBuckets = new Map(), stops = [];
  let reads = 0;
  function add(u, v, x, z) {
    const id = edges.length;
    const edge = { u, v, id, mx: x + 25, mz: z, w: 8, L: 50, c: 2,
      dx0: 1, dz0: 0, dx1: 1, dz1: 0, pts: [x, z, x + 50, z], cumLen: [0, 50] };
    edges.push(edge);
    nodes[u][3].push(id);
    return edge;
  }
  add(1, 11, 0, 0); // Outside the regional slice.
  for (let i = 0; i < count; i++) {
    const u = 10 + 3 * i, x = 1000 * i;
    const approach = add(u, u + 1, x, 0);
    const road = add(u + 1, u + 2, x + 50, 0);
    add(u + 2, u + 1, x + 50, 0);
    edgeBuckets.set(i * 4 * 100003, [approach.id, road.id]);
    stops.push({x: x + 55, z: 3, name: 'Stop ' + i});
  }
  for (let i = 0; i < padding; i++) {
    const e = add(2, 3, -1000, -1000);
    Object.defineProperty(e, 'v', { get() { reads++; return 3; } });
  }
  const graph = { nodes, edges, edgeBuckets };
  return { edges, add, stops, reads: () => reads, run: () => planRegionalBuses(graph, 1, stops) };
}

const f = fixture(48, 2000);
assert.equal(f.run().stops, 48);
assert.ok(f.reads() <= 4000, 'irrelevant roads visited once for bounds and once for incoming links');
for (let i = 0; i < 48; i++) {
  assert.equal(f.edges[i * 3 + 1].sn, 'Stop ' + i);
  assert.equal(f.edges[i * 3 + 1].stopS, 43);
}

const junction = fixture(1, 0);
const side = junction.add(4, 11, 0, -40);
junction.run();
assert.equal(junction.edges[2].stopS, 18, 'another incoming road makes this a real junction');
side.dead = true;
junction.run();
assert.equal(junction.edges[1].stopS, 43, 'retired and reverse roads do not block the unique approach');
junction.edges[1].dx1 = 0;
junction.run();
assert.equal(junction.edges[2].stopS, 18, 'do not move a stop around a sharp turn');
junction.stops[0].x = 82;
junction.run();
assert.equal(junction.edges[2].stopS, 32);
console.log('[PASS] regional bus approaches, dead roads, two-way junctions and bounded scans');
