// Exercise the actual merged and unmerged landmark, timetable and full player controller.
import assert from 'node:assert/strict';
import { readFileSync as read } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeLandmarkGlb } from '../src/landmarks/merge-glb.js';
import { rails, makeWay } from '../scripts/extract-draken-way.mjs';
import { way } from '../public/rides/regional/draken-way.js';
import { createGyeongju, build } from '../public/rides/regional/gyeongju.js';
import { draken, strut } from '../public/rides/regional/draken.js';
import { car, duration, nose } from '../public/rides/regional/draken-motion.js';
import { spin, add } from '../public/rides/everland/turns.js';

assert.deepEqual(way, await makeWay());
assert.equal(draken.seats.length, 24);
const packed = build().value;
assert.ok(packed.index.length / 3 < 10000);
const bytes = [packed.pos, packed.color, packed.normal, packed.index, packed.bone, packed.weight, packed.lamps.uv, packed.lamps.glow]
  .reduce((a, v) => a + v.byteLength, 0);
assert.ok(bytes < 1024 * 1024);
const { pts } = await rails();
let distance = 0;
for (const [i, p] of pts.entries()) {
  const q = car(distance / way.step).p;
  assert.ok(Math.hypot(...p.map((x,j) => x - q[j])) < .36);
  distance += Math.hypot(...p.map((x,j) => x - pts[(i+1)%pts.length][j]));
}
assert.ok(Math.abs(distance - way.step * way.n) < .01);
const brake = way.times[way.hold];
assert.equal(nose(brake + .2), way.hold); assert.equal(nose(brake + 2.6), way.hold);
assert.equal(nose(duration), way.n);

// No half turn at the vertical tangent. Real inversions still take the rider upside down twice.
// Every seat passes the replacement arch. Check the outside rows at 30 Hz through the entire cycle.
let vertical = 0, rolls = 0, inverted = false, high = 0, fastest = 0, pull = 0, clearance = Infinity;
const legs = strut.slice(1).map((v, i) => new THREE.Line3(new THREE.Vector3(...strut[i]), new THREE.Vector3(...v)));
const a = new THREE.Vector3(), b = new THREE.Vector3(), indices = [0, 7, 8, 15, 16, 23], last = [], velocity = [];
const dt = 1 / 30;
for (let k = 0; k * dt <= duration; k++) {
  const t = k * dt, frame = draken.pose({ on: true, t });
  const front = frame['draken-1'], up = spin(front.q, [0,1,0]), face = spin(front.q, [0,0,1]);
  if (face[1] < -.99) vertical++;
  if (up[1] < -.95 && !inverted) { rolls++; inverted = true; }
  if (up[1] > .5) inverted = false;
  high = Math.max(high, front.p[1]);
  for (const i of indices) {
    const s = draken.seats[i], f = frame[s.part], p = add(f.p, spin(f.q, s.p));
    const v = k ? p.map((n,j) => (n - last[i][j]) / dt) : [0,0,0];
    if (k) pull = Math.max(pull, Math.hypot(...v.map((n,j) => (n - velocity[i][j]) / (dt * 9.81))));
    fastest = Math.max(fastest, Math.hypot(...v));
    last[i] = p; velocity[i] = v;
  }
  if (front.p[0] < 55) continue;
  for (const s of draken.seats.slice(0, 8)) for (const y of [1.43, 1.9, 2.4, 2.8]) {
    a.set(...add(front.p, spin(front.q, [s.p[0], y, 0])));
    for (const leg of legs) clearance = Math.min(clearance, leg.closestPointToPoint(a, true, b).distanceTo(a));
  }
}
assert.ok(vertical > 10 && high >= 62.9 && rolls === 2);
assert.ok(fastest > 24 && fastest < 33 && pull < 3.6 && clearance > 1.4);
const first = draken.pose({ on: true, t: 0 }), end = draken.pose({ on: true, t: duration });
for (const name in first) assert.ok(first[name].p.every((x,j) => Math.abs(x - end[name].p[j]) < 1e-6));

