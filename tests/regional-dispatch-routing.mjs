// Dispatch a moving ambulance to the best of several kerbs. Compare a
// single dispatch against routing separately to each candidate on the
// streamed roads. Terrain and vehicle availability are fixed here.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { regionalCity } from './helpers/regional-city.mjs';
import { sampleEdgeAt } from '../src/traffic/road-graph.js';
import { createDispatch, routesTo, stopsNear } from '../public/traffic-ext/dispatch.js';

// Equal-cost branches must be visited in the same order. Here popping
// the first of three equal priorities promotes the final one before
// the middle one. There is a shared predecessor and a prohibited turn.
const road = (u, v, L = 100) => ({ u, v, L, dx0: 1, dx1: 1, dz0: 0, dz1: 0 });
const last = road(3, 4), a = road(2, 3), b = road(2, 3), c = road(2, 3), first = road(1, 2);
const lanes = [last, a, b, c, first];
const via = (ban, length) => {
  const tree = routesTo(last, 30, lanes, ban);
  assert.equal(tree.get(first).d, length + 30);
  return tree.get(first).n;
};
assert.equal(via(null, 100), a);
assert.equal(via((_, t) => t === a, 100), c);
// A cheaper path found later supersedes an entry already in the heap.
a.L = 280;
b.L = 60;
assert.equal(via(null, 60), b);

const { origin: O } = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
const places = [
  ['Jeongseon', 37.3807, 128.6609], ['Muju', 36.0068, 127.6607],
  ['Haenam', 34.573, 126.599], ['Damyang', 35.321, 126.989],
  ['Andong', 36.568, 128.73], ['Pyeongchang', 37.37, 128.39],
  ['Jeju', 33.4997, 126.5312], ['Yeosu', 34.744, 127.7326],
];
const close = (a, b, r) => Math.abs(Math.floor(a / 250) - Math.floor(b / 250)) <= r;
const city = await regionalCity();
let checked = 0, paths = 0;
try {
  for (const [name, lat, lon] of places) {
    const x = (lon - O.lon) * O.kx, z = (O.lat - lat) * O.kz;
    await city.go([x, z]);
    const edges = city.edges().filter(e => close(e.mx, x, 6) && close(e.mz, z, 6));
    const near = edges.filter(e => close(e.mx, x, 1) && close(e.mz, z, 1));
    const options = { kind: 'ambulance', x, z, along: -7, min: 3.2, reach: 90 };
    const stops = stopsNear(options, near, sampleEdgeAt, { ...options, len: 5.5 }).slice(0, 3);
    const candidates = stops.map(([e, s, cost]) => ({ e, s, cost, tree: routesTo(e, s, edges) }));
    const from = candidates.flatMap(p => [...p.tree]).find(([e, q]) => q.d > 180 && q.d + e.L / 2 < 680)?.[0];
    assert.ok(from, name);
    const agent = { kind: 'ambulance', active: true, edge: from, motion: new Float64Array(16), len: 5.5 };
    agent.motion[0] = from.L / 2;
    let best, attempts = 0;
    for (const p of candidates) {
      if (best && p.cost > best.cost + 25) break;
      attempts++;
      const d = p.e === from ? p.s - from.L / 2 : from.L / 2 + (p.tree.get(from)?.d ?? Infinity);
      if (d > 40 && d < 700 && (!best || p.cost + d * .08 < best.score)) best = { ...p, d, score: p.cost + d * .08 };
    }
    // Even if a Seoul street shares the node number it cannot lead to
    // this regional call. Count its inspections in the local index.
    let reads = 0;
    const foreign = { ...road(-1, best.e.u), get kr() { reads++; return false; } };
    const dispatch = createDispatch({
      THREE, scene: new THREE.Scene(), st: city.st, agents: [agent], sample: sampleEdgeAt,
      eachNear: (x, z, visit, r) => (r === 6 ? [...edges, foreign] : near).forEach(visit),
      surf: () => 0, ground: () => 0, ready: () => true, closed: () => true,
      canRetire: () => false, rider: () => null, barNow() {},
    });
    const run = dispatch.call(options);
    assert.ok(run, name);
    assert.equal(run.plan.e, best.e, name);
    assert.equal(run.plan.s, best.s);
    assert.equal(run.left, best.d);
    assert.equal(run.plan.tree.size, best.tree.size);
    assert.equal(reads, 1, 'duplicate graph scan in ' + name);
    for (const [e, q] of best.tree) {
      const step = run.plan.tree.get(e);
      assert.equal(step.n, q.n);
      assert.equal(step.d, q.d);
      paths++;
    }
    if (attempts > 1) checked++;
  }
} finally {
  city.close();
}
assert.ok(checked >= 6 && paths > 100);
console.log({ checked, paths });
