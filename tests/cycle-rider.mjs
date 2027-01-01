// People on bicycles (traffic-ext/cycle-rider.js): a person sits on the saddle, holds the grips and keeps both feet on the
// turning pedals. Released bodies get their own joints back. Run: node tests/cycle-rider.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { bikeGeometry, bikeShape, pedalAt, FIT } from '../public/traffic-ext/bicycle.js';
import { fitCyclist, createCycleFleet } from '../public/traffic-ext/cycle-rider.js';
import { dockBikes } from '../public/traffic-ext/docked-bikes.js';
import { personDouble } from './helpers/person-double.mjs';

const element = () => ({ style: {}, classList: { toggle() {}, contains() { return false; } },
  append() {}, querySelector: element, remove() {}, appendChild() {}, addEventListener() {} });
globalThis.document = { getElementById: element, body: element(), head: element(), createElement: element, baseURI: 'http://x/' };
const read = p => fs.readFileSync(new URL('../public/' + p, import.meta.url));
const buffer = p => { const b = read(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
globalThis.fetch = async p => new Response(read(p));
class FileLoader extends GLTFLoader { async loadAsync(p) { return this.parseAsync(buffer(p), ''); } }

const at = (o, name) => o.getObjectByName(name).getWorldPosition(new THREE.Vector3());
let worst = 0, grip = 0;
for (const [arch, sex, scale] of [['man', 'm', 1], ['tall man', 'm', 1.05], ['short woman', 'f', .95]]) for (const style of ['city', 'share', 'north']) {
  const F = FIT[style], d = personDouble({ body: sex }, { scale }), root = d.obj;
  d.step?.(0); root.position.set(0, 0, 0);
  const pose = fitCyclist(THREE, root, F), joint = root.getObjectByName('UpperLegL'), before = joint.quaternion.clone();
  assert.ok(pose, arch);
  let low = 9, high = -9;
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2;
    pose(a); root.updateMatrixWorld(true);
    for (const [side, s] of [['L', 1], ['R', -1]]) {
      const [x, y, z] = pedalAt(F, s, a), foot = at(root, 'Foot' + side), hip = at(root, 'UpperLeg' + side);
      const off = Math.hypot(foot.x - x, foot.y - y - .036, foot.z - z + .135);
      worst = Math.max(worst, off);
      assert.ok(off < .09, `${arch} ${style}: ankle ${off.toFixed(3)} m away from its place over the pedal`);
      assert.ok(hip.y > F.saddle[0] && hip.y < F.saddle[0] + .13 && Math.abs(hip.z - F.saddle[1]) < .09, `${arch} ${style}: hips over the saddle`);
      const reach = at(root, 'Middle2' + side).distanceTo(new THREE.Vector3(s * F.grip[0], F.grip[1] + .044, F.grip[2] + .022));
      grip = Math.max(grip, reach);
      assert.ok(reach < .012, `${arch} ${style}: hand ${reach.toFixed(3)} m off the grip`);
      if (s > 0) low = Math.min(low, foot.y), high = Math.max(high, foot.y);
    }
  }
  assert.ok(high - low > F.reach * 1.4, 'the legs follow the crank');
  pose.release();
  assert.ok(joint.quaternion.equals(before), 'released bodies get their joints back');
  d.dispose();
}

// Gaps retain rider indices. Grow again after a skipped draw and a completely empty pool.
{
  const riders = Array.from({ length: 8 }, (_, i) => ({ i, v: 4 }));
  const fleet = createCycleFleet(THREE, new THREE.Scene(), 'slots', riders), m = fleet.mesh;
  for (const ids of [[0, 7], [2], [], [1, 5], [0, 7]]) {
    for (const r of riders) {
      if (ids.includes(r.i)) fleet.place(r, r.i, 1, 7, .4, .1, 20);
      else fleet.clear(r);
    }
    fleet.commit();
    assert.equal(m.count, ids.length ? ids.at(-1) + 1 : 0);
    assert.equal(m.near.count, ids.length);
    for (const [layer, attrs] of [[m, [m.instanceMatrix, m.geometry.attributes.aTurn]],
      [m.near, [m.near.instanceMatrix, m.near.geometry.attributes.aTurn, m.near.instanceColor]]]) {
      if (!layer.count) continue;
      for (const a of attrs) assert.deepEqual(a.updateRanges, layer.count === a.count ? [] : [{ start: 0, count: layer.count * a.itemSize }]);
    }
    ids.forEach((id, n) => assert.equal(m.near.instanceMatrix.array[n * 16 + 12], id));
  }
  fleet.dispose();
}

// The pool: a bicycle appears together with its rider, rests its pedals with the legs and gives everybody back.
{
  globalThis.__game = { avatar: { makeDouble: async p => personDouble(p) } };
  const scene = new THREE.Scene(), r = { i: 0, on: true, v: 4 }, fleet = createCycleFleet(THREE, scene, 'pool', [r]);
  fleet.place(r, 5, 1, 7, .4, .1, 20);
  assert.equal(fleet.mesh.instanceMatrix.array[5], 0, 'no riderless bicycle while the rider loads');
  for (let i = 0; i < 200 && !r.person.pose; i++) await new Promise(f => setTimeout(f, 10));
  fleet.place(r, 5, 1, 7, .4, .1, 20); fleet.commit();
  assert.ok(fleet.mesh.instanceMatrix.array[5] > .99 && r.person.o.visible && r.person.o.position.x === 5);
  assert.equal(fleet.mesh.near.count, 1, 'the full model near the player');
  assert.ok(fleet.mesh.geometry.attributes.aTurn.array[0] >= 100 && fleet.mesh.near.geometry.attributes.aTurn.array[0] < 100, 'drawn once');
  // Medium graphics quality and up shows the detailed model a few steps away, low quality keeps the plain one.
  const sun = new THREE.DirectionalLight(), lit = new THREE.Scene(); lit.add(sun);
  const shown = (light, d) => { sun.castShadow = light; const s = { i: 0, on: true, v: 4, person: r.person }, f = createCycleFleet(THREE, lit, 'lit', [s]); for (let k = 0; k < 2; k++) { f.place(s, 5, 1, 7, .4, .1, d); f.commit(); } const n = [f.mesh.detail?.count || 0, f.mesh.near.count]; s.person = null; f.dispose(); return n; };
  assert.deepEqual([shown(true, 8), shown(true, 30), shown(false, 8)], [[1, 0], [0, 1], [0, 1]], 'three versions');
  fleet.place(r, 5, 1, 7, .4, .1, 80); fleet.commit();
  assert.ok(fleet.mesh.near.count === 0 && fleet.mesh.geometry.attributes.aTurn.array[0] < 100, 'the outline model further away');
  fleet.place(r, 5, 1, 7, .4, .1, 500);
  assert.ok(!r.person.o.visible && fleet.mesh.instanceMatrix.array[5] === 0, 'out of sight together');
  fleet.dispose();
  assert.equal(scene.children.length, 0);
  assert.equal(r.person, null);
}

// The station keeps its rack and kiosk, and its bikes are the full bicycle.
{
  const g = (await new FileLoader().loadAsync('models/ddareungi-station.glb')).scene.getObjectByProperty('isMesh', true).geometry;
  // Nothing but the low wheel cradles stands where the bikes go, to the right of the information board; behind the front axle line.
  const at = g.attributes.position, tyre = [];
  for (let i = 0; i < at.count; i++) assert.ok(at.getX(i) < -1.9 || at.getZ(i) < -.36 || at.getZ(i) < -.13 && at.getY(i) < .5, 'the station model has no bikes of its own');
  // Each docked wheel (45 mm wide, turned by its bike's angle) stands in the slot of its cradle and touches no cheek.
  for (const [x, yaw] of [[-1.35, .33], [-.45, .30], [1.35, .345]]) for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) - x, v = at.getZ(i) + .17, along = u * Math.sin(yaw) - v * Math.cos(yaw), side = u * Math.cos(yaw) + v * Math.sin(yaw);
    if (Math.abs(u) < .4 && Math.hypot(along, at.getY(i) - .33) < .33 && at.getY(i) > .06) tyre.push(Math.abs(side));
  }
  assert.ok(tyre.length > 20 && Math.min(...tyre) > .0225, 'docked wheels fit the slots ' + Math.min(...tyre));
  const scene = new THREE.Scene(), mat = new THREE.MeshStandardMaterial(), im = new THREE.InstancedMesh(g, mat, 200), box = new THREE.Box3();
  im.count = 2;
  im.setMatrixAt(0, new THREE.Matrix4()); im.setMatrixAt(1, new THREE.Matrix4().makeTranslation(100, 0, 0));
  const docks = dockBikes(THREE, scene, im, mat);
  docks.update(0, 0, true);
  assert.deepEqual([docks.near.count, docks.far.count], [3, 3], 'full bikes near the player, plain ones further away');
  docks.near.computeBoundingBox(); box.copy(docks.near.boundingBox);
  assert.ok(box.max.z < 1.3 && box.min.y > -.01, 'parked bikes stay off the carriageway'); // placed 1.45 m or more from the kerb
  docks.update(0, 0, false);
  assert.ok(!docks.near.visible && !docks.far.visible);
  docks.dispose();
  assert.equal(scene.children.length, 0);
}
for (const style of ['city', 'share']) assert.ok(bikeGeometry(THREE, style).boundingBox.max.y < 1.2, 'nobody is part of the bicycle model');
for (const style of ['city', 'share']) for (const [level, max] of [['far', 1000], ['plain', 5500], ['detail', 10000]]) assert.ok(bikeGeometry(THREE, style, level).index.count <= max * 3, style + ' ' + level);
// Shaping is left to a worker: not ready until it answers, the same numbers, one worker for all, and shaped on the spot if it fails.
{
  const sent = [], jobs = [];
  let made = 0, ended = 0;
  globalThis.Worker = class { constructor() { made++; jobs.push(this); } postMessage(m) { sent.push(m); } terminate() { ended++; } };
  const url = new URL('../public/traffic-ext/bicycle.js', import.meta.url).href;
  const A = await import(url + '?worker'), B = await import(url + '?broken');
  assert.equal(A.bikeReady('city', 'far', 'plain'), false);
  assert.equal(A.bikeReady('city', 'far', 'plain'), false);
  assert.deepEqual([made, sent.length], [1, 2], 'asked once');
  const done = A.bikesShaped('city', 'far', 'plain');
  for (const [style, level] of sent) jobs[0].onmessage({ data: [style, level, bikeShape(style, level)] });
  await done;
  assert.equal(A.bikeReady('city', 'far', 'plain'), true);
  assert.equal(ended, 1, 'the worker ends with its work');
  assert.deepEqual(A.bikeGeometry(THREE, 'city', 'far').attributes.position.array, bikeGeometry(THREE, 'city', 'far').attributes.position.array);
  assert.equal(B.bikeReady('share', 'detail'), false);
  const wait = B.bikesShaped('share', 'detail');
  jobs[1].onerror();
  await wait;
  assert.equal(B.bikeReady('share', 'detail'), true);
  assert.ok(B.bikeGeometry(THREE, 'share', 'detail').index.count > 0);
  delete globalThis.Worker;
}
console.log(`[PASS] cycle riders: hips on the saddle, hands on the grips, feet on the pedals (ankle within ${(worst * 1000).toFixed(0)} mm, knuckles within ${(grip * 1000).toFixed(0)} mm), pool and station`);
