// [BLDG-A] V74 shot spots inside a parking lot and inside a pillar (public/app-ext/shot.js shot; gpu-a shots-1214-p, 13 h and 20 h):
// Gangneung 37.7645,128.9005 opened inside a block yard lot, Sokcho 38.20472,128.58883 (facing 90) inside a thick pillar. Props and
// structures drawn as instanced meshes have no collider, so shotBlocked never saw them. Now after the shot settles (and after the V73
// trunk and stall move) shotProps gathers the world boxes of the instances within 40 m that stand at eye height, and an eye within
// SHOT_PAD m of one moves out in rings of 1 m, clear of props, trunks, stalls and walls. On the real worker-built regional chunks and block
// yards at both spots (shared shot-yards fixture), with the source's shotProps, shotStruct and move-out search:
//  1. Gangneung: no class 1 to 5 road within 20 m, the spot is on a yard stall (V73 rule): the V73 move-out reaches a road or a clear spot
//     off every stall, trunk and wall
//  2. Sokcho, a 1.2 m square pillar 5 m tall standing 0.3 m from the snapped spot (as gpu-a saw it): counted; a 0.9 m bollard, a bench,
//     a tree crown, a parked truck, a hidden instance and a canopy board over the eye are not; a pillar in a moved and rotated group is
//     placed by its world transform
//     a spot 3 m west of it facing 90 has the pillar on the view line (SHOT_FRONT 4 m), facing 270 not
//  3. the V74 move-out leaves the pillar box by SHOT_PAD or more, the pillar off the view line, off stalls, trunks and walls, within 30 m; with no pillar the spot stays
// Run: node tests/shot-props-clear.mjs
import assert from 'node:assert/strict';
import { shotYards, minD, minS } from './helpers/shot-yards.mjs';
import * as THREE from 'three';
import { createShotChecks, createShotSearch, SHOT_TRUNK, SHOT_STALL, SHOT_PAD, SHOT_FRONT } from '../public/app-ext/shot.js';

const { res, ctxFor, near5 } = await shotYards([['gangneung', 37.7645, 128.9005], ['sokcho', 38.20472, 128.58883]]);

