// Exercise the signed cladding in the actual chunk, including the two
// shop signs, their projecting blade and the adjoining glazed bridge.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Raycaster,Vector3} from 'three';
import sharp from 'sharp';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';
import {avenuelSite} from '../scripts/gen-avenuel-main.mjs';
import {heightAt} from '../scripts/bake-props.mjs';
import {decodeChunk,decodeHLOD,decodeTerrainOverview,ROOF_PALETTE} from '../src/chunk-format.js';
import {ChunkCollider,pointInPoly} from '../src/streamer.js';
import {planChunkSigns} from '../src/signs.js';
import {loadWorkerData} from '../src/worker-init-data.js';
import {landmarkMeshes} from './helpers/landmark-meshes.mjs';

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url));
const json=f=>JSON.parse(read(f+'.json')),buf=f=>Uint8Array.from(read(f)).buffer;
const manifest=json('chunks/manifest'), o=manifest.origin;
const world=json('data/world-static'), doc=json('data/landmarks-meta');
const id='avenuel-main',path='models/heroes/'+id+'.glb';
const records=doc.meta.filter(m=>m.id===id || m.name==='에비뉴엘 본점' || m.glb===path);
assert.equal(records.length,1);
const [hero]=records;
assert.equal(json('i18n/en')[hero.name],'Avenuel Main Store');
assert.ok(hero.inline && hero.approxDims && hero.approxFacade && !hero.far && !doc.farShapes[id]);
assert.deepEqual(hero.coll,[]);
assert.ok(!world.heroLandmarks.some(b=>b.id===id));
const anchor=m=>new Vector3((m.lon-o.lon)*o.kx,world.landmarkDemY[m.id],(o.lat-m.lat)*o.kz);
const {x,z,dem,p,high}=avenuelSite(), origin=anchor(hero);
assert.ok(origin.distanceTo(new Vector3(x,dem,z))<.001 && Math.abs(high-hero.h)<.001);

const key='0,0',buffer=buf('chunks/c_0_0.bin'),demBuf=buf('chunks/height_0_0.bin');
const {pts,h}=decodeChunk(buffer).buildings[115];
const far=decodeHLOD(buf('chunks/hlod.bin')).filter(b=>Math.hypot(b.cx-x,b.cz-z)<1);
assert.ok(far.length===1 && Math.abs(far[0].h-h)<.01);
assert.ok(!json('data/tower-names').some(([u,v])=>pointInPoly(u,v,pts)));
const arch=read('data/arch-inst/0_0.bin');
assert.equal(arch.toString('ascii',0,4),'ARCH');
for(let i=48;i<arch.length;i+=28)assert.notEqual(arch.readUInt16LE(i+26),115);
const {self:prevSelf,fetch:prevFetch}=globalThis;
let built,worker;
try{
  globalThis.fetch=async f=>f.endsWith('.json')?Response.json(JSON.parse(read(f))):new Response(null,{status:404});
  worker=await loadWorkerData(p=>p);
  globalThis.self={postMessage:m=>{built=m;}};
  await import('../src/chunk-worker.js');
  self.onmessage({data:{type:'init',grid:manifest.grid,overview:decodeTerrainOverview(buf(manifest.terrain.overview)),
    tables:worker.tables,roofPalette:ROOF_PALETTE,bldgColors:worker.bldgColors}});
  self.onmessage({data:{type:'build',lod:'near',buffer,demBuf}});
}finally{
  if(prevSelf===undefined)delete globalThis.self;else globalThis.self=prevSelf;
  globalThis.fetch=prevFetch;
}
const owners=built.coll.filter(b=>b.pts && pointInPoly(324,254,b.pts));
assert.equal(owners.length,1);
const [body]=owners;
assert.deepEqual(Array.from(body.pts),p.flat());
assert.ok(Math.abs(body.top-dem-high)<.003);
const coll=new ChunkCollider();
coll.setChunk(key,built.coll);
coll.setRoad(key,built.road,built.roadSegs);
assert.equal(coll.roofAt(324,254,Infinity),body.top);
assert.equal(coll.kindAt(322.7,303.3),1);

const glb=read(path),stats=inspectGlb(glb),meshes=await landmarkMeshes(hero);
assert.ok(stats.drawCalls===2 && stats.tris<8200 && stats.bytes<216*1024);
assert.deepEqual(stats.textures.map(t=>[t.w,t.h]),[[1024,512]]);
const adjacent=built.coll.filter(b=>b!==body && b.pts && b.x1>body.x0-2 && b.x0<body.x1+2 &&
  b.z1>body.z0-2 && b.z0<body.z1+2);
function vertices(parts,check){
  const v=new Vector3();
  for(const m of parts){
    const a=m.geometry.attributes.position;
    for(let i=0;i<a.count;i++) check(v.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld));
  }
}
let low=Infinity,top=-Infinity;
vertices(meshes,v=>{
  low=Math.min(low,v.y);top=Math.max(top,v.y);
  assert.ok(Math.hypot(v.x,v.z)<hero.r);
  for(const b of adjacent)if(v.y+dem<=b.top)assert.ok(!pointInPoly(v.x+x,v.z+z,b.pts),'other building');
});
assert.ok(low>=2.97 && Math.abs(top-high)<.004);
const main=doc.meta.find(m=>m.id==='sogong-lotte'), shift=anchor(main);
vertices(await landmarkMeshes(main),v=>assert.ok(!pointInPoly(v.x+shift.x,v.z+shift.z,pts),'Lotte main overlap'));

