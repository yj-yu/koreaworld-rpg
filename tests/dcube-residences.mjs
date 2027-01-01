// Two residential lobbies and a covered gym between the towers of D-Cube City.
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

const id='dcube-residences', h=185.6;
const stops=[
  [-7949.088,6488.516,.8,-.6,51,-16,-18.6,h],
  [-7900.66,6501.087,.796,-.606,51,14,29.4,h],
  [-7913.066,6486.924,.196,-.981,30,0,5.9,102.05],
];
const read = f => readFileSync('public/'+f);
const raw = f => Uint8Array.from(read('chunks/'+f+'.bin')).buffer;
const map = JSON.parse(read('chunks/manifest.json'));
const catalog = JSON.parse(read('data/landmarks-meta.json'));
const meta = catalog.meta.filter(m=>m.id===id);
const labels = JSON.parse(read('data/tower-names.json'));
const sky = decodeHLOD(raw('hlod'));
const coll = new ChunkCollider();
const close = (a,b,d=.003) => assert.ok(Math.abs(a-b)<d, a+' vs '+b);
assert.equal(meta.length,1);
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
  const key='-16,12',buffer=raw('c_-16_12');
  const {buildings}=decodeChunk(buffer);
  await self.onmessage({data:{type:'build',lod:'near',key,buffer,
    demBuf:raw('height_-8_6'),roofParts:map.roofParts[key]}});
  assert.equal(tile.type,'built',tile.message);
  coll.setChunk(key,tile.coll);
  const rows=JSON.parse(read('chunks/s_-16_12.json'));
  const slots=planChunkSigns(rows,{blds:tile.coll,shop:tile.shop,pip:pointInPoly,heightAt});
  assert.equal(slots.filter(s=>s[8]==='큐브치과').length,2);
  const {name}=meta[0];
  const [cx,cz]=[-7915.232,6474.469];
  const parcel=buildings[41];
  close(parcel.h,6.5);
  assert.equal(parcel.hEst,1);
  const proxy=sky.filter(b=>Math.hypot(b.cx-cx,b.cz-cz)<.01);
  assert.equal(proxy.length,1);
  close(proxy[0].h,6.5);
  assert.ok(!labels.some(row=>row[7]===name && Math.hypot(row[0]-cx,row[1]-cz)<25));
  assert.equal(name,'디큐브시티 아파트동');
  const pins=map.namedBuildings.filter(row=>row[3]===name);
  assert.equal(pins.length,1);
  const [X,Z,H,,x,z]=pins[0];
  assert.equal(H,Math.round(h));
  assert.ok(Math.hypot(X-cx,Z-cz)<1);
  for(const [a,b] of stops)assert.ok(!pointInPoly(a,b,parcel.pts));
  close(x,stops[2][0]);
  close(z,stops[2][1]);
  const entry=tile.coll.filter(b=>b.fittedRoof && b.porch && b.porch[0]===x && b.porch[1]===z);
  assert.equal(entry.length,1);
  clearDoors(key,tile,entry,pins,true);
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
  const e=lm.get(id),c=Math.cos(e.ry),s=Math.sin(e.ry);
  const point=(a,b,y=0)=>new Vector3(e.x+c*a+s*b,e.y+y,e.z+c*b-s*a);
  assert.ok(e.farMesh);
  close(e.h,h);
  close(e.y,heightAt(e.x,e.z),.008);
  assert.equal(catalog.skyline.walls[id].length,catalog.farShapes[id].length);
  // Keep the open gap at medium distance, not just in the close mesh.
  const [gap]=catalog.farShapes[id].filter(q=>q[2]>99&&q[2]<105);
  assert.ok(gap);
  close(gap[4],5.17);
  close(gap[6],18);
  assert.ok(e.coll.every(c=>c.lift!==undefined));
  await lm.ensureNear(e);
  lm.update(e);
  assert.ok(e.nearGroup.visible && e.nearLoaded && !e.farMesh.visible);
  e.nearGroup.updateMatrixWorld(true);
  const meshes=[];
  e.nearGroup.traverse(o=>{if(o.isMesh)meshes.push(o);});
  assert.equal(meshes.length,3);
  const tris=meshes.reduce((sum,m)=>sum+m.geometry.index.count/3,0);
  assert.ok(tris<12000,id+' triangle budget');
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
  for(const [X,Z,dx,dz,floors,u,v,height] of stops){
    const dir=new Vector3(dx,0,dz).normalize();
    const door=new Vector3(X,heightAt(X,Z)+1.55,Z);
    const dest=point(u,v,height);
    if(floors===51){
      for(const a of [-4,0,4])for(const b of [-4,0,4])roof(u+a,v+b,h);
      for(const a of [-1,1])roof(u+a*12.37,v+6.6,178.794);
    }else{
      const down=new Vector3(0,-1,0);
      for(let j=0;j<=150;j++){
        const z=-2+j*.1;
        const p=point(-.26,z,height);
        close(coll.roofAt(p.x,p.z,p.y),p.y);
        assert.ok(!coll.push(p.clone(),.38,p.y+.43));
        assert.ok(!coll.push(p.clone(),.38,p.y+1.87));
        assert.ok(coll.push(p.clone(),.38,p.y-.15));
        assert.ok(coll.push(p.clone(),.38,p.y+6.16));
        if(j%10)continue;
        close(ray(point(-.26,z,height+1.6),down).y,p.y,.04);
        close(ray(point(-.26,z,125),down).y,p.y+6.8,.02);
        close(ray(point(-.26,z,75),new Vector3(0,1,0)).y,p.y-.84,.02);
        for(const x of [-3.2,1.32])assert.ok(coll.push(point(x,z),.34,p.y+1.59));
        // Above the shared plinth the span must not fill the whole space.
        assert.ok(!coll.push(p,.35,e.y+48));
        assert.equal(roofStop(coll,p.x,p.z,heightAt(p.x,p.z)),undefined);
      }
      const machine=point(-2,5.9,height);
      assert.ok(coll.push(machine,.34,machine.y+.73));
    }
    for(let j=-3;j<=3;j++){
      const p=door.clone().add(new Vector3(-dir.z*j*.5,0,dir.x*j*.5));
      assert.ok(!coll.push(p,.35,p.y));
      const ride=roofStop(coll,p.x,p.z,p.y);
      assert.equal(ride?.n,floors);
      close(ride.x,dest.x);
      close(ride.z,dest.z);
      close(ride.top,dest.y);
      // Try all eight positions used by the street interaction. A ray
      // reaching inside the other side of the glass must not send the
      // player to another roof with the same height and floor count.
      for(const t of [0,1.12]){
        let found=0;
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4;
          const x=p.x+dir.x*t+1.6*Math.sin(a),z=p.z+dir.z*t+1.6*Math.cos(a);
          const stop=roofStop(coll,x,z,p.y);
          if(!stop)continue;
          found++;
          assert.equal(stop.n,floors);
          close(stop.x,dest.x);
          close(stop.z,dest.z);
        }
        assert.ok(found,'missing lift at '+X);
      }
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
} finally {
  lm?.dispose();
  restore();
}
console.log('[PASS] D-Cube City Residences entrances, covered sky gym, roofs and ground clearance');
