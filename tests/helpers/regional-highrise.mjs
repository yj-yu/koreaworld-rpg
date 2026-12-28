// Run a site in the ordinary landmark loader, including the period before
// its GLB arrives. Local coordinates can follow the main axis of a complex.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene,Raycaster,Vector3} from 'three';
import {validateBytes} from 'gltf-validator';
import {inspectGlb} from '../../public/contribute/asset-checks.mjs';
import {ChunkCollider} from '../../src/streamer.js';
import {createWalkCamera} from '../../public/structs/walk-camera.js';
import {localLandmarkFiles} from './landmark-meshes.mjs';
import '../../scripts/lib/world-static.mjs';
import {heroLandmarkExclusion,heroLandmarkHitsBuilding} from '../../src/districts.js';
import {createKoreaTiles} from '../../scripts/lib/korea-tiles.mjs';
import {edges} from '../../scripts/lib/residential-shell.mjs';

const read=k=>JSON.parse(readFileSync('public/'+k+'.json'));

export async function checkHighrise({id,x,z,top,dem,axis=[1,0],replaced,bridge,neighbours=[],inspect,walk,visit}){
  const world=read('data/world-static'),catalog=read('data/landmarks-meta');
  const tiles=createKoreaTiles('.'),origin=tiles.O;
  const X=lon=>(lon-origin.lon)*origin.kx,Z=lat=>(origin.lat-lat)*origin.kz;
  const heroes=world.heroLandmarks.filter(h=>h.id===id);
  assert.equal(heroes.length,1);
  const [h]=heroes;
  assert.ok(Math.hypot(X(h.lon)-x,Z(h.lat)-z)<.01);
  assert.equal(h.h,top);
  assert.equal(world.landmarkDemY[id],dem);
  assert.ok(read('i18n/en')[h.name]);
  const meta=catalog.meta.filter(m=>m.id===id);
  assert.equal(meta.length,1);
  const [m]=meta;
  const ex=heroLandmarkExclusion(h,X,Z);
  tiles.around(x,z);
  const hits=tiles.bldsNear(x,z,m.r+40).filter(b=>heroLandmarkHitsBuilding(ex,b.P,(b.x0+b.x1)/2,(b.z0+b.z1)/2));
  const centres=hits.map(b=>[Math.round((b.x0+b.x1)/2),Math.round((b.z0+b.z1)/2)]);
  assert.deepEqual(centres.sort((a,b)=>a[0]-b[0]||a[1]-b[1]),replaced,'changed proxy set');
  const boundary=h.exclusionPoly.map(([lat,lon])=>[X(lon)-x,Z(lat)-z]);
  // A covered walkway may cross a road between buildings. Only its
  // declared span can do so, never the ground footprint or its supports.
  const spans=bridge?m.coll.filter(a=>a.low===bridge.low&&a.h===bridge.h):[];
  assert.equal(spans.length,bridge?1:0);
  for(const part of [{pts:boundary},...m.coll]){
    let road=0;
    edges(null,part.pts,(i,len,p)=>{
      const steps=Math.ceil(2*len);
      for(let k=0;k<=steps;k++){
        const [a,,v]=p(k/steps,0);
        if(!tiles.inRoad(x+a,z+v))continue;
        assert.ok(part===spans[0]&&part.low>=10,id+' road at '+[a,v]);
        road++;
      }
    });
    if(part===spans[0])assert.ok(road>0,'bridge no longer reaches the road');
  }
  const far=catalog.farShapes[id];
  assert.equal(catalog.skyline.walls[id].length,far.length);
  const height=Math.max(...far.map(a=>a[2]+a[a[0]==='b'?5:8]));
  assert.ok(Math.abs(height-top)<.01,'far height');
  inspect(m,far);
  const file=readFileSync('public/'+m.glb),stats=inspectGlb(file);
  assert.equal(stats.drawCalls,1);
  assert.ok(stats.tris<20000&&file.length<1150000);
  assert.ok(Math.abs(stats.max[1]-top)<.01&&stats.min[1]<=-7);
  const {issues}=await validateBytes(file);
  assert.equal(issues.numErrors+issues.numWarnings,0);

  // The loader reads the table once when its module is imported. Keep
  // neighbouring buildings together to exercise collisions at both ends.
  const group=[id,...neighbours];
  const active=catalog.meta.filter(o=>group.includes(o.id));
  assert.equal(active.length,group.length);
  const restore=localLandmarkFiles(),local=globalThis.fetch;
  globalThis.fetch=async f=>(f.url??f)==='data/landmarks-meta.json'
    ? Response.json({...catalog,meta:active}) : local(f);
  let manager;
  try{
    const {createLandmarkManager}=await import('../../src/landmarks/index.js');
    const coll=new ChunkCollider();
    const sites=world.heroLandmarks.filter(h=>group.includes(h.id));
    const heightAt=(u,v)=>{
      const site=sites.find(h=>Math.hypot(X(h.lon)-u,Z(h.lat)-v)<.1);
      return site?world.landmarkDemY[site.id]:dem;
    };
    manager=createLandmarkManager({scene:new Scene(),coll,origin,heightAt,hasTerrainAt:()=>true});
    const entries=group.map(k=>manager.get(k));
    const [e]=entries;
    const [c,s]=axis.map(n=>n/Math.hypot(...axis));
    const pos=(a,d)=>({x:e.x+c*a-s*d,z:e.z+s*a+c*d});
    const blocked=(a,d,y)=>!!coll.push(pos(a,d),.32,e.y+y);
    function platformAt(u,d,height,step=.46){
      const q=pos(u,d);
      return manager.platformAt(q.x,q.z,e.y+height,step,true)-e.y;
    }
    function raycast(u,d,y,[du,dy,dv]=[0,-1,0]){
      const q=pos(u,d);
      const dir=new Vector3(c*du-s*dv,dy,s*du+c*dv).normalize();
      const ray=new Raycaster(new Vector3(q.x,e.y+y,q.z),dir);
      const [hit]=ray.intersectObject(e.nearGroup,true);
      assert.ok(hit,id+' ray missed at '+[u,d,y]);
      return hit.distance;
    }
    // A player looking out to the street can put the camera behind the
    // shopfront. Compare the fitted camera ray to the actual loaded mesh.
    function cameraArm(a,d,y,dx,dz,pitch=0){
      const q=pos(a,d),head=new Vector3(q.x,e.y+y,q.z);
      const dir=new Vector3(c*dx-s*dz,Math.tan(pitch),s*dx+c*dz).normalize();
      const eye=head.clone().addScaledVector(dir,7);
      createWalkCamera(coll)(eye,head,1/30);
      const arm=eye.sub(head),length=arm.length();
      const [hit]=new Raycaster(head,arm.normalize()).intersectObject(e.nearGroup,true);
      return {length,gap:(hit?.distance??Infinity)-length};
    }
    const away={x:0,z:0};
    manager.update(away);
    assert.ok(e.farMesh&&!e.nearLoaded);
    walk(blocked);
    const pending=manager.ensureNear(e);
    manager.update(away);
    await pending;
    assert.ok(!e.nearLoaded);
    for(let iteration=0;iteration<2;iteration++){
      await Promise.all(entries.map(q=>manager.ensureNear(q)));
      manager.update(e);
      e.nearGroup.updateMatrixWorld(true);
      for(const q of entries){
        assert.ok(q.nearGroup.visible&&!q.farMesh.visible);
        assert.equal(q.y,world.landmarkDemY[q.id]);
      }
      walk(blocked);
      visit({blocked,raycast,platformAt,cameraArm,group:e.nearGroup});
      const mat=[...e.glbMats].find(m=>m.emissiveMap);
      manager.setTod({id:'noon'});
      const day=mat.emissiveIntensity;
      manager.setTod({id:'night'});
      assert.ok(mat.emissiveIntensity>day);
      manager.update(away);
      assert.ok(entries.every(q=>!q.nearLoaded));
    }
  }finally{
    manager?.dispose();
    restore();
  }
}
