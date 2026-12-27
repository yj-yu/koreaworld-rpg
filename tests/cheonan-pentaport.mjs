import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Raycaster,Scene,Vector3} from 'three';
import {NodeIO} from '@gltf-transform/core';
import {KHRMeshQuantization} from '@gltf-transform/extensions';
import {validateBytes} from 'gltf-validator';
import {PNG} from 'pngjs';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';
import {createKoreaTiles} from '../scripts/lib/korea-tiles.mjs';
import {edges} from '../scripts/lib/residential-shell.mjs';
import '../scripts/lib/world-static.mjs';
import {heroLandmarkExclusion,heroLandmarkHitsBuilding} from '../src/districts.js';
import {ChunkCollider} from '../src/streamer.js';
import {localLandmarkFiles} from './helpers/landmark-meshes.mjs';

const read=k=>JSON.parse(readFileSync('public/'+k+'.json'));
const world=read('data/world-static'),catalog=read('data/landmarks-meta');
const tiles=createKoreaTiles('.'),origin=tiles.O;
const X=lon=>(lon-origin.lon)*origin.kx,Z=lat=>(origin.lat-lat)*origin.kz;
const sites=[
  {id:'cheonan-pentaport-101',x:10860,z:85059,y:50.91,roof:[151.6,139.6],deck:9.6,doors:[2,4],proxy:[10860,85057]},
  {id:'cheonan-pentaport-103',x:10896,z:85215,y:49.4,roof:[239.7],deck:33,doors:[0,1,19],proxy:[10899,85238]},
];
const io=new NodeIO().registerExtensions([KHRMeshQuantization]);
const meta=[];
let total=0;
for(const {id,x,z,y,roof,deck,doors,proxy} of sites){
  const heroes=world.heroLandmarks.filter(h=>h.id===id);
  assert.equal(heroes.length,1);
  const [h]=heroes;
  assert.ok(Math.hypot(X(h.lon)-x,Z(h.lat)-z)<.01);
  assert.equal(h.h,roof[0]);
  assert.equal(world.landmarkDemY[id],y);
  assert.ok(read('i18n/en')[h.name]);
  const entries=catalog.meta.filter(m=>m.id===id);
  assert.equal(entries.length,1);
  const [m]=entries;
  meta.push(m);
  assert.equal(m.coll[0].h,deck);
  assert.equal(m.coll.length,1+2*roof.length);
  assert.equal(catalog.skyline.walls[id].length,catalog.farShapes[id].length);
  const ex=heroLandmarkExclusion(h,X,Z);
  tiles.around(x,z);
  const hits=tiles.bldsNear(x,z,140).filter(b=>heroLandmarkHitsBuilding(ex,b.P,(b.x0+b.x1)/2,(b.z0+b.z1)/2));
  assert.deepEqual(hits.map(b=>[Math.round((b.x0+b.x1)/2),Math.round((b.z0+b.z1)/2)]),[proxy]);
  const base=m.coll[0].pts;
  edges(null,base,(i,len,p)=>{
    const steps=Math.ceil(2*len);
    for(let k=0;k<=steps;k++){
      const [a,,c]=p(k/steps,0);
      assert.ok(!tiles.inRoad(x+a,z+c),id+' road at edge '+i);
    }
    if(doors.includes(i)){
      const [a,,c]=p(.5,0,4);
      assert.ok(!tiles.inRoad(x+a,z+c)&&!tiles.inBld(x+a,z+c));
    }
  });
  for(let i=0;i<roof.length;i++){
    const stem=m.coll[1+i*2],cap=m.coll[2+i*2];
    assert.ok(stem.pts.every(([a,c])=>tiles.pip(a,c,base.flat())));
    assert.equal(stem.low,deck);
    assert.equal(cap.low,stem.h);
    assert.ok(Math.abs(cap.h-(roof[i]-6.05))<.01);
    const far=catalog.farShapes[id][3+i*3];
    assert.ok(Math.abs(far[2]+far[8]-roof[i])<.01);
  }
  const file=readFileSync('public/'+m.glb),stats=inspectGlb(file);
  assert.ok(stats.drawCalls===1&&file.length<600000);
  total+=stats.tris;
  assert.ok(Math.abs(stats.max[1]-h.h)<.01&&stats.min[1]<=-7);
  const {issues}=await validateBytes(file);
  assert.equal(issues.numErrors+issues.numWarnings,0);
  const root=(await io.readBinary(file)).getRoot();
  const mat=root.listMaterials().find(m=>m.getBaseColorTexture());
  const {data,width,height}=PNG.sync.read(Buffer.from(mat.getEmissiveTexture().getImage()));
  const pixel=(u,v)=>[...data.slice((v*width+u)*4,(v*width+u)*4+3)];
  assert.deepEqual(pixel(32,32),[0,0,0]);
  assert.deepEqual(pixel(96,32),[204,157,100]);
  assert.deepEqual(pixel(224,32),[255,35,12]);
  let warm=0,cool=0;
  for(let j=0;j<64;j++)for(let k=0;k<32;k++){
    const [r,,b]=pixel(8*k+3,height-5-6*j);
    if(r>80&&r>b)warm++;
    if(b>80&&b>r)cool++;
  }
  assert.ok(warm>100&&cool>30&&warm+cool<430);
}
assert.ok(total<20000);

