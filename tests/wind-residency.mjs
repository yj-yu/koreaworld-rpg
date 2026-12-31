import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createWindFarms } from '../public/nature/wind-farms.js';

const real = JSON.parse(readFileSync('public/data/nature/wind-farms.json'));
for (let i = 0; i < real.at.length; i += 4) {
  assert.ok(Number.isInteger(real.at[i]) && Number.isInteger(real.at[i + 1]));
}

// A near and a distant machine with independent late terrain arrivals.
const data = { size: real.size, at: [37001, 42, 1, 0, 39000, 42, 2, 1] };
const scene = new THREE.Scene();
let ground, coast;
const env = { THREE, json: async () => data, H: x => x === 37001 ? ground : coast };
const game = globalThis.__game = { streamer: {} };
const farms = createWindFarms(env, scene);
function observe(n = 6) {
  for (let i = 0; i < n; i++) farms.tick(37001.25, 42.125);
}
function away(n) {
  for (let i = 0; i < n; i++) farms.tick(0, 0);
}
observe(1);
await Promise.resolve();
observe(1);
const { near, far } = farms;
const versions = () => [near, far].flatMap(m => [
  m.geometry.attributes.aAt.version, m.geometry.attributes.aDim.version,
]);
const sentinel = {};
const first = game.streamer.collider = { extra: [sentinel] };
observe();
assert.equal(first.extra.length, 2);
ground = 123.456;
coast = 4;
observe();
assert.equal(near.geometry.attributes.aAt.getY(0), Math.fround(ground));
assert.equal(far.geometry.attributes.aAt.getY(0), 1);
assert.equal(first.extra[1].y, ground);
const after = versions();
observe(120);
assert.deepEqual(versions(), after);
coast = .25;
observe();
assert.equal(far.geometry.attributes.aAt.getY(0), .25);

const next = game.streamer.collider = { extra: [] };
observe();
assert.deepEqual(first.extra, [sentinel]);
assert.equal(next.extra.length, 1);
const previous = next.extra;
next.extra = [];
observe();
assert.equal(previous.length, 0);
assert.equal(next.extra.length, 1);
let freed = 0;
for (const m of [near, far]) for (const resource of [m, m.geometry, m.material]) {
  resource.addEventListener('dispose', () => freed++);
}
away(45);
assert.equal(next.extra.length, 0);
assert.equal(scene.children.length, 0);
observe(120);
assert.equal(farms.near, near);
assert.equal(farms.far, far);
assert.equal(freed, 0);
away(61);
assert.equal(freed, 6);
assert.equal(farms.far, null);
assert.equal(farms.near, null);
observe();
assert.notEqual(farms.near, near);
assert.equal(scene.children.length, 2);
assert.equal(next.extra.length, 1);
farms.dispose();
observe();
assert.equal(next.extra.length, 0);
assert.equal(scene.children.length, 0);
assert.equal(freed, 6);
console.log('[OK] Wind terrain refresh, collider transfer, short return and long departure');
