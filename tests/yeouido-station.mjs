import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeChunk } from '../src/chunk-decode.js';

const bytes = path => readFileSync('public/' + path);
const chunk = decodeChunk(new Uint8Array(bytes('chunks/c_-10_9.bin')).buffer);
const origin = JSON.parse(bytes('chunks/manifest.json')).origin;
const meta = JSON.parse(bytes('data/landmarks-meta.json')).meta;
const worldStatic = JSON.parse(bytes('data/world-static.json'));
const en = JSON.parse(bytes('i18n/en.json'));

function checkLandmark({ id, name, enName, h, ptsLen, maxTris, maxBytes, minTopMargin }) {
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

  const glb = bytes(asset.glb);
  const model = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const draws = model.meshes.flatMap(m => m.primitives);
  const triangles = draws.reduce((sum, p) => sum + model.accessors[p.indices].count / 3, 0);
  assert.equal(draws.length, 2, `${id}: expected 2 draw calls (panel + glow)`);
  assert.ok(triangles <= maxTris && glb.length <= maxBytes, `${id}: budget exceeded (${triangles} tris, ${glb.length} bytes)`);
  assert.equal(model.materials.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 1, `${id}: expected 1 emissive material`);

  if (id === 's-trenue') {
    // Glass and lit rooms share a UV layout. Solid fins never emit light.
    const panels = draws.find(p => model.materials[p.material].emissiveTexture);
    assert.ok(panels, 'night windows need their own light mask');
    const mat = model.materials[panels.material];
    assert.ok(mat.pbrMetallicRoughness.baseColorTexture);
    assert.notEqual(mat.pbrMetallicRoughness.baseColorTexture.index, mat.emissiveTexture.index);
    const uv = model.accessors[panels.attributes.TEXCOORD_0];
    assert.equal(uv.type, 'VEC2');
    assert.equal(uv.count, model.accessors[panels.attributes.POSITION].count);
    assert.ok(model.images.every(img => img.bufferView != null && !img.uri), 'maps travel inside the model');
  }

  for (const node of model.nodes) {
    const a = model.accessors[model.meshes[node.mesh].primitives[0].attributes.POSITION];
    const yAt = y => (node.translation?.[1] || 0) + (node.scale?.[1] || 1) * y / (a.normalized ? 32767 : 1);
    assert.ok(yAt(a.min[1]) > 4.5, `${id}: leave storefronts visible`);
    assert.ok(yAt(a.max[1]) < fp.h - minTopMargin, `${id}: leave rooftop sign space visible`);
  }
  return { id, triangles, bytes: glb.length };
}

const st = checkLandmark({
  id: 's-trenue', name: '에스트레뉴', enName: 'S-Trenue',
  h: 154.2, ptsLen: 8, maxTris: 4000, maxBytes: 70000, minTopMargin: -8
});
const tk = checkLandmark({
  id: 'the-k-tower', name: 'The-K타워', enName: 'The-K Tower',
  h: 120.0, ptsLen: 12, maxTris: 4000, maxBytes: 70000, minTopMargin: -8
});
console.log('[PASS] Yeouido Station facades (S-Trenue, The-K Tower)', st, tk);
