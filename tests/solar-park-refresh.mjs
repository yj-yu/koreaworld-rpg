import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { createSolarParks, read, across, afloat } from '../public/nature/solar-parks.js';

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

// Compare cover and height probes, not just the final water level. A
// sample on a crossing must count only edges strictly to its right.
function waterSamples(rings, box) {
  for (const cover of [() => 3, () => 0, x => x <= (box[0] + box[2]) / 2 ? 3 : 0]) {
    const height = (x, z) => x % 11 - z % 7;
    const expected = [], expectedHeights = [];
    let y = -1e9;
    for (let j = 1; j < 8; j++) {
      const z = box[1] + (box[3] - box[1]) * j / 8, X = across(rings, z);
      for (let i = 1; i < 8; i++) {
        const x = box[0] + (box[2] - box[0]) * i / 8;
        if (X.filter(v => v > x).length % 2) {
          expected.push([x, z]);
          if (cover(x, z) === 3) {
            expectedHeights.push([x, z]);
            y = Math.max(y, height(x, z));
          }
        }
      }
    }
    const probes = [], heights = [];
    const actual = afloat({ rings, box }, (x, z) => {
      probes.push([x, z]);
      return cover(x, z);
    }, (x, z) => {
      heights.push([x, z]);
      return height(x, z);
    });
    assert.equal(actual, expected.length && expectedHeights.length * 2 >= expected.length ? y + 1 : null);
    assert.deepEqual(probes, expected);
    assert.deepEqual(heights, expectedHeights);
  }
}
// Several of the seven columns land exactly on the hole or repeated vertices.
waterSamples([
  Int32Array.from([0, 0, 8, 0, 8, 8, 8, 8, 0, 8]),
  Int32Array.from([2, 2, 6, 2, 6, 6, 2, 6]),
], [0, 0, 8, 8]);

// Keep the real outlines and production collider. Flat, unobstructed
// ground makes the repeated layout deterministic even without terrain.
async function visit(a, b) {
  const url = new URL('data/solar/p_' + a + '_' + b + '.bin', document.baseURI);
  const bytes = readFileSync(url);
  const layouts = read(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
  for (const rings of layouts) {
    const X = rings[0].filter((_, i) => i % 2 === 0), Z = rings[0].filter((_, i) => i % 2 === 1);
    waterSamples(rings, [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)]);
  }
  const [outline] = layouts[0];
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
  const initialSolids = structuredClone(original);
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

  // Leave during the next refresh, with no terrain at the destination.
  // Only this layer's blockers should disappear, before any frame runs.
  const other = { ...original[0] };
  collider.extra.push(other);
  const released = [];
  const resources = [mesh.geometry, mesh.material, mesh];
  resources.forEach((r, i) => r.addEventListener('dispose', () => released.push(i)));
  const attributeBytes = mesh.instanceMatrix.array.byteLength +
    Object.values(mesh.geometry.attributes).reduce((sum, v) => sum + v.array.byteLength, 0);
  const away = () => parks.tick(0, 0, () => false);
  const back = async () => {
    tick();
    await settle();
    tick();
  };
  height = 100;
  parks.tick(x + 50, z, ready);
  assert.ok(frames.length);
  frames.shift()();
  assert.ok(frames.length);
  away();
  assert.deepEqual(collider.extra, [other]);
  assert.equal(scene.children.length, 0);
  assert.equal(parks.stats.tables, 0);
  assert.equal(parks.stats.parks, 0);
  while (frames.length) frames.shift()();
  assert.deepEqual(collider.extra, [other]);
  collider.extra.pop();

  // Cross the expiry time in the middle of a rebuild. Its staging
  // arrays must still be published to the same live mesh.
  time += 25000;
  await back();
  assert.ok(frames.length);
  frames.shift()();
  time += 10000;
  tick();
  while (frames.length) frames.shift()();
  assert.equal(parks.mesh, mesh);
  assert.deepEqual(released, []);
  assert.deepEqual(packed(), initial);
  assert.deepEqual(collider.extra, initialSolids);
  away();
  time += 20000;
  away();
  assert.deepEqual(released, []);
  time += 11000;
  away();
  assert.equal(parks.mesh, null);
  assert.deepEqual(released.sort(), [0, 1, 2]);
  assert.equal(frames.length, 0);
  await back();
  while (frames.length) frames.shift()();
  assert.notEqual(parks.mesh, mesh);
  assert.deepEqual(parks.mesh.instanceMatrix.array.slice(0, parks.mesh.count * 16), initial);
  assert.deepEqual(collider.extra, initialSolids);
  parks.dispose();
  assert.equal(released.length, 3);
  console.log('solar travel', a, b, attributeBytes, 'attribute bytes released,', original.length, 'blockers rebuilt');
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
