// The five Yeouido lots share a terrain tile but have separate street
// entrances, signs, walkable roofs, far proxies and lift stops.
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

// Two traverses in front of the actual shop walls. A dry surface return
// at the NE corner of Anchor One previously put the path 3 m uphill.
function promenade(x,z,yaw,start,end,v) {
  const c=Math.cos(yaw),s=Math.sin(yaw),heights=[];
  for(let a=start;a<=end;a+=.25){
    const u=x+c*a+s*v,w=z+c*v-s*a;
    const h=heightAt(u,w);
    if(heights.length)assert.ok(Math.abs(h-heights.at(-1))<.035,'steep forecourt at '+u+','+w);
    heights.push(h);
  }
  assert.ok(Math.max(...heights)-Math.min(...heights)<1.1);
}
promenade(-4300,4692,-.121,-21,3,-20);
promenade(-4565,4890,.664,-15,4,-10);

const sites = new Map([
  ['brighten-103',{key:'-9,9',index:49,center:[-4258.513,4664.938],height:157,
    landing:[7.4,11.4,151.6],floors:49,dir:[0,-1]}],
  ['brighten-101',{key:'-9,9',index:50,center:[-4205.209,4712.047],height:171.5,
    landing:[2.39,3.7,171.5],floors:49,dir:[1,0]}],
  ['brighten-102',{key:'-9,9',index:51,center:[-4255.615,4749.491],height:171.5,
    landing:[3.72,2.3,171.5],floors:49,dir:[0,1]}],
  ['yeouido-post-tower',{key:'-10,9',index:41,center:[-4564.611,4890.243],height:156.8,
    landing:[-16.25,12.65,154.78],floors:33,dir:[0,1],canopy:4.81}],
  ['anchor-one',{key:'-9,9',index:48,center:[-4300.013,4691.763],height:168,
    landing:[-2,-1.4,168],floors:32,dir:[1,0],canopy:2.97}],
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
  for(const {id,name} of meta){
    const {key,index,center:[cx,cz],height}=sites.get(id);
    const cell=key.replace(',','_'),buffer=raw('c_'+cell);
    const parcel=decodeChunk(buffer).buildings[index];
    close(parcel.h,6.5);
    assert.equal(parcel.hEst,1);
    const proxy=sky.filter(b=>Math.hypot(b.cx-cx,b.cz-cz)<.01);
    assert.equal(proxy.length,1);
    close(proxy[0].h,6.5);
    assert.ok(!labels.some(row=>row[7]===name && Math.hypot(row[0]-cx,row[1]-cz)<25));
    const pins=map.namedBuildings.filter(row=>row[3]===name);
    assert.equal(pins.length,1);
    sites.get(id).pin=pins[0];
    const [,,h,,x,z]=pins[0];
    assert.equal(h,Math.round(height));
    assert.ok(!pointInPoly(x,z,parcel.pts));
    await self.onmessage({data:{type:'build',lod:'near',key,buffer,
      demBuf:raw('height_-5_4'),roofParts:map.roofParts[key]}});
    assert.equal(tile.type,'built',tile.message);
    const doors=tile.coll.filter(b=>b.fittedRoof && b.porch && b.porch[0]===x && b.porch[1]===z);
    assert.equal(doors.length,1);
    clearDoors(key,tile,doors,pins,true);
    const rows=JSON.parse(read('chunks/s_'+cell+'.json'));
    const slots=planChunkSigns(rows,{blds:tile.coll,shop:tile.shop,pip:pointInPoly,heightAt});
    const tenants=new Set();
    for(const [f,t,hw,,,,level,,label] of slots){
      if(f[11]!==doors[0])continue;
      const u=(x-f[0])*f[8]+(z-f[1])*f[9];
      const d=Math.min(t+hw,Math.max(t-hw,u));
      const near=Math.hypot(f[0]+f[8]*d-x,f[1]+f[9]*d-z);
      assert.ok(near>=doors[0].porch[2]-.01,label+' crosses '+name);
      if(level===1)tenants.add(label);
    }
    const shops={
      'anchor-one':['브라이튼약국','고청담','FOURB 여의도'],
      'yeouido-post-tower':['여의도온누리약국','오슬로'],
    };
    for(const label of shops[id]??[])assert.ok(tenants.has(label),id+' lost '+label);
    coll.setChunk(key,tile.coll);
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
    const {landing:[u,v,h],pin:[,,,,X,Z],floors,dir:[dx,dz],canopy}=site;
    const e=lm.get(id),c=Math.cos(e.ry),s=Math.sin(e.ry);
    const point=(a,b,y=0)=>new Vector3(e.x+c*a+s*b,e.y+y,e.z+c*b-s*a);
    const dir=new Vector3(c*dx+s*dz,0,c*dz-s*dx);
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
    if(id==='anchor-one'){
      roof(-2,11,141.18);
      roof(13,3,161.1);
      roof(20.85,-4.96,143.394);
    }else if(id==='brighten-103'){
      roof(-9,-6,157);
      roof(18,1,151.6+.486);
      roof(-18,-14,151.6+.486);
      // The garden and its lights belong to the GLB. The lobby lift
      // must never be offered while standing next to a tree or pool.
      for(const [a,b] of [[-6.4,43.6],[0,58.7],[18.73,38.37],[27.48,55.4],[11.62,49.86]]){
        const q=point(a,b),ground=heightAt(q.x,q.z);
        close(coll.roofAt(q.x,q.z,Infinity),ground+(a===11.62?.18:.57),.005);
        assert.equal(roofStop(coll,q.x,q.z,ground),undefined);
      }
      for(const [a,b,x,z] of [[6.5,34.7,6.5,58],[17.2,62.1,17.2,44],[32.2,43.4,6.5,43.4]]){
        for(let j=0;j<=100;j++){
          const q=point(a+(x-a)*j/100,b+(z-b)*j/100);
          assert.ok(!coll.push(q,.38,heightAt(q.x,q.z)+.38),'blocked plaza approach');
        }
      }
    }else if(id.startsWith('brighten-')){
      roof(-13,4,166.1+.486);
      roof(12,18,166.1+.486);
      roof(14.21,3.6,166.1+2.61+.064);
    }else{
      roof(1,25,150.8);
      roof(-2.08,12.57,154.214);
      // A flat bounding box here would let the player stand well above
      // the rolled edge. Compare the mesh and the collider on each strip.
      for(let i=0;i<10;i++){
        const a=i*Math.PI/20,b=(i+1)*Math.PI/20;
        const z=-10.47-7.61*(1-(Math.sin(a)+Math.sin(b))/2);
        const y=9.42+26.4*(1-(Math.cos(a)+Math.cos(b))/2);
        const q=point(-5.7,z,y);
        const surface=ray(point(-5.7,z,200),new Vector3(0,-1,0)).y;
        // The upper slats project beyond almost vertical panes.
        if(i<8)close(surface,q.y,.06);
        else assert.ok(surface>=q.y);
        close(coll.roofAt(q.x,q.z,Infinity),surface,.068);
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
      const top=canopy==null?heightAt(X,Z)+4.27:e.y+canopy;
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
console.log('[PASS] Yeouido offices and residences, fitted entrances, stepped roofs and lift landings');
