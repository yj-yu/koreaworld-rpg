// node tests/sky-seongsu.mjs [path to raw or meshopt GLB]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { decodeTerrainTile } from '../src/chunk-format.js';
import { quadH, quadFlip } from '../src/chunk-decode.js';

const pub = path => new URL('../public/' + path, import.meta.url);
const { specs, meta } = JSON.parse(fs.readFileSync(pub('data/landmarks-meta.json')));
const { landmarkDemY, heroLandmarks } = JSON.parse(fs.readFileSync(pub('data/world-static.json')));
const o = specs.SEONGSU_TOWERS_SPEC, id = 'seongsu-towers';
const e = meta.find(entry => entry.id === id);
assert.equal(e.ry || 0, 0, 'rotation is baked into the mesh');
assert.ok(Number.isFinite(landmarkDemY[id]));
const binary = fs.readFileSync(process.argv[2] || pub('models/heroes/seongsu-towers.glb'));
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const root = (await io.readBinary(binary)).getRoot();
assert.equal(root.listTextures().length, 0);
assert.equal(root.listAnimations().length, 0);
if (root.listExtensionsUsed().some(ext => ext.extensionName === 'EXT_meshopt_compression')) {
  assert.ok(binary.length <= 575000, 'compressed transfer budget');
}

// Independent inverse of localFrame. Coordinates below stay in the frame
// used by the original collision boxes, including the rotated museum.
function local(x, z, ry) {
  return [x*Math.cos(ry)-z*Math.sin(ry), x*Math.sin(ry)+z*Math.cos(ry)];
}
const pads = [
  [-153.5, -76.1, 144, 58, -7.65], [-3, 48, 58, 76, -4.8],
  [-10, -41, 50, 48, -4.4], [o.art.lx, o.art.lz, 36, 20, -4.8],
  [4, -4, 62, 22, -2.8],
];
const towers = [
  ...o.acroRes.map(([x, z]) => [x, z, 32, 34, 199.7]),
  ...o.galleria.map(([x, z]) => [x, z, 38, 36, 170.27]),
  [...o.dtower, 42, 38, 152.6],
];
const foot = pads.map(() => Infinity), top = towers.map(() => -Infinity);
const night = towers.map(() => new Set());
let draws = 0, triangles = 0, museum = 0, lights = 0;
for (const node of root.listNodes()) {
  const m = node.getWorldMatrix();
  for (const p of node.getMesh()?.listPrimitives() || []) {
    draws++;
    const mat = p.getMaterial(), light = mat.getEmissiveFactor().some(c => c > .01);
    if (light) lights++;
    assert.equal(mat.getAlphaMode(), 'OPAQUE');
    assert.ok(p.getAttribute('NORMAL') && p.getAttribute('COLOR_0'));
    const pos = p.getAttribute('POSITION'), idx = p.getIndices().getArray();
    const sites = new Int8Array(pos.getCount()).fill(-1);
    for (let i = 0; i < pos.getCount(); i++) {
      const [u, v, w] = pos.getElement(i, []);
      const [a, y, b] = [0, 1, 2].map(j => m[j]*u + m[4+j]*v + m[8+j]*w + m[12+j]);
      const [x, z] = local(a, b, o.ry);
      assert.ok(Number.isFinite(x+y+z));
      if (y <= 7.4) {
        const pad = pads.findIndex(([cx, cz, width, depth], j) => {
          if (j === 4 && y > .14) return false; // walkable central plaza
          const [dx, dz] = local(x-cx, z-cz, j === 3 ? o.art.ry-o.ry : 0);
          return Math.abs(dx) <= width/2+.06 && Math.abs(dz) <= depth/2+.06;
        });
        assert.ok(pad >= 0, 'street geometry outside the original collision bounds ' + [x, y, z]);
        sites[i] = pad;
        foot[pad] = Math.min(foot[pad], y);
      }
      if (y > 19) {
        const j = towers.findIndex(([cx, cz, width, depth]) =>
          Math.abs(x-cx) <= width/2 && Math.abs(z-cz) <= depth/2);
        assert.ok(j >= 0, 'misplaced tower ' + [x, y, z]);
        top[j] = Math.max(top[j], y);
        if (light && y < 150) night[j].add(Math.floor(y/5));
      } else if (x > 35) museum = Math.max(museum, y);
    }
    triangles += idx.length/3;
    for (let i = 0; i < idx.length; i += 3) {
      const a = sites[idx[i]], b = sites[idx[i+1]], c = sites[idx[i+2]];
      if (Math.min(a, b, c) >= 0) assert.ok(a === b && b === c, 'triangle crosses the open plaza');
    }
  }
}
assert.ok(draws <= 6 && triangles <= 40000, 'mobile geometry budget');
assert.equal(lights, 3, 'separate warm, cool and dim room lights');
assert.ok(Math.abs(museum-18.05) < .02);
foot.forEach((y, i) => assert.ok(Math.abs(y-pads[i][4]) < .02, 'foundation ' + i));
top.forEach((y, i) => {
  assert.ok(Math.abs(y-towers[i][4]) < .02, 'roof ' + i);
  assert.ok(night[i].size >= 16, 'missing room lighting on tower ' + i);
});
// The deepest cut is at the park side of the Galleria podium. Compare
// against the actual triangulated terrain, including the current anchor.
const { lat, lon } = heroLandmarks.find(entry => entry.id === id);
const { origin } = JSON.parse(fs.readFileSync(pub('chunks/manifest.json')));
const [dx, dz] = local(-192.668, -47.1, -o.ry);
const { x0, z0, cell, n, heights, cover } = decodeTerrainTile(
  new Uint8Array(fs.readFileSync(pub('chunks/height_5_2.bin'))).buffer, 1);
const fx = ((lon-origin.lon)*origin.kx+dx-x0)/cell;
const fz = ((origin.lat-lat)*origin.kz+dz-z0)/cell;
const i = Math.floor(fx), j = Math.floor(fz), k = j*n+i;
const terrain = quadH(heights[k], heights[k+1], heights[k+n], heights[k+n+1],
  fx-i, fz-j, quadFlip(heights, cover, k, n));
const clearance = terrain-(landmarkDemY[id]+foot[0]);
assert.ok(clearance > .1, 'exposed Galleria footing');
console.log({ draws, triangles, bytes: binary.length, top, foot, clearance });