// Use the real north end of the glass footbridge and its two skewed
// attachment corners. The additional frames must stay behind its collar.
function edge(i){
  const [u,v]=p[i], [a,b]=p[i+1], start=new Vector3(u-x,0,v-z);
  const along=new Vector3(a-u,0,b-v).normalize(),n=new Vector3(along.z,0,-along.x);
  const point=(t,y,d)=>start.clone().setY(y).addScaledVector(along,t).addScaledVector(n,d);
  const probe=(t,y)=>new Raycaster(point(t,y,2),n.clone().negate(),0,2).intersectObjects(meshes,false)[0];
  return {start,along,n,point,probe};
}
const south=edge(23),east=edge(22);
const bridge=doc.meta.find(m=>m.id==='namdaemun-skybridge'), delta=anchor(bridge).sub(origin);
const ends=[];
vertices(await landmarkMeshes(bridge),v=>{
  const r=v.add(delta).sub(south.start);
  // The collar extends 6 cm into the original structural wall.
  if(Math.abs(r.dot(south.n)+.06)<.012)ends.push(r.dot(south.along));
});
const a=Math.min(...ends),b=Math.max(...ends);
assert.ok(Math.abs(a-17.37)<.04 && Math.abs(b-22.75)<.04,'bridge reaches both corners '+[a,b]);
for(const t of [a+.025,(a+b)/2,b-.025]){
  for(const y of [72.96,74.65,76.48]){
    const hit=south.probe(t,y-dem);
    assert.ok(hit && hit.distance>1.4 && hit.distance<1.88,'open gap or projection into the bridge');
  }
}
for(const side of [east,south])for(let i=1;i<=40;i++){
  const r=side.point(i,0,1).add(origin);
  assert.ok(!coll.push({x:r.x,z:r.z},.35,heightAt(r.x,r.z)+.5),'blocked sidewalk near '+[r.x,r.z]);
}

let signs=0;
for(const maxSigns of [400,1200]){
  const ctx={shop:built.shop,blds:built.coll,heightAt,pip:pointInPoly,maxSigns,signFaces:worker.signFaces.get(key)};
  const names=new Set();
  for(const [f,t,hw,,lo,hi,floor,,name] of planChunkSigns(json('chunks/s_0_0'),ctx)){
    const u=f[0]+f[8]*t, v=f[1]+f[9]*t;
    if(!pointInPoly(u-f[6]*.18,v-f[7]*.18,pts))continue;
    names.add(name);signs++;
    const n=new Vector3(f[6],0,f[7]), inward=n.clone().negate();
    for(const k of [-.97,0,.97])for(const q of [.05,.5,.95]){
      const s=k*(floor===5 ? .035:hw);
      const start=new Vector3(u+f[8]*s-x,lo+(hi-lo)*q-dem,v+f[9]*s-z).addScaledVector(n,.6);
      const hits=new Raycaster(start,inward,0,floor===5 ? .48:.58).intersectObjects(meshes,false);
      assert.equal(hits.length,0,'occluded '+name);
    }
  }
  assert.ok(names.has('타니애비뉴엘') && names.has('루이 비통 롯데'));
}
assert.ok(signs>=5,'missing projecting sign');

const glass=meshes.find(m=>m.material.emissiveMap);
assert.ok(glass.material.userData.receiveShadow && !glass.material.transparent);
assert.equal(glass.material.map.source,glass.material.emissiveMap.source);
assert.equal(glass.material.map.channel,0);
assert.equal(glass.material.emissiveMap.channel,1);
const end=glb.readUInt32LE(12)+20;
const data=JSON.parse(glb.subarray(20,end));
const view=data.bufferViews[data.images[0].bufferView],start=end+8+(view.byteOffset||0);
const pixels=await sharp(glb.subarray(start,start+view.byteLength)).removeAlpha().raw().toBuffer();
function colour(hit,night=true){
  assert.equal(hit?.object,glass);
  assert.ok(hit.uv.x<.5 && Math.abs(hit.uv1.x-hit.uv.x-.5)<.001);
  const uv=night ? hit.uv1:hit.uv;
  const i=(Math.floor(uv.y*512)*1024+Math.floor(uv.x*1024))*3;
  return Array.from(pixels.subarray(i,i+3));
}
const amber=colour(east.probe(4.7,3.46)),blue=colour(east.probe(16.7,7.38));
assert.ok(amber[0]>175 && amber[0]>amber[2]+60 && blue[2]>blue[0]+46,'warm screen / cool canopy');
const pier=east.probe(25.68,51.1), recess=east.probe(28.5,51.1);
assert.ok(pier.object!==glass && recess.object===glass && recess.distance-pier.distance>.39,
  'stone pier and inset paired windows');
const crown=south.probe(11,80.06);
assert.ok(colour(crown,false)[0]>173);
const lights=[];
for(let k=0;k<9;k++)for(let j=0;j<9;j++){
  const t=9.15+(j+.5)*(42.788-10.3)/9;
  const hit=south.probe(t,46.3+k*4.03);
  assert.ok(hit.distance>1.74 && hit.distance<1.77,'south office reveal');
  lights.push(colour(hit)[0]);
}
assert.ok(lights.filter(r=>r<40).length>30 && lights.filter(r=>r>100).length>10,'office contrast');
console.log(id,stats.tris,'triangles,',stats.bytes,'bytes,',lights.length,'offices,',
  signs,'sign placements, bridge seat',(b-a).toFixed(3),'m');
