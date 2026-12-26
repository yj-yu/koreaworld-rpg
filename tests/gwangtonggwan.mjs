// Exercise the real lot, worker, signs, floor and streamed landmark together.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {Scene,Raycaster,Vector3} from 'three';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';
import {verifyGlbBuffer} from '../scripts/lib/glb-watermark.mjs';
import {heightAt} from '../scripts/bake-props.mjs';
import '../scripts/lib/world-static.mjs';
import {decodeChunk,decodeTerrainOverview,ROOF_PALETTE} from '../src/chunk-format.js';
import {ChunkCollider,pointInPoly} from '../src/streamer.js';
import {fitLots} from '../src/station-spans.js';
import {planChunkSigns} from '../src/signs.js';
import {loadWorkerData} from '../src/worker-init-data.js';
import {clearDoors} from './helpers/clear-doors.mjs';
import {localLandmarkFiles} from './helpers/landmark-meshes.mjs';

const read=p=>readFileSync('public/'+p);
const json=p=>JSON.parse(read(p+'.json'));
const raw=p=>Uint8Array.from(read('chunks/'+p+'.bin')).buffer;
const id='gwangtonggwan',key='0,-1',name='광통관',index=237;
const map=json('chunks/manifest'),catalog=json('data/landmarks-meta');
const meta=catalog.meta.filter(m=>m.id===id || m.name===name);
assert.equal(meta.length,1);
const [site]=meta;
assert.equal(site.id,id);
assert.ok(site.inline && site.approxDims && site.approxFacade && site.far);
assert.equal(json('i18n/en')[site.name],'Gwangtonggwan');
const source=JSON.parse(readFileSync('contributions/assets/'+id+'.json'));
assert.deepEqual(source.origin,[site.lon,site.lat]);
assert.deepEqual(source.files,[site.glb]);
const bytes=read(site.glb),stats=inspectGlb(bytes);
assert.ok(verifyGlbBuffer(bytes).passed);
assert.equal(stats.drawCalls,1);
assert.ok(stats.tris<=10000 && bytes.length<480*1024 && gzipSync(bytes).length<188*1024);
assert.deepEqual(stats.textures.map(t=>[t.w,t.h]),[[512,256]]);

const buffer=raw('c_0_-1'),{buildings}=decodeChunk(buffer),lot=buildings[index];
assert.equal(createHash('sha256').update(JSON.stringify(lot)).digest('hex'),
  'bbaed8401925816349afe21939e0a90f1ee144bdf9be5e6dc482854cb457cfec');
const fitted=map.roofParts[key],spec=fitted[index];
const work=buildings.slice();
assert.equal(fitLots(work,fitted)[index].replaced,0xff1);
assert.deepEqual(work[index],{...lot,h:6.5,hEst:1});
for(const change of [{height:7.1},{corners:21},{deck:7}]){
  assert.ok(!fitLots(buildings.slice(),{[index]:{...spec,...change}})[index]);
}
const pins=map.namedBuildings.filter(r=>r[3]===name);
assert.equal(pins.length,1);
const [[x,z,h,,X,Z]]=pins;
assert.ok(pointInPoly(x,z,lot.pts) && !pointInPoly(X,Z,lot.pts));
assert.equal(h,Math.round(site.h));
assert.deepEqual(spec.porch,[X,Z,2.7]);
const {tables,bldgColors,signFaces}=await loadWorkerData(p=>p);
let result;
const selfBefore=globalThis.self;
globalThis.self={postMessage(m){result=m;}};
await import('../src/chunk-worker.js');
await self.onmessage({data:{type:'init',tables,bldgColors,roofPalette:ROOF_PALETTE,
  overview:decodeTerrainOverview(raw('terrain_overview'))}});
async function build(roofParts){
  await self.onmessage({data:{type:'build',lod:'near',key,buffer,
    demBuf:raw('height_0_-1'),roofParts}});
  assert.equal(result.type,'built',result.message);
  return result;
}
const before={...fitted};
delete before[index];
const original=await build(before),tile=await build(fitted);
if(selfBefore===undefined)delete globalThis.self;
else globalThis.self=selfBefore;
assert.deepEqual(tile.roadSegs,original.roadSegs);
assert.deepEqual(tile.road.pos,original.road.pos);
const doors=tile.coll.filter(b=>b.fittedRoof && b.porch?.[0]===X && b.porch[1]===Z);
assert.equal(doors.length,1);
const [door]=doors;
assert.deepEqual(Array.from(door.pts),Array.from(lot.pts));
assert.ok(door.glassLobby);
const signs=planChunkSigns(json('chunks/s_0_-1'),{blds:tile.coll,shop:tile.shop,
  pip:pointInPoly,heightAt,signFaces:signFaces.get(key),signMountCm:map.signMountCm?.[key]});
