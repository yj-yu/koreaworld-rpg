// Compare the reversible GBC yard patch against real worker output, the
// walking controller's collision set, and the decoded production mesh.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { Raycaster, Scene } from 'three';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { decodeChunk, decodeHLOD, decodeTerrainTile, encodeTerrainTile, ROOF_PALETTE } from '../src/chunk-format.js';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { survey, yardChunk, yardTile, X, Z, local, floorY } from '../scripts/fit-gbc-yard.mjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';

const read = name => readFileSync(new URL('../public/'+name,import.meta.url));
const json = name => JSON.parse(read(name+'.json'));
const chunk = name => read('chunks/'+name+'.bin');
const manifest = json('chunks/manifest');
const archMap = json('data/arch-map/index').chunks;
const doc = json('data/landmarks-meta');
const site = doc.meta.find(m=>m.id==='samseong-gbc');
assert.equal(site.inline,true);
assert.equal(site.far,false);
assert.equal(WORLD_STATIC.landmarkDemY[site.id],floorY);
const c=Math.cos(site.ry), s=Math.sin(site.ry);
const point = (u,v) => ({x:X+c*u+s*v,z:Z+c*v-s*u});
const inside = (x,z) => {
  const [u,v]=local(x,z);
  return Math.abs(u)<124 && Math.abs(v)<141;
};
const tiles = [5,6].map(n=>{
  const input = chunk('height_7_'+n);
  const t = yardTile(input);
  assert.ok(input.equals(t.after) && !input.equals(t.before));
  assert.ok(yardTile(t.before).after.equals(input));
  // Both copies of this seam row cross from the protected footprint to soil.
  const tile = decodeTerrainTile(Buffer.from(t.after));
  const at = (x,z) => ((z-tile.z0)*tile.n + x-tile.x0)/tile.cell;
  const edge = at(7440,5990);
  assert.deepEqual(Array.from(tile.cover.slice(edge,edge+2)),[0,12]);
  assert.equal(decodeTerrainTile(t.before).cover[at(7480,5990)],2);
  const mixed = () => yardTile(Buffer.from(encodeTerrainTile(tile)));
  tile.cover[edge] = 12;
  assert.throws(mixed,/mixed terrain/);
  tile.cover[edge] = 0;
  tile.cover[edge+1] = 0;
  assert.throws(mixed,/mixed terrain/);
  tile.cover[edge+1] = 12;
  tile.heights[edge] += 1;
  assert.throws(mixed,/mixed terrain/);
  return t;
});
function sampler(key) {
  const parts=tiles.map(t=>decodeTerrainTile(t[key]));
  return (x,z)=>{
    const {heights,n,x0,z0,cell,cover}=parts[+(z>=6000)];
    return sampleTri(heights,n,n,x0,z0,cell,x,z,cover);
  };
}
const ground=sampler('after'), old=sampler('before');
const seam = tiles.map(t=>decodeTerrainTile(t.after));
for (const k of ['heights','cover']) assert.deepEqual(seam[0][k].slice(-105*5),seam[1][k].slice(0,105*5));
for (const tz of [5,6]) for (const [,x,,z] of json('chunks/bake_7_'+tz)) {
  assert.equal(ground(x,z),old(x,z));
  assert.ok(!inside(x,z),'Prop inside excavation');
}
const far=read(manifest.hlod.file);
assert.equal(far.length,manifest.hlod.bytes);
assert.equal(far.length,manifest.stats.hlodBytes);
const sky=decodeHLOD(Uint8Array.from(far).buffer);
assert.equal(sky.length,manifest.stats.hlodBlocks);
assert.equal(sky.length,manifest.hlod.blocks);
assert.ok(!sky.some(b=>inside(b.cx,b.cz)),'Stale skyline');
let result;
globalThis.self={postMessage(d){result=d;}};
await import('../src/chunk-worker.js');
self.onmessage({data:{type:'init',grid:manifest.grid,tables:WORKER_TABLES,roofPalette:ROOF_PALETTE}});
const adjacent=['height_6_5','height_6_6'].map(chunk);
const coll = new ChunkCollider();
let roads=0, removed=0;
for (const [key,rows] of Object.entries(survey.rings)) {
  const name='c_'+key;
  const raw=chunk(name);
  const t=yardChunk(raw);
  assert.ok(raw.equals(t.after) && yardChunk(t.before).after.equals(raw));
  const pre=decodeChunk(t.before), post=decodeChunk(raw);
  assert.equal(pre.buildings.length,post.buildings.length);
  assert.deepEqual(pre.roads,post.roads);
  const arch=read('data/arch-inst/'+key+'.bin');
  const sha = createHash('sha256').update(raw).digest('hex');
  assert.equal(archMap[name+'.bin'].chunkSha256,sha);
  assert.equal(arch.toString('hex',16,48),sha);
  const indices = new Set();
  for (let n=48;n<arch.length;n+=28) indices.add(arch.readUInt16LE(n+26));
  assert.equal(indices.size,arch.readUInt16LE(12));
  const changed=new Set(rows.map(([i])=>i));
  for (const [i,b] of post.buildings.entries()) {
    if (!changed.has(i)) assert.deepEqual(b,pre.buildings[i],'Unexpected change at '+key+'/'+i);
  }
  for (const [i] of rows) {
    const {pts}=post.buildings[i];
    assert.ok(!indices.has(i) && inside(pts[0],pts[1]));
    assert.ok(pts.every((v,j)=>v===pts[j%2]));
  }
  for (const [x,z] of json('chunks/s_'+key)) assert.ok(!inside(x,z),'Sign in construction area');
  for (const lod of ['near','mid']) {
    function bake(state) {
      self.onmessage({data:{type:'build',lod,buffer:t[state],demBuf:tiles[0][state],
        extraDemBufs:[tiles[1][state],...adjacent]}});
      assert.equal(result.type,'built',result.message);
      return result;
    }
    const a=bake('before'), b=bake('after');
    for (const prop of ['road','roadSegs']) assert.ok(isDeepStrictEqual(a[prop],b[prop]),prop+' changed at '+key);
    for (const mats of [b.trees0Mats,b.trees1Mats]) {
      for (let i=0;i<mats?.length;i+=16) assert.ok(!inside(mats[i+12],mats[i+14]),'Tree inside excavation');
    }
    if (lod==='near') {
      const outside=fp=>!inside((fp.x0+fp.x1)/2,(fp.z0+fp.z1)/2);
      assert.ok(isDeepStrictEqual(a.coll.filter(outside),b.coll),'Check surviving buildings at '+key);
      const id=key.replace('_',',');
      coll.setChunk(id,b.coll);
      coll.setRoad(id,b.road,b.roadSegs);
      removed+=a.coll.length-b.coll.length;
      roads+=b.roadSegs.length;
    }
  }
}
delete globalThis.self;
assert.ok(removed>=16 && roads>80);

