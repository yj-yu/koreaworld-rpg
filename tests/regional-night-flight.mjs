import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { Scene } from 'three';
import { bridgeSurfaceAt } from '../src/han-geo.js';
import { initTerrainOverview, heightAt, coverAt } from '../src/streamer.js';
import { flightLights } from '../public/app-ext/flight-lights.js';
import { nightRoads } from '../src/night-flight.js';

const read = f => readFileSync(new URL('../public/' + f, import.meta.url));
const { mapRoads, terrain, grid } = JSON.parse(read('chunks/manifest.json'));
initTerrainOverview(grid, Uint8Array.from(read(terrain.overview)).buffer);
const scene = new Scene();
scene.fog = { far: 8000 };
const night = { value: .8 };
const build = cancelled => flightLights(mapRoads, heightAt, coverAt, night, { value: 0 }, { THREE, bridgeSurfaceAt, cancelled });
const clock = performance.now;
const frame = () => new Promise(ok => setImmediate(ok));

// No survey work until a night ascent near the city. If a flight is
// redirected during construction, stop at the very next slice.
let frames = [], builds = 0, pending;
globalThis.requestAnimationFrame = cb => frames.push(cb);
let now = 0;
performance.now = () => now += 4;
const update = nightRoads(scene, cancelled => {
  builds++;
  return pending = build(cancelled);
});
const { towns } = JSON.parse(read('data/country/towns.json'));
const distant = towns.map(([,x,z]) => Math.max(Math.abs(x), Math.abs(z))).filter(d => d > 40000);
assert.ok(distant.length > 1500);
for (const d of distant) update(d, 350, .8);
update(0, 75, .8);
update(0, 350, .44);
update(35001, 350, .8);
assert.equal(builds, 0);
update(35000, 350, .8);
update(0, 350, .8);
assert.equal(builds, 1);
assert.equal(frames.length, 1);
update(200000, 350, .8);
frames.shift()();
assert.equal(await pending, null);
assert.equal(frames.length, 0);
assert.equal(scene.children.length, 0);

performance.now = clock;
globalThis.requestAnimationFrame = cb => setImmediate(cb);
update(29000, 350, .8);
const first = await pending;
assert.equal(scene.children[0], first);
const { position, flow } = first.geometry.attributes;
assert.ok(position.count > 30000 && flow.count === position.count);
update(30000, 350, .8);
assert.equal(first.visible, false);
update(29999, 350, .8);
assert.equal(first.visible, true);
assert.equal(first.material.uniforms.altitude.value, 350);
assert.equal(first.material.uniforms.horizon.value, scene.fog.far);
update(0, 100, .8);
assert.equal(first.visible, false);
let freed = 0;
for (const p of [first.geometry, first.material]) p.addEventListener('dispose', () => freed++);
performance.now = () => now;
update(200000, 350, .8);
now += 2900;
update(200000, 350, .8);
update(0, 350, .8);
assert.equal(first.visible, true);
assert.equal(freed, 0);
assert.equal(builds, 2);
update(200000, 350, .8);
now += 3000;
update(200000, 350, .8);
assert.equal(freed, 0);
assert.equal(first.visible, false);
assert.equal(scene.children.length, 1);
performance.now = clock;
update(0, 350, .8);
assert.equal(scene.children[0], first);
assert.equal(first.visible, true);
assert.equal(builds, 2, 'even a long trip needs no rebuild or await on return');

// A late non-cancellable response cannot replace a newer visit.
const gates = [], other = new Scene();
let lateDisposals = 0;
const delayed = nightRoads(other, () => {
  const gate = Promise.withResolvers();
  gates.push(gate);
  return gate.promise;
});
delayed(0, 200, .8);
delayed(200000, 200, .8);
delayed(0, 200, .8);
const late = new THREE.Points(), current = new THREE.Points();
for (const p of [late.geometry, late.material]) p.addEventListener('dispose', () => lateDisposals++);
gates[1].resolve(current);
gates[0].resolve(late);
await frame();
assert.equal(lateDisposals, 2);
assert.equal(other.children.length, 1);
assert.equal(other.children[0], current);

// A failed module request stays latched for the visit. A later trip
// retries once, with no repeated imports during frames in the same city.
const drop = new Scene();
let tries = 0;
const retry = nightRoads(drop, async () => {
  if (!tries++) throw Error('offline');
  return new THREE.Points();
});
const warn = console.warn;
try {
  console.warn = () => {};
  retry(0, 250, .8);
  await frame();
  for (let i = 0; i < 60; i++) retry(0, 250, .8);
  assert.equal(tries, 1);
  retry(50000, 250, .8);
  retry(0, 250, .8);
  await frame();
  assert.equal(tries, 2);
  assert.equal(drop.children.length, 1);
} finally {
  console.warn = warn;
}
console.log('Regional night flights', distant.length, 'starts,', position.count, 'points,', position.array.byteLength + flow.array.byteLength, 'bytes');
