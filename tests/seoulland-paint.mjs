// Real shared model, the park's actual seat and the two independent eviction orders.
// Run offline with node tests/seoulland-paint.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createSeoulLand } from '../public/rides/regional/seoulland.js';
import { updateParkRide } from '../src/landmarks/park-motion.js';

const src = readFileSync('public/models/heroes/shared-kr-park-carousel.glb');
async function model() {
  const { scene } = await new GLTFLoader().parseAsync(src.buffer.slice(src.byteOffset, src.byteOffset + src.length), '');
  scene.scale.setScalar(1.17);
  return scene;
}
const frame = root => root.getObjectByName('Frame'), painted = root => root.getObjectByName('seoulland-carousel-paint');
const cache = await model(), other = cache.clone(), original = frame(cache), geom = original.geometry;
const source = geom.attributes.color.array.slice(), tint = original.material.color.clone();
let lost = 0, released = 0, bought = 0;
for (const resource of [geom, original.material]) resource.addEventListener('dispose', () => lost++);
const entry = { id: 'seoulland-carousel' }, scene = new THREE.Scene();
function use(root) {
  entry.nearGroup = entry.nearObj = root;
  entry.carriage = root?.getObjectByName('Ride');
}
const origin = { lat: 37.43283087, lon: 127.02002585, kx: 88237, kz: 110950 };
const st = { mode:'walk', pos:new THREE.Vector3(0,0,-8.8), camDist:5, camYaw:0, camPitch:0, onGround:true };
globalThis.__game = {
  st, manifest:{ origin }, clockH:11, heightAt:() => 0, landmarks:{ entries:[entry] }, keys:new Set(),
  ensureQuests:async () => ({ stats:() => ({ won:120000 }), addWon:n => { bought -= n; } }),
};
const clock = Date.now;
let seconds = 1, park, abort, bytes = 0;
Date.now = () => seconds * 1000;
async function visit() {
  abort = new AbortController();
  park = await createSeoulLand({ THREE, scene, signal:abort.signal });
}
function step() {
  park.update(.6, st.pos, null, true);
  if (entry.carriage) updateParkRide(entry.carriage, 'carousel', seconds);
}
function check(root) {
  const copy = painted(root), base = frame(root), show = [];
  root.traverseVisible(n => { if (n.isMesh) show.push(n.name); });
  assert.deepEqual(show.sort(), ['Glow','Ride',copy.name].sort());
  assert.equal(copy.material, base.material);
  assert.equal(copy.castShadow, base.castShadow);
  const a = base.geometry, b = copy.geometry;
  assert.notEqual(a, b);
  assert.deepEqual(b.index.array, a.index.array);
  for (const key of ['position','normal']) assert.deepEqual(b.attributes[key].array, a.attributes[key].array);
  assert.notDeepEqual(b.attributes.color.array, source);
  bytes = [b.index,...Object.values(b.attributes)].reduce((n,attr) => n + attr.array.byteLength, 0);
  assert.ok(bytes < 250000);
  copy.geometry.addEventListener('dispose', () => released++);
  return copy;
}
function restored() {
  assert.equal(original.visible, true);
  assert.equal(painted(cache), undefined);
  assert.equal(cache.getObjectByName('Ride').parkStep, undefined);
  assert.equal(lost, 0);
  assert.deepEqual(geom.attributes.color.array, source);
  assert.deepEqual(original.material.color, tint);
}
use(cache);
await visit();
// A hidden landmark gets no drive until shown. Wait for any sleeping buffers.
park.update(.6, st.pos, null, true);
assert.equal(painted(cache), undefined);
let reads = 0;
globalThis.__koopRest = { whole:g => { assert.equal(g, geom); return ++reads > 1; } };
step(); assert.equal(painted(cache), undefined);
step(); const first = check(cache);
const ink = first.geometry.attributes.color.array.slice(), delayed = entry.carriage.parkStep;
let changed = 0;
for (let i = 0; i < geom.attributes.position.count; i++) {
  if (ink[4*i] === source[4*i] && ink[4*i+1] === source[4*i+1] && ink[4*i+2] === source[4*i+2]) continue;
  const y = geom.attributes.position.getY(i);
  assert.ok(y <= 4.32 || y >= 6, 'roof stripe changed');
  changed++;
}
assert.ok(changed > 6000);
for (let i = 0; i < 16; i++) { seconds += 2; step(); }
assert.ok(entry.carriage.rotation.y > 0);
assert.equal(painted(cache), first); assert.equal(reads, 2);
assert.deepEqual(first.geometry.attributes.color.array, ink);
assert.equal(frame(other).visible, true); assert.equal(frame(other).geometry, geom);
assert.equal(painted(other), undefined); assert.deepEqual(geom.attributes.color.array, source);
delete globalThis.__koopRest;
// The park leaves first. A stale callback cannot reattach to the cached copy.
park.update(.6, st.pos, null, false); delayed(); restored(); assert.equal(released, 1);
step(); assert.notEqual(check(cache), first);
// Replace the near landmark before the park leaves. clearNear snapshots
// children, disposes their geometry, then empties and reuses the same group.
const root = await model();
use(root); step(); check(root); restored(); assert.equal(released, 2);
const parts = [...root.children], old = entry.carriage;
for (const mesh of parts) mesh.geometry.dispose();
assert.equal(released, 3); assert.equal(painted(root), undefined); assert.equal(frame(root).visible, true);
root.clear(); use(null); step();
assert.equal(old.parkStep, undefined);
root.add(...(await model()).children.slice()); use(root); step(); check(root);
root.remove(entry.carriage); use(null); step();
assert.equal(released, 4); assert.equal(frame(root).visible, true);
// Abort during boarding, leave, and revisit the same cached model and pass.
use(cache); seconds = 1;
for (let i = 0; i < 2; i++) {
  if (i) await visit();
  step(); check(cache);
  const out = []; park.near(st.pos.x, st.pos.z, out); await out[0].run();
  assert.ok(st.seat && st.airView); st.airView.next();
  abort.abort(); park.dispose(); park.dispose(); restored();
  assert.equal(st.seat, null); assert.equal(st.airView, null); assert.equal(st.camDist, 5);
  assert.deepEqual(st.pos.toArray(), [0,0,-8.8]);
  assert.equal(scene.children.length, 0); assert.equal(released, 5 + i);
}
assert.equal(bought, 52000);
Date.now = clock;
console.log('Big Carousel', bytes, 'private bytes, 3 visible meshes,', released, 'copies released, one admission.');
