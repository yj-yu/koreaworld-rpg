// Quantize a raw Blender export in place, without a compressed stream, for heroes recorded in contributions/assets
// (validate-assets accepts no EXT_meshopt_compression there). Texture coordinates of repeating sheets run past 1,
// which quantize() leaves as floats: they are scaled into range here and KHR_texture_transform scales them back.
//   node scripts/quantize-hero.mjs <file.glb>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRTextureTransform } from '@gltf-transform/extensions';
import { dedup, prune, quantize, weld } from '@gltf-transform/functions';

const file = process.argv[2], io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(file);
const ext = doc.createExtension(KHRTextureTransform);
for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
  const uv = prim.getAttribute('TEXCOORD_0'), info = prim.getMaterial()?.getBaseColorTextureInfo();
  if (!uv || !info) continue;
  const a = uv.getArray(), top = Math.ceil(a.reduce((m, v) => Math.max(m, Math.abs(v)), 1));
  uv.setArray(a.map(v => v / top));
  info.setExtension('KHR_texture_transform', ext.createTransform().setScale([top, top]));
}
await doc.transform(dedup(), weld(), quantize({ quantizePosition: 16, quantizeNormal: 8, quantizeTexcoord: 16, quantizeColor: 8 }), prune());
await io.write(file, doc);
