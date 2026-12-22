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
const sites=[
  ['daegu-zenith-101',145713,189273,71.46,159,6,7,16,47],
  ['daegu-zenith-102',145738,189309,72.07,159,6,7,16,47],
  ['daegu-zenith-103',145765,189389,73.05,166,5,6,12,49],
  ['daegu-zenith-104',145719,189402,72.6,179,5,6,12,53],
  ['daegu-zenith-105',145655,189400,71.75,179,5,6,12,53],
  ['daegu-zenith-106',145627,189336,70.93,182,8,9,10,54],
  ['daegu-zenith-107',145611,189292,70.34,182,8,9,10,54],
  ['daegu-zenith-east',145674,189209,70.47,172,22,0,23,51],
  ['daegu-zenith-west',145620,189215,69.85,172,22,0,23,51],
];
const meta=[];
for(const [id,x,z,dem,h,i,j,count,floors] of sites){
  const heroes=world.heroLandmarks.filter(h=>h.id===id);
  assert.equal(heroes.length,1);
  const [hero]=heroes,m=catalog.meta.find(m=>m.id===id);
  meta.push(m);
  assert.equal(hero.h,h);
  assert.equal(world.landmarkDemY[id],dem);
  assert.ok(read('i18n/en')[hero.name]);
  assert.ok(Math.hypot(X(hero.lon)-x,Z(hero.lat)-z)<.01);
  const exclusion=heroLandmarkExclusion(hero,X,Z);
  for(const [k,a,c] of sites)assert.equal(inHeroLandmarkExclusion(exclusion,a,c),k===id);
  const [coll]=m.coll;
  assert.equal(coll.pts.length,count);
  for(const [j,[lat,lon]] of hero.exclusionPoly.entries()){
    const [a,c]=coll.pts[j];
    assert.ok(Math.hypot(X(lon)-x-a,Z(lat)-z-c)<.02);
    assert.ok(Math.hypot(a,c)<m.r);
  }
  const far=catalog.farShapes[id];
  assert.deepEqual(catalog.skyline.walls[id],[2,10,0]);
  assert.equal(far.length,3);
  assert.equal(far[0][2],-7);
  let level=-7;
  for(const part of far){
    assert.equal(part[2],level);
    level+=part[8];
  }
  assert.equal(level,h);
  assert.equal(coll.h,h-10);
  const file=readFileSync('public/'+m.glb),stats=inspectGlb(file);
  const [tris,bytes]=count===23?[6500,610000]:[4700,460000];
  assert.ok(stats.tris<tris&&stats.drawCalls===3&&file.length<bytes,id);
  assert.ok(Math.abs(stats.max[1]-h)<.01&&stats.min[1]<=-7);
  const {issues}=await validateBytes(file);
  assert.equal(issues.numErrors+issues.numWarnings,0);
  const root=(await new NodeIO().readBinary(file)).getRoot();
  const glass=root.listMaterials().find(m=>m.getBaseColorTexture());
  const lights=glass.getEmissiveTexture();
  assert.equal(root.listMaterials().filter(m=>m.getEmissiveTexture()===lights).length,2);
  const {data,width}=PNG.sync.read(Buffer.from(lights.getImage()));
  const pixel=(u,v)=>[...data.slice((v*width+u)*4,(v*width+u)*4+3)];
  assert.deepEqual(pixel(128,floors>52?48:61),[253,192,84]);
  assert.deepEqual(pixel(384,floors>52?48:61),[186,201,220]);
  let lit=0;
  for(let i=0;i<floors-3;i++)for(let k=0;k<60;k++)if(pixel(k*4+2,504-i*9)[0]>100)lit++;
  assert.ok(lit>40&&lit<380);
}

const restore=localLandmarkFiles(),local=globalThis.fetch;
globalThis.fetch=async f=>(f.url??f)==='data/landmarks-meta.json'
  ? Response.json({...catalog,meta}) : local(f);
let manager;
try{
  const {createLandmarkManager}=await import('../src/landmarks/index.js');
  const coll=new ChunkCollider();
  manager=createLandmarkManager({scene:new Scene(),coll,origin,heightAt:()=>2.6,hasTerrainAt:()=>true});
  assert.equal(manager.entries.length,sites.length);
  for(const [id,x,z,dem,h,i,j] of sites){
    const e=manager.get(id),pts=e.coll[0].pts;
    const probe=()=>{
      const [a,c]=pts[i],[u,v]=pts[j],len=Math.hypot(u-a,v-c);
      const approach=d=>({x:x+(a+u)/2+d*(v-c)/len,z:z+(c+v)/2-d*(u-a)/len});
      assert.ok(!coll.push(approach(2),.35,e.y+1),id);
      assert.ok(coll.push(approach(-1),.35,e.y+1),id);
      assert.equal(coll.roofAt(x,z,Infinity),-Infinity);
    };
    probe();
    await manager.ensureNear(e);
    manager.update(e);
    e.nearGroup.updateMatrixWorld(true);
    const ray=new Raycaster(new Vector3(x,e.y+h+10,z),new Vector3(0,-1,0));
    const [hit]=ray.intersectObject(e.nearGroup,true);
    assert.ok(hit&&Math.abs(hit.point.y-e.y-h)<.06,id);
    probe();
  }
}finally{
  manager?.dispose();
  restore();
}
console.log('[PASS] Suseong Zenith silhouettes, entrances, heights, lighting and mesh budgets');
