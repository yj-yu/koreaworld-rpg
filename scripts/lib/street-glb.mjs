import assert from 'node:assert/strict';
import { Format } from '@gltf-transform/core';
import { buildGlbBuffer } from './glb-watermark.mjs';

// Keep the shared granite external and meshopt's fallback virtual. Put
// only our station-specific maps in the binary chunk.
export async function encodeStreet(io, doc) {
  const { json, resources } = await io.writeJSON(doc, { format: Format.GLTF });
  const main = json.buffers.findIndex(b => resources[b.uri]);
  assert.ok(json.images.some(i => i.uri === 'tex/plaza-granite.png'));
  assert.equal(json.buffers.length, 2);
  assert.ok(main >= 0);
  const bin = resources[json.buffers[main].uri];
  delete json.buffers[main].uri;
  if (main === 1) {
    json.buffers.reverse();
    for (const view of json.bufferViews) {
      view.buffer = 1 - view.buffer;
      const ext = view.extensions?.EXT_meshopt_compression;
      if (ext) ext.buffer = 1 - ext.buffer;
    }
  }
  let data = bin;
  for (const image of json.images) {
    if (image.uri === 'tex/plaza-granite.png') continue;
    assert.ok(['Forecourt','StationStone','EastSoffit'].includes(image.name));
    const png = resources[image.uri], offset = (data.length + 3) & ~3;
    delete image.uri;
    image.bufferView = json.bufferViews.length;
    json.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: png.length });
    data = Buffer.concat([data, Buffer.alloc(offset - data.length), png]);
  }
  json.buffers[0].byteLength = (data.length + 3) & ~3;
  return buildGlbBuffer(json, data);
}
