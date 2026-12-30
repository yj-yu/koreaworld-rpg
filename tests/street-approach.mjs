// An unreachable pin can still have a useful approach along a road.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findWay, streetGraph } from '../public/nav/street-graph.js';

const start = [0, 0], goal = [1000, 100];
const road = [3, 8, 0, 0, 800, 0, 1200, 0];
const isolated = [3, 8, 950, 100, 1050, 100];
const pack = roads => streetGraph([{ roads, regional: true, reach: 25 }]);
const g = pack([road, isolated]);
for (const mode of ['drive', 'walk']) {
  const partial = findWay(g, start, goal, { mode });
  assert.deepEqual(partial.pts.at(-1), [1000, 0]);
  assert.equal(partial.end, 100);
  assert.equal(partial.len, 1000);
  assert.ok(partial.pts.every(([, z]) => z === 0), 'no line across the gap');
}
assert.equal(findWay(g, start, [1100, 0]).end, 0);
assert.equal(findWay(g, start, [950, 100]).end, 100, 'finding a partial approach never connects the graph');
const remote = pack([[3, 8, 0, 0, 150, 0], isolated]);
assert.equal(findWay(remote, start, goal), null, 'no new routing across to an island without an approach');
// A long road can pass close without a single vertex inside the partial
// routing limit. Reach its middle but keep the remaining distance visible.
const pass = pack([[3, 8, 0, 0, 800, 0], [3, 8, 350, 100, 450, 100]]);
const via = findWay(pass, start, [400, 100]);
assert.deepEqual(via.pts, [start, [400, 0]]);
assert.equal(via.end, 100);
const detour = pack([[3, 8, 0, 0, 800, 0, 800, -800, 1300, -800, 1300, 50, 600, 50], isolated]);
assert.deepEqual(findWay(detour, start, goal).pts.at(-1), [800, 0], 'do not trade a small gap for a long detour');

// A T branch can pull a segment toward the kerb. Stop on the cut piece,
// not on the old centre line. Do not invent a road from the kerb to the pin.
const bent = pack([road, isolated, [4, 8, 900, 20, 900, 180]]);
const q = findWay(bent, start, goal);
const [x, z] = q.pts.at(-1);
assert.ok(x > 900 && x < 1200 && z > 0);
assert.ok(Math.abs(z - (1200 - x) / 15) < .001);
assert.ok(Math.abs(q.end - Math.hypot(x - goal[0], z - goal[1])) < .001);

// Keep the previous partial node for flagged surfaces, motorways, missing
// regional provenance and one-way links. None is a safe place to end mid-edge.
for (const flags of [1, 2, 32, 50, 64, 128]) {
  const r = Object.assign([...road], { flags });
  assert.deepEqual(findWay(pack([r, isolated]), start, goal).pts.at(-1), [800, 0]);
}
for (const network of [
  pack([[0, ...road.slice(1)], isolated]),
  streetGraph([{ roads: [road, isolated] }]),
  streetGraph([{ roads: [road, isolated], regional: true, reach: 10 }]),
]) assert.deepEqual(findWay(network, start, goal).pts.at(-1), [800, 0]);

// Exercise the actual sender's tile selection, raw worker decoder and national
// atlas. Coordinates use the KOIES and library points projected into metres.
const read = path => readFileSync(new URL('../public/' + path, import.meta.url));
const atlas = JSON.parse(read('data/korea-atlas.json'));
const net = { atlas, key: {}, url: s => s, kr: atlas.roads, sets: [{ roads: atlas.roads, reach: 600 }] };
const { follow } = await import('../public/nav/street-route.js');
globalThis.document = { baseURI: 'https://game.invalid/' };
globalThis.fetch = async url => new Response(read(new URL(url).pathname.slice(1)));
let pending, way;
globalThis.self = { postMessage(m) { way = m.way; } };
await import('../public/nav/street-route-worker.js');
globalThis.Worker = class {
  postMessage(data) { pending = self.onmessage({ data }); }
  terminate() {}
};
try {
  for (const [name, a, b, x, z, lo, hi] of [
    ['가곡초등학교 → 천마중학교', 28872.418, -13077.898, 26361.712, -9948.332, 90, 92],
    ['묵계초등학교 → 늘푸른작은도서관', 66809.727, 259400.101, 79538.322, 265019.386, 42, 44],
    ['강진고등학교 → 강진동초등학교', -19285.868, 324868.923, -17818.039, 324645.802, 89, 91],
    ['삼일고등학교 → 삼척중앙초등학교', 192993.064, 14869.963, 192642.320, 11111.642, 127, 129],
  ]) {
    way = null;
    follow({ map: { phoneGoal: { x, z }, network: () => net }, st: { pos: { x: a, z: b }, car: {}, mode: 'drive' } });
    await pending;
    assert.ok(way && way.end >= lo && way.end <= hi, name + ' ' + way?.end);
    const [u, v] = way.pts.at(-1);
    assert.ok(Math.abs(Math.hypot(x - u, z - v) - way.end) < .001);
  }
} finally {
  follow({ map: {} });
}
console.log('[PASS] Regional partial approaches retain the real final gap');
