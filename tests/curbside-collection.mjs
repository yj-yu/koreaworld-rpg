import assert from 'node:assert/strict';
import { giveUp } from '../public/people/switch.js';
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
  const obj = new THREE.Group(); obj.name = 'test-rider';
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
ag._collectionEdge = ag.edge; m[1] = 6;
step(); await Promise.resolve();
const approaching = scene.getObjectByName('test-rider');
assert.equal(approaching.position.y, .425);
assert.equal(m[1], 6);
m[1] = 2;
for (let i = 0; i < 900; i++) {
  step(); await Promise.resolve();
  if (route.loaded && !route.state) break;
  if (route.state) assert.ok(m[2] > 0 && ag.sig === 3);
  if (i % 40 === 0) { g.streamer.committedCount = i; tick(); }
}
assert.ok(route.loaded >= 2);
assert.equal(route.loaded, curb.collected.size);
assert.equal(m[2], 0);
assert.equal(curb.held.size, 0);
const rider = scene.getObjectByName('test-rider');
assert.equal(rider, approaching);
assert.equal(rider.position.y, .425);
const startZ = rider.getWorldPosition(new THREE.Vector3()).z;
m[6] += 10; step();
assert.equal(scene.getObjectByName('test-rider'), rider);
assert.ok(Math.abs(rider.getWorldPosition(new THREE.Vector3()).z - startZ - 10) < 1e-6);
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

// A full load must survive the trip out of the 72 m pickup radius, a
// temporary lack of connected roads, and the entire unloading animation.
const edges = [], nodes = [], extra = [];
function link(u, v, x, z, X, Z) {
  const L = Math.hypot(X - x, Z - z);
  (nodes[u] ??= [x, z, 0, []])[3].push(edges.length);
  edges.push({ u, v, L, c: 3, w: 8, mx: (x + X) / 2, mz: (z + Z) / 2, pts: [x, z, X, Z], cumLen: [0, L] });
}
link(0, 1, 0, 0, 0, 60);
link(1, 2, 0, 60, 0, 180);
link(2, 3, 0, 180, -60, 180);
link(3, 4, -60, 180, -60, 0);
link(4, 0, -60, 0, 0, 0);
link(1, 5, 0, 60, 100, 60); // no route home
const bags = new Map(), paid = [];
for (let i = 0; i < 4; ++i) bags.set(i, { ...b, id: i, x: -5, y: 0, z: 23 });
const registry = { available: bags, source: curb.source, day: 0,
  take: bag => bags.delete(bag.id), release: (bag, done) => { if (done) paid.push(bag.id); } };
const run = createCollection(THREE, scene, registry, hire);
g.heightAt = () => 0;
g.streamer.collider = { kindAt: () => 2, extra };
ag.edge = edges[0]; m.splice(0, 9, 25, 2, 0, 0, -2, 0, 25, 0, 1);
const here = { x: 0, z: 25 };
const advance = () => run.update(tr, here, .05);
for (let i = 0; i < 1200; ++i) { advance(); await Promise.resolve(); }
assert.equal(run.loaded, 3);
assert.deepEqual(paid, [0, 1, 2]);
assert.equal(bags.size, 1);
tr.graph = { edges, nodes };
for (let i = 0; i < 90 && !run.state; ++i) advance();
assert.equal(run.state, 'outbound');
assert.equal(ag.way.get(edges[0]), edges[1]);
ag.edge = ag.way.get(ag.edge);
m[0] = 55; m[6] = 115;
advance();
assert.equal(run.state, 'enter');
assert.equal(extra.length, 2);
for (let i = 0; i < 90 && run.state === 'enter'; ++i) advance();
assert.equal(run.state, 'unload');
assert.ok(Math.hypot(m[4] + 12, m[6] - 120) < .01);
assert.equal(m[1], 0);
for (let i = 0; i < 25; ++i) advance();
assert.equal(run.loaded, 3);
assert.equal(scene.getObjectByName('curbside-loader').children[1].count, 2);
for (let i = 0; i < 130 && run.state !== 'return'; ++i) advance();
assert.equal(run.loaded, 0);
assert.equal(run.state, 'return');
assert.equal(m[2], 0);
assert.equal(m[6], 115);
for (const e of [edges[2], edges[3], edges[4], edges[0]]) {
  assert.equal(ag.way.get(ag.edge), e);
  ag.edge = e; advance();
}
assert.equal(ag.way, null);
assert.equal(extra.length, 0);
assert.ok(!scene.getObjectByName('district-waste-intake'));
m[0] = m[6] = 25;
for (let i = 0; i < 500 && !run.loaded; ++i) { advance(); await Promise.resolve(); }
assert.equal(run.loaded, 1);
assert.deepEqual(paid, [0, 1, 2, 3]);
run.dispose();
console.log('[PASS] NPC full truck, directed round trip, unloading, return and fourth pickup');

// Recycling a traffic slot during unloading must not move the new driver
// back to the old entrance or leave a route or collision wall behind.
for (let i = 0; i < 3; ++i) bags.set(i, { ...b, id: i, x: -5, y: 0, z: 23 });
m[2] = 0;
for (let i = 0; i < 1200 && run.state !== 'outbound'; ++i) { advance(); await Promise.resolve(); }
assert.equal(run.state, 'outbound');
ag.edge = edges[1]; m[0] = 55; m[6] = 115;
for (let i = 0; i < 90 && run.state !== 'unload'; ++i) advance();
assert.equal(run.state, 'unload');
ag.spawnN++; m[4] = 32; m[2] = 5;
advance();
assert.equal(m[4], 32);
assert.equal(m[2], 5);
assert.equal(ag.way, null);
assert.equal(extra.length, 0);
assert.ok(!scene.getObjectByName('curbside-loader'));
console.log('[PASS] interrupted NPC transfer releases the intake and leaves the replacement driver alone');

// Switching off people lasts until the next visit. Do this after the
// full round trip. First prove the same approach would stop for a bag.
const parked = { ...curb, available: new Map([[b.id, b]]) };
const moving = { active: true, slot: 2, kind: 'garbage', edge: { c: 3, L: 60 }, spawnN: 1, sig: 0,
  motion: [25, 2, 0, 0, b.x + 3, 0, b.z + 2, 0, 1] };
assert.ok(nextBag(parked, moving.motion));
const off = createCollection(THREE, scene, parked, hire);
const drive = () => off.update({ agents: [moving] }, p, .05);
drive();
assert.deepEqual([off.state, moving.motion[1], moving.motion[2], moving.sig], ['wait', 0, .6, 3]);
giveUp('no people', null, true);
drive();
await Promise.resolve();
assert.deepEqual([off.state, moving.motion[2], moving.sig], [undefined, 0, 0]);
assert.ok(!scene.getObjectByName('curbside-loader'));
moving.motion[1] = 2;
for (let i = 0; i < 10; i++) drive();
assert.deepEqual([off.state, moving.motion[1], moving.motion[2], moving.sig], [undefined, 2, 0, 0]);
off.dispose();
console.log('[PASS] A disabled crew clears the stop and hazards, including during recruitment');
