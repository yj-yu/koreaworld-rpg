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
const id='bundang-doosan',heroes=world.heroLandmarks.filter(h=>h.id===id);
assert.equal(heroes.length,1);
const [hero]=heroes,meta=catalog.meta.find(m=>m.id===id);
assert.equal(read('i18n/en')[hero.name],'Bundang Doosan Tower');
assert.equal(world.landmarkDemY[id],77.31);
assert.equal(hero.h,120);
assert.ok(meta.far&&meta.approxDims&&meta.approxFacade);
assert.deepEqual(meta.coll.map(c=>[c.pts.length,c.h]),[[4,90],[4,110],[4,120],[4,120],[4,24]]);
const {origin}=read('chunks/manifest');
const X=lon=>(lon-origin.lon)*origin.kx,Z=lat=>(origin.lat-lat)*origin.kz;
const x=X(hero.lon),z=Z(hero.lat);
assert.ok(Math.hypot(x-11248,z-22447)<.01);
const exclusion=heroLandmarkExclusion(hero,X,Z);
assert.ok(inHeroLandmarkExclusion(exclusion,x,z));
assert.equal(hero.exclusionPoly.length,6);
assert.ok(!inHeroLandmarkExclusion(exclusion,11266,22409),'Keep Jeongja 1 community centre');
assert.deepEqual(catalog.skyline.walls[id],[2,2,10,10,2]);
for(const [i,[kind,cx,base,cz,w,h,d]] of catalog.farShapes[id].entries()){
  const {pts,low, h:height}=meta.coll[i];
  assert.equal(kind,'b');
  assert.equal(base,low??-8);
  assert.equal(base+h,height);
  assert.deepEqual(pts[0],[cx-w/2,cz-d/2]);
  assert.deepEqual(pts[2],[cx+w/2,cz+d/2]);
}
const file=readFileSync('public/'+meta.glb),stats=inspectGlb(file);
assert.ok(stats.tris<7200&&stats.drawCalls===3&&file.length<620000);
assert.ok(Math.abs(stats.max[1]-120)<.05&&stats.min[1]<-6);
const {issues}=await validateBytes(file);
assert.equal(issues.numErrors+issues.numWarnings,0);
const doc=await new NodeIO().readBinary(file),root=doc.getRoot();
const glass=root.listMaterials().find(m=>m.getBaseColorTexture());
assert.equal(glass.getExtras().receiveShadow,true);
const night=glass.getEmissiveTexture();
assert.equal(root.listMaterials().filter(m=>m.getEmissiveTexture()===night).length,2);
const {data,width}=PNG.sync.read(Buffer.from(night.getImage()));
const rgb=(u,v)=>data.subarray((u+v*width)*4,(u+v*width)*4+3);
assert.deepEqual([...rgb(128,41)],[255,21,8]);
assert.deepEqual([...rgb(384,41)],[249,191,126]);
for(const side of [0,1]){
  let lit=0;
  for(let j=0;j<20;j++)for(let i=0;i<56;i++)if(rgb(256*side+4*i+2,498-16*j)[2]>100)lit++;
  assert.ok(lit>80&&lit<480);
}
const restore=localLandmarkFiles(),local=globalThis.fetch;
globalThis.fetch=async f=>(f.url??f)==='data/landmarks-meta.json'
  ? Response.json({...catalog,meta:[meta]}) : local(f);
let manager;
try{
  const {createLandmarkManager}=await import('../src/landmarks/index.js');
  const coll=new ChunkCollider(),ground=world.landmarkDemY[id];
  manager=createLandmarkManager({scene:new Scene(),coll,origin,heightAt:()=>ground,hasTerrainAt:()=>true});
  const [building]=manager.entries;
  // Sweep under the bridge from west to east, then probe both offices.
  const check=()=>{
    for(let i=-36;i<=36;i+=2)for(const k of [-8,5,18]){
      assert.ok(!coll.push({x:x+i,z:z+k},.35,ground+.5));
    }
    for(const k of [-12,22])assert.ok(coll.push({x:x-15,z:z+k},.35,ground+.5));
    assert.ok(!coll.push({x:x-15,z:z+5},.35,ground+89));
    assert.ok(coll.push({x:x-15,z:z+5},.35,ground+91));
    assert.ok(!coll.push({x:x+30,z:z+29},.35,ground+1));
  };
  check();
  await manager.ensureNear(building);
  manager.update(building);
  building.nearGroup.updateMatrixWorld(true);
  const ray=new Raycaster(new Vector3(x-15,ground+1,z+5),new Vector3(0,1,0));
  const [soffit]=ray.intersectObject(building.nearGroup,true);
  assert.ok(soffit&&Math.abs(soffit.point.y-ground-90)<.3);
  check();
}finally{
  manager?.dispose();
  restore();
}
console.log('[PASS] Bundang Doosan Tower, open passage, bridge soffit and lights');
