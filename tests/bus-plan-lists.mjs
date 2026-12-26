// The bus planner keeps one set of search lists while the road graph is the same (public/traffic-ext/bus-service.js planSteps).
// That is only right if a search never reads what an earlier search left in them: every path from lists used 3,000 times
// must be the path from brand new lists.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { busPath } from '../public/traffic-ext/regional.js';

let seed = 11; const R = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const N = 900, nodes = [], edges = [];
for (let i = 0; i < N; i++) nodes.push([R() * 3000, R() * 3000, 0, []]);
for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) {
  const j = Math.floor(R() * N); if (j === i) continue;
  const L = Math.hypot(nodes[i][0] - nodes[j][0], nodes[i][1] - nodes[j][1]) * (R() < .5 ? .2 : 1);
  for (const [u, v] of [[i, j], [j, i]]) { nodes[u][3].push(edges.length); edges.push({ u, v, L, c: 1 + Math.floor(R() * 6), dead: R() < .03, cf: R() < .05 }); }
}
const mk = () => ({ seen: new Uint32Array(N), dist: new Float64Array(N), prev: new Int32Array(N), costs: new Float64Array(4 * edges.length + 8), ids: new Int32Array(4 * edges.length + 8), base: 0, edges, nodes, e0: 0, stamp: 0, cap: 0 });
const used = mk(); let found = 0;
for (let q = 0; q < 3000; q++) {
  const a = edges[Math.floor(R() * edges.length)], b = edges[Math.floor(R() * edges.length)], cap = [600, 1500, 3000, 6000][q % 4], rejoin = q % 3 === 0;
  const fresh = mk(); fresh.cap = used.cap = cap;
  const want = busPath(a, b, fresh, rejoin), got = busPath(a, b, used, rejoin);
  assert.deepEqual(got && got.map(e => edges.indexOf(e)), want && want.map(e => edges.indexOf(e)), 'search ' + q + ' differs on used lists');
  if (want?.length) found++;
}
assert.ok(found > 300, 'the graph must connect enough pairs to mean something: ' + found);
const src = fs.readFileSync(new URL('../public/traffic-ext/bus-service.js', import.meta.url), 'utf8');
assert.match(src, /const kept = web && web\.edges === edges && web\.nodes === nodes && web\.base === base && web\.e0 === lo && web\.seen\.length === size && web\.costs\.length === count;/, 'lists are kept only for the same roads and sizes');
console.log(`[PASS] bus plan lists: 3000 searches on used lists equal new lists, ${found} with a path`);
