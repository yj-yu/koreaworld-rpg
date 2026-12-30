// A real collider, a flat patch on the edge of a tile and deterministic
// frame scheduling. No remote terrain or rendering context is needed.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { createSolarParks, inPark } from '../public/nature/solar-parks.js';
import { write } from '../scripts/bake-solar-parks.mjs';

const col = new ChunkCollider();
globalThis.__game = { streamer: { collider: col } };
globalThis.document = { baseURI: 'https://example.invalid/' };
let next = 0;
const frames = new Map();
globalThis.requestAnimationFrame = fn => { frames.set(++next, fn); return next; };
globalThis.cancelAnimationFrame = id => frames.delete(id);
function draw() {
  for (let i = 0; frames.size; i++) {
    assert(i < 500, 'layout did not finish');
    const [id, fn] = frames.entries().next().value;
    frames.delete(id);
    fn();
  }
}
const requests = [];
globalThis.fetch = (url, { signal }) => new Promise((resolve, reject) => {
  requests.push({ url, signal, resolve, reject });
});
const settle = () => new Promise(resolve => setImmediate(resolve));
const layer = createSolarParks({
  THREE, json: async () => ({ tiles: [2, 0, 0] }), H: () => 2, cover: () => 0,
}, new THREE.Scene());
const visit = (x = 32100) => layer.tick(x, 100, () => true);
const sample = write([[[32020, 20, 32180, 20, 32180, 180, 32020, 180]]]);
visit();
await settle();
visit();
visit();
assert.equal(requests.length, 1);
visit(90000);
assert(requests[0].signal.aborted);
visit();
assert.equal(requests.length, 2);
requests[0].resolve(new Response(sample));
await settle();
assert.equal(inPark(32100, 100), false, 'late reply from the first visit');
requests[1].resolve(new Response(sample));
await settle();
assert(inPark(32100, 100));
visit();
draw();
const first = col.extra.slice();
assert(first.length > 0);
const b = first[0], middle = { x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 };
assert(col.hits(middle, 1), 'walkers must still collide');
const count = layer.stats.tables;
for (let pass = 0; pass < 3; pass++) {
  for (let i = 0; i < (8 << pass); i++) visit();
  draw();
  assert.equal(layer.stats.tables, count, 'a replacement removed its own rows');
  assert.deepEqual(col.extra, first);
}
const other = { ...b };
col.addExtra([other]);
assert(col.hits(middle, 1, undefined, new Set(first)), 'other obstacles still count');
visit(32150);
visit(90000);
draw();
assert.equal(layer.stats.tables, 0);
assert.deepEqual(col.extra, [other]);
visit();
const last = requests.at(-1);
layer.dispose();
assert(last.signal.aborted);
last.resolve(new Response(sample));
await settle();
assert(!inPark(32100, 100));
assert.equal(frames.size, 0);
console.log('Solar revisits, stable rows, solid ownership, travel and disposal passed');