assert.ok(SHOT_FRONT >= 2, 'prop clearance ahead');
const crown = new THREE.MeshBasicMaterial(), trunkM = new THREE.MeshBasicMaterial();
const fakeStreamer = { mats: { tree0: new THREE.MeshBasicMaterial(), tree1: crown, trunk: trunkM }, root: { children: [] } };
const mkProps = (scene, streamer) => createShotChecks({ scene, streamer }).shotProps;
const { shotStruct, shotFront } = createShotChecks({});
const inst = (scene, name, geo, mat, list, parent = scene) => { const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(); m.name = name; list.forEach(([x, y, z, ry = 0, s = 1], i) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); parent.add(m); return m; };
const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), mat = new THREE.MeshBasicMaterial();
// 1) Gangneung: the V73 lot rule
{
  const r = res.gangneung, C = ctxFor(r), road20 = near5(r.roads, r.X, r.Z, 20);
  console.log(`[info] Gangneung: ${r.nStalls} stalls, nearest ${minS(r.stalls, r.X, r.Z).toFixed(2)} m; road within 20 m ${!!road20}`);
  assert.ok(!road20 && C.shotLot(r.X, r.Z), 'no road to snap to, on a yard stall');
  const f = C.search(r.X, r.Z); assert.ok(f, 'a free spot');
  const dS = minS(r.stalls, f.x, f.z), dT = minD(r.trunks, f.x, f.z), mv = Math.hypot(f.x - r.X, f.z - r.Z);
  console.log(`[info] Gangneung moved ${mv.toFixed(1)} m: stall ${dS.toFixed(2)} m, trunk ${dT.toFixed(2)} m, blocked ${C.shotBlocked(f.x, f.z, 2.2)}`);
  assert.ok(dS >= SHOT_STALL && dT >= SHOT_TRUNK && !C.shotBlocked(f.x, f.z, 2.2) && mv <= 60, 'off the lot');
  console.log(`[PASS] 1. Gangneung: out of the yard lot, ${mv.toFixed(1)} m`);
}
// 2) and 3) Sokcho
{
  const r = res.sokcho, s = near5(r.roads, r.X, r.Z, 20), x = s.x, z = s.z, eye = 2.2, C = ctxFor(r);
  const scene = new THREE.Scene(), props = mkProps(scene, fakeStreamer);
  assert.equal(props(x, z, eye).length, 0, 'nothing at the snapped spot without the pillar');
  inst(scene, 'bollards', boxG(.2, .9, .2), mat, [[x + .2, 0, z]]);
  inst(scene, 'benches', boxG(1.6, .45, .5), mat, [[x - .3, 0, z + .2]]);
  inst(scene, 'crowns', new THREE.SphereGeometry(2.5).translate(0, 4, 0), crown, [[x, 0, z]]);
  inst(scene, 'traffic-truck', boxG(2.4, 3.2, 8), mat, [[x, 0, z]]);
  inst(scene, 'canopy', boxG(3, .05, 1.5).translate(0, 2.6, 0), mat, [[x, 0, z]]);
  inst(scene, 'hidden', boxG(1, 4, 1), mat, [[x, -9999, z]]);
  scene.updateMatrixWorld(true);
  const L0 = props(x, z, eye);
  console.log(`[info] Sokcho snapped ${x.toFixed(1)},${z.toFixed(1)} (${Math.hypot(x - r.X, z - r.Z).toFixed(1)} m): boxes without the pillar ${L0.length}`);
  assert.ok(!shotStruct(L0, x, z), 'bollard, bench, crown, truck, canopy and hidden instance not counted');
  inst(scene, 'pillars', boxG(1.2, 5, 1.2), mat, [[x + .3, 0, z]]);
  const g = new THREE.Group(); g.position.set(x - 8, 0, z + 6); g.rotation.y = Math.PI / 2; scene.add(g);
  inst(scene, 'posts', boxG(.6, 4, .6), mat, [[-5, 0, -2, .4]], g);
  scene.updateMatrixWorld(true);
  const L = props(x, z, eye), w = new THREE.Vector3(-5, 2, -2).applyMatrix4(g.matrixWorld);
  console.log(`[info] Sokcho with the pillar: ${L.length} boxes, eye counted ${shotStruct(L, x, z)}; grouped post at ${w.x.toFixed(1)},${w.z.toFixed(1)} counted ${shotStruct(L, w.x, w.z)}`);
  assert.ok(shotStruct(L, x, z) && shotStruct(L, w.x, w.z) && !shotStruct(L, w.x + 1.2, w.z), 'the pillar and the grouped post counted at their world places');
  const vx = x - 3, vz = z; assert.ok(!shotStruct(L, vx, vz) && shotFront(L, vx, vz, Math.PI / 2) && !shotFront(L, vx, vz, -Math.PI / 2), 'the pillar 2.7 m ahead facing 90 blocks the view, not facing 270');
  console.log('[PASS] 2. Sokcho: a pillar at the eye or 2.7 m ahead on the view line counts; bollard, bench, crown, truck, canopy and hidden instances do not; world transforms apply');
  const f = createShotSearch({
    shotStruct, shotFront, shotTrunk: C.shotTrunk, shotLot: C.shotLot, shotBlocked: C.shotBlocked, shotClear: () => true,
  }, eye, { h: Math.PI / 2, p: 0 }, 75).props(x, z, L);
  assert.ok(f, 'a free spot');
  const P = L.find(b => x > b[0] && x < b[3] && z > b[2] && z < b[5]), dx = Math.max(P[0] - f.x, 0, f.x - P[3]), dz = Math.max(P[2] - f.z, 0, f.z - P[5]), mv = Math.hypot(f.x - x, f.z - z);
  console.log(`[info] Sokcho moved ${mv.toFixed(1)} m: ${Math.hypot(dx, dz).toFixed(2)} m from the pillar box, stall ${minS(r.stalls, f.x, f.z).toFixed(1)} m, blocked ${C.shotBlocked(f.x, f.z, eye)}`);
  assert.ok(!shotFront(L, f.x, f.z, Math.PI / 2), 'the pillar is not on the view line (facing 90)');
  assert.ok(Math.hypot(dx, dz) >= SHOT_PAD && mv <= 30 && !C.shotLot(f.x, f.z) && !C.shotTrunk(f.x, f.z) && !C.shotBlocked(f.x, f.z, eye), 'out of the pillar, off stalls, trunks and walls');
  console.log(`[PASS] 3. Sokcho: moved ${mv.toFixed(1)} m out of the pillar`);
}
console.log('=== SHOT PROPS CLEAR TESTS PASSED ===');
process.exit(0);
