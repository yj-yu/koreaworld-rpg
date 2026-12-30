import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';

const read = name => JSON.parse(readFileSync('public/data/' + name + '.json'));
const world = read('world-static');
const court = read('landmarks-meta').meta.find(v => v.id === 'bulguksa-court');
const doc = await new NodeIO().registerExtensions([KHRMeshQuantization]).read('public/' + court.glb);
const [mesh] = doc.getRoot().listMeshes();
const [primitive] = mesh.listPrimitives();
const points = primitive.getAttribute('POSITION');
const floor = court.plat[0].h;
const near = (actual, expected, tolerance = .001) =>
  assert.ok(Math.abs(actual - expected) < tolerance, JSON.stringify({ actual, expected }));

// The west and east towers must be measured from the shared paving,
// independent of the deep skirt below the terrain and the hall behind.
for (const [centre, height] of [[-9.25, 10.75], [9.25, 10.29]]) {
  let top = -Infinity;
  for (let i = 0; i < points.getCount(); i++) {
    const [x, y, z] = points.getElement(i, []);
    if (Math.hypot(x - centre, z) < 3.7) top = Math.max(top, y);
  }
  near(top - floor, height);
  const collider = court.coll.find(([left, right]) => left < centre && centre < right);
  near(collider[4], top);
}
assert.ok(primitive.getMaterial().getEmissiveTexture());
assert.ok(primitive.getAttribute('TEXCOORD_1'));
assert.equal(court.scale ?? 1, 1);
const temple = 'palace-kr-bulguksa';
const site = id => world.heroLandmarks.find(e => e.id === id);
const { kx, kz } = JSON.parse(readFileSync('public/chunks/manifest.json')).origin;
near((site(court.id).lon - site(temple).lon) * kx, 72.738, .03);
near((site(temple).lat - site(court.id).lat) * kz, -6.8, .03);
near(world.landmarkDemY[court.id] + floor - world.landmarkDemY[temple], 4.55);

// Front terrace: gate level, landing level, blocked cheeks and a yard low enough to show both flights
const { solids, STAIRS, YARD } = await import('../scripts/lib/bulguksa-terrace.mjs');
const hall = read('landmarks-meta').meta.find(v => v.id === temple), want = solids({ y0: world.landmarkDemY[temple] });
for (const kind of ['coll', 'plat']) for (const part of want[kind]) assert.ok(hall[kind].some(v => JSON.stringify(v) === JSON.stringify(part)), kind + ' out of step with the model, rerun solids()');
near(STAIRS[0].top - STAIRS[0].mid + STAIRS[0].mid - STAIRS[0].yard, 6.65, .4);
const front = read('landmarks-meta').meta.find(v => v.id === 'bulguksa-terrace'), at = site(front.id);
assert.deepEqual([at.lat, at.lon, front.ry, world.landmarkDemY[front.id]], [site(court.id).lat, site(court.id).lon, court.ry, world.landmarkDemY[court.id]], 'the terrace shares the frame of the court');
const stones = (await new NodeIO().registerExtensions([KHRMeshQuantization]).read('public/' + front.glb)).getRoot().listMeshes()[0].listPrimitives()[0].getAttribute('POSITION');
let foot = Infinity;
for (let i = 0; i < stones.getCount(); i++) { const [x, y, z] = stones.getElement(i, []); if (Math.abs(x) < 2 && z > 33.5) foot = Math.min(foot, y); }
assert.ok(foot + world.landmarkDemY[court.id] < YARD.east, 'the lower flight must reach the yard');
console.log('[PASS] Bulguksa court placement, tower heights, collision and night material');

// Check exported riser edges independently of the generator's step counts.
// Each left tread ends at the inner divider, with a 2 cm overhang.
for (const [x, start, landing, upper, lower, top, mid, yard] of [
  [.4, 22.4, 26.99, 16, 18, 247.05, 243.6, 240.4],
  [-45.2, 22.4, 25.1, 8, 10, 243.38, 241.45, 239.4],
]) {
  const edge = [];
  for (let i = 0; i < stones.getCount(); i++) {
    const [px, py, pz] = stones.getElement(i, []);
    if (Math.abs(px - (x - .16)) < .001) edge.push([py + world.landmarkDemY[front.id], pz]);
  }
  const footZ = x > 0 ? 34.01 : 30.5;
  for (const [a, b, high, low, count] of [
    [start, landing, top, mid, upper], [landing + 2.7, footZ, mid, yard, lower],
  ]) {
    for (let i = 0; i < count; i++) {
      const h = high + (low - high) * i / count;
      const z = a + (b - a) * (i + 1) / count + .02;
      assert.ok(edge.some(([y, d]) => Math.abs(y - h) < .001 && Math.abs(d - z) < .001),
        'Missing tread at ' + [x, h, z]);
    }
  }
}
