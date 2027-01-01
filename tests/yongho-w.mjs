import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NodeIO} from '@gltf-transform/core';
import {Raycaster,Scene,Vector3} from 'three';
import {ChunkCollider} from '../src/streamer.js';
import {localLandmarkFiles} from './helpers/landmark-meshes.mjs';
import {validateBytes} from 'gltf-validator';
import {PNG} from 'pngjs';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';
import '../scripts/lib/world-static.mjs';
import {heroLandmarkExclusion,inHeroLandmarkExclusion} from '../src/districts.js';

const read=k=>JSON.parse(readFileSync('public/'+k+'.json'));
const world=read('data/world-static'),catalog=read('data/landmarks-meta');
const {origin}=read('chunks/manifest');
const X=lon=>(lon-origin.lon)*origin.kx,Z=lat=>(origin.lat-lat)*origin.kz;
const id='yongho-w',x=188350,z=269928;
const hero=world.heroLandmarks.filter(h=>h.id===id);
assert.equal(hero.length,1);
const [h]=hero;
assert.ok(Math.hypot(X(h.lon)-x,Z(h.lat)-z)<.01);
assert.equal(h.h,246.8);
assert.equal(world.landmarkDemY[id],2.44);
assert.ok(read('i18n/en')[h.name]);
const exclusion=heroLandmarkExclusion(h,X,Z);
// Existing proxies on both sides of the 539/540 tile seam.
for(const [u,v] of [[188226,269869],[188309,269870],[188443,269966],[188415,270039]])
  assert.ok(inHeroLandmarkExclusion(exclusion,u,v));
for(const [u,v] of [[188236,269973],[188308,270025],[188383,270068]])
  assert.ok(!inHeroLandmarkExclusion(exclusion,u,v));
const meta=catalog.meta.filter(m=>m.id===id);
assert.equal(meta.length,1);
const [m]=meta;
assert.deepEqual(m.coll.map(c=>c.pts.length),[21,21,4,20,4,20,4,20,4]);
assert.deepEqual(catalog.skyline.walls[id],[2,10,2,10,2,10,2,10]);
const file=readFileSync('public/'+m.glb),stats=inspectGlb(file);
assert.ok(stats.drawCalls===2&&stats.tris<15000&&file.length<1200000);
assert.ok(Math.abs(stats.max[1]-h.h)<.01&&stats.min[1]<=-7);
const {issues}=await validateBytes(file);
assert.equal(issues.numErrors+issues.numWarnings,0);
const root=(await new NodeIO().readBinary(file)).getRoot();
const glass=root.listMaterials().find(m=>m.getBaseColorTexture());
const {data,width}=PNG.sync.read(Buffer.from(glass.getEmissiveTexture().getImage()));
assert.equal(width,256);
const pixel=(u,v)=>[...data.slice((v*width+u)*4,(v*width+u)*4+3)];
assert.deepEqual(pixel(32,25),[255,243,202]);
assert.deepEqual(pixel(96,25),[245,185,213]);
let lit=0;
for(let j=0;j<66;j++)for(let i=0;i<64;i++)if(pixel(i*4+2,253-j*3)[0]>100)lit++;
assert.ok(lit>500&&lit<1250);
const restore=localLandmarkFiles(),local=globalThis.fetch;
globalThis.fetch=async f=>(f.url??f)==='data/landmarks-meta.json'
  ? Response.json({...catalog,meta}) : local(f);
let manager;
try{
  const {createLandmarkManager}=await import('../src/landmarks/index.js');
  const coll=new ChunkCollider();
  manager=createLandmarkManager({scene:new Scene(),coll,origin,heightAt:()=>2.6,hasTerrainAt:()=>true});
  const e=manager.get(id);
  assert.ok(e.farMesh);
  const approach=()=>{
    assert.ok(!coll.push({x:x+53,z:z-35},.35,e.y+1));
    assert.ok(coll.push({x:x+48,z:z-28},.35,e.y+1));
    assert.ok(!coll.push({x:x-9,z:z+20},.35,e.y+1));
  };
  approach();
  await manager.ensureNear(e);
  manager.update(e);
  e.nearGroup.updateMatrixWorld(true);
  assert.ok(e.nearGroup.visible&&!e.farMesh.visible);
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  for(let k=0;k<4;k++){
    const cap=m.coll[k*2+2],far=catalog.farShapes[id][k*2+1];
    assert.equal(cap.low,232.8);
    assert.equal(cap.h,h.h);
    assert.equal(far[2]+far[8],h.h);
    const [,u,,v]=far;
    ray.ray.origin.set(x+u,e.y+260,z+v);
    const [roof]=ray.intersectObject(e.nearGroup,true);
    assert.ok(roof&&Math.abs(roof.point.y-e.y-h.h)<.07);
    assert.ok(coll.push({x:x+u,z:z+v},.3,e.y+241));
  }
  approach();
}finally{
  manager?.dispose();
  restore();
}
console.log('[PASS] The W, four crowns, mall frontage, two tiles, lighting and geometry');