// The enclosure has to stop a walker before the mesh arrives. The same
// footprint must leave the paved path open after an eviction.
const restore=localLandmarkFiles();
const load=globalThis.fetch;
globalThis.fetch=async input=>(input.url??input)==='data/landmarks-meta.json'
  ? Response.json({...doc,meta:[site]}) : load(input);
const {createLandmarkManager}=await import('../src/landmarks/index.js');
const lm=createLandmarkManager({scene:new Scene(),coll,heightAt:ground,nearScale:()=>.6});
const e=lm.get(site.id);
assert.ok(e && !e.nearLoaded && e.footprints.length===1);
assert.ok(Math.hypot(e.x-X,e.z-Z)<.001 && e.y===floorY);
assert.equal(coll.roofAt(X,Z,Infinity),-Infinity);
assert.ok(coll.hits(point(0,0),.35));
const fence=[];
let paths=0;
for (const [du,dv] of [[-1,0],[0,1],[1,0],[0,-1]]) {
  const size=du?141:124;
  for (let i=1;i<2*size;i++) {
    const u=du*124+dv*(i-size), v=dv*141-du*(i-size);
    const a=point(u+du,v+dv);
    const h=ground(a.x,a.z);
    assert.equal(h,old(a.x,a.z));
    assert.ok(!coll.push(a,.35,h+.5),'Pedestrian path blocked '+[u,v]);
    const b=point(u-du*.1,v-dv*.1);
    assert.ok(coll.push(b,.35,h+.5) && !inside(b.x,b.z),'Fence open '+[u,v]);
    paths++;
    if (i%8===3) fence.push([a,h,point(u,v)]);
  }
}
await lm.ensureNear(point(-273,144));
lm.update(point(-273,144));
restore();
assert.ok(e.nearGroup.visible && e.nearLoaded && e.y===ground(X,Z));
assert.equal(e.nearGroup.children.length,1);
const mesh=e.nearGroup.children[0];
for (const attr of Object.values(mesh.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite));
assert.ok(mesh.receiveShadow && mesh.castShadow && mesh.material.vertexColors);
assert.ok(mesh.material.map && mesh.material.emissiveMap?.channel===1);
assert.equal(mesh.material.emissiveIntensity,0);
lm.setTod({id:'night'});
assert.ok(mesh.material.emissiveIntensity>1);
const stats=inspectGlb(read(site.glb));
assert.equal(stats.drawCalls,1);
assert.ok(stats.tris<20000 && stats.bytes<512*1024);
assert.deepEqual(stats.textures.map(t=>[t.w,t.h,t.fmt]),[[1024,1024,'webp']]);
e.nearGroup.updateMatrixWorld(true);
const ray=new Raycaster();
for (const [a,h,b] of fence) {
  ray.ray.origin.set(a.x,h+1.61,a.z);
  ray.ray.direction.set(b.x-a.x,0,b.z-a.z).normalize();
  const hit=ray.intersectObject(mesh)[0];
  assert.ok(hit && hit.distance>.65 && hit.distance<1.03,'Hoarding '+local(a.x,a.z));
}
ray.ray.direction.set(0,-1,0);
function top(u,v) {
  const {x,z}=point(u,v);
  ray.ray.origin.set(x,55,z);
  const y=ray.intersectObject(mesh)[0]?.point.y;
  assert.ok(Number.isFinite(y) && y>ground(x,z)+.01,'Ground protrudes '+[u,v,y,ground(x,z)]);
  return y-floorY;
}
for (const [u,v] of [[2,6],[14,82],[83,11],[-37,-36]]) {
  assert.ok(Math.abs(top(u,v)-.08)<.015);
}
let last=20;
for (const [u,v] of [[-89,-95],[-62,-83],[-38,-69],[0,-72],[32,-69],[41,-56],[41,-38],[39,-16],[37,2]]) {
  const h=top(u,v);
  assert.ok(h<last,'Reversed haul ramp');
  last=h;
}
assert.ok(last<.25 && top(86,65)>14 && top(72,103)>13);
assert.ok(top(-35.84,-18)>1.5 && top(-17,55.16)>1.5);
// The northeast lamp rises from the upper service deck, clear of the cut.
const deck=top(100.5,-106.92), light=top(99.36,-106.92);
assert.ok(deck>19 && light-deck>3 && light-deck<5);
for (const [u,v] of [[96.7,18],[96.7,22],[96.7,43],[94,-130],[25,-130],[-117,-126],[-118,117]]) top(u,v);
lm.update(point(-1800,0));
assert.ok(!e.nearLoaded && coll.hits(point(-123,0),.35));
lm.dispose();
console.log('Samseong GBC',{roads,removed,paths,panels:fence.length,tris:stats.tris,bytes:stats.bytes});
