// One campus building and its actual approach. No GPU or GLB decode is required.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as THREE from '../src/three-ns.js';
import earcut from '../src/earcut.js';
import { Raycaster, Vector3 } from 'three';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { decodeChunk, decodeBaseTile } from '../src/chunk-base.js';
import { addSportsCenter } from '../public/app-ext/snu-sports.js';
import make, { sportsShell } from '../public/app-ext/zones.js';
import { createWalkCamera } from '../public/structs/walk-camera.js';

const read = f => readFileSync(new URL('../public/' + f, import.meta.url));
const { zones, origin } = JSON.parse(read('chunks/manifest.json'));
const snu = JSON.parse(read('zones/snu.json')), cfg = zones.find(z => z.id === snu.id);
const name = '포스코 스포츠센터', [b] = snu.buildings.filter(v => v.n === name);
assert.equal(snu.buildings.filter(v => v.n === name).length, 1);
assert.equal(b.fl, 4);
assert.equal(b.h, 16.4);
assert.ok(!snu.detail.names.includes(name));
assert.equal(cfg.b.filter(f => f[1] === name).length, 1);
const chunk = decodeChunk(read('chunks/c_-5_21.bin'));
assert.equal(chunk.buildings.length, 0);
const dem = decodeBaseTile(read('chunks/height_-3_10.bin'), 1);
const ground = (x,z) => sampleTri(dem.heights, dem.n, dem.n, dem.x0, dem.z0, dem.cell, x, z, dem.cover);
const coll = new ChunkCollider();
// The initial collision is owned by manifest.zones in main.js, even while the campus is unloaded.
coll.addExtra(cfg.b.map(([h,name,...poly]) => {
  const xs = poly.filter((_,i) => !(i%2)), zs = poly.filter((_,i) => i%2);
  const mean = a => a.reduce((x,y) => x+y)/a.length;
  return { name, pts: Float32Array.from(poly), x0: Math.min(...xs), x1: Math.max(...xs),
    z0: Math.min(...zs), z1: Math.max(...zs), top: ground(mean(xs),mean(zs))+h+1 };
}));
const original = coll.extra.slice();
const doc = { id:snu.id, origin:snu.origin, buildings:[b], relief:snu.relief };
const previousFetch = globalThis.fetch, previousDocument = globalThis.document;
const brush = { fillRect() {}, createLinearGradient: () => ({ addColorStop() {} }) };
globalThis.document = { createElement: () => ({getContext: () => brush}) };
globalThis.fetch = async path => ({ok:true, json: () => path==='zones/index.json' ? {zones:[]} : doc});
const { createZoneManager } = make({THREE,earcut,mergeGeometries, sampleTri, assetUrl:v=>v,
  bounds: () => ({x0:-20000,x1:20000,z0:-16000,z1:17000})});