assert.ok(!signs.some(([face])=>face[11]===door));
clearDoors(key,tile,doors,pins,true);

const collider=new ChunkCollider(),restore=localLandmarkFiles(),local=globalThis.fetch;
globalThis.fetch=async f=>(f.url??f)==='data/landmarks-meta.json'?Response.json({...catalog,meta}):local(f);
let manager,quality=1;
try{
  const {createLandmarkManager}=await import('../src/landmarks/index.js');
  manager=createLandmarkManager({scene:new Scene(),coll:collider,origin:map.origin,heightAt,
    hasTerrainAt:()=>true,nearScale:()=>quality,mergeParts:()=>true});
  const entry=manager.get(id);
  await manager.ensureNear(entry);
  manager.update(entry);
  const close=(a,b,d=.004)=>assert.ok(Math.abs(a-b)<d,a+' vs '+b);
  close(entry.x,x); close(entry.z,z); close(entry.y,heightAt(x,z));
  entry.nearGroup.updateMatrixWorld(true);
  const meshes=[];
  entry.nearGroup.traverse(o=>{if(o.isMesh)meshes.push(o);});
  assert.equal(meshes.length,1);
  const [{geometry,material,userData}]=meshes;
  assert.ok(material.emissiveMap && geometry.attributes.uv1);
  manager.setTod({id:'noon'});
  const dark=material.emissiveIntensity;
  manager.setTod({id:'night'});
  assert.ok(material.emissiveIntensity>dark);
  manager.setTod({id:'noon'});
  assert.equal(material.emissiveIntensity,dark);
  const c=Math.cos(entry.ry),s=Math.sin(entry.ry);
  const at=(u,v,y)=>new Vector3(441.95+c*u+s*v,entry.y+y,-132.85+c*v-s*u);
  const inward=new Vector3(c,0,-s),down=new Vector3(0,-1,0);
  function hit(p,d){
    const first=new Raycaster(p,d).intersectObjects(meshes)[0];
    assert.ok(first,'uncovered surface '+p.toArray());
    return first.point;
  }
  function depth(v,y){
    const p=at(-5,v,y);
    return 5-hit(p,inward).distanceTo(p);
  }
  const ground=heightAt(X,Z)-entry.y;
  for(const chunk of [null,tile.coll]){
    collider.setChunk(key,chunk);
    for(const v of [-.59,0,.59]){
      for(let i=0;i<=20;i++){
        const p=at(-5.63+i*.251,v,0);
        assert.ok(!collider.push(p,.35,heightAt(p.x,p.z)+.9),'walk to front door');
      }
      const p=at(-.112,v,1.85);
      assert.ok(collider.push(p,.35,p.y));
    }
    // Cross both projecting pavilions without entering the building.
    for(let i=-68;i<=68;i++){
      const p=at(-3.34,.25*i,0);
      assert.ok(!collider.push(p,.35,heightAt(p.x,p.z)+.4),'pavement');
    }
  }
  const base=userData.standardCount/3;
  assert.ok(base>0 && base<stats.tris);
  for(const [scale,d,n] of [[1,4,stats.tris],[1,205,base],[1,875,0],[.6,2,base],[1,2,stats.tris]]){
    quality=scale;
    manager.update({x:entry.x+d,z:entry.z});
    assert.equal(entry.nearGroup.visible,!!n);
    assert.equal(entry.farMesh.visible,!n);
    if(!n)continue;
    assert.equal(Math.min(geometry.drawRange.count,geometry.index.count)/3,n);
    close(depth(.563,ground+.37),.081);
    close(depth(.563,ground+1.42),.081);
    close(depth(1.2,ground+1.42),.506);
    for(const v of [-1.659,0,1.659]){
      close(depth(v,7.71),.054);
      close(depth(v,8.551),.054);
      assert.ok(depth(v,8.881)>.17);
    }
    for(const v of [-8.01,-4.979,4.979,8.01]){
      close(depth(v+.26,7.74),.054);
      assert.ok(depth(v+.26,8.669)>.24);
      close(depth(v+.26,3.19),.054);
    }
    for(const [u,v] of [[.997,-12.846],[1.092,12.661],[6.381,0],[9.931,-2.8],[27,-6.43]]){
      const p=at(u,v,22);
      const y=hit(p,down).y;
      close(collider.roofAt(p.x,p.z,Infinity),y,.12);
    }
  }
  console.log(id,{draws:stats.drawCalls,standard:base,near:stats.tris,bytes:bytes.length,gzip:gzipSync(bytes).length});
}finally{
  manager?.dispose();
  restore();
}
