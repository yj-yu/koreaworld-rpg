// Compare streamed instances with uncached grove samples on the same terrain.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { pip } from '../src/street-props.js';
import { make, GROVES, CULM_R, CULM_MAX } from '../public/props/bamboo-groves.js';

const grove = make({ THREE, pip, isBldg: () => false });
const [site] = GROVES, [, [cx, cz]] = site, scene = new THREE.Scene();
let base = 2.3, ready = true;
const heightAt = (x, z) => base + Math.sin(x / 40) + Math.cos(z / 20);
const streamer = { hasTerrainAt: () => ready, roadsOfChunk: () => [] };
const layer = grove.create({ scene, streamer, coll: { byChunk: new Map() }, heightAt }, site);
const { culms } = layer, attr = culms.instanceMatrix;
const tile = x => Math.floor(x / grove.TILE);
const free = () => true;
function compare(p) {
  const x = p.x - cx, z = p.z - cz, expected = [];
  for (let j = tile(z - CULM_R); j <= tile(z + CULM_R); j++) {
    for (let i = tile(x - CULM_R); i <= tile(x + CULM_R); i++) {
      for (const [px, pz, h, lx, lz, w, seed] of grove.culmsOf(site, i, j, free)) {
        if (expected.length >= CULM_MAX * 16 || (px - x) ** 2 + (pz - z) ** 2 > CULM_R ** 2) continue;
        expected.push(w, 0, 0, 0, lx, h, lz, 0, 0, 0, seed, 0, px, heightAt(px + cx, pz + cz) - 0.1, pz, 1);
      }
    }
  }
  layer.update(2, p);
  assert.equal(culms.visible, expected.length > 0);
  assert.equal(culms.count * 16, expected.length);
  assert.deepEqual(attr.array.subarray(0, expected.length), new Float32Array(expected));
  assert.deepEqual(attr.updateRanges, expected.length ? [{ start: 0, count: expected.length }] : []);
}

const here = { x: cx, z: cz };
compare(here);
const version = attr.version, start = attr.array.slice(0, culms.count * 16);
assert.ok(culms.count > 1000 && culms.count < CULM_MAX);
layer.update(2, { x: cx + 4, z: cz });
assert.equal(attr.version, version, 'small moves leave the instance buffer unchanged');
for (const dx of [-57, -24, -8, 17, 130, 1000]) compare({ x: cx + dx, z: cz + 9 });
assert.equal(culms.count, 0);
compare(here);
assert.deepEqual(attr.array.subarray(0, start.length), start, 'evicted tiles regenerate exactly');

// Circle membership uses original coordinates, even when Float32 rounding
// would place the same stem on the other side of the cutoff.
const [px, pz] = grove.culmsOf(site, 0, 0, free)[0];
for (const offset of [-1e-8, 1e-8]) {
  compare({ x: cx + px + CULM_R + offset, z: cz + pz });
  compare(here);
}
base += 4;
compare(here);
assert.notEqual(attr.array[13], start[13], 'terrain changes refresh the cached heights');
ready = false;
layer.update(2, here);
assert.ok(!culms.visible && !layer.roof.visible);
ready = true;
compare(here);
layer.dispose();
assert.equal(scene.children.length, 0);
console.log('[PASS] regional-bamboo-stream');
