import assert from 'node:assert/strict';
import { buildingQuery, roadQuery } from './helpers/prop-spatial.mjs';

const rectangle = (x0, z0, x1, z1) => ({ x0, z0, x1, z1, pts: [x0, z0, x1, z0, x1, z1, x0, z1] });
const buildings = [rectangle(-70, -36, 0, -32), rectangle(-33, -8, -32, 8), rectangle(0, 0, 64, 64)];
const segments = [
  { ax: -94, az: -75, bx: 79, bz: 63, w: 7 },
  { ax: -32, az: -32, bx: -32, bz: -32, w: 2 },
  { ax: 0, az: 0, bx: 70, bz: 0, w: 64 },
];
const distance = (x, z, { ax, az, bx, bz }) => {
  const dx = bx - ax, dz = bz - az;
  const along = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return [Math.hypot(x - ax - along * dx, z - az - along * dz)];
};
const limit = s => s.w / 2 + 0.4;
const onRoad = roadQuery(segments, distance, limit);
const inBuilding = buildingQuery(buildings, 0);
const points = [-100, -70, -64, -36, -33, -32.1, -32, -31.9, -0.1, 0, 0.1, 31.9, 32, 32.1, 64, 100];
for (const x of points) for (const z of points) {
  assert.equal(onRoad(x, z), segments.some(s => distance(x, z, s)[0] < limit(s)), `road at ${x},${z}`);
  assert.equal(inBuilding(x, z), buildings.some(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1), `building at ${x},${z}`);
}
console.log('[PASS] Indexed test probes match brute-force checks across cell and footprint boundaries');
