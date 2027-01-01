// Hoehyeon Underground Shopping Center. Exercise both the real worker and
// the production mesh loader, including collision before and after streaming.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { Raycaster, Scene } from 'three';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { decodeChunk, decodeTerrainTile, ROOF_PALETTE } from '../src/chunk-format.js';
import { ChunkCollider, pointInPoly, sampleTri } from '../src/streamer.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { placeBoulevardTrees } from '../src/props/sidewalk-props-placement.js';
import { placeStreetlights } from '../src/props/streetlight-placement.js';
import { parseStreetTrees } from '../src/street-trees.js';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { entranceChunk, layout, point, underCanopy } from '../scripts/fit-hoehyeon-entrances.mjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';

const { id, entrances, origin:[X,Z,Y] }=layout;
const read=path=>readFileSync(new URL('../public/'+path,import.meta.url));
const json=path=>JSON.parse(read(path+'.json'));
const chunk=name=>read('chunks/'+name+'.bin');
const manifest=json('chunks/manifest'), doc=json('data/landmarks-meta');
const { lat,lon,kx,kz }=manifest.origin;
const sites=doc.meta.filter(m=>m.id===id);
assert.equal(sites.length,1);
const site=sites[0];
assert.ok(site.inline && !site.far && site.walkableRoof);
assert.equal(WORLD_STATIC.landmarkDemY[id],Y);
const raw=chunk('c_0_1'), {before,after}=entranceChunk(raw);
assert.ok(raw.equals(after) && entranceChunk(before).after.equals(raw));
const pre=decodeChunk(before), post=decodeChunk(raw);
assert.equal(pre.buildings.length,post.buildings.length);
assert.deepEqual(pre.roads,post.roads);
assert.deepEqual(post.buildings.flatMap((b,i)=>isDeepStrictEqual(pre.buildings[i],b)?[]:[i]),[372,373]);
for (const {index} of entrances) {
  const p=post.buildings[index].pts;
  assert.ok(p.every((v,j)=>v===p[j%2]) && underCanopy(p[0],p[1]));
}
const sha=createHash('sha256').update(raw).digest('hex');
const arch=read('data/arch-inst/0_1.bin');
assert.equal(arch.toString('hex',16,48),sha);
assert.equal(json('data/arch-map/index').chunks['c_0_1.bin'].chunkSha256,sha);
for (let i=48;i<arch.length;i+=28) assert.ok(!entrances.some(e=>e.index===arch.readUInt16LE(i+26)));
for (const [,x,,z] of json('chunks/bake_0_0')) assert.ok(!underCanopy(x,z,.15),'Prop inside glass');

let result;
globalThis.self={postMessage:m=>{result=m;}};
await import('../src/chunk-worker.js');
// The road structures bring the rooftop water tanks along, as in the game.
await self.onmessage({data:{type:'init',grid:manifest.grid,tables:WORKER_TABLES,roofPalette:ROOF_PALETTE,
  structs:new Uint8Array(readFileSync(new URL('../public/data/road-structures.bin',import.meta.url))).buffer, sm:new URL('../public/structs/road-structs.js',import.meta.url).href}});
const demBuf=chunk('height_0_0');
const extraDemBufs=['1_0','0_1','1_1','-1_0','0_-1'].map(k=>chunk('height_'+k));
function build(buffer,lod) {
  self.onmessage({data:{type:'build',lod,buffer,demBuf,extraDemBufs}});
  assert.equal(result.type,'built',result.message);
  return result;
}
const tiles=[build(chunk('c_0_0'),'near')], coll=new ChunkCollider();
for (const lod of ['near','mid']) {
  const a=build(before,lod), b=build(after,lod);
  for (const prop of ['road','roadSegs']) assert.ok(isDeepStrictEqual(a[prop],b[prop]),'Changed '+prop);
  if (lod==='near') {
    // One of the stock buildings carried an extra rooftop water tank.
    const inside=m=>underCanopy((m.x0+m.x1)/2,(m.z0+m.z1)/2);
    const old=a.coll.filter(inside);
    assert.equal(old.filter(m=>m.k===2 && m.pts.h===7).length,2);
    assert.equal(old.filter(m=>m.tank===1).length,1);
    assert.equal(old.length,3);
    assert.ok(isDeepStrictEqual(a.coll.filter(m=>!inside(m)),b.coll));
    tiles.push(b);
  }
}
delete globalThis.self;
for (const [i,t] of tiles.entries()) {
  coll.setRoad('0,'+i,t.road,t.roadSegs);
  coll.setChunk('0,'+i,t.coll);
  for (const m of [t.trees0Mats,t.trees1Mats])
    for (let j=0;j<m?.length;j+=16) assert.ok(!underCanopy(m[j+12],m[j+14],.5));
}
const {heights,n,x0,z0,cell,cover}=decodeTerrainTile(demBuf);
const heightAt=(x,z)=>sampleTri(heights,n,n,x0,z0,cell,x,z,cover);
const coverAt=(x,z)=>cover[Math.round((z-z0)/cell)*n+Math.round((x-x0)/cell)];
const realTrees=parseStreetTrees(Uint8Array.from(read('data/seoul-street-trees.bin')).buffer);
const treeClear=json('data/landmark-tree-clear').circles.map(([a,b,r])=>[(b-lon)*kx,(lat-a)*kz,r]);
const props={roads:tiles.flatMap(t=>t.roadSegs),blds:tiles.flatMap(t=>t.coll),cx:X,cz:Z,R:65,heightAt,coverAt};
const trees=placeBoulevardTrees({...props,pointInPoly,realTrees,treeClear});
const lamps=placeStreetlights({...props,isBlocked:()=>false,requireSidewalk:true,maxCount:100});
for (const t of [...trees,...lamps]) assert.ok(!underCanopy(t.x,t.z,.5),'Lamp or tree inside glass');

