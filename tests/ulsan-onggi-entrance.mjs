// node tests/ulsan-onggi-entrance.mjs [detailed.json offline.json]
// With no local field samples the two sloping test grids are generated in memory.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Group, Matrix4, Ray, Scene, Vector3 } from 'three';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { checkGlbStats, inspectGlb } from '../public/contribute/asset-checks.mjs';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { make as makeYards } from '../public/props/block-yards.js';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { verifyGlbBuffer } from '../scripts/lib/glb-watermark.mjs';
import { at } from '../scripts/lib/ulsan10/onggi.mjs';
import { museumId as id, museumSite, seatFrame, shelters } from '../scripts/lib/ulsan10/onggi-portico.mjs';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';

const read = file => JSON.parse(readFileSync(file, 'utf8'));
const catalog = read('public/data/landmarks-meta.json');
catalog.meta = catalog.meta.filter(row => row.id === id);
assert.equal(catalog.meta.length, 1);
const [site] = catalog.meta;
const heroes = WORLD_STATIC.heroLandmarks.filter(row => row.id === id);
assert.equal(heroes.length, 1);
const [hero] = heroes;
assert.deepEqual([hero.lat, hero.lon, site.ry, site.yOff], [35.435146, 129.279539, 0, 0]);
const proposed = museumSite(at);
for (const [key, value] of Object.entries(proposed))
  assert.deepEqual(key === 'coll' ? site.coll.slice(4) : site[key], value, key);

const raw = readFileSync('public/' + site.glb);
const stamps = read('data/asset-watermark-registry.json').assets.filter(a => a.path === site.glb);
assert.equal(stamps.length, 1);
assert.equal(stamps[0].sha256, createHash('sha256').update(raw).digest('hex'));
for (const blind of [false, true]) assert.ok(verifyGlbBuffer(raw, { blind }).passed);
const stats = inspectGlb(raw);
assert.deepEqual(checkGlbStats(stats, 'landmark', site.glb), { errors: [], warnings: [] });
assert.equal(stats.drawCalls, 1);
assert.ok(raw.length <= 109196 + 500000 && stats.tris <= 3820 + 6000);
const doc = await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(raw);
const [node] = doc.getRoot().listNodes(), [prim] = node.getMesh().listPrimitives();
const { standardCount, detailWithin, everyDevice } = node.getExtras();
const P = prim.getAttribute('POSITION'), I = prim.getIndices().getArray();
const matrix = new Matrix4().fromArray(node.getWorldMatrix());
const V = Array.from({ length: P.getCount() }, (_, i) => new Vector3(...P.getElement(i, [])).applyMatrix4(matrix));
assert.ok(standardCount > 0 && standardCount % 3 === 0 && standardCount < I.length && everyDevice);
assert.ok(Math.abs(Math.max(...V.map(t => t.y)) - hero.h) < .01);
assert.ok(prim.getMaterial().getEmissiveTexture());
function probe(origin, dir) {
  const ray = new Ray(origin, dir), hit = new Vector3();
  let near = Infinity, far;
  for (let i = 0; i < I.length; i += 3) {
    if (i === standardCount) far = near;
    if (ray.intersectTriangle(V[I[i]], V[I[i+1]], V[I[i+2]], false, hit)) near = Math.min(near, hit.distanceTo(origin));
  }
  return [near, far];
}
for (const u of [-11, -10, -9, -8]) for (let i = 0; i <= 31; ++i) {
  const v = 5.83 + .1*i, expected = .16 - Math.max(0, v-6.55)*.105/2.45;
  for (const d of probe(new Vector3(...at(u,v,1)), new Vector3(0,-1,0)))
    assert.ok(Math.abs(1-d-expected)<.021, 'threshold or ramp missing at '+[u,v,d]);
}

