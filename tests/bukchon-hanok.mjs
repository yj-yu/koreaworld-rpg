// Bukchon uses the original Seoul rows as sign and era anchors. Only the near and mid building meshes are replaced.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeChunk, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { FIT_ID } from '../public/props/landmark-ground.js';

const json = p => JSON.parse(fs.readFileSync('public/data/' + p + '.json'));
const world = json('world-static'), lm = json('landmarks-meta');
const houses = world.heroLandmarks.filter(h => h.id.startsWith('palace-hanok-bukchon-'));
assert.equal(houses.length, 4);
const centers = [];
for (const h of houses) {
  const m = lm.meta.find(v => v.id === h.id);
  assert.ok(FIT_ID.test(h.id) && h.est && Number.isFinite(world.landmarkDemY[h.id]));
  assert.ok(m.glb && lm.farShapes[h.id].length);
  const b = fs.readFileSync('public/' + m.glb);
  const glb = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  assert.ok(glb.extensionsRequired.includes('EXT_meshopt_compression'));
  assert.ok(glb.images.every(im => im.uri.startsWith('tex/')));
  for (const {pts} of m.coll) {
    centers.push([(h.lon - 126.978) * 88237.38064104556 + pts.reduce((s,p) => s+p[0], 0) / pts.length,
      (37.5665 - h.lat) * 110950 + pts.reduce((s,p) => s+p[1], 0) / pts.length]);
  }
}
assert.equal(centers.length, 1520);
let result, total = 0;
globalThis.self = { postMessage(v) { result = v; } };
await import('../src/chunk-worker.js');
self.onmessage({data: {type:'init', tables: WORKER_TABLES, roofPalette: ROOF_PALETTE}});
for (const [key, mask] of Object.entries(WORKER_TABLES[19])) {
  const raw = fs.readFileSync('public/chunks/c_' + key.replace(',', '_') + '.bin');
  const buffer = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length);
  const {buildings} = decodeChunk(buffer);
  assert.equal(mask.length, buildings.length);
  const indices = [];
  buildings.forEach(({pts, h}, i) => {
    if (mask[i] !== '1') return;
    assert.ok(h <= 5.5);
    const xs = pts.filter((_, j) => j % 2 === 0), zs = pts.filter((_, j) => j % 2);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    assert.ok(centers.some(([x,z]) => x >= x0 && x <= x1 && z >= z0 && z <= z1), key + '/' + i);
    indices.push(i);
  });
  for (const lod of ['near','mid']) {
    self.onmessage({data: {type:'build', lod, buffer}});
    assert.equal(result.type, 'built', result.message);
    assert.deepEqual(result.archVeto, indices, 'only replaced originals must be excluded from instancing');
    if (lod === 'near') {
      const active = new Set(result.coll.map(c => c.pts?.join(',')));
      for (const i of indices) assert.ok(!active.has(buildings[i].pts.join(',')), 'no duplicate building ' + key + '/' + i);
    }
  }
  total += indices.length;
}
assert.equal(total, 830);
console.log('[PASS] Bukchon hanok, four models, 830 matched buildings, 1520 collision surfaces');
