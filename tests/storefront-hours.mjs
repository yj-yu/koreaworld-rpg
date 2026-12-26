// Run the real district loader and count the lit fixtures on both sides
// of one strip. The same window may be drawn from a reversed wall.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStorefronts, material } from '../public/props-ext/storefronts.js';
import { S } from '../public/props-ext/storefront-kit.js';
import { shuttered } from '../public/props-ext/shop-frames.js';

// Three's prebuilt shader has no leading newline before #define STANDARD.
const mat = material(THREE, { value: 0 });
const shader = { ...THREE.ShaderLib.standard, uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader.trimStart() };
mat.onBeforeCompile(shader);
assert.doesNotMatch(shader.vertexShader, /[^\s]#define/);
mat.dispose();

const X = -2100, Z = 9310, width = 4;
const bay = { k: 'snack', win: 'showcase', lamp: 'bulbs', out: ['board'] };
const walls = [{ at: [X, Z], face: 180, bays: [bay, bay] }];
const tile = { tx: -5, tz: 18, group: { userData: {} }, signMesh: { id: 1, userData: {
  rects: [-2, 2].flatMap(dx => [X + dx, Z + .2, 3.4, 4.1, 1, 0, 1]),
} } };
const night = { value: 0 }, windowRates = [0, 0, 0, 1];
const streamer = { relief: { night, tiles: new Map([[0, tile]]) }, windowRates, collider: {} };
const position = new THREE.Vector3(X, 1.6, Z + 5);
const previous = globalThis.fetch;
globalThis.fetch = async url => Response.json(url.pathname.endsWith('/north.json') ? { walls } : { walls: [] });
globalThis.__game = { streamer, camera: { position }, env: { quality: 'high' } };
globalThis.cancelAnimationFrame = () => {};
const scene = new THREE.Scene(), layer = createStorefronts({ THREE }, scene);
let seed = 1;
while (shuttered(seed, 0, 0, 0, 1) || shuttered(seed, 1, 0, 0, 1)) seed++;
const v = (2 * seed + 1) * 512;
function setWall(dir) {
  const a = X - width * dir, b = X + width * dir;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([a, 0, Z, b, 0, Z, b, 4.2, Z, a, 4.2, Z], 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, v, 2, v, 2, v + 1, 0, v + 1], 2));
  geo.userData.open = new Set([0]); // first room in mesh order stays open all day
  tile.group.userData.shopGeo = geo;
}
function read(light, rate) {
  night.value = light;
  windowRates[3] = rate;
  for (let i = 0; i < 24; i++) layer.tick(Infinity);
  assert.equal(scene.children.length, 1);
  const { aSf, position: pos } = layer.mesh.geometry.attributes;
  const lamps = [false, false], stock = [false, false];
  for (let i = 0; i < pos.count; i++) {
    const side = pos.getX(i) < 0 ? 0 : 1;
    if (aSf.array[i * 4] === S.lamp) lamps[side] = true;
    if (aSf.array[i * 4] === S.steel && pos.getZ(i) + layer.mesh.position.z - Z > .29 && pos.getY(i) < 1.6) stock[side] = true;
  }
  assert.deepEqual(stock, lamps, 'the counter and lights agree');
  return lamps;
}
try {
  layer.tick();
  await new Promise(resolve => setImmediate(resolve));
  for (const dir of [1, -1]) {
    setWall(dir);
    assert.deepEqual(read(0, 1), [true, true]);
    const day = layer.mesh;
    assert.deepEqual(read(.7, .5), [true, true]);
    assert.equal(layer.mesh, day, 'the daytime light curve alone needs no rebuild');
    assert.deepEqual(read(1, 0), [dir > 0, dir < 0]);
    const late = layer.mesh;
    assert.deepEqual(read(1, 0), [dir > 0, dir < 0]);
    assert.equal(layer.mesh, late, 'no work while both camera and shutters are still');
    assert.deepEqual(read(0, 1), [true, true]);
  }
  const stats = globalThis.__storefronts;
  assert.equal(stats.owns(X - 2, Z), true);
  const seen = stats.rev;
  position.x = X + 130; // Still on the same tile, beyond the detailed layer.
  for (let i = 0; i < 24; i++) layer.tick(Infinity);
  assert.equal(layer.mesh, null);
  assert.equal(stats.owns(X - 2, Z), false, 'plain frame returns when the dressed front leaves');
  assert.ok(stats.rev > seen);
  position.x = X;
  setWall(1);
  // Leave while the first geometry is still being read. It must never be
  // published when we return in a different light to a different wall.
  for (let i = 0; i < 12; i++) layer.tick(0);
  assert.equal(layer.mesh, null);
  position.set(0, 2, 0);
  layer.tick();
  assert.equal(stats.total, 0);
  assert.equal(stats.owns(X + 2, Z), false);
  setWall(-1);
  position.set(X, 1.6, Z + 5);
  layer.tick();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(read(1, 0), [false, true]);
  assert.equal(stats.owns(X + 2, Z), true);
  position.set(0, 2, 0);
  layer.tick();
  assert.equal(stats.owns(X + 2, Z), false);
  assert.equal(stats.total, 0);
} finally {
  layer.dispose();
  globalThis.fetch = previous;
  delete globalThis.__game;
  delete globalThis.cancelAnimationFrame;
}
assert.equal(scene.children.length, 0);
console.log('storefront hours: both directions, day, dusk, closing and reopening');
