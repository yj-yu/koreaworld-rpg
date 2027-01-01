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
  ['suseong-view-101',145178,191792,86.08,143,2,3,19,43],
  ['suseong-view-102',145127,191789,85.16,143,15,16,19,43],
  ['suseong-view-103',145155,191742,85.12,186,23,0,24,56],
  ['suseong-view-104',145135,191685,84.15,143,13,14,18,43],
  ['suseong-view-105',145165,191643,84.23,186,23,0,24,56],
  ['suseong-view-106',145139,191608,83.46,133,8,9,22,40],
  ['suseong-view-107',145191,191613,84.35,120,11,12,21,36],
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
  assert.deepEqual(catalog.skyline.walls[id],[2,10,10]);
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
  const [tris,bytes]=[4500,415000];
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
  assert.deepEqual(pixel(128,h===186?48:61),[253,192,84]);
  assert.deepEqual(pixel(384,h===186?48:61),h===186?[140,196,255]:[255,185,109]);
  let lit=0;
  for(let i=0;i<floors-2;i++)for(let k=0;k<60;k++)if(pixel(k*4+2,505-i*8)[0]>100)lit++;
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
    const ray=new Raycaster(new Vector3(x,e.y+h+10,z+(h===186?8:0)),new Vector3(0,-1,0));
    const [hit]=ray.intersectObject(e.nearGroup,true);
    assert.ok(hit&&Math.abs(hit.point.y-e.y-h)<.06,id);
    const [a,c]=pts[i],[u,v]=pts[j],len=Math.hypot(u-a,v-c);
    ray.ray.origin.set(x+(a+u)/2-(v-c)/len,e.y+h+10,z+(c+v)/2+(u-a)/len);
    const [step]=ray.intersectObject(e.nearGroup,true);
    assert.ok(step&&Math.abs(step.point.y-e.y-h+8)<.06,id);
    probe();
  }
}finally{
  manager?.dispose();
  restore();
}
console.log('[PASS] Suseong SK Leaders View silhouettes, entrances, heights, lighting and mesh budgets');
