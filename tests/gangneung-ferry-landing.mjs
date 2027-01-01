// node tests/gangneung-ferry-landing.mjs
// Exercise the actual landmark manager, walking, swimming and camera on
// both sides of the terminal. No live sailing information is needed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import '../scripts/lib/world-static.mjs';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { createSwim } from '../public/swim/swim.js';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';

const id = 'ferry-gangneung-port';
const read = file => JSON.parse(readFileSync(new URL('../' + file, import.meta.url)));
const catalog = read('scripts/regional-landmarks/gangwon/r3-gangneung.json').landmarks;
const source = catalog.find(a => a.hero.id === id);
const data = read('public/data/landmarks-meta.json');
const meta = data.meta.filter(a => a.id === id);
assert.deepEqual(meta, [source.meta]);

// At this quay both the detailed and the offline game tiles have
// three level rows at 2.6 m and then two rows of open water at 0 m.
// This reproduces the slope under the dock without loading a DEM.
const nx = 7, nz = 5, x0 = 174220, z0 = -22880;
const heights = new Float32Array(nx*nz).fill(2.6, 0, 3*nx);
const cover = new Uint8Array(nx*nz).fill(8).fill(3, 3*nx);
const heightAt = (x, z) => sampleTri(heights, nx, nz, x0, z0, 10, x, z, cover);
const coverAt = (x, z) => cover[Math.round((x-x0)/10) + nx*Math.round((z-z0)/10)];
const close = (a, b, tol=.002) => assert.ok(Math.abs(a-b) <= tol, a + ' vs ' + b);

const restore = localLandmarkFiles(), fetchFile = globalThis.fetch;
globalThis.fetch = f => (f.url ?? f) === 'data/landmarks-meta.json'
  ? Promise.resolve(Response.json({ ...data, meta })) : fetchFile(f);
