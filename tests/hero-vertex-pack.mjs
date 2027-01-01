// The distant shell and the close details share one index list.
import { unpack, mark, detect } from '../scripts/asset-mark.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildGlbBuffer, parseGlbBuffer } from '../scripts/lib/glb-watermark.mjs';
import { deliveryHeroes, packHeroVertices } from '../scripts/lib/pack-hero-vertices.mjs';
import { MeshoptDecoder } from '../public/lib/meshopt_decoder.js';

const key = 'EXT_meshopt_compression';
function decoded({ json, bin }, i) {
  const v = json.bufferViews[i], e = v.extensions?.[key];
  if (!e) return bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength);
  assert.equal(e.mode, 'ATTRIBUTES');
  assert.equal(e.count * e.byteStride, v.byteLength);
  const bytes = Buffer.alloc(v.byteLength);
  MeshoptDecoder.decodeGltfBuffer(bytes, e.count, e.byteStride,
    bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode);
  return bytes;
}

// Plain indices and image bytes can precede, follow or separate attributes.
const indices = Buffer.from([0,0,1,0,2,0,1,0,2,0,3,0]);
const data = Buffer.from(Array.from({length: 20 * 512}, (_, i) => ((i % 20) * 11 + Math.floor(i / 240)) & 255));
const tail = Buffer.from('atlas!');
const bin = Buffer.concat([indices, data, tail]);
const header = {
  buffers: [{byteLength: bin.length}],
  bufferViews: [
    {buffer: 0, byteOffset: 0, byteLength: indices.length, target: 34963},
    {buffer: 0, byteOffset: indices.length, byteLength: data.length, byteStride: 20, target: 34962},
    {buffer: 0, byteOffset: indices.length + data.length, byteLength: tail.length},
  ],
};
const plain = buildGlbBuffer(header, bin);
const packed = await packHeroVertices(plain);
assert.ok(packed.length < plain.length);
const roundTrip = parseGlbBuffer(packed);
for (const [i, expected] of [indices, data, tail].entries()) assert.deepEqual(decoded(roundTrip, i), expected);
assert.equal(await packHeroVertices(packed), packed);
header.bufferViews[2].byteOffset -= 4;
await assert.rejects(packHeroVertices(buildGlbBuffer(header, bin)), /overlapping/);

header.bufferViews[2].byteOffset += 4;
const more = Buffer.alloc(512 * 4, 127);
const second = Buffer.concat([bin, Buffer.alloc(2), more]);
header.buffers[0].byteLength = second.length;
header.bufferViews.unshift({buffer: 0, byteOffset: bin.length + 2, byteLength: more.length,
  byteStride: 4, target: 34962});
const multi = parseGlbBuffer(await packHeroVertices(buildGlbBuffer(header, second)));
for (const [i, expected] of [more, indices, data, tail].entries()) assert.deepEqual(decoded(multi, i), expected);
assert.equal(multi.json.bufferViews[0].byteOffset, data.length);
assert.equal(multi.json.buffers[1].byteLength, data.length + more.length);

// Exercise the same order as the Pages build. A cyclic origin mark only
// touches indices. The vertex pack must keep those bytes, each texture and
// every floor, UV and normal, even on the four separate attribute streams.
let sourceBytes = 0, deliveredBytes = 0;
for (const file of deliveryHeroes) {
  const raw = readFileSync('public/models/heroes/' + file);
  assert.ok(mark(unpack(raw)), file);
  const source = parseGlbBuffer(raw);
  assert.ok(!source.json.extensionsRequired?.includes(key), file);
  const delivered = await packHeroVertices(raw);
  assert.ok(delivered.length < raw.length, file);
  assert.ok(detect(unpack(delivered)), file);
  const asset = parseGlbBuffer(delivered);
  for (const k of ['accessors', 'meshes', 'nodes', 'images', 'materials']) {
    assert.deepEqual(asset.json[k], source.json[k], file);
  }
  assert.equal(asset.json.bufferViews.length, source.json.bufferViews.length);
  for (const [i, view] of asset.json.bufferViews.entries()) {
    assert.ok(decoded(asset, i).equals(decoded(source, i)), file + ' view ' + i);
    if (view.target === 34962) {
      assert.equal(view.buffer, 1);
      assert.ok(view.byteOffset + view.byteLength <= asset.json.buffers[1].byteLength);
    } else assert.equal(view.buffer, 0);
  }
  sourceBytes += raw.length;
  deliveredBytes += delivered.length;
}
console.log('[PASS] Hero vertices, texture views and marked indices', deliveryHeroes.size, sourceBytes, deliveredBytes);
