// Dogok-dong. Test all six fitted lots across the two streaming tiles.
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
  ['tower-palace-a',{index:22,center:[6817.309,8615.032],south:true,
    landing:[0,-1.36,209.1],floors:59}],
  ['tower-palace-b',{index:20,center:[6779.085,8678.554],
    landing:[0,-1.36,233.8],floors:66}],
  ['tower-palace-c',{index:19,center:[6737.958,8744.442],
    landing:[0,-1.36,209.1],floors:59}],
  ['tower-palace-d',{index:21,center:[6660.345,8701.54],south:true,
    landing:[0,-11.96,153],floors:42}],
  ['tower-palace-e',{index:30,center:[6704.438,8544.122],
    landing:[0,0,191.1],floors:55}],
  ['tower-palace-f',{index:47,center:[6795.275,8498.552],
    landing:[0,0,191.1],floors:55,tile:'13_16'}],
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
  const {tables,bldgColors} = await loadWorkerData(p=>p);
  let tile;
  globalThis.self = {postMessage(m) { tile=m; }};
  await import('../src/chunk-worker.js');
  self.onmessage({data:{type:'init', tables, bldgColors, roofPalette:ROOF_PALETTE,
    overview:decodeTerrainOverview(raw('terrain_overview'))}});
  for(const k of ['13_17','13_16']){
    const key=k.replace('_',','),buffer=raw('c_'+k);
    const {buildings}=decodeChunk(buffer);
    await self.onmessage({data:{type:'build',lod:'near',key,buffer,
      demBuf:raw('height_6_8'),roofParts:map.roofParts[key]}});
    assert.equal(tile.type,'built',tile.message);
    coll.setChunk(key,tile.coll);
    const rows=JSON.parse(read('chunks/s_'+k+'.json'));
    const slots=planChunkSigns(rows,{blds:tile.coll,shop:tile.shop,pip:pointInPoly,heightAt});
    const pins=[],doors=[];
    for(const {id,name,h} of meta){
      const site=sites.get(id);
      if((site.tile??'13_17')!==k)continue;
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
    const dir=site.south?new Vector3(-s,0,-c):new Vector3(-c,0,s);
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
    if(floors===55){
      // Across the bearing of the diagonal steel platform. Sky remains
      // visible through both arcs, without an invisible square floor.
      for(const d of [-1,1]){
        roof(8*d,8*d,h);
        const free=point(7.75*d,-7.75*d,h);
        assert.ok(coll.roofAt(free.x,free.z,Infinity)<dest.y-3);
        roof(7.1*d,16.8*d,h-6.62+2.13+.064);
      }
    }else if(floors===42){
      roof(0,4,h-9.42+1.39);
      roof(-15.77,v,h-1.26+.064);
    }else{
      for(const d of [-1,1]){
        roof(6.63*d,9.48,h-6.33+1.28+.064);
        roof(12.11*d,v,h-1.26+.064);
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
} finally {
  lm?.dispose();
  restore();
}
console.log('[PASS] Dogok Tower Palace I and II, six entries, stepped crowns and lift landings');
