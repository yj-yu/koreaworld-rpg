import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { gzipSync } from 'node:zlib';
import { Vector3, Matrix4 } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

const id = 'the-plaza-seoul';
const json = path => JSON.parse(readFileSync(path));
const origin = json('public/chunks/manifest.json').origin;
const entries = json('public/data/landmarks-meta.json').meta.filter(e => e.id === id);
assert.equal(entries.length, 1);
const [asset] = entries;
assert.equal(asset.name, '더플라자호텔');
assert.equal(json('public/i18n/en.json')[asset.name], 'The Plaza Seoul');
assert.equal(json('public/data/world-static.json').landmarkDemY[id], 42.45);
assert.ok(asset.inline && asset.approxFacade && asset.approxDims && !asset.far && !asset.coll.length);
const contrib = json('contributions/assets/' + id + '.json');
assert.deepEqual(contrib.origin, [asset.lon, asset.lat]);
assert.deepEqual(contrib.files, [asset.glb]);
assert.equal(contrib.license, 'CC-BY-SA-4.0');

const x = (asset.lon - origin.lon) * origin.kx, z = (origin.lat - asset.lat) * origin.kz;
const chunk = decodeChunk(new Uint8Array(readFileSync('public/chunks/c_0_0.bin')).buffer);
const footprint = chunk.buildings.find(b => {
  if (b.h !== asset.h || b.pts.length !== 48) return false;
  let cx = 0, cz = 0;
  for (let i = 0; i < 48; i += 2) { cx += b.pts[i]; cz += b.pts[i + 1]; }
  return Math.hypot(cx / 24 - x, cz / 24 - z) < 0.02;
});
assert.ok(footprint, 'expected unique 77 m hotel at Seoul Plaza');
const ring = Array.from({length: 24}, (_, i) => [footprint.pts[2*i] - x, footprint.pts[2*i + 1] - z]);
const walls = ring.map(([a, b], i) => {
  const [c, d] = ring[(i + 1) % ring.length], w = Math.hypot(c - a, d - b);
  return { a, b, w, u: (c - a) / w, v: (d - b) / w };
});
const longest = walls.reduce((best, edge) => best.w > edge.w ? best : edge);
assert.ok(longest.w > 54 && longest.u > 0.99);

const bytes = readFileSync('public/' + asset.glb);
const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
const doc = await io.readBinary(bytes);
const root = doc.getRoot();
assert.equal(root.listTextures().length, 0);
assert.equal(root.listMaterials().filter(m => m.getEmissiveFactor().some(v => v > 0)).length, 1);
let tris = 0, draws = 0, maxGap = 0, minY = Infinity, maxY = -Infinity;
const glass = new Set(), frame = new Set();
for (const node of root.listNodes()) {
  if (!node.getMesh()) continue;
  const matrix = new Matrix4().fromArray(node.getWorldMatrix());
  for (const prim of node.getMesh().listPrimitives()) {
    draws++;
    tris += prim.getIndices().getCount() / 3;
    const pos = prim.getAttribute('POSITION');
    for (let j = 0; j < pos.getCount(); j++) {
      const p = new Vector3().fromArray(pos.getElement(j, [])).applyMatrix4(matrix);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
      let gap = Infinity;
      for (const wall of walls) {
        const { a, b, w, u, v } = wall, dx = p.x - a, dz = p.z - b;
        const along = dx*u + dz*v, near = Math.min(w, Math.max(0, along));
        gap = Math.min(gap, Math.hypot(dx - near*u, dz - near*v));
        if (wall !== longest || along < 0 || along > w || p.y < 15 || p.y > 65) continue;
        // 서울광장 정면의 유리와 접힌 창틀은 깊이가 달라야 한다.
        const depth = dx*v - dz*u;
        if (Math.abs(depth - 0.17) < 0.015) glass.add(Math.round(p.y * 10));
        if (Math.abs(depth - 0.61) < 0.015) frame.add(Math.round(p.y * 10));
      }
      maxGap = Math.max(maxGap, gap);
    }
  }
}
assert.ok(minY >= 4.75 && maxY < asset.h - 0.6, 'keep storefronts and roof clear');
assert.ok(maxGap < 0.9, 'keep facade within the wall clearance by exit 6');
assert.ok(glass.size >= 32 && frame.size >= 15, 'expected 16 rows of recessed glazing');
assert.equal(draws, 2);
const gzip = gzipSync(bytes).length;
assert.ok(tris <= 4800 && bytes.length <= 220 * 1024 && gzip <= 60 * 1024, 'geometry and transfer budgets');
console.log('[PASS] The Plaza Seoul', { tris, draws, gzip, bytes: bytes.length, maxGap });
