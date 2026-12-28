// node tests/tongyeong-concert-foyers.mjs
// Walk from the car park to both halls, then turn back under the gallery.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import '../scripts/lib/world-static.mjs';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import { apron, foyer } from '../scripts/lib/r7-new/concert-approach.mjs';

const id = 'tongyeong-concert-hall';
const read = file => JSON.parse(readFileSync(new URL('../' + file, import.meta.url)));
const data = read('public/data/landmarks-meta.json');
const meta = data.meta.filter(a => a.id === id);
assert.equal(meta.length, 1);
for (const [k,v] of Object.entries(foyer())) assert.deepEqual(meta[0][k], v);
assert.ok(read('public/data/landmark-tree-clear.json').circles.some(c => apron.every((v,i) => c[i] === v)));

// Rounded game heights in decimetres, across the approach only.
// A level 2.6 m surface exercises the other end of the ramp on a coarse tile.
const nx = 16, nz = 9, x0 = 128910, z0 = 303980;
const hill = Float32Array.from([
  132,127,115,109,106,105,105,107,109,114,164,171,169,162,149,109,
  135,136,121,112,109,108,108,110,113,166,183,196,196,189,172,112,
  140,141,135,117,113,111,112,116,172,135,151,174,177,175,199,115,
  141,142,137,132,124,116,112,183,200,142,167,182,187,187,166,110,
  141,146,144,141,140,139,139,206,142,157,174,182,186,190,170,110,
  141,151,154,153,152,149,147,149,155,167,171,173,173,182,167,105,
  144,159,167,165,162,157,153,153,160,171,174,172,171,177,163,104,
  153,171,181,177,171,164,157,154,161,168,172,172,173,179,165,105,
  160,178,189,182,174,166,159,156,162,168,171,173,175,179,166,105,
], v => v/10);
assert.equal(hill.length, nx*nz);
const land = new Uint8Array(nx*nz);
let detailed = false;
const heightAt = (x,z) => detailed ? sampleTri(hill,nx,nz,x0,z0,10,x,z,land) : 2.6;
const close = (a,b,tol=.002) => assert.ok(Math.abs(a-b) <= tol, a + ' vs ' + b);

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
  assert.equal(site.ry, 0);
  lm.update(site);
  // Before the first tile we still have the stamped macro datum.
  close(site.y, 14.09);
  close(foot(8,-22.1).y, 18.29);
  ready = true;
  for (let i=0; i<35; ++i) lm.update(site);
  assert.ok(site.demSynced && site.nearGroup.visible);
  close(site.y, 2.6);
  const meshes = site.nearGroup.children.filter(o => o.isMesh);
  site.nearGroup.updateMatrixWorld(true);
  const count = () => meshes.reduce((n, m) => n + Math.min(m.geometry.index.count, m.geometry.drawRange.count), 0)/3;
  const near = count();
  assert.equal(meshes.length, 2);
  assert.ok(near <= 3837 + 6000);
  assert.ok(meshes.some(m => m.material.emissiveMap));
  lm.update(at(300,0));
  const standard = count();
  assert.ok(standard > 0 && standard <= 2800 && standard < near);
  lm.update(site);
  assert.equal(count(), near);

  const blocked = (x,z) => {
    const p = foot(x,z);
    return Boolean(coll.push(p,.35,p.y+.5));
  };
  const ray = new THREE.Raycaster();
  const cast = (from, dir, far) => {
    ray.set(from,dir);
    ray.far = far;
    return ray.intersectObjects(meshes, false)[0]?.distance ?? Infinity;
  };
  const down = new THREE.Vector3(0,-1,0);
  const doors = [[-18.386,-15.889],[8,-22.1],[1.92,-36.09]];
  function onDeck(u,v,y) {
    const p = foot(u,v);
    close(p.y-site.y,y);
    close(lm.platformAt(p.x,p.z,p.y,.5,true),p.y);
    close(cast(p.addScaledVector(down,-.18), down,.4),.18,.022);
  }
  function turn(u,v) {
    const head = foot(u,v);
    head.y += 1.6;
    for (const yaw of [0,30,90,120,150,180,200,230,270,315]) for (const pitch of [.08,.28,.8,1.15]) {
      const a = yaw*Math.PI/180, arm = 7*Math.cos(pitch);
      const eye = head.clone().add(new THREE.Vector3(Math.sin(a)*arm,7*Math.sin(pitch),Math.cos(a)*arm));
      eye.y = Math.max(eye.y,surfaceAt(eye.x,eye.z,head.y-1.6,1.5)+.8);
      createWalkCamera(coll)(eye,head,1/30);
      const d = eye.distanceTo(head);
      if (yaw===180 && v===-22.1 && pitch===.28) close(d,7);
      assert.ok(d > .24 && cast(head,eye.sub(head).normalize(),d+.12) === Infinity,
        'camera clips near ' + [u,v,yaw,pitch,d]);
    }
  }

  function walk(route, run) {
    const pos = foot(...route[0]);
    const keys = new Set(run ? ['KeyW','ShiftLeft'] : ['KeyW']);
    const st = { pos, mode:'walk', walkPhase:0, yaw:0, camYaw:0, onGround:true, vy:0 };
    const person = new THREE.Group(), noop = () => {};
    for (const part of ['la','ra','ll','rl']) person.userData[part] = new THREE.Group();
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
        assert.ok(st.onGround && Math.abs(pos.y-old)<.161);
      }
      assert.ok(pos.distanceTo(goal) < .025, 'route stops before ' + [u,v]);
    }
  }
  for (detailed of [true,false]) {
    for (let i=0; i<35; ++i) lm.update(site);
    site.nearGroup.updateMatrixWorld(true);
    close(site.y, heightAt(site.x,site.z));
    close(site.y, detailed ? 17.292 : 2.6, .01);
    for (const p of [[-17.942,-15.47],[8,-21.45],[1.92,-36.56],[-16.5,-23],[-18.5,-29],
      [-42,-30.4],[-9,-24.6],[-1,-30.4],[4,-29],[20,-25],[27,-26]]) {
      assert.ok(blocked(...p),'missing guard or wall at ' + p);
    }
    for (const p of [...doors,[-18.5,-26.7],[-14,-27.5],[-31,-17],[-5.72,-27.5],[35.2,-10]]) {
      assert.ok(!blocked(...p),'obstruction at ' + p);
      turn(...p);
    }
    onDeck(-34,-26.7,.1125);
    onDeck(-18.386,-15.889,.36);
    onDeck(-18.5,-26.7,.36);
    onDeck(-6.21,-27.5,2.28);
    for (const [u,v] of [[8,-22.1],[1.92,-36.09],[35.2,-10]]) onDeck(u,v,4.2);
    // A 20 Hz approach used to see the next riser while the heel was still below it.
    onDeck(-8.24,-27.5,1.80);
    for (let j=0; j<24; j++) {
      const nose = (j<12 ? -11.75 : -5.4375) + j%12*100/256;
      const floor = .36+j*.16;
      onDeck(nose-.012,-27.5,floor);
      onDeck(nose+.012,-27.5,floor+.16);
      onDeck(nose+.19,-27.5,floor+.16);
    }
    for (const line of [
      [[-105.09641,-76.475],[-77.9,-67],[-75.5,-55],[-70.1,-26.7],[-23,-26.7],[-13,-27.5],[8,-27.5],[8,-22.1]],
      [[-68,-18],[-31,-18],[-23.54,-20.75],doors[0]],
      [doors[0],[-19.91,-17.33],[-19.91,-26.85],[-18.5,-26.85],[-14,-27.55],[1.92,-27.55],doors[2]],
      [doors[1],[8,-31],[2,-31],doors[2]],
      [doors[2],[1.92,-31.32],[14,-31.32],[19.5,-30.05],[23.7,-27],[29.06,-18.1],[35.2,-10]],
    ]) for (const run of [false,true]) {
      walk(line,run);
      walk([...line].reverse(),run);
    }
  }
  console.log(id, 'three foyers, gallery, 24 steps, return walks and camera OK. Triangles', standard, near);
} finally {
  restore();
}