const files = process.argv.slice(2);
assert.ok(!files.length || files.length === 2);
const restore = localLandmarkFiles(), local = globalThis.fetch;
// Large footprints are served separately by pack-chunks-v2. Test the
// cold load and another visit without reading the collision file twice.
const packed = JSON.stringify(site.coll).length >= 1500;
let reads = 0;
globalThis.fetch = async input => {
  const url = input.url ?? input;
  if (url === 'data/landmarks-meta.json') {
    const entry = packed ? { ...site, coll: undefined, collF: 1 } : site;
    return Response.json({ ...catalog, meta: [entry] });
  }
  if (url === 'data/lm-coll/'+id+'.json') {
    reads++;
    return Response.json(site.coll);
  }
  return local(input);
};
const { createLandmarkManager } = await import('../src/landmarks/index.js');
let ground = null, quality = .6;
const heightAt = (x,z) => ground?.(x,z) ?? 0;
const coll = new ChunkCollider();
const lm = createLandmarkManager({ scene: new Scene(), coll, heightAt, hasTerrainAt: () => !!ground, nearScale: () => quality });
const e = lm.get(id);
const floor = (x,z,y,step) => Math.max(heightAt(x,z), lm.platformAt(x,z,y,step));
function pos(u,v) {
  const [i,,j] = at(u,v), x = e.x+i, z = e.z+j;
  return new Vector3(x, floor(x,z), z);
}
function surface(i) {
  const data = files.length && read(files[i]), n = 19;
  const X = Math.floor(e.x/10)*10-90, Z = Math.floor(e.z/10)*10-90;
  const h = new Float32Array(n*n).fill(NaN), c = new Uint8Array(n*n);
  if (data) {
    assert.ok(data.id === id && Math.hypot(e.x-data.x,e.z-data.z)<.01);
    for (const [x,z,y,k] of data.points) {
      const a = (x-X)/10, b = (z-Z)/10;
      if (a<0 || b<0 || a>=n || b>=n) continue;
      h[b*n+a] = y;
      c[b*n+a] = k;
    }
  } else {
    for (let j = 0; j < n*n; j++) {
      const x = X + (j%n)*10-e.x, z = Z + Math.floor(j/n)*10-e.z;
      h[j] = i ? 57.7 + .02*x - .01*z : 47.42 - .014*x - .045*z;
    }
  }
  assert.ok(h.every(Number.isFinite));
  ground = (x,z) => sampleTri(h,n,n,X,Z,10,x,z,c);
}
const yard = makeYards({}).siteEx(read('public/data/landmark-tree-clear.json'), read('public/chunks/manifest.json').origin);
for (const [u,v] of [[-9.5,21.5],[-9.5,34.7],[0,25.7],[0,15.1],[0,37.06]]) {
  const [x,,z] = at(u,v);
  assert.ok(yard.some(([a,b,r]) => Math.hypot(e.x+x-a,e.z+z-b)<r), 'parked car at '+[u,v]);
}

