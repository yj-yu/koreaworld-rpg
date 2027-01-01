// Three riverside roofs and two covered spans in Ichon-dong.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Scene, Vector3 } from 'three';
import '../scripts/lib/world-static.mjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import { clearDoors } from './helpers/clear-doors.mjs';
import { decodeChunk, decodeHLOD, decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { ChunkCollider, pointInPoly } from '../src/streamer.js';
import { loadWorkerData } from '../src/worker-init-data.js';
import { planChunkSigns } from '../src/signs.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { roofStop } from '../public/interact/city-interact.js';

const sites = new Map([
  ['raemian-caelitus-101',{index:12,center:[149.75,5524.225],
    landing:[0,7.14,196],floors:56,tile:'0_11'}],
  ['raemian-caelitus-102',{index:102,center:[205.953,5460.79],
    landing:[0,7.14,147.3],floors:42}],
  ['raemian-caelitus-103',{index:93,center:[154.725,5446.35],
    landing:[0,7.14,129.3],floors:36}],
]);
const read = f => readFileSync('public/'+f);
const raw = f => Uint8Array.from(read('chunks/'+f+'.bin')).buffer;
const map = JSON.parse(read('chunks/manifest.json'));
const catalog = JSON.parse(read('data/landmarks-meta.json'));
const meta = catalog.meta.filter(m=>sites.has(m.id));
const labels = JSON.parse(read('data/tower-names.json'));
const sky = decodeHLOD(raw('hlod'));
const coll = new ChunkCollider();
// The links hang level at this height, whatever the ground of each tower (gen-caelitus.mjs).
const SPAN = 75.4;
const close = (a,b,d=.003) => assert.ok(Math.abs(a-b)<d, a+' vs '+b);
assert.equal(meta.length,sites.size);
const savedFetch = globalThis.fetch, savedSelf = globalThis.self;
try {
  globalThis.fetch = async p => p.endsWith('.json') ? Response.json(JSON.parse(read(p))) :
    new Response(null,{status:404});
  const {tables,bldgColors} = await loadWorkerData(p=>p);
  let tile;
  globalThis.self = {postMessage(m) { tile=m; }};
  await import('../src/chunk-worker.js');
  self.onmessage({data:{type:'init', tables, bldgColors, roofPalette:ROOF_PALETTE,
    overview:decodeTerrainOverview(raw('terrain_overview'))}});
  for(const k of ['0_10','0_11']){
    const key=k.replace('_',','),buffer=raw('c_'+k);
    const {buildings}=decodeChunk(buffer);
    await self.onmessage({data:{type:'build',lod:'near',key,buffer,
      demBuf:raw('height_0_5'),roofParts:map.roofParts[key]}});
    assert.equal(tile.type,'built',tile.message);
    coll.setChunk(key,tile.coll);
    const rows=JSON.parse(read('chunks/s_'+k+'.json'));
    const slots=planChunkSigns(rows,{blds:tile.coll,shop:tile.shop,pip:pointInPoly,heightAt});
    const pins=[],doors=[];
    for(const {id,name,h} of meta){
      const site=sites.get(id);
      if((site.tile??'0_10')!==k)continue;
      const {index,center:[cx,cz],landing}=site;
      close(h,landing[2]);
      const parcel=buildings[index];
      close(parcel.h,6.5);
      assert.equal(parcel.hEst,1);
      const proxy=sky.filter(b=>Math.hypot(b.cx-cx,b.cz-cz)<.01);
      assert.equal(proxy.length,1);
      close(proxy[0].h,6.5);
      assert.ok(!labels.some(row=>row[7]===name && Math.hypot(row[0]-cx,row[1]-cz)<25));
      const records=map.namedBuildings.filter(row=>row[3]===name);
      assert.equal(records.length,1);
      const [pin]=records;
      site.pin=pin;
      const [X,Z,H,,x,z]=pin;
      assert.equal(H,Math.round(h));
      assert.ok(Math.hypot(X-cx,Z-cz)<(site.floors===42?5.11:1));
      assert.ok(!pointInPoly(x,z,parcel.pts));
      const entry=tile.coll.filter(b=>b.fittedRoof && b.porch && b.porch[0]===x && b.porch[1]===z);
      assert.equal(entry.length,1);
      const [door]=entry;
      doors.push(door);
      pins.push(pin);
      for(const [f,t,hw,,,,,,label] of slots){
        if(f[11]!==door)continue;
        const u=(x-f[0])*f[8]+(z-f[1])*f[9];
        const d=Math.min(t+hw,Math.max(t-hw,u));
        const near=Math.hypot(f[0]+f[8]*d-x,f[1]+f[9]*d-z);
        assert.ok(near>=door.porch[2]-.01,label+' crosses '+name);
      }
    }
    clearDoors(key,tile,doors,pins,true);
  }
} finally {
  globalThis.fetch = savedFetch;
  if(savedSelf===undefined)delete globalThis.self;
  else globalThis.self = savedSelf;
}

const restore=localLandmarkFiles(),local=globalThis.fetch;
globalThis.fetch = async f => (f.url??f)==='data/landmarks-meta.json'
  ? Response.json({...catalog,meta}) : local(f);
let lm;
try {
  const {createLandmarkManager} = await import('../src/landmarks/index.js');
  lm=createLandmarkManager({scene:new Scene(),coll,heightAt,hasTerrainAt:()=>true,origin:map.origin});
  for(const [id,site] of sites){
    const {landing:[u,v,h],pin:[,,,,X,Z],floors}=site;
    const e=lm.get(id),c=Math.cos(e.ry),s=Math.sin(e.ry);
    const point=(a,b,y=0)=>new Vector3(e.x+c*a+s*b,e.y+y,e.z+c*b-s*a);
    const dir=floors===36?new Vector3(-c,0,s):new Vector3(s,0,c).multiplyScalar(floors===42?-1:1);
    const door=new Vector3(X,heightAt(X,Z)+1.55,Z);
    const dest=point(u,v,h);
    assert.ok(e.farMesh);
    close(e.y,heightAt(e.x,e.z),.008);
    assert.equal(catalog.skyline.walls[id].length,catalog.farShapes[id].length);
    close(coll.roofAt(dest.x,dest.z,Infinity),dest.y);
    await lm.ensureNear(e);
    lm.update(e);
    assert.ok(e.nearGroup.visible && e.nearLoaded && !e.farMesh.visible);
    e.nearGroup.updateMatrixWorld(true);
    const meshes=[];
    e.nearGroup.traverse(o=>{if(o.isMesh)meshes.push(o);});
    assert.equal(meshes.length,floors===36?3:2);
    const tris=meshes.reduce((sum,m)=>sum+m.geometry.index.count/3,0);
    assert.ok(tris<11500,id+' triangle budget');
    assert.ok(read('models/heroes/'+id+'.glb').length<450*1024);
    const glass=meshes.find(m=>m.material.emissiveMap);
    assert.ok(glass?.geometry.attributes.uv1);
    const day=glass.material.emissiveIntensity;
    lm.setTod({id:'night'});
    assert.ok(glass.material.emissiveIntensity>day);
    lm.setTod({id:'noon'});
    close(day,glass.material.emissiveIntensity);
    function ray(p,d){
      const [hit]=new Raycaster(p,d).intersectObjects(meshes);
      assert.ok(hit,id+' open surface '+p.toArray());
      return hit.point;
    }
    function roof(x,z,y){
      const p=point(x,z,y);
      close(ray(point(x,z,h+9),new Vector3(0,-1,0)).y,p.y,.12);
      close(coll.roofAt(p.x,p.z,Infinity),p.y);
      assert.ok(!coll.push(p,.26,p.y+.11));
      assert.ok(coll.push(p,.26,p.y-.11));
    }
    for(const x of [-4,0,4])for(const z of [-4,0,4])roof(u+x,v+z,h);
    // The crown is higher than the ventilated screens and both plant wells.
    for(const d of [-1,1])roof(d*10.37,4.72,h-4.76+1.602);
    if(floors===36){
      const ground=point(-16.55,7.1);
      const street=heightAt(ground.x,ground.z);
      const trip=roofStop(coll,ground.x,ground.z,street);
      assert.equal(trip?.n,17);
      const start=point(3.25,17.85,SPAN-e.y);
      close(trip.x,start.x);
      close(trip.z,start.z);
      close(trip.top,start.y);
      close(start.y,SPAN);
      assert.ok(coll.roofAt(start.x,start.z,Infinity)>trip.top+4);
      // Test both exterior and interior surfaces. The ceiling, floor and
      // walls are on the same footprint, but only the floor carries the lift.
      const down=new Vector3(0,-1,0);
      function gallery(x,z,probe){
        const p=point(x,z,SPAN-e.y);
        close(coll.roofAt(p.x,p.z,p.y),p.y);
        assert.ok(!coll.push(p.clone(),.38,p.y+.43));
        assert.ok(!coll.push(p.clone(),.38,p.y+1.87));
        assert.ok(coll.push(p.clone(),.38,p.y-.15));
        assert.ok(coll.push(p.clone(),.38,p.y+3.88));
        if(!probe)return;
        close(ray(point(x,z,SPAN+1.6-e.y),down).y,p.y,.06);
        close(ray(point(x,z,70),down).y,p.y+4.36,.02);
        close(ray(point(x,z,45),new Vector3(0,1,0)).y,p.y-.86,.02);
        assert.ok(ground.distanceTo(new Vector3(p.x,ground.y,p.z))<70);
        const gy=heightAt(p.x,p.z);
        assert.ok(!coll.push(p.clone(),.34,gy+1.2));
        assert.equal(roofStop(coll,p.x,p.z,gy),undefined,'no lift under a bridge');
      }
      for(let i=-82;i<=33;i++)gallery(i*.1,17.85,false);
      for(const [a,x,z,end,half] of [[-8.21,-18.83,62.65,66,2.15],[-2.1,21.76,48.61,51,2.68]]){
        for(let q=0;q<=36;q++)gallery(a,17.85+q*(20.45-17.85)/36,false);
        // Across each expansion joint and the streaming boundary at z=5500.
        for(let i=0;i<=240;i++){
          const u=a+(x-a)*i/240,v=20.45+(z-20.45)*i/240;
          gallery(u,v,i%24===12);
          if(i%40===20)for(const sign of [-1,1]){
            const edge=point(u+sign*(half-.07),v,SPAN-e.y);
            assert.ok(coll.push(edge,.34,edge.y+1.18),'glass wall');
          }
        }
        for(let q=0;q<=30;q++)gallery(x,z+q*(end-z)/30,false);
      }
    }
    for(let j=-3;j<=3;j++){
      const p=door.clone().add(new Vector3(-dir.z*j*.5,0,dir.x*j*.5));
      assert.ok(!coll.push(p,.35,p.y));
      const ride=roofStop(coll,p.x,p.z,p.y);
      assert.equal(ride?.n,floors);
      close(ride.x,dest.x);
      close(ride.z,dest.z);
      close(ride.top,dest.y);
      assert.ok(p.distanceTo(new Vector3(dest.x,p.y,dest.z))<70);
      const top=heightAt(X,Z)+4.27;
      close(ray(p.clone().setY(heightAt(X,Z)+5.07),new Vector3(0,-1,0)).y,top,.08);
    }
    // Walk from the outside of the canopy towards one of the door leaves.
    const p=door.clone().add(new Vector3(-dir.z*.49,0,dir.x*.49));
    for(let step=-12;step<=2;step++){
      const q=p.clone().addScaledVector(dir,step/4);
      assert.ok(!coll.push(q,.34,heightAt(q.x,q.z)+.4),id+' approach');
    }
    const pane=ray(p,dir);
    const actor=pane.clone().addScaledVector(dir,-.05);
    assert.ok(coll.push(actor,.35,actor.y));
    close(actor.distanceTo(pane),.36,.02);
    assert.ok(actor.clone().sub(pane).dot(dir)<0);
  }
  // Stream the ground after the collision shapes. A covered floor has
  // to move with its building even if the coarse height was different.
  const late=new ChunkCollider();
  let ready=false;
  const ground=(x,z)=>heightAt(x,z)+2;
  const other=createLandmarkManager({scene:new Scene(),coll:late,heightAt:ground,
    hasTerrainAt:()=>ready,origin:map.origin});
  try{
    const e=other.get('raemian-caelitus-103'),c=Math.cos(e.ry),s=Math.sin(e.ry);
    const x=e.x-16.55*c+7.1*s,z=e.z+16.55*s+7.1*c;
    const ride=()=>roofStop(late,x,z,ground(x,z));
    const first=ride();
    assert.equal(first?.n,17);
    close(first.top,SPAN);
    ready=true;
    other.update(e);
    close(e.y,ground(e.x,e.z));
    const second=ride();
    assert.equal(second?.n,17);
    close(second.top,first.top+2);
  }finally{
    other.dispose();
  }
} finally {
  lm?.dispose();
  restore();
}
console.log('[PASS] Raemian Caelitus entrances, roofs and covered links at 57 m');
