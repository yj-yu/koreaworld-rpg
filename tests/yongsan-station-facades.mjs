import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeChunk } from '../src/chunk-decode.js';

const bytes = path => readFileSync('public/' + path);
const origin = JSON.parse(bytes('chunks/manifest.json')).origin;
const meta = JSON.parse(bytes('data/landmarks-meta.json')).meta;
const worldStatic = JSON.parse(bytes('data/world-static.json'));
const en = JSON.parse(bytes('i18n/en.json'));

function checkYongsanLandmark({ id, chunkFile, name, enName, h, ptsLen, maxTris, maxBytes, minTopMargin }) {
  const chunk = decodeChunk(new Uint8Array(bytes(chunkFile)).buffer);
  const matches = chunk.buildings.filter(b => Math.abs(b.h - h) < 0.2 && b.pts.length === ptsLen);
  assert.equal(matches.length, 1, `${id}: expected unique chunk footprint`);
  const fp = matches[0];
  const n = fp.pts.length / 2;
  let cx = 0, cz = 0;
  for (let i = 0; i < n; i++) { cx += fp.pts[2 * i]; cz += fp.pts[2 * i + 1]; }
  cx /= n; cz /= n;

  const entries = meta.filter(e => e.id === id);
  assert.equal(entries.length, 1, `${id}: expected single landmarks-meta entry`);
  const [asset] = entries;
  assert.equal(asset.name, name);
  assert.equal(en[name], enName);
  assert.ok(typeof worldStatic.landmarkDemY[id] === 'number', `${id}: missing landmarkDemY`);
  assert.ok(asset.inline && asset.approxFacade && asset.approxDims && !asset.far && asset.coll.length === 0);
  assert.ok(Math.abs(asset.h - fp.h) < 0.2);
  assert.ok(Math.abs((asset.lon - origin.lon) * origin.kx - cx) < 0.02, `${id}: lon mismatch`);
  assert.ok(Math.abs((origin.lat - asset.lat) * origin.kz - cz) < 0.02, `${id}: lat mismatch`);

  const manifest = JSON.parse(readFileSync(`contributions/assets/${id}.json`, 'utf8'));
  assert.equal(manifest.id, id);
  assert.equal(manifest.license, 'CC-BY-SA-4.0');
  assert.deepEqual(manifest.files, [asset.glb]);

  const glb = bytes(asset.glb);
  const model = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const draws = model.meshes.flatMap(m => m.primitives);
  const triangles = draws.reduce((sum, p) => sum + model.accessors[p.indices].count / 3, 0);
  assert.equal(draws.length, 2, `${id}: expected 2 draw calls (panel + glow)`);
  assert.ok(triangles <= maxTris && glb.length <= maxBytes, `${id}: budget exceeded (${triangles} tris, ${glb.length} bytes)`);
  assert.equal(model.materials.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 1, `${id}: expected 1 emissive material`);

  let minY = Infinity, maxY = -Infinity;
  for (const node of model.nodes) {
    const a = model.accessors[model.meshes[node.mesh].primitives[0].attributes.POSITION];
    const yAt = y => (node.translation?.[1] || 0) + (node.scale?.[1] || 1) * y / (a.normalized ? 32767 : 1);
    minY = Math.min(minY, yAt(a.min[1]));
    maxY = Math.max(maxY, yAt(a.max[1]));
  }
  assert.ok(minY >= -0.05 && minY <= 0.05, `${id}: corner pilasters should ground at y=0 (got ${minY})`);
  assert.ok(maxY < fp.h - minTopMargin, `${id}: leave rooftop sign space visible`);
  return { id, triangles, bytes: glb.length };
}

const lsTower = checkYongsanLandmark({
  id: 'ls-yongsan-tower', chunkFile: 'chunks/c_-2_8.bin', name: 'LS용산타워', enName: 'LS Yongsan Tower',
  h: 121.7, ptsLen: 20, maxTris: 2000, maxBytes: 90000, minTopMargin: -8
});
const summit = checkYongsanLandmark({
  id: 'yongsan-prugio-summit', chunkFile: 'chunks/c_-3_8.bin', name: '용산 푸르지오 써밋', enName: 'Yongsan Prugio Summit',
  h: 155.0, ptsLen: 8, maxTris: 2000, maxBytes: 51200, minTopMargin: 2.0
});
console.log('[PASS] Sinyongsan & Yongsan Station facades (LS Yongsan Tower, Yongsan Prugio Summit)', lsTower, summit);
