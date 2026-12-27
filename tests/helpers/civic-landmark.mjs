import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NodeIO} from '@gltf-transform/core';
import {validateBytes} from 'gltf-validator';
import {PNG} from 'pngjs';
import {Raycaster,Scene,Vector3} from 'three';
import {inspectGlb} from '../../public/contribute/asset-checks.mjs';
import {ChunkCollider} from '../../src/streamer.js';
import '../../scripts/lib/world-static.mjs';
import {heroLandmarkExclusion,overlapsHeroLandmark} from '../../src/districts.js';
import {createKoreaTiles} from '../../scripts/lib/korea-tiles.mjs';
import {localLandmarkFiles} from './landmark-meshes.mjs';

// Exercise the same GLB, tile data, yaw and collision code the game loads.
export async function checkCivic({id,x,z,ry,h,dem,hidden,clearance,pathClearance=clearance,check,entry=[0,0],fallback=dem+14.44}){
  const read=file=>JSON.parse(readFileSync('public/'+file+'.json'));
  const world=read('data/world-static'),catalog=read('data/landmarks-meta');
  const {origin}=read('chunks/manifest'),K=createKoreaTiles('.');
  const sites=world.heroLandmarks.filter(e=>e.id===id),meta=catalog.meta.filter(e=>e.id===id);
  assert.equal(sites.length,1);
  assert.equal(meta.length,1);
  const [site]=sites,[m]=meta;
  const X=lon=>(lon-origin.lon)*origin.kx,Z=lat=>(origin.lat-lat)*origin.kz;
  assert.ok(site.est&&site.kr&&m.approxDims&&m.approxFacade);
  assert.ok(Math.hypot(X(site.lon)-x,Z(site.lat)-z)<.01);
  assert.equal(m.ry,ry);
  assert.equal(site.h,h);
  assert.equal(world.landmarkDemY[id],dem);
  assert.ok(read('i18n/en')[site.name]);
  const shapes=catalog.farShapes[id];
  assert.equal(catalog.skyline.walls[id].length,shapes.length);
  assert.ok(shapes.some(s=>s[0]==='b'&&Math.abs(s[2]+s[5]-h)<.05));
  const worldPoint=(u,v)=>({x:x+u*Math.cos(ry)+v*Math.sin(ry),z:z+v*Math.cos(ry)-u*Math.sin(ry)});
  K.around(x,z);
  const exclusion=heroLandmarkExclusion(site,X,Z),roads=K.segsNear(x,z,m.r+50);
  assert.ok(roads.length);
  const kept=[],replaced=[];
  for(const item of K.bldsNear(x,z,m.r+50)){
    const {P,x0,z0,x1,z1}=item;
    let cx=0,cz=0;
    for(let i=0;i<P.length;i+=2){cx+=P[i]*2/P.length;cz+=P[i+1]*2/P.length}
    if(overlapsHeroLandmark(exclusion,cx,cz,P,x0,z0,x1,z1))replaced.push(P.length/2);
    else kept.push(P);
  }
  assert.deepEqual(replaced.sort((a,b)=>a-b),hidden);
  function checkSpace(shapes,gap){
    for(const {pts} of shapes)for(let i=0;i<pts.length;i++){
      const [u,v]=pts[i],[a,c]=pts[(i+1)%pts.length];
      const steps=Math.ceil(Math.hypot(u-a,v-c));
      assert.ok(steps&&Math.hypot(u,v)<m.r);
      for(let j=0;j<steps;j++){
        const p=worldPoint(u+(a-u)*j/steps,v+(c-v)*j/steps);
        for(const r of roads)assert.ok(K.segP(p.x,p.z,...r)[0]-r[4]>gap,'road encroachment');
        for(const P of kept)assert.ok(!K.pip(p.x,p.z,P),'overlap with a retained building');
      }
    }
  }
  checkSpace(m.coll,clearance);
  checkSpace(m.plat??[],pathClearance);
  const file=readFileSync('public/'+m.glb),stats=inspectGlb(file);
  assert.equal(stats.drawCalls,2);
  assert.ok(stats.tris<20000&&file.length<2000000);
  assert.ok(Math.abs(stats.max[1]-h)<.05&&stats.min[1]<=-3);
  const {issues}=await validateBytes(file);
  assert.equal(issues.numErrors+issues.numWarnings,0);
  const root=(await new NodeIO().readBinary(file)).getRoot();
  const glass=root.listMaterials().find(m=>m.getBaseColorTexture());
  const {data,width,height}=PNG.sync.read(Buffer.from(glass.getEmissiveTexture().getImage()));
  assert.deepEqual([width,height],[512,512]);
  let lit=0;
  for(let u=4;u<width;u+=8)for(let v=38;v<height;v+=12)
    if(data[(v*width+u)*4]>90)lit++;
  assert.ok(lit>250&&lit<1250,'office occupancy');
  const restore=localLandmarkFiles(),local=globalThis.fetch;
  globalThis.fetch=async f=>(f.url??f)==='data/landmarks-meta.json'?Response.json({...catalog,meta}):local(f);
  let manager;
  try{
    const {createLandmarkManager}=await import('../../src/landmarks/index.js');
    const coll=new ChunkCollider();
    let live=dem+.24;
    // Keep the terrain away from the entrance at a different height. On a
    // hillside a sample taken at the pivot can bury the front doors.
    const at=worldPoint(...entry);
    const heightAt=(x,z)=>Math.hypot(x-at.x,z-at.z)<.02?live:live+5;
    manager=createLandmarkManager({scene:new Scene(),coll,origin,heightAt,hasTerrainAt:()=>true});
    const e=manager.get(id);
    const wall=(u,v,y,expected)=>assert.equal(Boolean(coll.push(worldPoint(u,v),.3,e.y+y)),expected,
      'wall at '+[u,v,y].join(','));
    const floor=(u,v,y)=>{
      const p=worldPoint(u,v);
      const level=manager.platformAt(p.x,p.z,e.y,2.8);
      assert.ok(Math.abs(level-e.y-y)<.012,'floor at '+[u,v,y].join(','));
    };
    const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
    const roof=(u,v,y,tolerance=.1)=>{
      const p=worldPoint(u,v);
      ray.ray.origin.set(p.x,e.y+h+5,p.z);
      const [hit]=ray.intersectObject(e.nearGroup,true);
      assert.ok(hit&&Math.abs(hit.point.y-e.y-y)<tolerance,'roof at '+[u,v,y].join(',')+' actual '+(hit?.point.y-e.y));
    };
    assert.ok(e.farMesh);
    check({wall});
    const away={x:x+m.near+m.pre+m.ev+100,z};
    const detached=()=>{
      assert.ok(e.farMesh.visible&&!e.nearGroup.visible);
      assert.ok(!e.nearLoaded&&!e.nearPromise);
      assert.equal(e.nearGroup.children.length,0);
      check({wall});
    };
    // An arrival can finish after the player has already gone elsewhere.
    manager.update(away);
    detached();
    const pending=manager.ensureNear(e);
    assert.ok(e.nearPromise);
    manager.update(away);
    await pending;
    detached();
    await manager.ensureNear(e);
    manager.update(e);
    e.nearGroup.updateMatrixWorld(true);
    assert.ok(e.nearGroup.visible&&!e.farMesh.visible);
    assert.ok(Math.abs(e.y-dem-.24)<.01);
    check({wall,roof,floor});
    // A fast terrain tile can be replaced while the player is on site.
    live=fallback;
    for(let i=0;i<=30;i++)manager.update(e);
    e.nearGroup.updateMatrixWorld(true);
    assert.ok(Math.abs(e.y-live)<.01);
    check({wall,roof,floor});
    manager.update(away);
    detached();
    await manager.ensureNear(e);
    manager.update(e);
    e.nearGroup.updateMatrixWorld(true);
    assert.ok(e.nearGroup.visible&&!e.farMesh.visible);
    check({wall,roof,floor});
    manager.update(away);
    detached();
  }finally{manager?.dispose();restore()}
  console.log('[PASS]',id,stats.tris,'triangles',file.length,'bytes, coverage, ground, approach and departure');
}
