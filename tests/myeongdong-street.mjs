// Check the real street, including the unpaved work side of each counter.
// This loads the authored site and actual chunk colliders, not a row of mock shops.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Scene, Vector3 } from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { decodeChunk, decodeTerrainOverview } from '../src/chunk-format.js';
import { ChunkCollider } from '../src/streamer.js';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { landmarkMeshes, localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import { WORKER_TABLES } from '../src/worker-tables.js';
import '../scripts/lib/world-static.mjs';

const read = p => readFileSync(new URL('../public/'+p,import.meta.url));
const json = p => JSON.parse(read('data/'+p+'.json'));
const bin = s => Uint8Array.from(read('chunks/'+s+'.bin')).buffer;
const plan = JSON.parse(readFileSync(new URL('../scripts/blender/myeongdong-layout.json',import.meta.url)));
const id = 'myeongdong-street';
const sites = json('landmarks-meta').meta.filter(m => m.id===id || m.glb==='models/heroes/'+id+'.glb');
assert.equal(sites.length,1);
const [meta] = sites;
assert.equal(plan.stalls.length,96);
assert.equal(plan.signs.length,7);
assert.equal(meta.coll.length,plan.stalls.length+plan.signs.length);
assert.equal(meta.ry,0);
assert.equal(meta.treePts.length,plan.trees.length);
assert.deepEqual(json('seoul-markets').find(a => a.id==='myeongdong-central').v,
  plan.openCounters.map(i => plan.stalls[i]));
assert.equal(new Set(plan.openCounters).size,19);
// lights out after trading hours (street realism round 23): every cart is listed for the runtime mask, and only cart vertices are switched
assert.deepEqual(json('seoul-markets').find(a => a.id==='myeongdong-central').all,plan.stalls);
{
  const src = String(read('app-ext/rooftops.js'));
  assert.ok(src.includes("totalEmissiveRadiance *= vStallOn;") && src.includes('stallHours(592, 421)'),'cart lamps follow streetStallHours');
  const lit = new Function('Mmin','return '+src.match(/const stallLit = ([^\n]+);/)[1])(Math.min);
  assert.equal(lit(3,[15,22]),0); assert.equal(lit(22,[15,22]),0); assert.equal(lit(20,[15,22]),1); assert.equal(lit(12,null),0);
  assert.ok(lit(21.7,[15,22]) > .3 && lit(21.7,[15,22]) < .6);
}
const stats = inspectGlb(read(meta.glb));
assert.deepEqual(stats.textures.map(t => [t.w,t.h]),[[1024,1024]]);
assert.ok(stats.bytes<790*1024 && stats.tris<35100);
assert.equal(stats.drawCalls,2);
const meshes = await landmarkMeshes(meta);
assert.equal(meshes.length,2);
assert.equal(meshes.filter(m => m.material.transparent).length,1);
for (const { material } of meshes) {
  assert.ok(material.map && material.emissiveMap);
  assert.equal(material.map.source,material.emissiveMap.source);
  assert.notEqual(material.map.channel,material.emissiveMap.channel);
}
const restore = localLandmarkFiles();
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const coll = new ChunkCollider();
const lm = createLandmarkManager({scene:new Scene(), coll});
restore();
const { x:x0,y:y0,z:z0,footprints } = lm.get(id);
assert.equal(footprints.length,meta.coll.length);
assert.ok(Math.abs(heightAt(x0,z0)-y0)<.002);

const overview = decodeTerrainOverview(bin('terrain_overview'));
// The road-only fixture cache keeps centre lines, omitting triangle indices.
const workerUrl = new URL('../src/chunk-worker.js',import.meta.url);
let result;
globalThis.self = { postMessage:m=>{result=m;},location:{ href:workerUrl.href } };
await import(workerUrl.href);
const send = data => {
  self.onmessage({data});
  assert.notEqual(result.type,'error',result.message);
  return result;
};
send({type:'init',overview,tables:WORKER_TABLES,grid:JSON.parse(read('chunks/manifest.json')).grid});
const axis = [];
for (const [z,ids] of [[0,[38,40,22,51,53]], [1,[46,35]]]) {
  const {roads} = decodeChunk(bin('c_1_'+z));
  const tile = send({type:'build',lod:'near',buffer:bin('c_1_'+z),demBuf:bin('height_0_0'),extraDemBufs:['height_1_0'].map(bin)});
  coll.setChunk('1,'+z,tile.coll);
  coll.setRoad('1,'+z,tile.road,tile.roadSegs);
  for (const index of ids) {
    const {c,pts} = roads[index];
    assert.equal(c,6);
    if (axis.length) assert.ok(Math.hypot(axis.at(-1)[0]-pts[0],axis.at(-1)[1]-pts[1])<.002);
    for (let i=axis.length?2:0;i<pts.length;i+=2) axis.push([pts[i],pts[i+1]]);
  }
}
delete globalThis.self;
// Use actual generated obstacles and road triangles at the chunk seam,
// the southern entrance, the old wall contacts and both crossing arms.
const furniture = [...plan.lights,...plan.trees,...plan.signs];
let samples = 0, paved = 0;
for (let j=1;j<axis.length;j++) {
  const [x,z] = axis[j-1], dx = axis[j][0]-x, dz = axis[j][1]-z;
  const len = Math.hypot(dx,dz);
  for (let i=0;i<=Math.ceil(len/.4);i++) {
    const t = i/Math.ceil(len/.4);
    // 3.8 m free. Its middle lies .4 m off the axis: the east row of carts leaves the yellow guide strip free
    for (const u of [-1.9,-.4,1.1]) {
      const a = x+dx*t+u*dz/len, b = z+dz*t-u*dx/len;
      if (b<279 || b>628) continue;
      assert.ok(!coll.push({x:a,z:b},.4),'blocked walkway at '+[a,b]);
      assert.ok(furniture.every(([c,d]) => Math.hypot(a-c,b-d)>.7));
      samples++;
      if (Number.isFinite(coll.sidewalkAt(a,b))) paved++;
    }
  }
}
assert.ok(samples>2500 && paved/samples>.992,[samples,paved]);
const world = new Vector3(x0,y0,z0), down = new Vector3(0,-1,0);
const ray = (p,d,n) => new Raycaster(p.clone().sub(world),d,0,n).intersectObjects(meshes)[0];
for (const [i,[x,z,yaw]] of plan.stalls.entries()) {
  const c = Math.cos(yaw), s = Math.sin(yaw), y = heightAt(x,z);
  const point = (u,v) => new Vector3(x+c*u+s*v,y,z+c*v-s*u);
  const away = new Vector3(s,0,c), fp = footprints[i];
  assert.ok(Math.hypot((fp.x0+fp.x1)/2-x,(fp.z0+fp.z1)/2-z)<.003);
  assert.ok(Math.abs(fp.top-y-2.3)<.01);
  // Confirm the physical counter and navigation polygon coincide. The
  // canopy overhang and the side returns must never act as solid walls.
  const p = point(0,1.3);
  p.y = y+.89;
  const d = ray(p,away.clone().negate(),1.4)?.distance;
  assert.ok(Math.abs(d-.72)<.012,'counter alignment at '+[i,x,z,d]);
  assert.ok(coll.push(point(0,.38),.28),'missing counter collision '+i);
  // The body reaches down to a hand's breadth over the paving (.104 m over the terrain) at every corner, on slopes too, and the
  // wheels stand on the paving: a cart must not hover (scripts/patches/myeongdong-carts.mjs).
  // One cart on a slope is sunk to its cabinet at the high corner (.76). At the back only the skirt is asked, clear of the gas cylinder.
  for (const [u,v] of [[-.86,1],[.86,1],[-.45,-1],[.45,-1]]) {
    const foot = point(u,.51*v), low = h => {
      const q = point(u,1.3*v);
      q.y = heightAt(foot.x,foot.z)+.104+h;
      return ray(q,away.clone().multiplyScalar(-v),1)?.distance;
    };
    assert.ok(low(.09)>.74 && low(.09)<.81,'open below the body '+[i,u,v,low(.09)]);
    if (v>0) assert.ok(low(.03)>.74 && low(.03)<.89,'wheel off the paving '+[i,u,low(.03)]);
  }
  if (!plan.openCounters.includes(i)) continue;
  for (const [u,v] of [[0,-1.12],[0,1.35],[.78,1.28],[-.78,1.28]]) {
    const q = point(u,v);
    assert.ok(!coll.push(q.clone(),.45),'blocked order point '+[i,u,v]);
    if (v>0) {
      assert.ok(Number.isFinite(coll.sidewalkAt(q.x,q.z)),'guest off sidewalk '+i);
    } else {
      assert.notEqual(coll.kindAt(q.x,q.z),1);
      q.y = heightAt(q.x,q.z)+1.96;
      const roof = ray(q,down.clone().negate(),1)?.distance;
      assert.ok(roof>.12 && roof<.86,'work side missing shelter '+[i,roof]);
      // A concrete apron must also extend under this off-ribbon anchor.
      const floor = ray(q,down,2)?.distance;
      assert.ok(floor>1.74 && floor<1.99,'work side missing apron '+[i,floor]);
    }
  }
}
for (const [x,z,a] of plan.signs) {
  const y = heightAt(x,z);
  assert.ok(coll.push({x,z},.3),'unprotected column');
  for (const sign of [-1,1]) {
    // Walk past the shaft, immediately below each side of the display.
    const q = {x:x+Math.cos(a)*.92*sign,z:z-Math.sin(a)*.92*sign};
    assert.ok(!coll.push({...q},.4),'overhead display blocks pavement');
    const n = new Vector3(Math.sin(a)*sign,0,Math.cos(a)*sign);
    const front = new Vector3(x,y+5,z).addScaledVector(n,1);
    const screen = ray(front,n.negate(),1);
    assert.ok(Math.abs(screen?.distance-.769)<.01);
  }
}
console.log('Myeongdong walk',paved,'/',samples,'paved,',plan.stalls.length,'counters,',
  plan.openCounters.length,'sheltered vendor sites,',stats.tris,'triangles');