const restore=localLandmarkFiles(),local=globalThis.fetch;
globalThis.fetch=async f=>(f.url??f)==='data/landmarks-meta.json'
  ? Response.json({...catalog,meta}) : local(f);
let manager;
try{
  const {createLandmarkManager}=await import('../src/landmarks/index.js');
  const coll=new ChunkCollider();
  manager=createLandmarkManager({scene:new Scene(),coll,origin,heightAt:()=>50,hasTerrainAt:()=>true});
  const away={x:0,z:0};
  manager.update(away);
  const actors=sites.map(s=>manager.get(s.id));
  assert.ok(actors.every(e=>e.farMesh&&!e.nearLoaded));
  function walk(){
    for(const [k,{x,z,doors}] of sites.entries()){
      edges(null,meta[k].coll[0].pts,(i,len,p)=>{
        if(!doors.includes(i))return;
        for(const d of [-1,3]){
          const [u,,v]=p(.5,0,d);
          assert.equal(!!coll.push({x:x+u,z:z+v},.3,actors[k].y+1),d<0);
        }
      });
    }
    assert.ok(!coll.push({x:10884,z:85120},.35,51),'road between the two sites');
  }
  walk();
  const pending=manager.ensureNear(actors[0]);
  manager.update(away);
  await pending;
  assert.ok(actors.every(e=>!e.nearLoaded));
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  for(let visit=0;visit<2;visit++){
    await manager.ensureNear(actors[0]);
    manager.update(actors[0]);
    for(const [k,e] of actors.entries()){
      assert.ok(e.nearGroup.visible&&!e.farMesh.visible);
      e.nearGroup.updateMatrixWorld(true);
      const {id,roof}=sites[k];
      for(let i=0;i<roof.length;i++){
        const [,u,,v]=catalog.farShapes[id][3+i*3];
        ray.ray.origin.set(e.x+u,e.y+265,e.z+v);
        const [cap]=ray.intersectObject(e.nearGroup,true);
        assert.ok(cap&&Math.abs(cap.point.y-e.y-(roof[i]-2.08))<.06,id+' rooftop housing');
        assert.ok(coll.push({x:e.x+u,z:e.z+v},.3,e.y+roof[i]-7));
      }
    }
    manager.setTod({id:'noon'});
    const day=actors.map(e=>[...e.glbMats].find(m=>m.emissiveMap).emissiveIntensity);
    manager.setTod({id:'night'});
    actors.forEach((e,i)=>assert.ok([...e.glbMats].find(m=>m.emissiveMap).emissiveIntensity>day[i]));
    walk();
    manager.update(away);
    assert.ok(actors.every(e=>!e.nearLoaded));
  }
}finally{
  manager?.dispose();
  restore();
}
console.log('[PASS] Cheonan Pentaport, two sites, three rooflines, five doors and night lighting');
