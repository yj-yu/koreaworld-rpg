// node tests/regional-leaf-cache.mjs
// Drive the real Three.js instance buffers without requiring WebGL in CI.
// The boulevard and kerb fixtures are synthetic, in regional world space.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createFallenLeaves, speciesOf } from '../public/props-ext/fallen-leaves.js';

const saved = Object.fromEntries(['performance', 'Image', 'setInterval', 'clearInterval', '__game']
  .map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
const position = { x: 183000, z: 279000 };
const scene = new THREE.Scene();
const autumn = Date.UTC(2026, 10, 20);
let now = autumn, elapsed = 0, samples = 0, ticker, cleared = 0, layer;
let ready = true, accept = true;
const collider = {
  warmAt() { return ready; },
  kindAt() { return 0; },
  roadAt() { return 0; },
  sidewalkAt() { samples++; return accept ? 0 : -1e9; },
};
const streamer = { collider, boulevardTrees: [] };
const weather = { lying: 0 };
const grove = (x, count = 50) => Array.from({ length: count }, (_, i) => ({
  x: x + i % 10 * 10 - 45, z: position.z + Math.floor(i / 10) * 10 - 20,
  k: [0, 1, 4, 3][i % 4], y: 0, yaw: 0,
}));
function visit(x, count) {
  position.x = x;
  streamer.boulevardTrees = grove(x, count);
  ticker();
}
const live = attr => attr.array.slice(0, attr.itemSize * layer.count);
function check(mesh) {
  assert.equal(scene.children.length, 1);
  assert.equal(scene.children[0], mesh);
  assert.equal(mesh.count, layer.count);
  assert.ok(mesh.count > 0 && mesh.count <= 26000);
  assert.ok(layer.cachedBytes <= 2 * mesh.count * 19 * 4, 'count actual backing bytes, not view lengths');
  for (const attr of [mesh.instanceMatrix, mesh.instanceColor]) {
    assert.equal(attr.updateRanges.length, 1);
    assert.equal(attr.updateRanges[0].start, 0);
    assert.equal(attr.updateRanges[0].count, mesh.count * attr.itemSize);
  }
}

try {
  globalThis.Image = class { complete = true; naturalWidth = 512; };
  globalThis.performance = { now: () => elapsed };
  globalThis.setInterval = (fn, ms) => { assert.equal(ms, 700); ticker = fn; return 17; };
  globalThis.clearInterval = id => { assert.equal(id, 17); cleared++; };
  globalThis.__game = { st: { pos: position }, streamer, weather, news: { now: () => now } };
  layer = createFallenLeaves({ THREE }, scene);
  ticker();
  assert.equal(scene.children.length, 0);
  visit(183000);
  const mesh = scene.children[0];
  check(mesh);
  const first = live(mesh.instanceMatrix), colours = live(mesh.instanceColor);
  const version = mesh.instanceMatrix.version, reads = samples;
  const peak = layer.count;
  assert.equal(peak, 21049);
  // Unchanged view, and a fresh but equivalent streamed list.
  for (let i = 0; i < 20; i++) ticker();
  visit(183000);
  weather.lying = .4;
  ticker();
  assert.equal(mesh.visible, false);
  weather.lying = 0;
  ticker();
  assert.equal(mesh.visible, true);
  assert.equal(mesh.instanceMatrix.version, version);
  assert.equal(samples, reads);

  // Moving between distant neighbourhoods used to retain every matrix
  // up to a wholesale eviction at 1,501 trees.
  for (let i = 1; i <= 31; i++) {
    visit(183000 + i * 300);
    check(mesh);
    assert.equal(layer.cachedBytes, mesh.count * 76);
  }
  visit(183000);
  assert.deepEqual(live(mesh.instanceMatrix), first);
  assert.deepEqual(live(mesh.instanceColor), colours);
  streamer.boulevardTrees.reverse();
  streamer.boulevardTrees = streamer.boulevardTrees.slice();
  ticker();
  assert.notDeepEqual(live(mesh.instanceMatrix), first);
  visit(183000);
  assert.deepEqual(live(mesh.instanceMatrix), first);

  // A replacement at the same position, with the same list length.
  const replacement = { ...grove(position.x, 1)[0], k: 3 };
  streamer.boulevardTrees = [replacement];
  ticker();
  const matrix = new THREE.Matrix4();
  mesh.getMatrixAt(0, matrix);
  const cell = Math.round(new THREE.Vector3().setFromMatrixColumn(matrix, 1).length()) - 1;
  assert.equal(cell >> 1, speciesOf(3));
  streamer.boulevardTrees = [{ ...replacement, k: 2 }];
  ticker();
  assert.equal(layer.count, 0);
  assert.equal(layer.cachedBytes, 0);
  assert.equal(scene.children.length, 0);

  // Same location and tree count across a season change.
  visit(183000);
  now = Date.UTC(2026, 6, 1);
  ticker();
  check(mesh);
  assert.ok(layer.count < peak / 20);
  now = autumn;
  ticker();
  assert.deepEqual(live(mesh.instanceMatrix), first);
  assert.deepEqual(live(mesh.instanceColor), colours);

  // Overflow trees may become visible after a nearby grove leaves.
  // They must not consume matrix storage while beyond the draw limit.
  visit(185000, 125);
  check(mesh);
  assert.ok(mesh.count > 25000);
  const crowded = streamer.boulevardTrees;
  streamer.boulevardTrees = crowded.slice(100);
  ticker();
  check(mesh);
  const tail = live(mesh.instanceMatrix);
  visit(186000);
  position.x = 185000;
  streamer.boulevardTrees = crowded.slice(100);
  ticker();
  assert.deepEqual(live(mesh.instanceMatrix), tail);

  // Roadwork can leave no eligible samples. Rejected trees hold no
  // backing store and a cold collider is retried on the next slice.
  const flat = collider.sidewalkAt;
  let hits = 0;
  collider.sidewalkAt = () => (++hits % 7 === 0 ? 0 : -1e9);
  visit(186500);
  check(mesh);
  assert.equal(layer.cachedBytes, mesh.count * 76, 'sparse subarrays release unused storage');
  collider.sidewalkAt = flat;
  accept = false;
  visit(187000);
  assert.equal(layer.cachedBytes, 0);
  accept = true;
  ready = false;
  visit(188000);
  assert.equal(layer.count, 0);
  ready = true;
  ticker();
  check(mesh);
  const before = samples;
  collider.warmAt = () => { elapsed += 5; return true; };
  visit(189000, 3);
  const initial = layer.count;
  ticker();
  assert.ok(layer.count > initial);
  ticker();
  check(mesh);
  assert.ok(samples > before);
  const built = samples;
  ticker();
  assert.equal(samples, built);
  visit(190000, 0);
  assert.equal(layer.cachedBytes, 0);
  assert.equal(scene.children.length, 0);
  const disposed = [];
  for (const asset of [mesh, mesh.geometry, mesh.material, mesh.material.map]) {
    asset.addEventListener('dispose', () => disposed.push(asset));
  }
  layer.dispose();
  layer.dispose();
  ticker();
  assert.equal(cleared, 1);
  assert.equal(disposed.length, 4);
  assert.equal(new Set(disposed).size, 4);
  assert.equal(layer.cachedBytes, 0);
  console.log('Regional leaves passed,', peak, 'peak leaves, 31 moves, cached and cold transforms agree');
} finally {
  layer?.dispose();
  for (const [key, descriptor] of Object.entries(saved)) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else delete globalThis[key];
  }
}
