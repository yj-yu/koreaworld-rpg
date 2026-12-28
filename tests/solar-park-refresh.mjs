import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { createSolarParks, read } from '../public/nature/solar-parks.js';

const scene = new THREE.Scene();
const collider = new ChunkCollider();
globalThis.__game = { streamer: { collider } };
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href };
const frames = [];
globalThis.requestAnimationFrame = f => frames.push(f);
globalThis.cancelAnimationFrame = () => {};
let time = 0;
globalThis.performance = { now: () => ++time }; // one generator step per frame
globalThis.fetch = async url => new Response(readFileSync(url));
const settle = () => new Promise(resolve => setImmediate(resolve));
const ready = () => true;

function centre(box) {
  return { x: (box.x0 + box.x1) / 2, z: (box.z0 + box.z1) / 2 };
}

// Keep the real outlines and production collider. Flat, unobstructed
// ground makes the repeated layout deterministic even without terrain.
async function visit(a, b) {
  const url = new URL('data/solar/p_' + a + '_' + b + '.bin', document.baseURI);
  const bytes = readFileSync(url);
  const [outline] = read(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length))[0];
  const [x, z] = [0, 1].map(k => {
    const coordinates = outline.filter((_, i) => i % 2 === k);
    return (Math.min(...coordinates) + Math.max(...coordinates)) / 2;
  });
  let height = 100;
  const parks = createSolarParks({
    THREE, json: async () => ({ tiles: [a, b, 4000] }), H: () => height, cover: () => 11,
  }, scene);
  const tick = () => parks.tick(x, z, ready);
  tick(); await settle(); // index
  tick(); await settle(); // local park outlines
  tick();
  while (frames.length) frames.shift()();
  const { mesh } = parks;
  const original = collider.extra.slice();
  assert.ok(original.length > 0);
  const packed = () => mesh.instanceMatrix.array.slice(0, mesh.count * 16);
  const initial = packed();
  const point = centre(original[0]);

  // The next rebuild must never remove the collision surface as a way to
  // suppress self-intersection. Ordinary probes run between work slices.
  for (let i = 0; i < 8; i++) tick();
  assert.ok(frames.length);
  while (frames.length) {
    frames.shift()();
    assert.ok(collider.hits(point, .2));
  }
  assert.deepEqual(packed(), initial);
  assert.deepEqual(collider.extra, original);
  assert.equal(collider.push({ ...point }, .2, height)?.b, original[0]);

  // A newly arrived prop still excludes a table. All surviving blockers
  // follow the new terrain height even though their footprints didn't move.
  height = 110;
  const prop = { ...original[0] };
  collider.propObstacles = [prop];
  for (let i = 0; i < 16; i++) tick();
  while (frames.length) frames.shift()();
  assert.ok(!collider.extra.includes(original[0]));
  assert.ok(collider.extra.length && collider.extra.every(b => b.top === height + 2.2));
  assert.equal(collider.push({ ...point }, .2, 100)?.b, prop);
  collider.propObstacles = null;
  assert.ok(!collider.hits(point, .2));
  parks.dispose();
  assert.equal(collider.extra.length, 0);
  assert.equal(scene.children.length, 0);
}

for (const [a, b] of [[0, 10], [-1, 12], [-2, 13]]) await visit(a, b);

// Ignore by identity, restricted to extra. A coincident obstacle belonging
// to a different object, a prop or a building must still block placement.
const slab = { x0: 0, x1: 2, z0: 0, z1: 2, pts: [0, 0, 2, 0, 2, 2, 0, 2], top: 2 };
const old = new Set([slab]);
const probe = () => collider.hits({ x: 1, z: 1 }, .2, undefined, old);
collider.extra.push(slab);
assert.equal(probe(), false);
collider.extra.push({ ...slab });
assert.equal(probe(), true);
collider.extra.pop();
collider.propObstacles = [slab];
assert.equal(probe(), true);
collider.propObstacles = null;
collider.setChunk('0,0', [slab]);
assert.equal(probe(), true);
console.log('[OK] solar placement preserves walk collisions through refresh, terrain and prop changes');