const scene = new THREE.Scene();
const manager = createZoneManager(scene,[cfg],null,{origin,coll});
const load = async () => {
  await manager.ensureAt(-2329,10904);
  const e = manager.get('snu'), built = e.procBuilt;
  assert.equal(built.footprints.length,1);
  assert.deepEqual(coll.extra,original);
  const meshes = built.node.children.filter(o => o.isMesh && !o.isInstancedMesh);
  assert.equal(meshes.length,1);
  const [mesh] = meshes, {position,normal,uv,color} = mesh.geometry.attributes;
  for (const a of [position,normal,uv,color]) assert.ok(a.array.every(Number.isFinite));
  for (let i=0; i<position.count; i++) assert.ok(Math.abs(new Vector3().fromBufferAttribute(normal,i).length()-1)<.0001);
  assert.ok(position.count/3 > 500 && position.count/3 < 3200);
  return {mesh,built,position,tx:e.tx};
};
// A held form must not keep the player waiting for an entire campus.
// The same import serves a traveller who stays and one who leaves early.
{
  const url = new URL('../public/app-ext/snu-sports.js', import.meta.url).href;
  const gate = Promise.withResolvers(), began = Promise.withResolvers();
  globalThis.__holdSports = () => { began.resolve(); return gate.promise; };
  const delayed = 'data:text/javascript,' + encodeURIComponent('export {addSportsCenter} from ' + JSON.stringify(url + '?body') + '; await globalThis.__holdSports()');
  const hook = registerHooks({ resolve(specifier, context, next) {
    return specifier === url ? { url: delayed, shortCircuit: true } : next(specifier, context);
  } });
  const first = createZoneManager(scene,[cfg],null,{origin,coll}), second = createZoneManager(scene,[cfg],null,{origin,coll});
  let timer;
  try {
    const visits = [first,second].map(m => m.ensureAt(-2329,10904));
    await Promise.race([Promise.all([began.promise,...visits]), new Promise((_,reject) => {
      timer = setTimeout(() => reject(Error('campus blocked by optional form')),2000);
    })]);
    const shell = m => m.get('snu').procBuilt.node.children.find(o => o.isMesh && !o.isInstancedMesh);
    const shown = shell(first), retired = shell(second), old = shown.geometry, gone = retired.geometry;
    assert.ok(old.attributes.position.count > 0 && old.attributes.position.count < 500);
    // The same walking view should keep the curved shoulder and the canopy,
    // including when the optional module resolves while looking at the entrance.
    const outline = () => {
      const side = new Vector3(-2315.6693,93.68,10925.9933), yaw = 28.642*Math.PI/180;
      const cast = (eye,dir) => new Raycaster(eye,dir.normalize()).intersectObject(shown)[0]?.distance;
      const hits = [0,12,24,36,43].map(angle =>
        cast(side,new Vector3(Math.sin(yaw),Math.tan(angle*Math.PI/180),-Math.cos(yaw))));
      hits.push(cast(side,new Vector3(.6346,-.0452,-.7715))); // Low wall beside the drive.
      hits.push(cast(new Vector3(-2305.25,92.5,10911.7),new Vector3(0,1,0)));
      return hits;
    };
    const before = outline();
    assert.equal(coll.siteWalls?.length, 2, 'each pending shell protects its entrance');
    let freed = 0;
    for (const g of [old,gone]) g.addEventListener('dispose',()=>freed++);
    second.update({x:0,z:0});
    gate.resolve();
    await import(delayed);
    assert.equal(shell(first),shown);
    const after = outline();
    assert.deepEqual(after.map(Number.isFinite),[true,true,true,false,false,true,true]);
    assert.ok(after.every((d,i) => d===before[i] || Math.abs(d-before[i])<.1),'roof, base and entrance stay in place');
    assert.ok(shown.geometry.attributes.position.count > 1500);
    assert.equal(second.get('snu').procBuilt,null);
    assert.equal(retired.geometry,gone);
    assert.equal(freed,2);
    assert.equal(coll.siteWalls?.length, 1, 'only the live entrance remains');
    assert.deepEqual(coll.extra,original);
  } finally {
    clearTimeout(timer); gate.resolve(); first.dispose(); second.dispose();
    hook.deregister(); delete globalThis.__holdSports;
  }
}
const {mesh,built,position,tx} = await load();
const fp = built.footprints[0], P = fp.pts;
assert.equal(fp.name,name);
const registered = original.find(f=>f.name===name);
assert.equal(P.length,registered.pts.length);
assert.ok(P.every((v,i)=>Math.abs(v-registered.pts[i])<.3),'matches the original collision ring');
assert.equal(coll.extra.filter(v=>v.name===name).length,1);
const H = Math.max(...Array.from({length:position.count},(_,i)=>position.getY(i)));
assert.ok(Math.abs(H - (fp.top - 1)) < .002);
const absolute = (u,v) => {
  const dx = P[4]-P[2], dz = P[5]-P[3], l = Math.hypot(dx,dz);
  return [P[2]+(u*dx-v*dz)/l, P[3]+(u*dz+v*dx)/l];
};
const ray = (from,to) => {
  const p = new Vector3(...from);
  return new Raycaster(p,new Vector3(...to).sub(p).normalize()).intersectObject(mesh)[0];
};
// No flat slab behind the recessed glazing. Both ends face outwards, and the shoulders
// roll to a lower elevation than the crown when seen from above.
for (const [i,j] of [[0,4],[4,0]]) {
  const mid = k => new Vector3((P[k]+P[k+2])/2,H-6,(P[k+1]+P[k+3])/2);
  const dir = mid(j).sub(mid(i)).normalize();
  const along = new Vector3(P[i+2]-P[i],0,P[i+3]-P[i+1]).normalize();
  const end = v => {
    const aim = mid(i).addScaledVector(along,v);
    return ray(aim.clone().addScaledVector(dir,-6).toArray(),aim.toArray());
  };
  const upright = end(0);
  assert.ok(upright && upright.uv.y>.5);
  for (const v of [-2,2]) {
    const hit = end(v);
    assert.ok(hit && hit.distance>7 && hit.distance<9 && hit.uv.x<.5 && hit.uv.y<.5);
    assert.ok(hit.distance-upright.distance>.1,'recess behind the mullions');
  }
}
const crown = v => {
  const [x,z] = absolute(40,v);
  return ray([x,H+3,z],[x,H-12,z]).point.y;
};
assert.ok(crown(-20)>H-.1 && crown(-2)<H-2 && crown(-38)<H-2);
const roads = chunk.roads.filter(r=>r.c<7).map(r=>[r.w,...r.pts]);
for (const [type,w,...path] of snu.roads) {
  if (type>=7) continue;
  const line = path.map((v,i)=>i%2?tx.oz+tx.sz*v:tx.ox+tx.sx*v);
  roads.push([w,...line]);
}
const nearby = [];
for (const line of roads) for (let k=1; k+3<line.length; k+=2) {
  const x=line[k], z=line[k+1], u=line[k+2], v=line[k+3], pad=32+line[0]/2;
  if (Math.max(x,u)<fp.x0-pad || Math.min(x,u)>fp.x1+pad ||
      Math.max(z,v)<fp.z0-pad || Math.min(z,v)>fp.z1+pad) continue;
  nearby.push({x,z,rx:u-x,rz:v-z,r:line[0]/2});
}
function clearance(x,z) {
  let gap = Infinity;
  for (const l of nearby) {
    const {rx,rz} = l, dx=x-l.x, dz=z-l.z;
    const t=Math.max(0,Math.min(1,(dx*rx+dz*rz)/(rx*rx+rz*rz||1)));
    gap = Math.min(gap,Math.hypot(dx-t*rx,dz-t*rz)-l.r);
  }
  return gap;
}
// The old corner reaches the edge of the service drive. Only the low kerb
// may meet the road surface. Check the taller walls at pedestrian height.
let wallGap = Infinity;
for (let i=0; i<position.count; i++) {
  const x=position.getX(i), z=position.getZ(i), y=position.getY(i)-ground(x,z);
  if (y>.45 && y<6) wallGap=Math.min(wallGap,clearance(x,z));
}
assert.ok(wallGap > .1 && Number.isFinite(wallGap));
let roadGap = Infinity, headroom = Infinity, samples = 0;
for (const [a,c,d,e] of [[-30,-8,-22,-6],[-7,-12,-7,-3],[96,-19,93,1],[18,-41.5,36,-42.05],[13,5,68,5],[53.2,5,53.2,.7]]) {
  const n = Math.ceil(Math.hypot(a-d,c-e)/.25);
  for (let i=0; i<=n; i++) {
    const [x,z] = absolute(a+(d-a)*i/n,c+(e-c)*i/n), h = ground(x,z);
    assert.ok(Math.abs(h-built.groundAt(x,z))<.001);
    assert.ok(!coll.hits({x,z},.6));
    roadGap=Math.min(roadGap,clearance(x,z));
    samples++;
  }
}
assert.ok(roadGap > .7);
// Walk the 71-2 entrance and the path beside the drive. Their stone faces
// must stay above the DEM, within 5 cm of the feet and off the traffic lane.
let paving = 0;
const norm = mesh.geometry.attributes.normal;
for (let k=0; k<position.count; k+=3) {
  if (norm.getY(k)<.8) continue;
  const v = [0,1,2].map(i=>new Vector3().fromBufferAttribute(position,k+i));
  if (v.some(p=>Math.abs(p.y-ground(p.x,p.z))>.2)) continue;
  paving++;
  for (let i=0;i<=6;i++) for (let j=0;j<=6-i;j++) {
    const {x,y,z} = v[0].clone().multiplyScalar((6-i-j)/6).addScaledVector(v[1],i/6).addScaledVector(v[2],j/6);
    const lift = y-ground(x,z);
    assert.ok(lift>0 && lift<.05, 'buried or raised paving');
    assert.ok(clearance(x,z)>0,'stone in the service drive');
  }
}
assert.ok(paving>0);

