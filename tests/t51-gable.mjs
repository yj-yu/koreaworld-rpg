import assert from 'node:assert/strict';
import { encodeChunk, FACADE_GABLE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js'; // [JS-DIET-5] 워커 상수 표는 init 메시지로

let result;
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a); // [6c7b890f] 워커가 전역 postMessage 직접 호출
globalThis.self = { postMessage: message => { result = message; } };
await import('../src/chunk-worker.js');
self.onmessage({ data: { type: 'init', tables: WORKER_TABLES } });

const pts = [10, 10, 30, 10, 29.7, 16, 10.4, 16];
self.onmessage({ data: {
  type: 'build',
  buffer: encodeChunk(0, 0, [{ h: 8, k: 6, flags: 0, pts }], []),
  lod: 'near',
} });
assert.equal(result.type, 'built', result.message);
const building = result.coll[0];
assert.equal(building.proceduralFacade, FACADE_GABLE);
for (const [i, j, r] of [[0, 6, 0], [2, 4, 2]]) {
  assert.equal(building.ridge[r], (building.pts[i] + building.pts[j]) / 2);
  assert.equal(building.ridge[r + 1], (building.pts[i + 1] + building.pts[j + 1]) / 2);
}

const { idx, pos, norm } = result.wall;
let gableWalls = 0;
for (let i = 0; i < idx.length; i += 3) {
  const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
  if (norm[a + 1] !== 0 || Math.max(pos[a + 1], pos[b + 1], pos[c + 1]) <= 8.1) continue;
  const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
  const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  assert.ok(Math.abs(ny) < 1e-5, 'gable wall must be vertical');
  assert.ok((nx * norm[a] + nz * norm[a + 2]) / Math.hypot(nx, nz) > 0.99999,
    'gable wall normal must match outward triangle winding');
  gableWalls++;
}
assert.equal(gableWalls, 2);
console.log('PASS T51 gable ridge endpoints, wall normals and procedural output flag');