try {
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  let ready = false;
  const coll = new ChunkCollider(), scene = new THREE.Scene();
  const lm = createLandmarkManager({
    scene, coll, heightAt, hasTerrainAt: () => ready, nearScale: () => .6,
    origin: read('public/chunks/manifest.json').origin,
  });
  const site = lm.get(id);
  const at = (u, v) => new THREE.Vector3(site.x+u, 0, site.z+v);
  const surfaceAt = (x, z, y, h) => Math.max(heightAt(x,z), lm.platformAt(x,z,y,h));
  const foot = (u, v) => {
    const p = at(u,v);
    return p.setY(surfaceAt(p.x,p.z));
  };
  await lm.ensureNear(site);
  lm.update(site);
  close(site.y, 2.6);
  close(foot(-9.6,39.56).y, 2.82);
  ready = true;
  for (let i=0; i<35; ++i) lm.update(site);
  assert.ok(site.demSynced && site.nearGroup.visible);
  close(site.y, 2.6);
  const meshes = site.nearGroup.children.filter(o => o.isMesh);
  site.nearGroup.updateMatrixWorld(true);
  const count = () => meshes.reduce((n, m) => n + Math.min(m.geometry.index.count, m.geometry.drawRange.count), 0)/3;
  const near = count();
  assert.equal(meshes.length, 2);
  assert.ok(near <= 3254 + 6000);
  assert.ok(meshes.some(m => m.material.emissiveMap));
  lm.update(at(300,0));
  const standard = count();
  assert.ok(standard > 0 && standard <= 3254 && standard < near);
  lm.update(site);
  assert.equal(count(), near);

  // The former full-height ship blocked open water. The guard on the
  // deck, posts, low ticket ledge and both door frames remain solid.
  const blocked = (x,z) => {
    const p = foot(x,z);
    return Boolean(coll.push(p,.35,p.y+.5));
  };
  for (const p of [[-9.6,30.24],[-9.6,36.97],[-15.72,29.44],[-12.8,38.76],[3.04,32.39],[4.45,40.8]]) {
    assert.ok(blocked(...p), 'missing obstruction at ' + p);
  }
  for (const p of [[-9.6,29.87],[-9.6,37.41],[-15.72,29.08],[4.45,33.8],[9.45,33.8],[-9.6,46]]) {
    assert.ok(!blocked(...p), 'unexpected obstruction at ' + p);
  }

  const ray = new THREE.Raycaster();
  const cast = (from, dir, far) => {
    ray.set(from,dir);
    ray.far = far;
    return ray.intersectObjects(meshes, false)[0]?.distance ?? Infinity;
  };
  const down = new THREE.Vector3(0,-1,0);
  for (const [u,v] of [[-9.6,23.1],[-9.6,25.3],[-9.6,28],[-15.72,29],[-23,35],[4.45,33.8],[9.45,33.8],[-9.6,39.56]]) {
    const p = foot(u,v);
    close(lm.platformAt(p.x,p.z,p.y,.5,true), p.y);
    close(cast(p.addScaledVector(down,-.18),down,.4),.18,.02);
  }
  // Reverse the view at both thresholds. Check the header above the
  // recessed doors and the roof over each waiting area against the GLB.
  for (const [u,v] of [[-9.6,29.87],[-9.6,28.81],[-15.72,29.08],[-9.6,37.41],[-9.6,38.39],[-9.6,39.56],[4.45,33.8],[9.45,33.8],[-23,39.56],[13.6,32.1]]) {
    const head = foot(u,v);
    head.y += 1.6;
    for (const yaw of [0,10,40,70,170,180,240,260,290,300,320]) for (const pitch of [.08,.28,.45,.8,1.15,1.35]) {
      const angle = yaw*Math.PI/180, arm = 7*Math.cos(pitch);
      const eye = head.clone().add(new THREE.Vector3(Math.sin(angle)*arm,7*Math.sin(pitch),Math.cos(angle)*arm));
      createWalkCamera(coll)(eye,head,1/30);
      const d = eye.distanceTo(head);
      if (yaw === 180 && v === 28.81 && pitch === .28) close(d, 7);
      if (yaw === 0 && v === 38.39 && pitch === .28) close(d, 7);
      assert.ok(d > .3 && cast(head,eye.sub(head).normalize(),d+.12) === Infinity, 'camera clips at ' + [u,v,yaw,pitch]);
    }
  }

  function walk(route, run) {
    const pos = foot(...route[0]);
    const keys = new Set(run ? ['KeyW','ShiftLeft'] : ['KeyW']);
    const st = { pos, mode:'walk', walkPhase:0, yaw:0, camYaw:0, onGround:true, vy:0 };
    const person = new THREE.Group(), noop = () => {};
    for (const part of ['la','ra','ll','rl']) person.userData[part] = new THREE.Group();
    const swim = createSwim({ G:{ st, heightAt, coverAt, surfaceAt, scene }, THREE });
    const { updateWalk } = createWalking([coll,st,{},{},keys,new THREE.Vector3()],
      [heightAt,surfaceAt,noop,()=>person,noop,noop,noop], {t:[],lsK:[]});
    for (const [u,v] of route.slice(1)) {
      const goal = foot(u,v);
      st.camYaw = Math.atan2(goal.x-pos.x,goal.z-pos.z)-Math.PI;
      const duration = Math.hypot(goal.x-pos.x,goal.z-pos.z)/(run ? 5 : 1.4);
      const frames = Math.ceil(duration*20);
      for (let i=0; i<frames; i++) {
        const old = pos.y;
        updateWalk(duration/frames);
        assert.ok(st.onGround && !swim.on && Math.abs(pos.y-old)<.021);
      }
      assert.ok(pos.distanceTo(goal) < .025, 'route stops before ' + [u,v]);
    }
    swim.dispose();
  }
  for (const line of [
    [[-9.6,17],[-9.6,29.87]],
    [[-15.72,18],[-15.72,29.08]],
    [[-23,17],[-23,39.56],[-9.6,39.56],[-9.6,37.41]],
    [[4.45,17],[4.45,39.56],[-9.6,39.56]],
    [[9.45,17],[9.45,39.56],[16.64,39.56],[16.64,17]],
    [[-29,39.56],[18.2,39.56]],
    [[17.08,36.9],[13.6,36.9],[13.6,32.05]],
  ]) {
    for (const run of [false,true]) {
      walk(line, run);
      walk([...line].reverse(), run);
    }
  }
  console.log(id, 'terminal, counter, deck, shelters and camera OK. Triangles', standard, near);
} finally {
  restore();
}