const meta = JSON.parse(read('public/data/landmarks-meta.json')).meta.find(m => m.id === draken.track);
assert.deepEqual(draken.at, [meta.lat,meta.lon]);
const source = read('public/' + meta.glb);
const load = async () => (await new GLTFLoader().parseAsync(source.buffer.slice(source.byteOffset, source.byteOffset + source.length), '')).scene;
const raw = await load(), merged = await load();
for (const m of merged.children) m.castShadow = true;
assert.ok(mergeLandmarkGlb(merged, new Set(merged.children.map(m => m.material))) > 0);
const steel = root => root.children.find(m => m.name === 'gyeongju-world-steel').geometry;
const original = root => steel(root).index.array.slice();
const originals = [raw, merged].map(original);
for (const [i, root] of [raw, merged].entries()) {
  const data = steel(root).index.array;
  const before = data[38044]; data[38044] = 17;
  assert.equal(draken.attach(root), undefined); data[38044] = before;
  const lease = draken.attach(root);
  assert.ok(lease && !draken.attach(root));
  assert.ok(data.subarray(38040, 39948).every(x => x === 25360));
  assert.ok(data.subarray(34896, 34920).every(x => x === 23264));
  assert.equal(data.reduce((s, v, j) => s + (v !== originals[i][j]), 0), 1928);
  // A context restore can refill the same BufferAttribute from disk with a fresh array.
  const attr = steel(root).index;
  if (i) attr.array = data.slice();
  lease.restore(); assert.deepEqual(attr.array, originals[i]);
  const next = draken.attach(root);
  lease.restore(); assert.equal(attr.array[38041], 25360);
  // A third party replacing one span retains ownership of its edit.
  attr.array[38044] = 17;
  next.restore();
  assert.equal(attr.array[38044], 17);
  assert.deepEqual(attr.array.subarray(34896, 34920), originals[i].subarray(34896, 34920));
  attr.array.set(originals[i]);
}

const real = Date.now, scene = new THREE.Scene(), abort = new AbortController(), entry = { id: meta.id };
const manifest = JSON.parse(read('public/chunks/manifest.json')), o = manifest.origin;
const X = (meta.lon-o.lon) * o.kx, Z = (o.lat-meta.lat) * o.kz;
for (const g of [raw, merged]) g.position.set(X, 54, Z);
const st = { mode: 'walk', pos: new THREE.Vector3(), camYaw: 0, camPitch: 0, camDist: 6 };
const charges = [];
const wallet = { stats: () => ({ won: 1e6 }), addWon(n) { charges.push(n); return true; } };
globalThis.__game = { manifest, st, clockH: 12, landmarks: { entries: [entry] }, keys: new Set(), heightAt: () => 51,
  ensureQuests: async () => wallet };
globalThis.dispatchEvent = () => {};
let t = -1;
Date.now = () => 1000 * (2 * (duration + 24) - 3 * 37 + 24 + t);
const park = await createGyeongju({ THREE, scene, signal: abort.signal });
const tick = () => park.update(.6, st.pos, null, true);
const prompt = () => { const list = []; park.near(st.pos.x, st.pos.z, list); return list[0]; };
tick();
const gate = park.gates.find(g => g.kind === 'draken');
const home = st.pos.set(gate.x, gate.y, gate.z).clone();
assert.ok(!prompt());
entry.nearObj = raw;
globalThis.__koopRest = { whole: () => false };
tick(); assert.ok(!prompt()); assert.deepEqual(original(raw), originals[0]);
delete globalThis.__koopRest;
tick(); await prompt().run();
assert.equal(park.player.ride.i, 0);
assert.deepEqual(charges, [-54000], 'first ride buys an adult day pass');
assert.ok(Math.abs(st.pos.y - 54 - 7.24) < .1);
for (t = 0; t < duration; t += .25) {
  assert.ok(st.seat()); tick();
  const view = new THREE.PerspectiveCamera(), aim = new THREE.Vector3();
  st.airView.apply(view, aim); assert.ok(aim.distanceTo(view.position) > 9.99);
  assert.ok(Math.abs(view.up.length() - 1) < 1e-6);
}
assert.equal(st.seat(), false); assert.ok(st.pos.equals(home));
t = -1; tick(); await prompt().run(); t = 60; assert.ok(st.seat());
entry.nearObj = null;
assert.ok(st.seat()); tick();
assert.ok(!st.seat && !st.airView && !prompt() && st.pos.equals(home));
assert.deepEqual(original(raw), originals[0]);
entry.nearObj = merged; t = -1; tick(); await prompt().run();
assert.equal(park.player.ride.kind, 'draken');
assert.deepEqual(charges, [-54000], 'the same pass covers another ride after the model reloads');
const far = st.pos.set(1000, 51, 1024).clone();
abort.abort(); park.dispose(); park.dispose();
assert.ok(!st.seat && !st.airView && st.pos.equals(far));
assert.deepEqual(original(merged), originals[1]);
assert.equal(scene.children.length, 0);
Date.now = real;
console.log('Draken: two inversions,', distance.toFixed(1), 'm,', duration.toFixed(1), 's,', clearance.toFixed(2),
  'm to the bent strut. Whole park:', packed.index.length / 3, 'triangles,', bytes, 'bytes');
