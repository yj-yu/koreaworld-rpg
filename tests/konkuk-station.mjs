import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeChunk } from '../src/chunk-decode.js';

const bytes = path => readFileSync('public/' + path);
const origin = JSON.parse(bytes('chunks/manifest.json')).origin;
const meta = JSON.parse(bytes('data/landmarks-meta.json')).meta;
const worldStatic = JSON.parse(bytes('data/world-static.json'));
const en = JSON.parse(bytes('i18n/en.json'));

function checkKonkukLandmark({ id, chunkFile, name, enName, h, ptsLen, maxTris, maxBytes, minTopMargin, podiumIndex }) {
  const chunk = decodeChunk(new Uint8Array(bytes(chunkFile)).buffer);
  const matches = chunk.buildings.filter(b => Math.abs(b.h - (podiumIndex != null ? 6.5 : h)) < 0.2 && b.pts.length === ptsLen);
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
  assert.ok(asset.inline && asset.approxFacade && asset.approxDims);
  if (podiumIndex != null) {
    assert.ok(fp.hEst && chunk.buildings[podiumIndex] === fp);
    assert.ok(asset.far && asset.walkableRoof && asset.coll.length);
    // The twins pivot around the oriented envelope of the lot.
    if (id === 'the-classic-500') {
      assert.ok(Math.hypot(cx-8200.9,cz-3120.8)<4);
      cx = 8200.9;
      cz = 3120.8;
    }
  } else {
    assert.ok(!asset.far && asset.coll.length === 0);
    assert.ok(Math.abs(asset.h - fp.h) < 0.2);
  }
  assert.equal(asset.h, h);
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
  // The arcade meets a sloping forecourt. Only its entrance skirt extends
  // below the local anchor. The tree crowns rise above the roof screen.
  if (id === 'lotte-star-city') {
    assert.ok(Math.abs(minY + .25) < .003 && maxY >= h && maxY < h+4);
    assert.ok(asset.coll.some(b => b.h === h));
  } else {
    assert.ok(minY >= -0.05 && minY <= 0.05, `${id}: the street model should ground at y=0 (got ${minY})`);
    if (id === 'the-classic-500') assert.ok(Math.abs(maxY - h) < .03);
    else assert.ok(maxY < fp.h - minTopMargin, `${id}: leave rooftop sign space visible`);
  }
  return { id, triangles, bytes: glb.length };
}

const classic = checkKonkukLandmark({
  id: 'the-classic-500', chunkFile: 'chunks/c_16_6.bin', name: '더클래식500', enName: 'The Classic 500',
  h: 181.2, ptsLen: 48, maxTris: 4700, maxBytes: 191000, podiumIndex: 57
});
const store = checkKonkukLandmark({
  id: 'lotte-star-city', chunkFile: 'chunks/c_16_6.bin', name: '롯데백화점 건대스타시티점',
  enName: 'Lotte Department Store, Konkuk Star City',
  h: 57.8, ptsLen: 50, maxTris: 9800, maxBytes: 330000, podiumIndex: 56
});
const starcity = checkKonkukLandmark({
  id: 'starcity-youngzone', chunkFile: 'chunks/c_16_5.bin', name: '스타시티영존', enName: 'Star City Young Zone',
  h: 60.0, ptsLen: 16, maxTris: 4450, maxBytes: 278000, minTopMargin: -2
});
console.log('[PASS] Konkuk Univ Station facades (The Classic 500, Lotte, Star City Young Zone)', classic, store, starcity);
