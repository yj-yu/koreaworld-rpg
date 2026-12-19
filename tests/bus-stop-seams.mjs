// node tests/bus-stop-seams.mjs
// Northbound Seomyeon has a shelter 1.4 m after a 71 m road splits into
// a new 28 m edge. Rotate that layout eastbound with the kerb on the right.
import assert from 'node:assert/strict';
import { planRegionalBuses } from '../public/traffic-ext/regional.js';

const shelter = { name: 'Platform', x: 72.4, z: 14.5 };
function street() {
  const nodes = [[0, 0, 1, [], -1], [71, 0, 1, [], -1], [99, 0, 1, [], -1], [71, -35, 1, [], -1]];
  const edges = [], ids = [];
  function add(u, v) {
    const [x, z] = nodes[u], [a, b] = nodes[v];
    const L = Math.hypot(a - x, b - z), id = edges.length, dx = (a - x) / L, dz = (b - z) / L;
    edges.push({ id, u, v, c: 1, w: 26, L, mx: (x + a) / 2, mz: (z + b) / 2,
      pts: [x, z, a, b], cumLen: [0, L], dx0: dx, dz0: dz, dx1: dx, dz1: dz });
    nodes[u][3].push(id);
    ids.push(id);
  }
  add(0, 1); add(1, 2); add(1, 0); add(2, 1);
  return { nodes, edges, edgeBuckets: new Map([[0, ids]]), add };
}
const plan = (g, stops = [shelter]) => planRegionalBuses(g, 0, stops);
{
  const g = street(), [up, down, reverse] = g.edges;
  const opposite = { name: 'Opposite', x: 28, z: -14.5 };
  for (let i = 0; i < 2; i++) {
    const result = plan(g, [shelter, opposite]);
    assert.equal(result.stops, 2);
    assert.equal(up.sn, shelter.name);
    assert.equal(up.stopS, 64, 'retain the 7 m exit clearance');
    assert.equal(down.stopS, -1, 'the same platform is not served twice');
    assert.equal(reverse.sn, opposite.name);
    assert.ok(up.b && reverse.b, 'both directions are routed');
    // The traffic model can stand 1.8 m before its target.
    for (const early of [0, 1.8]) assert.ok(Math.abs(up.stopS - early + 11 * .36 - shelter.x) < 8);
  }
  plan(g, [{ ...shelter, x: 77 }]);
  assert.equal(up.stopS, -1, 'rebuilding the plan clears the previous call');
  assert.equal(down.stopS, 18, 'keep the closer downstream point');
}
for (const [reason, change] of [
  ['traffic signal', g => { g.nodes[1][4] = 0; }],
  ['side street', g => g.add(1, 3)],
  ['incoming one-way street', g => g.add(3, 1)],
  ['closed approach', g => { g.edges[0].dead = true; }],
  ['change of width', g => { g.edges[0].w = 16; }],
  ['turn', g => { g.edges[0].dx1 = 0; g.edges[0].dz1 = 1; }],
]) {
  const g = street();
  change(g);
  plan(g);
  assert.equal(g.edges[0].stopS, -1, reason);
  assert.equal(g.edges[1].stopS, 18, reason);
}
const first = { name: 'Existing', x: 30, z: 14.5 };
for (const order of [[first, shelter], [shelter, first]]) {
  const g = street();
  assert.equal(plan(g, order).stops, 2);
  assert.equal(g.edges[0].sn, first.name, 'direct matches keep their platform in either input order');
  assert.equal(g.edges[1].sn, shelter.name);
}
console.log('[PASS] Regional buses align to split roads without losing other platforms');