let walks = 0, cameras = 0, maxStep = 0, maxLag = 0, minLensGap = Infinity;
function walk(path, run) {
  const a = pos(...path[0]), person = new Group(), keys = new Set(['KeyW']);
  for (const joint of ['la','ra','ll','rl']) person.userData[joint] = new Group();
  if (run) keys.add('ShiftLeft');
  const state = { pos:a, vy:0, yaw:0, walkPhase:0, onGround:true, mode:'walk', camYaw:0 };
  const noop = () => {};
  const { updateWalk } = createWalking([coll,state,{},{},keys,new Vector3()],
    [heightAt,floor,noop,()=>person,noop,noop,noop], {t:[],lsK:[]});
  for (const [u,v] of path.slice(1)) {
    const goal = pos(u,v);
    for (let j=0; j<880; ++j) {
      const dx = a.x-goal.x, dz = a.z-goal.z, gap = Math.hypot(dx,dz);
      if (gap<.024) break;
      state.camYaw = Math.atan2(dx,dz);
      const y = a.y;
      updateWalk(Math.min(.05,gap/(run ? 5 : 1.4)));
      const step = Math.abs(y-a.y), lag = Math.abs(a.y-floor(a.x,a.z));
      assert.ok(state.onGround && lag<.15 && step<.19, 'lost contact '+[u,v,step,lag]);
      maxLag = Math.max(maxLag,lag);
      maxStep = Math.max(maxStep,step);
    }
    assert.ok(Math.hypot(a.x-goal.x,a.z-goal.z)<.04, 'blocked approach '+[u,v,a.x-e.x,a.z-e.z]);
  }
  walks++;
}
const camera = createWalkCamera(coll);
function view(u,v,du,dv,dh) {
  const aim = pos(u,v);
  aim.y += 1.61;
  const arm = new Vector3(...at(du,dv,dh)).sub(new Vector3(...at(0,0)));
  const lens = aim.clone().add(arm);
  camera(lens,aim,1);
  const dir = lens.sub(aim), length = dir.length();
  for (const d of probe(aim.sub(new Vector3(e.x,e.y,e.z)), dir.normalize())) {
    assert.ok(d-length>.1, 'camera intersects mesh '+[u,v,du,dv,d,length]);
    minLensGap = Math.min(minLensGap,d-length);
  }
  cameras++;
}
const levels = [];
try {
  assert.ok(Math.abs(e.y-e.demY)<.001);
  let previous;
  for (const [visit, i] of [1,0,1].entries()) {
    surface(i);
    for (let j=0; j<34; ++j) lm.update(pos(-9.5,10));
    await Promise.all([e.collP,e.nearPromise]);
    assert.ok(e.nearLoaded && e.detailParts?.length===1);
    assert.ok(Math.abs(e.nearGroup.position.y-e.y)<.001);
    const [x,z,base] = site.groundOffset;
    assert.ok(Math.abs(e.y-heightAt(e.x+x,e.z+z)+base)<.001);
    levels.push(+e.y.toFixed(4));
    const [part] = e.detailParts;
    if (visit) assert.equal(part === previous, visit===1);
    previous = part;
    assert.equal(e.footprints.length,site.coll.length);
    for (const [u,v] of [[-9.5,5.4],[-30,8.8],[-22,8.8],[-13.5,8.8],[-5,8.8],[-17.6,7.4]]) {
      const a = pos(u,v);
      assert.ok(coll.push(a,.35,a.y+.52), 'walked through solid '+[u,v]);
    }
    for (const s of shelters) {
      const [x,,z] = seatFrame(...s)(2.9,1.5);
      const p = new Vector3(x+e.x,0,z+e.z);
      assert.ok(coll.push(p,.35,floor(p.x,p.z)+.52), 'missing pergola support');
    }
    for (const u of [-10.925,-9.975,-9.5,-9.025,-8.075]) {
      for (const run of [false,true]) walk([[u,41],[u,6.09],[u,41]],run);
      for (const v of [6.1,9,12,22]) view(u,v,0,4,1.05);
      view(u,7.5,0,-4,.5);
    }
    // Side and steep orbit under both roofs. Looking up should stop
    // below the soffit, without a standing player hitting that ceiling.
    for (const [u,v] of [[-28,7.8],[-9.5,6.4],[-2.5,7.6],[11,7.6],
      [-.8,37.06],[-.2,25.66],[.22,15.12]]) {
      const a = pos(u,v);
      assert.ok(!coll.push(a,.35,a.y+.52), 'covered path closed '+[u,v]);
      view(u,v,0,1.3,3.65);
    }
    for (const side of [-23,11]) walk([[side,11.5],[-9.5,11.5],[-9.5,6.1],[-9.5,11.5],[side,11.5]],false);
    for (const [phase,gain] of [['morning',0],['night',site.emissiveNight],['morning',0]]) {
      lm.setTod({id:phase});
      assert.equal(part.material.emissiveIntensity,gain,phase);
    }
    const away = d => lm.update(new Vector3(e.x+d,e.y+1.61,e.z));
    for (const k of [.6,1]) {
      quality = k;
      for (const d of [detailWithin-1,detailWithin+1,detailWithin-1]) {
        away(d);
        assert.equal(part.geometry.drawRange.count,d<detailWithin?Infinity:standardCount);
      }
    }
    if (visit===1) {
      away(4500);
      assert.ok(!e.nearLoaded);
    }
  }
} finally {
  lm.dispose();
  restore();
}
assert.equal(reads, packed ? 1 : 0);
console.log({id, levels, reads, walks, cameras, maxStep, maxLag, minLensGap,
  near:I.length/3, far:standardCount/3, bytes:raw.length});