// The drive is stored in the campus map. It doesn't clear the ordinary
// forest sown by the terrain worker. A trunk used to push W off course by
// 62 cm here despite the road and building clearance above.
const circles = JSON.parse(read('data/landmark-tree-clear.json')).circles
  .map(([lat,lon,r])=>[(lon-origin.lon)*origin.kx,(origin.lat-lat)*origin.kz,r])
  .filter(([x,z,r])=>Math.hypot(x-fp.x0,z-fp.z0)<r+150);
const cleared = (x,z) => circles.some(([u,v,r])=>Math.hypot(x-u,z-v)<r);
assert.ok(cleared(-2303.76538,10913.55176));
assert.ok(!cleared(-2328.52368,10934.80176),'preserve the tree beside the path');
for (const [a,c,d,e] of [[13,5,68,5],[53.2,5,53.2,.7]]) {
  for (let i=0;i<=100;i++) {
    const [x,z]=absolute(a+(d-a)*i/100,c+(e-c)*i/100), y=ground(x,z);
    const stone = ray([x,y+.12,z],[x,y-.12,z]);
    assert.ok(stone && stone.point.y>y && stone.point.y<y+.05,'path ends before entrance');
    for (const [du,dv] of [[-.68,0],[.68,0],[0,-.68],[0,.68]])
      assert.ok(cleared(x+du,z+dv),'trunk in the approach');
  }
}