const restore=localLandmarkFiles();
const load=globalThis.fetch;
globalThis.fetch=async input=>(input.url??input)==='data/landmarks-meta.json'
  ? Response.json({...doc,meta:doc.meta.filter(m=>m.id===id || m.id==='seoul-post-tower')}) : load(input);
const {createLandmarkManager}=await import('../src/landmarks/index.js');
const lm=createLandmarkManager({scene:new Scene(),coll,heightAt,nearScale:()=>.6});
const entry=lm.get(id);
assert.ok(!entry.nearLoaded && entry.footprints.length===2);
assert.ok(Math.hypot(entry.x-X,entry.z-Z)<.001 && entry.y===Y);
const pos=(e,u,d)=>{
  const [x,z]=point(e,u,d);
  return {x,z};
};
let paths=0;
for (const e of entrances) {
  const clear=(u,d)=>{
    const p=pos(e,u,d);
    assert.ok(!coll.push(p,.35,heightAt(p.x,p.z)+.5),'Blocked walking path at '+[e.exit,u,d]);
    paths++;
  };
  assert.ok(coll.hits(pos(e,0,2.1),.35));
  assert.ok(Math.abs(coll.roofAt(...e.center,Infinity)-e.height-e.landing)<.002);
  for (let d=-1.5;d<1.4;d+=.25) clear(0,d);
  for (const s of [-1,1]) {
    assert.ok(coll.hits(pos(e,s*(e.width/2-e.overhang-e.post/2),1.16),.35));
    for (let d=0;d<=e.length;d+=.5) {
      clear(s*(e.width/2+.42),d);
      assert.equal(coll.roadAt(...point(e,s*(e.width/2-.2),d)),-Infinity);
    }
  }
}
const close={x:X,z:Z-34};
await lm.ensureNear(close);
lm.update(close);
restore();
assert.ok(entry.nearLoaded && entry.nearGroup.visible);
const meshes=entry.nearGroup.children;
assert.equal(meshes.length,2);
for (const mesh of meshes)
  for (const attr of Object.values(mesh.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite));
const solid=meshes.find(m=>!m.material.transparent), glass=meshes.find(m=>m.material.transparent);
assert.ok(solid.castShadow && solid.receiveShadow && solid.material.emissiveMap?.channel===1);
assert.ok(glass.material.opacity>.1 && glass.material.opacity<.35);
assert.equal(solid.material.emissiveIntensity,0);
lm.setTod({id:'night'});
assert.ok(solid.material.emissiveIntensity>1);
const stats=inspectGlb(read(site.glb));
assert.ok(stats.ext.includes('EXT_meshopt_compression'));
assert.equal(stats.drawCalls,2);
assert.ok(stats.tris<4000 && stats.bytes<150*1024);
assert.deepEqual(stats.textures.map(t=>[t.w,t.h,t.fmt]),[[512,512,'webp']]);

entry.nearGroup.updateMatrixWorld(true);
const ray=new Raycaster();
for (const e of entrances) {
  function above(u,d,eye=1.55) {
    const {x,z}=pos(e,u,d);
    ray.ray.origin.set(x,e.landing+eye,z);
    ray.ray.direction.set(0,-1,0);
    const y=ray.intersectObject(solid)[0]?.point.y;
    assert.ok(y>heightAt(x,z)+.004,'Terrain in entrance '+[e.exit,u,d,y]);
    return y-e.landing;
  }
  assert.ok(Math.abs(above(.31,e.length*.57,6)-e.height)<.005);
  assert.ok(Math.abs(above(.23,.57))<.005);
  if (e.exit===1) {
    for (const d of [2.9,3.88,4.83,5.17]) above(0,d);
  }
  const first=e.exit===1?2.69:2.11;
  let last=1;
  for (const d of [first,first+.35,first+.62,first+.91,4.77]) {
    const h=above(.745,d);
    assert.ok(h<last && h>-.15,'Check descent '+[e.exit,d,h,last]);
    last=h;
  }
  for (const s of [-1,1]) {
    const p=pos(e,0,6.83), q=pos(e,s,6.83);
    ray.ray.origin.set(p.x,e.landing+1.44,p.z);
    ray.ray.direction.set(q.x-p.x,0,q.z-p.z).normalize();
    const hit=ray.intersectObject(glass)[0];
    assert.ok(hit && Math.abs(hit.distance-(e.width/2-e.overhang-.134))<.01);
  }
}
lm.update({x:X-1540,z:Z});
assert.ok(!entry.nearLoaded && entrances.every(e=>coll.hits(pos(e,0,2),.35)));
lm.dispose();
console.log('Hoehyeon entrances',{paths,trees:trees.length,lamps:lamps.length,tris:stats.tris,bytes:stats.bytes});
