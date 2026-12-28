// Repeat the same mainland journey with a warm and a late district file.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import * as THREE from 'three';
import { toXZ } from '../scripts/bake-farm-regions.mjs';
import { readFarmDistricts } from '../public/nature/farm-districts.js';
import { CELL, changedDistrict, farmOf, regionAt } from '../public/nature/farmland-plan.js';
import { createFarmland, SEEN } from '../public/nature/farmland.js';

const json = name => JSON.parse(readFileSync('public/data/' + name + '.json'));
const farms = json('nature/farmland'), pans = json('nature/salt-pans');
const bytes = inflateSync(readFileSync('public/data/nature/farm-districts.bin'));
const index = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
const district = readFarmDistricts(index, farms, CELL);
const turn = () => new Promise(resolve => setImmediate(resolve));
const sites = [];
for (const [, x, z] of json('country/towns').towns) {
  const i = Math.floor(x / CELL), j = Math.floor(z / CELL);
  const cx = (i + .5) * CELL, cz = (j + .5) * CELL;
  if (Math.hypot(cx, cz) < 20000 || cz > 420000 || !changedDistrict(farms, district, cx, cz)) continue;
  const old = regionAt(farms, cx, cz), fresh = regionAt(farms, cx, cz, district);
  if (old && fresh && farmOf(i, j, old, 0) !== farmOf(i, j, fresh, 0))
    sites.push({ x: cx, z: cz, key: i + ',' + j });
}
assert(sites.length > 10);
const frames = new Map();
let next = 0;
globalThis.requestAnimationFrame = fn => { frames.set(++next, fn); return next; };
globalThis.cancelAnimationFrame = id => frames.delete(id);
const foreign = { id: 'unrelated' };
const collider = { extra: [foreign] };
globalThis.__game = { streamer: { collider, roadWaysAround: () => [] } };
function draw() {
  for (let i = 0; frames.size; i++) {
    assert(i < 2000);
    const [id, fn] = frames.entries().next().value;
    frames.delete(id);
    fn();
  }
}
async function visit({ x, z }, warm) {
  const scene = new THREE.Scene(), gate = Promise.withResolvers();
  let reads = 0;
  const layer = createFarmland({
    THREE, xz: toXZ, H: () => 4, cover: () => 11, free: () => true,
    json: async file => file.endsWith('salt-pans.json') ? pans : farms,
    unzip: () => { reads++; return gate.promise; },
  }, scene);
  const tick = (px = x, pz = z, ready = true) => layer.tick(px, pz, () => ready);
  const { blocks } = scene.userData.farms;
  tick();
  if (warm) gate.resolve(index);
  await turn();
  tick();
  draw();
  assert(blocks.size > 60, 'first layout does not wait on the optional file');
  return { layer, scene, blocks, tick, gate, reads: () => reads };
}

// Exercise both sides of a county edge in one visible window.
const edge = sites.find(({ x, z }) => !changedDistrict(farms, district, x + CELL * 4, z));
assert(edge);
const { x, z, key } = edge;
const late = await visit(edge, false);
const before = new Map(late.blocks);
const solid = collider.extra.slice();
late.gate.resolve(index);
await turn();
late.tick();
draw();
assert.equal(late.blocks.get(key), before.get(key), 'preserve the occupied plot');
assert.deepEqual(collider.extra, solid);
let stable = 0, replaced = 0;
for (const [id, old] of before) {
  const [i, j] = id.split(',').map(Number);
  const cx = (i + .5) * CELL, cz = (j + .5) * CELL;
  if (!changedDistrict(farms, district, cx, cz)) {
    assert.equal(late.blocks.get(id), old);
    stable++;
  } else if (Math.hypot(cx - x, cz - z) > 2 * CELL) {
    assert.notEqual(late.blocks.get(id), old);
    replaced++;
  }
}
assert(stable && replaced);
late.tick(x + 3 * CELL);
draw();
assert.notEqual(late.blocks.get(key), before.get(key));
const snapshot = new Map(late.blocks);
late.tick(x + 4 * CELL);
assert(frames.size);
late.tick(x + 4 * SEEN, z, false);
assert.equal(frames.size, 0);
assert.equal(late.blocks.size, 0);
assert.deepEqual(collider.extra, [foreign]);
assert.equal(late.scene.children.length, 0);
late.tick();
late.tick(0, 0);
assert.equal(frames.size, 0);
assert.equal(late.reads(), 1);
late.layer.dispose();
assert(!late.scene.userData.farms);

const warm = await visit({ x: x + 3 * CELL, z }, true);
assert.deepEqual(snapshot, warm.blocks, 'plans match after leaving the protected area');
warm.layer.dispose();
assert.deepEqual(collider.extra, [foreign]);
console.log({ changedTownSamples: sites.length, stable, replaced });