for (let u=49.5; u<=57; u+=.5) {
  const [x,z]=absolute(u,1), h=ground(x,z);
  const hit=ray([x,h+.1,z],[x,h+6,z]);
  assert.ok(hit,'continuous canopy');
  headroom=Math.min(headroom,hit.point.y-h);
}
assert.ok(headroom>2.4);
// At the end of the same walk, pitch the camera down under the canopy,
// then look back towards the drive. The ordinary forward view stays clear.
const [px,pz] = absolute(53.2,.7), target = new Vector3(px,ground(px,pz)+1.6,pz);
const yaw = .7136022261367267, fit = createWalkCamera(coll);
const placeEye = (pitch, heading = yaw) => target.clone().addScaledVector(
  new Vector3(Math.sin(heading)*Math.cos(pitch),Math.sin(pitch),Math.cos(heading)*Math.cos(pitch)),7);
const normal = placeEye(.28);
fit(normal,target,1/60);
assert.ok(Math.abs(normal.distanceTo(target)-7)<1e-6);
const high = placeEye(.85);
const blocked = eye => (ray(eye.toArray(),target.toArray())?.distance ?? Infinity) < eye.distanceTo(target);
assert.ok(blocked(high),'the unadjusted view crosses the canopy');
fit(high,target,1/60);
assert.ok(!blocked(high) && high.distanceTo(target)>1 && high.distanceTo(target)<1.6);
const reverse = placeEye(.28,yaw+Math.PI);
fit(reverse,target,1/60);
assert.ok(reverse.distanceTo(target)<1,'the camera entered the closed centre');
assert.equal(coll.siteWalls?.length,1);
const [x,z]=absolute(53.2,-.7);
assert.ok(coll.hits({x,z},.3));
assert.equal(coll.roofAt(x,z,Infinity),-Infinity);
assert.equal(addSportsCenter(sportsShell,null,{...b,n:'체육관'},P,0,0,ground),false);
assert.equal(addSportsCenter(sportsShell,null,b,P.slice(2),0,0,ground),false);
assert.equal(addSportsCenter(sportsShell,null,b,[...P.slice(4),...P.slice(0,4)],0,0,ground),false);
manager.setTod({wallGlow:.85});
assert.equal(mesh.material.emissiveIntensity,.85);
manager.setCutaway(true); assert.ok(mesh.material.transparent);
manager.setCutaway(false); assert.ok(!mesh.material.transparent);
let released=0;
mesh.geometry.addEventListener('dispose',()=>released++);
manager.update({x:0,z:0});
assert.equal(released,1);
assert.equal(coll.siteWalls,undefined,'stale canopy after unloading');
assert.deepEqual(coll.extra,original);
// A different site can outlive the campus or reset the shared list first.
const other = new Map();
coll.siteWalls = [other];
const again = await load();
assert.deepEqual(again.position.array,position.array);
assert.equal(coll.siteWalls.length,2);
assert.equal(coll.siteWalls[0],other);
manager.dispose();
assert.deepEqual(coll.siteWalls,[other]);
assert.deepEqual(coll.extra,original);
const reset = createZoneManager(scene,[cfg],null,{origin,coll});
await reset.ensureAt(-2329,10904);
assert.equal(coll.siteWalls.length,2);
delete coll.siteWalls;
reset.dispose();
assert.equal(coll.siteWalls,undefined);
assert.deepEqual(coll.extra,original);
// If the floor count changes, keep the normal building at the same position.
const ordinary = {...doc, buildings:[{...b, fl:b.fl+1}]};
globalThis.fetch = async path => ({ok:true, json: () => path==='zones/index.json' ? {zones:[]} : ordinary});
const control = createZoneManager(scene,[cfg],null,{origin,coll});
await control.ensureAt(-2329,10904);
const plain = control.get('snu').procBuilt;
assert.deepEqual(plain.footprints,built.footprints);
assert.equal(plain.node.children.length,built.node.children.length);
const prior = plain.node.children.find(o=>o.isMesh && !o.isInstancedMesh);
assert.ok(prior.geometry.attributes.position.count < position.count/5);
assert.equal(coll.siteWalls,undefined,'generic building inherited a canopy');
control.dispose();
assert.deepEqual(coll.extra,original);
globalThis.fetch = previousFetch;
if (previousDocument === undefined) delete globalThis.document;
else globalThis.document = previousDocument;
console.log('SNU 71-2', {triangles:position.count/3, crown:H, samples, roadGap, headroom, wallGap});
