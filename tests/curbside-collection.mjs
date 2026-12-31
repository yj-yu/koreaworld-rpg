import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createNightTrash } from '../public/props-ext/night-trash.js';
import { approach, createCollection, nextBag } from '../public/traffic-ext/collection.js';

let tick;
const interval = globalThis.setInterval;
globalThis.setInterval = f => { tick = f; };
globalThis.document = { createElement: () => ({ getContext: () => null }) };
const scene = new THREE.Scene(), p = { x: 0, z: 0 };
const g = globalThis.__game = { st: { pos: p }, hour: 23.8, streamer: {
  collider: { sidewalkAt: () => .1, kindAt: () => 2 },
  shopsAt: (x, z) => x || z ? [] : Array.from({ length: 50 }, (_, i) => [5, 5 + 4 * i, 0, 0])
} };
const night = createNightTrash({ THREE }, scene);
globalThis.setInterval = interval;
tick(); await Promise.resolve(); tick();
const curb = scene.userData.curbBags, before = curb.available.size;
assert.ok(before > 10);
const b = [...curb.available.values()].find(a => [...curb.available.values()].some(o => o !== a && Math.abs(a.z - o.z) < 1));
p.z = b.z;
const m = [25, 2, 0, 0, b.x + 3, 0, b.z + 2, 0, 1];
const ag = { active: true, slot: 2, kind: 'garbage', motion: m, edge: { c: 3, L: 60 }, spawnN: 1 };
const tr = { agents: [ag] };
assert.ok(nextBag(curb, m));
assert.equal(nextBag(curb, [0, 0, 0, 0, 0, 0, b.z, 0, 1]), undefined);
const road = { c: 3, L: 100, mx: 9, mz: p.z, w: 7, pts: [9, p.z - 50, 9, p.z + 50], cumLen: [0, 100] };
const graph = { edges: [road], edgeBuckets: new Map([[0, [0]]]) };
assert.equal(approach(graph, p, curb, () => false, []), undefined);
assert.equal(approach(graph, p, curb, () => true, []).e, road);
let disposed = 0;
const hire = async () => {
  const obj = new THREE.Group();
  return { obj, acts: { start() {}, end() {} }, step() {}, dispose() { obj.removeFromParent(); disposed++; } };
};
// A streamed-out truck cannot spawn its worker after an avatar fetch resolves.
let resolve;
const pending = createCollection(THREE, scene, curb, () => new Promise(r => { resolve = r; }));
pending.update(tr, p, .05);
assert.equal(pending.state, 'wait');
pending.dispose();
let stale = false;
resolve({ dispose() { stale = true; } });
await Promise.resolve();
assert.ok(stale);
assert.equal(m[2], 0);
assert.equal(curb.available.size, before);
const route = curb.route = createCollection(THREE, scene, curb, hire);
const step = () => route.update(tr, p, .05);
step(); await Promise.resolve();
for (let i = 0; i < 200 && !curb.held.size; i++) step();
assert.equal(curb.held.size, 1);
assert.equal(curb.collected.size, 0);
ag.active = false; step(); tick();
assert.equal(curb.available.size, before);
assert.equal(disposed, 1);
ag.active = true;
for (let i = 0; i < 900; i++) {
  step(); await Promise.resolve();
  if (route.loaded && !route.state) break;
  assert.ok(m[2] > 0 && ag.sig === 3);
  if (i % 40 === 0) { g.streamer.committedCount = i; tick(); }
}
assert.ok(route.loaded >= 2);
assert.equal(route.loaded, curb.collected.size);
assert.equal(m[2], 0);
assert.equal(curb.held.size, 0);
m[6] += 10; step();
assert.equal(scene.getObjectByName('curbside-loader').position.z, m[6]);
g.hour = 23.95; tick();
assert.equal(curb.available.size, before - route.loaded);
curb.setHomes([[9, 0, 1, .12, 3, 0, 1]]);
tick();
const home = [...curb.available.values()].find(q => q.id.includes('/home/'));
assert.ok(home && curb.take(home));
curb.release(home, true);
g.hour = 23.7; tick();
assert.ok(!curb.available.has(home.id));
g.hour = 12; tick();
assert.equal(scene.children.length, 0);
night.dispose();
assert.equal(scene.userData.curbBags, undefined);
console.log('[PASS] dispatch, lift cancellation, repeat loading, departure, rebuild and cleanup');
