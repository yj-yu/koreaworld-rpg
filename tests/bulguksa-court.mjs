import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';

const read = name => JSON.parse(readFileSync('public/data/' + name + '.json'));
const world = read('world-static');
const court = read('landmarks-meta').meta.find(v => v.id === 'bulguksa-court');
const doc = await new NodeIO().read('public/' + court.glb);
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
console.log('[PASS] Bulguksa court placement, tower heights, collision and night material');
