// Match the dedicated hero loader including its Meshopt decoder. Check the
// rotated footprint and the entrance from Myeongdong 8-gil on the game DEM.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Scene, Vector3 } from 'three';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { decodeChunk, decodeHLOD, decodeTerrainOverview } from '../src/chunk-format.js';
import { ChunkCollider, pointInPoly } from '../src/streamer.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import { landmarkMeshes, localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import '../scripts/lib/world-static.mjs';

const read = p => readFileSync(new URL('../public/'+p, import.meta.url));
const bin = file => Uint8Array.from(read('chunks/'+file+'.bin')).buffer;
const id = 'myeongdong-theater', name = '명동예술극장';
const heroes = JSON.parse(read('data/landmarks-meta.json')).meta.filter(m => m.id===id || m.name===name);
assert.equal(heroes.length, 1);
const [hero] = heroes;
assert.equal(hero.name, name);
assert.equal(JSON.parse(read('i18n/en.json'))[name], 'Myeongdong Theater');
assert.equal(hero.glb, 'models/heroes/'+id+'.glb');
assert.ok(hero.inline && hero.walkableRoof && hero.near*.6>360);
assert.ok(JSON.stringify(hero.coll).length<1500);
const stats = inspectGlb(read(hero.glb));
assert.equal(stats.drawCalls,1);
assert.deepEqual(stats.textures.map(t => [t.w,t.h]),[[1024,512]]);
assert.ok(stats.tris<8000 && stats.bytes<=256*1024);
const meshes = await landmarkMeshes(hero);
assert.equal(meshes.length,1);
const { geometry, material } = meshes[0];
assert.equal(geometry.index.count/3,stats.tris);
assert.ok(material.map && material.emissiveMap);
assert.equal(material.map.source,material.emissiveMap.source);
assert.notEqual(material.map.channel,material.emissiveMap.channel);

const restore = localLandmarkFiles();
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const coll = new ChunkCollider();
const lm = createLandmarkManager({scene:new Scene(), coll});
restore();
const {x,y,z,footprints} = lm.get(id);
assert.ok(Math.hypot(x-548.199,z-276.425)<.02 && Math.abs(y-heightAt(x,z))<.02);
assert.equal(footprints.length,4);
const c = Math.cos(hero.ry), s = Math.sin(hero.ry);
const local = (u,h,v) => new Vector3(c*u+s*v,h,c*v-s*u);
const origin = new Vector3(x,y,z);
const world = (u,v) => local(u,0,v).add(origin);
const inside = (p,b) => pointInPoly(p.x,p.z,b.pts);
const terrain = p => heightAt(x+p.x,z+p.z)-y;
const ray = (p, d, max=50) => new Raycaster(p,d,0,max).intersectObjects(meshes)[0];
const manifest = JSON.parse(read('chunks/manifest.json'));
const coarse = decodeHLOD(Uint8Array.from(read(manifest.hlod.file)).buffer);
assert.ok(!coarse.some(b => Math.hypot(b.cx-x,b.cz-z)<12), 'second mass behind the theater');
const {roads,buildings} = decodeChunk(bin('c_1_0'));
const overview = decodeTerrainOverview(bin('terrain_overview'));
const worker = await createRealChunkReader({ init:{overview}, variant:'myeongdong-theater' });
const baked = worker(1,0,{ demBuf:bin('height_0_0'), extraDemBufs:['height_1_0'].map(bin) });
coll.setChunk('1,0',baked.coll);

// Keep the existing retail buildings. The mapped west return stops short of
// shop 128. Neither its walls nor the canopy should enter a traffic lane.
for (const b of buildings) {
  if (!b.pts.some((a,i) => i%2===0 && Math.abs(a-x)<60)) continue;
  for (const area of footprints.slice(0,2)) {
    for (let i=0;i<b.pts.length;i+=2) assert.ok(!inside({x:b.pts[i],z:b.pts[i+1]},area));
    for (let i=0;i<area.pts.length;i+=2) assert.ok(!inside({x:area.pts[i],z:area.pts[i+1]},b));
  }
}
const lanes = [32,38,39].map(i=>roads[i]);
let clearance = Infinity;
const vtx = new Vector3();
for (let j=0;j<geometry.attributes.position.count;j++) {
  vtx.fromBufferAttribute(geometry.attributes.position,j).applyMatrix4(meshes[0].matrixWorld).add(origin);
  for (const {pts:p,w} of lanes) for (let i=2;i<p.length;i+=2) {
    const dx = p[i]-p[i-2], dz = p[i+1]-p[i-1], rx = vtx.x-p[i-2], rz = vtx.z-p[i-1];
    const t = Math.max(0,Math.min(1,(rx*dx+rz*dz)/(dx*dx+dz*dz)));
    clearance = Math.min(clearance,Math.hypot(rx-dx*t,rz-dz*t)-w*.5);
  }
}
assert.ok(clearance>.42, 'canopy crosses the road edge');

