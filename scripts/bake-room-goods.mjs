#!/usr/bin/env node
// Chairs and baked goods for walk-in cafes, restaurants and bakeries, cut down from NVIDIA SimReady assets (CC BY 4.0).
// node scripts/bake-room-goods.mjs <folder with one GLB per asset, named like the asset>
// Source: https://huggingface.co/datasets/nvidia/simready-assets. The originals (7,000 to 37,000 triangles, 4096 px) stay out of the
// repository. Out come public/zones/interior-goods.glb (shapes, no picture) and public/textures/interior-goods.webp (one tile each).
// The tiles are painted into the picture sheet a room already has, so a room needs no further texture and no further draw.
import path from 'node:path';
import { Document, NodeIO, VertexLayout } from '@gltf-transform/core';
import { dedup, flatten, join, weld } from '@gltf-transform/functions';
import { MeshoptSimplifier as Simplifier } from 'meshoptimizer';
import sharp from 'sharp';

const TILE = 256, COLS = 4, ROWS = 2, root = path.resolve(import.meta.dirname, '..');
// name, asset, tile [x, y, w, h] (the same numbers as TILES in public/interact/rooms/real-goods.js), triangles near and for weak
// devices, weight of the slope and of the picture while cutting down
const GOODS = [
  ['chair', 'furniture_chair_wooden_old_a01', [0, 0, 2, 1], 1000, 700, .4],
  ['stool', 'furniture_stool_woodenOld_b01', [2, 0, 1, 1], 500, 360, .4],
  ['cake', 'food_prepared_cake_a01', [3, 0, 1, 1], 200, 120, .4],
  ['croissant', 'food_prepared_croissant_a01', [0, 1, 1, 1], 300, 180, .3],
  ['bagel', 'food_prepared_bagel_b01', [1, 1, 1, 1], 260, 160, .3],
  ['donut', 'food_prepared_donut_a01', [2, 1, 1, 1], 360, 240, .3],
];
const from = process.argv[2]; if (!from) throw Error('Usage: node scripts/bake-room-goods.mjs <folder of source GLBs>');
await Simplifier.ready;
const io = new NodeIO().setVertexLayout(VertexLayout.SEPARATE), out = new Document(), buffer = out.createBuffer(), scene = out.createScene(), tiles = [];
for (const [name, asset, [tx, ty, tw, th], near, low, weight] of GOODS) {
  const doc = await io.read(path.join(from, asset + '.glb')); await doc.transform(dedup(), flatten(), join({ keepNamed: false }), weld());
  const prims = doc.getRoot().listMeshes().flatMap(m => m.listPrimitives()), p = prims[0]; if (prims.length !== 1) throw Error(asset + ': one primitive expected');
  const P = p.getAttribute('POSITION').getArray(), N = p.getAttribute('NORMAL').getArray(), U = p.getAttribute('TEXCOORD_0').getArray(), n = P.length / 3, index = new Uint32Array(p.getIndices().getArray());
  const A = new Float32Array(n * 5); for (let i = 0; i < n; i++) { A.set(N.subarray(i * 3, i * 3 + 3), i * 5); A.set(U.subarray(i * 2, i * 2 + 2), i * 5 + 3); }
  // only the used part of the picture is kept
  let u0 = 1, v0 = 1, u1 = 0, v1 = 0; for (let i = 0; i < n; i++) { u0 = Math.min(u0, U[i * 2]); u1 = Math.max(u1, U[i * 2]); v0 = Math.min(v0, U[i * 2 + 1]); v1 = Math.max(v1, U[i * 2 + 1]); }
  if (u0 < -.001 || v0 < -.001 || u1 > 1.001 || v1 > 1.001) throw Error(asset + ': repeating picture');
  const picture = sharp(p.getMaterial().getBaseColorTexture().getImage()), { width, height } = await picture.metadata();
  const left = Math.floor(Math.max(0, u0) * width), top = Math.floor(Math.max(0, v0) * height), w = Math.min(width, Math.ceil(u1 * width)) - left, h = Math.min(height, Math.ceil(v1 * height)) - top;
  tiles.push({ input: await picture.extract({ left, top, width: w, height: h }).resize(tw * TILE, th * TILE, { fit: 'fill' }).removeAlpha().png().toBuffer(), left: tx * TILE, top: ty * TILE });
  for (const [tag, want] of [['', near], ['Low', low]]) {
    const [cut] = Simplifier.simplifyWithAttributes(index, P, 3, A, 5, Array(5).fill(weight), null, want * 3, 1, ['Permissive']);
    const slot = new Map(), I = Uint16Array.from(cut, v => { if (!slot.has(v)) slot.set(v, slot.size); return slot.get(v); }), k = slot.size, pos = new Float32Array(k * 3), nor = new Float32Array(k * 3), uv = new Float32Array(k * 2);
    for (const [v, i] of slot) { pos.set(P.subarray(v * 3, v * 3 + 3), i * 3); nor.set(N.subarray(v * 3, v * 3 + 3), i * 3); uv[i * 2] = (U[v * 2] * width - left) / w; uv[i * 2 + 1] = (U[v * 2 + 1] * height - top) / h; }
    const at = (array, type) => out.createAccessor().setBuffer(buffer).setType(type).setArray(array);
    const mesh = out.createMesh(name + tag).addPrimitive(out.createPrimitive().setIndices(at(I, 'SCALAR')).setAttribute('POSITION', at(pos, 'VEC3')).setAttribute('NORMAL', at(nor, 'VEC3')).setAttribute('TEXCOORD_0', at(uv, 'VEC2')));
    scene.addChild(out.createNode(name + tag).setMesh(mesh)); console.log(name + tag, I.length / 3, 'triangles', k, 'corners');
  }
}
Object.assign(out.getRoot().getAsset(), { generator: 'scripts/bake-room-goods.mjs', copyright: 'NVIDIA SimReady assets, CC BY 4.0, simplified' });
await io.write(path.join(root, 'public/zones/interior-goods.glb'), out);
await sharp({ create: { width: COLS * TILE, height: ROWS * TILE, channels: 3, background: '#808080' } }).composite(tiles).webp({ quality: 82 }).toFile(path.join(root, 'public/textures/interior-goods.webp'));
