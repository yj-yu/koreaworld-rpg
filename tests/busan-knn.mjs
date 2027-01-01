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
const id='busan-knn',heroes=world.heroLandmarks.filter(h=>h.id===id);
assert.equal(heroes.length,1);
const [hero]=heroes,meta=catalog.meta.find(m=>m.id===id);
assert.equal(read('i18n/en')[hero.name],'Busan KNN Tower');
assert.equal(world.landmarkDemY[id],27.4);
assert.equal(hero.h,141);
assert.ok(meta.far&&meta.approxDims&&meta.approxFacade);
assert.deepEqual(meta.coll.map(c=>[c.pts.length,c.h]),[[8,25],[4,124]]);
const {origin}=read('chunks/manifest');
const X=lon=>(lon-origin.lon)*origin.kx,Z=lat=>(origin.lat-lat)*origin.kz;
const x=X(hero.lon),z=Z(hero.lat);
assert.ok(Math.hypot(x-189742,z-265661)<.01);
const exclusion=heroLandmarkExclusion(hero,X,Z);
assert.ok(inHeroLandmarkExclusion(exclusion,x,z));
assert.equal(hero.exclusionPoly.length,8);
for(const [i,[lat,lon]] of hero.exclusionPoly.entries()){
  const [u,v]=meta.coll[0].pts[i];
  assert.ok(Math.hypot(X(lon)-x-u,Z(lat)-z-v)<.02);
}
for(const [u,v] of meta.coll[1].pts)assert.ok(inHeroLandmarkExclusion(exclusion,x+u,z+v));
for(const [a,c] of [[189827,265645],[189646,265778],[189801,265713]]){
  assert.ok(!inHeroLandmarkExclusion(exclusion,a,c),'Keep neighbouring buildings');
}
assert.deepEqual(catalog.skyline.walls[id],[2,10,10]);
const [shaft,screen,mast]=catalog.farShapes[id];
assert.equal(shaft[2]+shaft[5],screen[2]);
assert.equal(screen[2]+screen[5],124);
assert.equal(mast[2]+mast[5],141);
const file=readFileSync('public/'+meta.glb),stats=inspectGlb(file);
assert.ok(stats.tris<5600&&stats.drawCalls===3&&file.length<480000);
assert.ok(Math.abs(stats.max[1]-141)<.05&&stats.min[1]<-6);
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
assert.deepEqual([...rgb(384,41)],[240,183,105]);
const lit=r=>Array.from({length:90},(_,k)=>rgb(k*4+2,501-r*12)[2]).filter(v=>v>75).length;
assert.ok(lit(21)>45&&lit(3)<45);
const restore=localLandmarkFiles(),local=globalThis.fetch;
globalThis.fetch=async f=>(f.url??f)==='data/landmarks-meta.json'
  ? Response.json({...catalog,meta:[meta]}) : local(f);
let manager;
try{
  const {createLandmarkManager}=await import('../src/landmarks/index.js');
  const coll=new ChunkCollider(),ground=world.landmarkDemY[id];
  manager=createLandmarkManager({scene:new Scene(),coll,origin,heightAt:()=>ground,hasTerrainAt:()=>true});
  const [building]=manager.entries;
  const check=()=>{
    // The south canopy is raised. Its approach stays clear despite the slope.
    for(let i=-7;i<=7;i++){
      const a=x+31.2+.832*i,c=z+45.2-.552*i;
      assert.ok(!coll.push({x:a+1.1,z:c+1.66},.35,ground-3));
      assert.ok(coll.push({x:a-1.1,z:c-1.66},.35,ground-3));
    }
    assert.ok(!coll.push({x:x+32,z:z+30},.35,ground+28));
    assert.ok(coll.push({x,z},.35,ground+110));
    assert.ok(!coll.push({x,z},.35,ground+125));
  };
  check();
  await manager.ensureNear(building);
  manager.update(building);
  building.nearGroup.updateMatrixWorld(true);
  const ray=new Raycaster(new Vector3(x+mast[1],ground+150,z+mast[3]),new Vector3(0,-1,0));
  const [tip]=ray.intersectObject(building.nearGroup,true);
  assert.ok(tip&&Math.abs(tip.point.y-ground-141)<.02);
  check();
}finally{
  manager?.dispose();
  restore();
}
console.log('[PASS] Busan KNN Tower, entrance, antenna and lights');
