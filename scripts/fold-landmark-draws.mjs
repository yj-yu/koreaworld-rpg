#!/usr/bin/env node
// node scripts/fold-landmark-draws.mjs <landmark.glb ...>
// Folds the untextured materials of a vertex coloured landmark into two draws: one surface and one night light.
// Each material keeps its own roughness, metalness and light colour as one texel of a tiny picture, so the look stays
// and a landmark costs two draw calls in place of four. Run it before scripts/watermark-assets.mjs.
import path from 'node:path';
import zlib from 'node:zlib';
import { NodeIO, TextureInfo } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRMaterialsEmissiveStrength } from '@gltf-transform/extensions';
import { dedup, dequantize, flatten, joinPrimitives, prune, quantize, transformMesh, weld } from '@gltf-transform/functions';

const SIDE = 4; // room for four materials along one row
const crc = b => zlib.crc32(b) >>> 0;
const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]), size = Buffer.alloc(4), sum = Buffer.alloc(4);
  size.writeUInt32BE(data.length); sum.writeUInt32BE(crc(body));
  return Buffer.concat([size, body, sum]);
};
function png(texels) { // one RGB texel for each material, repeated down the picture
  const head = Buffer.alloc(13); head.writeUInt32BE(SIDE, 0); head.writeUInt32BE(SIDE, 4); head.set([8, 2, 0, 0, 0], 8);
  const row = Buffer.from([0, ...Array.from({ length: SIDE }, (_, i) => texels[Math.min(i, texels.length - 1)]).flat()]);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(Buffer.concat(Array(SIDE).fill(row)))), chunk('IEND', Buffer.alloc(0))]);
}
const byte = v => Math.round(Math.min(1, Math.max(0, v)) * 255);
const srgb = v => byte(v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055);
const nearest = info => info.setMagFilter(TextureInfo.MagFilter.NEAREST).setMinFilter(TextureInfo.MinFilter.NEAREST);
const strength = m => m.getExtension('KHR_materials_emissive_strength')?.getEmissiveStrength() ?? 1;

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const file of process.argv.slice(2)) {
  const doc = await io.read(file), root = doc.getRoot(), scene = root.listScenes()[0], buffer = root.listBuffers()[0];
  if (root.listTextures().length) throw Error(file + ': has textures, or is folded already');
  await doc.transform(dequantize(), flatten());
  const sets = [[], []];
  for (const node of root.listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue;
    transformMesh(mesh, node.getMatrix()); node.setMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    for (const p of mesh.listPrimitives()) sets[+/glow|emissive/i.test(p.getMaterial().getName())].push(p);
  }
  for (const n of root.listNodes()) n.dispose();
  const id = path.basename(file, '.glb');
  sets.forEach((prims, lit) => {
    if (!prims.length) return;
    const mats = [...new Set(prims.map(p => p.getMaterial()))];
    if (mats.length > SIDE) throw Error('too many materials');
    for (const m of mats) if (m.getBaseColorFactor().some(v => v < .999)) throw Error(m.getName() + ': colour belongs in the vertices');
    const material = doc.createMaterial(lit ? 'Night_Glow' : 'Surface').setRoughnessFactor(1).setMetallicFactor(1).setDoubleSided(mats.some(m => m.getDoubleSided()));
    const picture = (name, texels) => doc.createTexture(name).setMimeType('image/png').setImage(png(texels));
    material.setMetallicRoughnessTexture(picture('finish', mats.map(m => [255, byte(m.getRoughnessFactor()), byte(m.getMetallicFactor())])));
    nearest(material.getMetallicRoughnessTextureInfo());
    if (lit) {
      const top = Math.max(...mats.map(m => strength(m) * Math.max(...m.getEmissiveFactor())));
      material.setEmissiveFactor([1, 1, 1]).setEmissiveTexture(picture('light', mats.map(m => m.getEmissiveFactor().map(v => srgb(v * strength(m) / top)))));
      nearest(material.getEmissiveTextureInfo());
      material.setExtension('KHR_materials_emissive_strength', doc.createExtension(KHRMaterialsEmissiveStrength).createEmissiveStrength().setEmissiveStrength(top));
    }
    for (const p of prims) {
      const u = (mats.indexOf(p.getMaterial()) + .5) / SIDE, n = p.getAttribute('POSITION').getCount(), uv = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) uv.set([u, .5], i * 2);
      p.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(uv).setBuffer(buffer)).setMaterial(material);
      const c = p.getAttribute('COLOR_0'), rgba = new Uint8Array(n * 4).fill(255), v = [];
      if (c) for (let i = 0; i < n; i++) { c.getElement(i, v); rgba.set(v.slice(0, 3).map(byte), i * 4); }
      p.setAttribute('COLOR_0', doc.createAccessor().setType('VEC4').setArray(rgba).setNormalized(true).setBuffer(buffer));
      for (const s of p.listSemantics()) if (!['POSITION', 'NORMAL', 'COLOR_0', 'TEXCOORD_0'].includes(s)) p.setAttribute(s, null);
    }
    const mesh = doc.createMesh(lit ? 'Night_Glow' : id).addPrimitive(prims.length > 1 ? joinPrimitives(prims) : prims[0]);
    scene.addChild(doc.createNode(mesh.getName()).setMesh(mesh));
  });
  await doc.transform(prune(), dedup(), weld(), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12 }));
  await io.write(file, doc);
  const prims = root.listMeshes().flatMap(m => m.listPrimitives());
  console.log(id, prims.length, 'draws', prims.reduce((s, p) => s + p.getIndices().getCount() / 3, 0), 'triangles');
}