// Compare the actual jamb and plinth contact with the game's push response
// around the quarter-round corner. Height is relative to the site datum.
function wall(u,v,nu,nv) {
  const p = local(u,0,v), n = local(nu,0,nv);
  const ground = terrain(p);
  const free = p.clone().addScaledVector(n,.78).add(origin);
  assert.ok(!coll.hits(free,.34), 'sidewalk at '+[u,v]);
  const q = p.clone().add(origin);
  assert.ok(coll.push(q,.34,ground+y+.5), 'missing collision at '+[u,v]);
  for (const h of [.05,1.24]) {
    const start = p.clone().addScaledVector(n,.78);
    start.y = ground+h;
    const hit = ray(start,n.clone().negate(),1.25);
    assert.ok(hit,'wall floats at '+[u,v,h]);
    const d = hit.point.clone().add(origin);
    assert.ok(Math.abs(Math.hypot(d.x-q.x,d.z-q.z)-.34)<.24, 'wall vs collision at '+[u,v,h]);
  }
}
for (let i=0;i<24;i++) {
  const a = (i+.5)*Math.PI/48, dx = Math.sin(a), dz = Math.cos(a);
  wall(6.87+6.06*dx,11.1+6.06*dz,dx,dz);
}
for (let u=-11.2;u<6.8;u+=.5) wall(u,17.48,0,1);
for (let v=-25.3;v<11.1;v+=.5) wall(13.25,v,1,0);

// A round-trip along an otherwise walkable wall can pass the collision
// checks even on a 30% slope. Sample the actual triangulated walking surface
// every 25 cm, including the last diagonal approach to each leaf.
function approach(a,b,maxGrade) {
  const n = Math.ceil(a.distanceTo(b)*4);
  const step = a.distanceTo(b)/n;
  let previous = heightAt(a.x,a.z);
  for (let j=1;j<=n;j++) {
    const p = a.clone().lerp(b,j/n), h = heightAt(p.x,p.z);
    assert.ok(Math.abs(h-previous)<=step*maxGrade, 'abrupt incline at '+[p.x,p.z]);
    previous = h;
  }
}
approach(world(-11.45,18.2),world(7.5,18.2),.09);
approach(world(14.46,-19),world(14.46,16),.12);
approach(world(18.41,57),world(18.41,29.78),.11);

// Approach each door from the junction, then walk both sides of the block.
for (const i of [7.5,11.5,15.5]) {
  const a = i*Math.PI/48;
  const door = world(6.87+6.90*Math.sin(a),11.1+6.90*Math.cos(a));
  const start = world(18.41,29.78);
  approach(start,door,.12);
  // The brass door sill meets the ground. Above the sill, the actual
  // glass must cover at least two metres before the transom.
  const normal = local(Math.sin(a),0,Math.cos(a));
  const p = local(6.87+6.06*Math.sin(a),0,11.1+6.06*Math.cos(a));
  const ground = terrain(p);
  for (const [h,depth] of [[.06,.055],[.14,.029],[2.04,.029]]) {
    const eye = p.clone().addScaledVector(normal,.60);
    eye.y = ground+h;
    const hit = ray(eye,normal.clone().negate(),.8);
    assert.ok(hit && Math.abs(.6-hit.distance-depth)<.012, 'door buried at '+[i,h]);
  }
  for (let j=0;j<=64;j++) assert.ok(!coll.hits(start.clone().lerp(door,j/64),.34));
}
// At the junction the adjoining shop projects into the old sidewalk
// alignment. Follow the mapped 8-gil axis past the shop instead.
for (let v=-25;v<60;v+=.25) {
  const u = v < 26 ? 14.58 : Math.min(18.41,14.58+v-26);
  assert.ok(!coll.hits(world(u,v),.34), 'east approach at '+v);
}
for (let u=-11;u<14.5;u+=.25) assert.ok(!coll.hits(world(u,19.7),.34), 'south sidewalk at '+u);

for (const [u,v,h] of [[-10.5,1,17.8],[-19,-2,14.32],[8,11,22.22],[1,-10,23.98]]) {
  const hit = ray(local(u,30,v),new Vector3(0,-1,0));
  const p = world(u,v);
  assert.ok(hit && Math.abs(hit.point.y-h)<.03);
  assert.ok(Math.abs(coll.roofAt(p.x,p.z,Infinity)-y-h)<.03, 'landable roof at '+[u,v]);
}
console.log('Myeongdong Theater', { tris:stats.tris, draws:stats.drawCalls, bytes:stats.bytes, roadMargin:clearance.toFixed(2) });
