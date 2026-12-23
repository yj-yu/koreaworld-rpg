// Star City residential towers in Jayang-dong.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Scene, Vector3 } from 'three';
import '../scripts/lib/world-static.mjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import { clearDoors } from './helpers/clear-doors.mjs';
import { checkShopSigns } from './helpers/fitted-towers.mjs';
import { decodeChunk, decodeHLOD, decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { ChunkCollider, pointInPoly } from '../src/streamer.js';
import { loadWorkerData } from '../src/worker-init-data.js';
import { planChunkSigns } from '../src/signs.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { roofStop } from '../public/interact/city-interact.js';

const sites = new Map([
  ['jayang-star-a',{index:54,center:[8318.944,3147.989],
    landing:[0,1.5,192.4],floors:58}],
  ['jayang-star-b',{index:55,center:[8422.618,3190.218],
    landing:[0,1.5,129.2],floors:35}],
  ['jayang-star-c',{index:154,center:[8376.9,3273.044],
    landing:[0,-1.87,168],floors:50}],
  ['jayang-star-d',{index:155,center:[8273.037,3231.188],
    landing:[0,.64,155],floors:45}],
]);
const read = f => readFileSync('public/'+f);
const raw = f => Uint8Array.from(read('chunks/'+f+'.bin')).buffer;
const map = JSON.parse(read('chunks/manifest.json'));
const catalog = JSON.parse(read('data/landmarks-meta.json'));
const meta = catalog.meta.filter(m=>sites.has(m.id));
const labels = JSON.parse(read('data/tower-names.json'));
const sky = decodeHLOD(raw('hlod'));
const coll = new ChunkCollider();
const close = (a,b,d=.003) => assert.ok(Math.abs(a-b)<d, a+' vs '+b);
assert.equal(meta.length,sites.size);
const savedFetch = globalThis.fetch, savedSelf = globalThis.self;
try {
  globalThis.fetch = async p => p.endsWith('.json') ? Response.json(JSON.parse(read(p))) :
    new Response(null,{status:404});
  const {tables,bldgColors,signFaces} = await loadWorkerData(p=>p);
  let tile;
  globalThis.self = {postMessage(m) { tile=m; }};
  await import('../src/chunk-worker.js');
  self.onmessage({data:{type:'init', tables, bldgColors, roofPalette:ROOF_PALETTE,
    overview:decodeTerrainOverview(raw('terrain_overview'))}});
  // All four towers, the department store and the Classic 500 share
  // the same street tile. Decode it once, with the real fitted-roof data.
  const key='16,6',buffer=raw('c_16_6');
  const {buildings}=decodeChunk(buffer);
  await self.onmessage({data:{type:'build',lod:'near',key,buffer,
    demBuf:raw('height_8_3'),roofParts:map.roofParts[key]}});
  assert.equal(tile.type,'built',tile.message);
  coll.setChunk(key,tile.coll);
  const rows=JSON.parse(read('chunks/s_16_6.json'));
  const slots=planChunkSigns(rows,{blds:tile.coll,shop:tile.shop,pip:pointInPoly,heightAt,
    signFaces:signFaces.get(key),signMountCm:map.signMountCm?.[key]});
  const pins=[],doors=[];
  for(const {id,name,h} of meta){
    const site=sites.get(id);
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
    assert.ok(Math.hypot(X-cx,Z-cz)<3.2);
    assert.ok(!pointInPoly(x,z,parcel.pts));
    const entry=tile.coll.filter(b=>b.fittedRoof && b.porch && b.porch[0]===x && b.porch[1]===z);
    assert.equal(entry.length,1);
    const [door]=entry;
    site.signs=slots.filter(([face])=>face[11]===door);
    doors.push(door);
    pins.push(pin);
    const tenants=new Set();
    for(const [f,t,hw,,,,level,,label] of site.signs){
      const u=(x-f[0])*f[8]+(z-f[1])*f[9];
      const d=Math.min(t+hw,Math.max(t-hw,u));
      const near=Math.hypot(f[0]+f[8]*d-x,f[1]+f[9]*d-z);
      assert.ok(near>=door.porch[2]-.01,label+' crosses '+name);
      if(level===1)tenants.add(label);
    }
    if(id==='jayang-star-b')assert.ok(tenants.has('두리마취통증의학과의원'));
  }
  clearDoors(key,tile,doors,pins,true);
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
    const dir=new Vector3(s,0,c);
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
    assert.equal(meshes.length,2);
    checkShopSigns(id,meshes,site.signs);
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
      close(ray(point(x,z,200),new Vector3(0,-1,0)).y,p.y,.12);
      close(coll.roofAt(p.x,p.z,Infinity),p.y);
      assert.ok(!coll.push(p,.26,p.y+.11));
      assert.ok(coll.push(p,.26,p.y-.11));
    }
    for(const x of [-4,0,4])for(const z of [-4,0,4])roof(u+x,v+z,h);
    // The collision shape must follow the circular edge, including
    // the gaps outside the disc but inside a square bounding box.
    for(const a of [-9.86,9.86])for(const b of [-9.86,9.86]){
      const p=point(u+a,v+b,h);
      const below=coll.roofAt(p.x,p.z,Infinity);
      assert.ok(below<dest.y-4,id+' floating corner');
    }
    for(let j=0;j<16;j++){
      const a=j*Math.PI/8;
      roof(u+10.92*Math.cos(a),v+10.92*Math.sin(a),h);
    }
    const shoulder=+(h-7.46-(h-7.46-8.26)*(floors===35?3:4)/(floors-2)).toFixed(2);
    const offset=floors===50?19.86:floors===45?17.43:18.88;
    for(const sign of [-1,1]){
      roof(offset*sign,-8.28,shoulder+1.98+.064);
      if(floors===50||floors===45)roof(6.23*sign,21.67,shoulder+1.76+.064);
      else roof(4.19*sign,17.21,h-7.46+1.11+.064);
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
      close(ray(p.clone().setY(e.y+8),new Vector3(0,-1,0)).y,top,.08);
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
    close(actor.distanceTo(pane),.36,.008);
    assert.ok(actor.clone().sub(pane).dot(dir)<0);
  }
} finally {
  lm?.dispose();
  restore();
}
console.log('[PASS] Jayang-dong Star City, fitted entrances, stepped roofs and lift landings');
