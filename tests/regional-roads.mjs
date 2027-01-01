// Run with node tests/regional-roads.mjs
import assert from 'node:assert/strict';
import { matchRoadLeg, sampleRoadLeg } from '../public/app-ext/regional-transit/roads.js';

function streets() {
  const nodes = [], edges = [], edgeBuckets = new Map();
  function add(u, v, pts, opts = {}) {
    const cumLen = [0];
    for (let i = 2; i < pts.length; i += 2) {
      cumLen.push(cumLen.at(-1) + Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]));
    }
    const mx = (pts[0] + pts.at(-2)) / 2, mz = (pts[1] + pts.at(-1)) / 2;
    const key = Math.floor(mx / 250) * 100003 + Math.floor(mz / 250);
    const id = edges.length;
    const edge = { u, v, id, mx, mz, pts: Float32Array.from(pts), L: cumLen.at(-1),
      cumLen: Float32Array.from(cumLen), w: 9, c: 2, ...opts };
    if (!edgeBuckets.has(key)) edgeBuckets.set(key, []);
    edgeBuckets.get(key).push(id);
    (nodes[u] ??= [0, 0, 0, []])[3].push(id);
    edges.push(edge);
    return edge;
  }
  return { nodes, edges, edgeBuckets, add };
}

{
  const g = streets();
  const edge = g.add(0, 1, [-300, 0, -220, 0, -220, 0, -220, 100, -100, 100]);
  const a = { x: -230, z: 4 }, b = { x: -110, z: 104 };
  const leg = matchRoadLeg(g, a, b);
  assert.equal(leg.estimated, true);
  assert.deepEqual(leg.points, [[-230, 0], [-220, 0], [-220, 100], [-110, 100]]);
  assert.deepEqual(leg.distances, [0, 10, 110, 220]);
  assert.equal(leg.metres, 220);
  assert.deepEqual(sampleRoadLeg(leg, -1), { x: -230, z: 0, yaw: Math.PI / 2 });
  assert.deepEqual(sampleRoadLeg(leg, 0.25), { x: -220, z: 45, yaw: 0 });
  const out = {};
  assert.equal(sampleRoadLeg(leg, 2, out), out);
  assert.deepEqual(out, { x: -110, z: 100, yaw: Math.PI / 2 });
  assert.equal(sampleRoadLeg(leg, NaN), null);
  assert.equal(matchRoadLeg(g, b, a), null, 'no reverse path on a one-way street');
  assert.equal(matchRoadLeg(g, { ...a, tx: -1, tz: 0 }, b), null, 'opposite direction');
  edge.dead = true;
  edge.pts.fill(0);
  assert.equal(matchRoadLeg(g, a, b), null, 'unloaded street');
  assert.deepEqual(sampleRoadLeg(leg, 0.25), { x: -220, z: 45, yaw: 0 }, 'leg survives eviction');
}

{
  const g = streets();
  g.add(0, 1, [0, 0, 200, 0]);
  g.add(1, 0, [200, 0, 0, 0]);
  const from = { x: 160, z: 5 }, to = { x: 40, z: 5 };
  assert.equal(matchRoadLeg(g, from, to), null, 'opposite kerb is not a shortcut');
  assert.equal(matchRoadLeg(g, { x: 160, z: -5 }, { x: 40, z: -5 }).metres, 120);
  assert.equal(matchRoadLeg(g, { x: 40, z: 5 }, { x: 40, z: -5 }), null, 'no immediate U-turn');
  g.add(1, 2, [200, 0, 200, 100]);
  const block = g.add(2, 3, [200, 100, 0, 100]);
  g.add(3, 0, [0, 100, 0, 0]);
  assert.equal(matchRoadLeg(g, from, to).metres, 480, 'ordered stops wrap around block');
  block.cf = 1;
  assert.equal(matchRoadLeg(g, from, to), null, 'pedestrian zone');
}

{
  const g = streets();
  const from = { x: 40, z: 5 }, to = { x: 320, z: 5 };
  g.add(0, 1, [0, 0, 120, 0]);
  g.add(1, 2, [120, 0, 220, 0], { w: 2.5 });
  g.add(1, 2, [120, 0, 170, 65, 220, 0]);
  g.add(1, 2, [120, 0, 170, -30, 220, 0]);
  g.add(2, 3, [220, 0, 400, 0]);
  g.add(4, 5, [0, 3, 100, 3]); // closest, disconnected
  const before = JSON.stringify(g.edges);
  const leg = matchRoadLeg(g, from, to);
  assert.deepEqual(leg.points, [[40, 0], [120, 0], [170, -30], [220, 0], [320, 0]]);
  assert.equal(JSON.stringify(g.edges), before, 'no edits to shared traffic state');
  assert.equal(matchRoadLeg(g, null, to), null);
  assert.equal(matchRoadLeg(g, from, from), null);
  assert.equal(matchRoadLeg(g, from, { x: 6000, z: 0 }), null, 'outside stream');
  assert.equal(matchRoadLeg(undefined, from, to), null);
}

{
  const g = streets();
  g.add(0, 1, [0, 0, 100, 0], { c: 0 });
  g.add(2, 3, [0, 0, 100, 0], { ys: [6, 6] });
  const start = { x: 30, z: 5 }, end = { x: 70, z: 5 };
  assert.equal(matchRoadLeg(g, start, end), null, 'no boarding on expressway or overpass');
  g.add(4, 5, [0, 0, 100, 0]);
  const ids = g.edgeBuckets.get(0);
  ids.push(...new Array(9000).fill(0));
  assert.equal(matchRoadLeg(g, start, end), null, 'bounded projection cost');
}
console.log('Regional road matching and distance sampling passed.');
