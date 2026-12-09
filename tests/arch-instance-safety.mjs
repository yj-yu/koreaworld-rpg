import assert from 'node:assert/strict';
import { RFLAG_BRIDGE } from '../src/chunk-format.js';
import { createInstanceSafety, instanceFootprintIoU } from '../scripts/lib/arch-instance-safety.mjs';

const candidate = (x, z, offset = 0, yaw = 0) => ({ x, z, offset, yaw, w: 4, d: 2 });
const rectangle = (x0, z0, x1, z1) => [x0, z0, x1, z0, x1, z1, x0, z1];

// Full-width pavement catches a box the centerline misses, even across a grid boundary.
const road = { c: 4, w: 8, flags: 0, pts: [0, 28, 60, 28] };
const roadside = createInstanceSafety([]);
roadside.addRoad(road);
assert.equal(roadside.assess(candidate(30, 32.5)), 'road');
assert.equal(roadside.assess(candidate(30, 33)), null);
for (const exempt of [{ ...road, flags: RFLAG_BRIDGE }, { ...road, c: 5 }]) {
  const safety = createInstanceSafety([]);
  safety.addRoad(exempt);
  assert.equal(safety.assess(candidate(30, 32.5)), null);
}

// Circle and polygon intersections can involve only the perimeter of a rotated box.
const landmark = createInstanceSafety([
  { x: 0, z: 0, r: 3, margin: 0, poly: null },
  { x: 20, z: 0, r: 6, margin: 0, poly: rectangle(19.8, -4, 20.2, 4) },
]);
assert.equal(landmark.assess(candidate(4, 0, 0, Math.PI / 4)), 'landmark');
assert.equal(landmark.assess(candidate(20, 0, 1)), 'landmark');

// Touching or the candidate's own source is allowed, thin positive overlap is not.
const buildings = createInstanceSafety([]);
buildings.addBuilding(rectangle(28, -1, 32, 1), 0);
assert.equal(buildings.assess(candidate(30, 0, 0)), null);
assert.equal(buildings.assess(candidate(33.99, 0, 1)), 'building');
assert.equal(buildings.assess(candidate(34, 0, 2)), null);

// Check accepted replacement boxes too, including when no source polygon is hit.
const replacements = createInstanceSafety([]);
assert.equal(replacements.assess(candidate(0, 0)), null);
assert.equal(replacements.assess(candidate(3, 0, 1)), 'building');
const full = rectangle(-2, -1, 2, 1);
assert.equal(instanceFootprintIoU(candidate(0, 0), full, 8), 1);
assert.equal(instanceFootprintIoU({ ...candidate(0, 0), w: 2, d: 1 }, full, 8), 0.25);
assert.equal(instanceFootprintIoU(candidate(4, 0), full, 8), 0);
const notched = [-2, -1, 2, -1, 2, 0, 0, 0, 0, 1, -2, 1];
assert.equal(instanceFootprintIoU(candidate(0, 0), notched, 6), 0.75);
// The upper-right notch is empty. A rejected piece must leave the index unchanged.
const pieces = [[0, 1, 0, 0.5], [0, 0.5, 0.5, 1]];
const notchRoad = { c: 4, w: 0.2, flags: 0, pts: [0.5, 0.5, 1.5, 0.5] };
const compound = createInstanceSafety([]);
compound.addRoad(notchRoad);
assert.equal(compound.assess(candidate(0, 0)), 'road');
assert.equal(compound.assess(candidate(0, 0), pieces), null);
assert.equal(compound.assess({ ...candidate(-1, 0.5, 1), w: 0.5, d: 0.5 }), 'building');
assert.equal(compound.assess({ ...candidate(1, 0.8, 2), w: 0.5, d: 0.2 }), null);
const atomic = createInstanceSafety([]);
atomic.addBuilding(rectangle(-1.5, 0.4, -0.5, 0.7), 3);
assert.equal(atomic.assess(candidate(0, 0), pieces), 'building');
assert.equal(atomic.assess({ ...candidate(1, -0.5, 4), w: 0.5, d: 0.5 }), null);
// [ARCH-COV] Pavement the source building already covers is not new intrusion; extra pavement still is.
const sourced = createInstanceSafety([]);
sourced.addRoad(road);
assert.equal(sourced.assess(candidate(30, 32.5, 10), undefined, rectangle(28, 31.5, 32, 33.5)), null);
assert.equal(sourced.assess(candidate(10, 32.5, 11), undefined, rectangle(8, 32, 12, 33.5)), 'road');
assert.equal(sourced.assess(candidate(50, 32.5, 12), undefined, [48, 31.5, 48, 33.5, 52, 33.5, 52, 31.5]), null);
assert.equal(sourced.assess(candidate(30.5, 32.5, 13), undefined, rectangle(28.5, 31.5, 32.5, 33.5)), 'building');
console.log('[PASS] ARCH-4 road corridors, landmark perimeters and replacement overlap, source-covered pavement');
