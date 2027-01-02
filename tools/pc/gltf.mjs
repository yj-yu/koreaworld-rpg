// The browser's model library contains both Meshopt GLBs and buildings
// sharing a small texture atlas. Never follow a model-supplied file path.
import { GLB_BUFFER, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { readFileSync } from 'node:fs';
import { heroImages,headerEnd } from './hero-images.mjs';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

// Validate every sidecar against the source's own registry before handing
// the GLB to the decoder. Return a lazy conversion so a warm survey can
// hash those inputs without expanding millions of vertices first.
export function bindImages(bytes,id,resolve) {
  const b=Buffer.from(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const end=headerEnd(b,b.length);
  const json=JSON.parse(b.subarray(20,end).toString());
  const external=(json.images ?? []).filter(image=>image.uri && !image.uri.startsWith('data:'));
  if (!external.length) return;
  if (end+8>b.length || b.readUInt32LE(end+4)!==0x004e4942 ||
      end+8+b.readUInt32LE(end)!==b.length || json.buffers?.some(v=>v.uri))
    throw Error('Expected embedded geometry for '+id);
  const resources={ [GLB_BUFFER]: b.subarray(end+8) };
  for (const {uri} of external) {
    if (uri===GLB_BUFFER) throw Error('Invalid GLB image on '+id);
    if (Object.hasOwn(resources,uri)) continue;
    resources[uri]=resolve(uri);
  }
  return async()=>{
    await MeshoptDecoder.ready;
    return io.readJSON({json,resources});
  };
}

export async function readModel(bytes, id = '', onImage) {
  if (id.startsWith('models/heroes/')) {
    const decode=bindImages(bytes,id,uri=>{
      if (!heroImages.includes(uri)) throw Error('Unregistered shared texture on ' + id);
      const image=readFileSync(new URL('../../public/models/heroes/' + uri,import.meta.url));
      onImage?.(uri,image);
      return image;
    });
    if (decode) return decode();
  }
  await MeshoptDecoder.ready;
  return io.readBinary(bytes);
}
