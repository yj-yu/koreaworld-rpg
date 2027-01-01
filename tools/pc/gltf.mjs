// The browser's model library contains both Meshopt GLBs and buildings
// sharing a small texture atlas. Never follow a model-supplied file path.
import { GLB_BUFFER, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { readFileSync } from 'node:fs';
import { heroImages,headerEnd } from './hero-images.mjs';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

export async function readModel(bytes, id = '', onImage) {
  await MeshoptDecoder.ready;
  if (!id.startsWith('models/heroes/')) return io.readBinary(bytes);
  const b = Buffer.from(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const end = headerEnd(b,b.length);
  const json = JSON.parse(b.subarray(20,end).toString());
  const external = (json.images ?? []).filter(image => image.uri && !image.uri.startsWith('data:'));
  if (!external.length) return io.readBinary(bytes);
  if (end+8 > b.length || b.readUInt32LE(end+4) !== 0x004e4942 ||
      end+8+b.readUInt32LE(end) !== b.length || json.buffers?.some(v => v.uri))
    throw Error('Expected embedded geometry for ' + id);
  const resources = { [GLB_BUFFER]: b.subarray(end+8) };
  for (const { uri } of external) {
    if (!heroImages.includes(uri)) throw Error('Unregistered shared texture on ' + id);
    resources[uri] = readFileSync(new URL('../../public/models/heroes/' + uri,import.meta.url));
    onImage?.(uri,resources[uri]);
  }
  return io.readJSON({ json, resources });
}
