import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { Raycaster, Vector3, Box3 } from 'three';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';
import { decodeChunk, decodeHLOD, decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { loadWorkerData } from '../src/worker-init-data.js';
import { ChunkCollider, pointInPoly } from '../src/streamer.js';
import { planChunkSigns } from '../src/signs.js';
import { sliverReason } from '../src/footprint-metrics.js';
import { centresOverlap, carriageIndex, carriageFraction, isHiddenFootprint } from '../scripts/lib/carriageway-buildings.mjs';
import { fit, survey, parcel, skyline, X, Y, Z, local, world, ground, propRows, propTile } from '../scripts/fit-grand-central.mjs';

const read=name=>readFileSync(new URL('../public/'+name,import.meta.url));
const json=name=>JSON.parse(read(name+'.json'));
const buf=name=>Uint8Array.from(read('chunks/'+name+'.bin')).buffer;
const entries=json('data/landmarks-meta').meta.filter(m=>m.id==='grand-central');
const [meta]=entries;
assert.equal(entries.length,1);
assert.equal(json('i18n/en')[meta.name],'Grand Central');
assert.ok(meta.approxDims && meta.approxFacade && !meta.far && meta.inline && !meta.coll.length);
const manifest=json('chunks/manifest'), {kx,kz,lat,lon}=manifest.origin;
assert.ok(Math.abs((meta.lon-lon)*kx-X)<.001 && Math.abs((lat-meta.lat)*kz-Z)<.001);
assert.ok(Math.abs(json('data/world-static').landmarkDemY[meta.id]+meta.yOff-Y)<.001);
assert.ok(Math.abs(ground(X,Z)+meta.yOff-Y)<.001);
const glb=read(meta.glb), model=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
const draws=model.meshes.flatMap(m=>m.primitives);
const tris=draws.reduce((s,p)=>s+model.accessors[p.indices].count/3,0);
assert.ok(glb.length<=189000 && draws.length===2 && tris<=7600);
const [glass]=model.materials.filter(m=>m.emissiveTexture);
assert.ok(glass.extras.receiveShadow && glass.pbrMetallicRoughness.baseColorTexture.index!==glass.emissiveTexture.index);
assert.ok(model.extensionsRequired.includes('EXT_meshopt_compression'));
const meshes=await landmarkMeshes(meta);
const bounds=new Box3();
for (const m of meshes) bounds.expandByObject(m,true);
assert.ok(Math.abs(bounds.max.y-meta.h)<.02);
const ray=new Raycaster();
function relief(x,z,nx,nz,y,dist=1) {
  ray.set(new Vector3(x-X+nx*dist,y-Y,z-Z+nz*dist),new Vector3(-nx,0,-nz));
  ray.far=dist+.1;
  const hit=ray.intersectObjects(meshes,false)[0];
  return hit ? dist-hit.distance : -Infinity;
}

function frontage() {
  let probes=0;
  for (const [id,avoid] of [[173,[1]],[196,[2,5]],[249,[1,3]],[253,[6]]]) {
    const {p,gradeCm}=survey.next[id];
    for (let i=0;i<p.length/2;i++) {
      if (avoid.includes(i)) continue;
      const x=p[i*2],z=p[i*2+1],k=(i*2+2)%p.length, dx=p[k]-x,dz=p[k+1]-z;
      const len=Math.hypot(dx,dz), nx=dz/len,nz=-dx/len;
      const row=gradeCm[i];
      for (let j=0;j<row.length;j++) {
        const g=ground(x+dx*j/row.length,z+dz*j/row.length);
        assert.ok(Math.abs(g-row[j]/100)<.0051,'review base elevation');
      }
      for (let j=.34;j<len-.21;j+=.81) {
        const u=x+j*dx/len,v=z+j*dz/len, y=ground(u,v);
        for (const h of [.05,1.6,2.63]) {
          const d=relief(u,v,nx,nz,y+h);
          assert.ok(d>.03 && d<.082,'review grade on '+[id,i,j,h,d]);
          probes++;
        }
      }
    }
  }
  return probes;
}
const probes=frontage();
assert.ok(probes>=1170);

const versions=Object.entries(survey.old).map(([key,rows])=>{
  const raw=read('chunks/c_'+key+'.bin'), {before,after}=parcel(raw);
  assert.ok(raw.equals(after));
  const a=decodeChunk(before),b=decodeChunk(after);
  assert.equal(before.length,after.length);
  assert.deepEqual(a.roads,b.roads);
  assert.equal(a.buildings.length,b.buildings.length);
  const ids=new Set(rows.map(r=>r[0]));
  const arch=read('data/arch-inst/'+key+'.bin');
  for (let k=48;k<arch.length;k+=28) assert.ok(!ids.has(arch.readUInt16LE(k+26)));
  for (const [i,item] of b.buildings.entries()) {
    if (!ids.has(i)) assert.deepEqual(item,a.buildings[i]);
    else if (key==='-1_1' && survey.next[i]) {
      assert.ok(!isHiddenFootprint(item.pts) && item.k===3);
      assert.equal(sliverReason(item.pts,item.h),null,'narrow fragment at '+i);
    } else assert.ok(isHiddenFootprint(item.pts),'archived wall at '+key+'/'+i);
  }
  assert.ok(parcel(before).after.equals(raw));
  assert.ok(parcel(after).before.equals(before));
  return {key,ids,before,after,decoded:b};
});
// Phone home listings use manifest.namedBuildings. No listing, saved
// place or alternate landmark belongs to these obsolete footprints.
for (const [x,z] of [...manifest.namedBuildings,...manifest.places.map(p=>[p.x,p.z])]) {
  const [u,v]=local(x,z);
  assert.ok(u< -65 || u>35 || Math.abs(v)>38,'review address on this block');
}
const [home,edge]=versions;
assert.equal(home.ids.size,44);
// Audit a real archived building inside the west wing. The same centre
// must still be reported for a real kiosk, even one only 10 cm across.
function region(P) {
  let x=0,z=0;
  for (let i=0;i<P.length;i+=2) { x+=P[i]; z+=P[i+1]; }
  return {P,cx:2*x/P.length,cz:2*z/P.length};
}
const west=region(home.decoded.buildings[196].pts);
const removed=region(home.decoded.buildings[176].pts);
const {cx:px,cz:pz}=removed;
assert.ok(pointInPoly(px,pz,west.P));
const narrow=region([px,pz,px+.1,pz,px+.1,pz+.1,px,pz+.1]);
for (const pair of [[west,removed],[removed,west]]) assert.ok(!centresOverlap(...pair));
for (const pair of [[west,narrow],[narrow,west]]) assert.ok(centresOverlap(...pair));
assert.deepEqual([...edge.ids],[78]);
const grid=carriageIndex(versions.map(v=>v.decoded.roads));
for (const id of Object.keys(survey.next))
  assert.equal(carriageFraction(grid,home.decoded.buildings[id].pts),0);
const centers=decodeHLOD(buf('hlod')).filter(b=>{
  const [u,v]=local(b.cx,b.cz);
  return Math.abs(u)<35 && Math.abs(v)<26;
});
assert.deepEqual(centers,skyline(home.decoded.buildings));
for (const [i,[u,v]] of [[-19.625,0],[0,-.25],[19.625,0]].entries()) {
  const b=centers[i], [x,z]=world(u,v);
  assert.ok(Math.hypot(b.cx-x,b.cz-z)<.04 && b.kind===3);
}
assert.equal(manifest.chunks['-1,1'].maxH,Math.round(Math.max(...home.decoded.buildings.map(b=>b.h))));
assert.equal(manifest.stats.hlodBytes,manifest.hlod.bytes);
assert.equal(manifest.stats.initialBootBytes,manifest.stats.initial3x3Bytes+manifest.stats.initialTerrainBytes+manifest.hlod.bytes);
const current=json('chunks/bake_-1_0'), former=propRows(current,true,true);
assert.equal(former.length-current.length,14);
assert.equal(new Set(survey.props.map(r=>r[0])).size,14);
assert.deepEqual(propRows(former,false,false),current);
assert.deepEqual(propTile(json('chunks/bake')),current);

// An old house used to suppress the procedural pavement or kerb at the
// edge of this block. All carriageways and every prior vertex survive.
function pavement(old,now) {
  if (isDeepStrictEqual(old,now)) return;
  const samples = road=>Array.from(road.detail,(d,i)=>[road.pos[3*i],road.pos[3*i+1],road.pos[3*i+2],d]);
  const left=new Set(samples(old).map(r=>r.join())), next=samples(now);
  const right=new Set(next.map(r=>r.join()));
  for (const row of left) assert.ok(right.has(row),'lost road vertex '+row);
  for (const row of next) if (!left.has(row.join())) {
    const [x,,z,d]=row,[u,v]=local(x,z);
    assert.ok(Math.abs(d)===1 && u>=-69 && u< -26 && v> -43 && v<49,'unexpected change at '+row);
  }
}

async function stream() {
  const saved={fetch,self:globalThis.self}, collider=new ChunkCollider(), shops=[];
  try {
    globalThis.fetch=async p=>p.endsWith('.json') ? Response.json(JSON.parse(read(p))) : new Response(null,{status:404});
    const {tables,bldgColors,signFaces,treeClear}=await loadWorkerData(p=>p);
    let result;
    globalThis.self={postMessage:m=>{result=m;},location:{href:new URL('../src/chunk-worker.js',import.meta.url).href}};
    await import('../src/chunk-worker.js');
    self.onmessage({data:{type:'init',tables,bldgColors,treeClear,overview:decodeTerrainOverview(buf('terrain_overview')),roofPalette:ROOF_PALETTE}});
    for (const [index,snapshot] of versions.entries()) {
      const {key,ids}=snapshot,ck=key.replace('_',',');
      const demBuf=buf('height_-1_'+index),extraDemBufs=[buf('height_-1_'+(1-index))];
      function build(state) {
        const data=snapshot[state];
        const owners=new Map(decodeChunk(data).buildings.map((b,i)=>[b.pts.join(),i]));
        self.onmessage({data:{type:'build',lod:'near',buffer:Uint8Array.from(data).buffer,demBuf,extraDemBufs}});
        assert.equal(result.type,'built',result.message);
        const {coll,shop}=result;
        const plan=maxSigns=>planChunkSigns(json('chunks/s_'+key),{
          blds:coll,shop,pip:pointInPoly,heightAt:ground,maxSigns,signFaces:signFaces.get(ck)
        }).map(([f,t,half,,low,high,style,cat,name])=>({
          id:owners.get(f[11].pts.join()),name,style,cat,x:f[0]+f[8]*t,z:f[1]+f[9]*t,
          nx:f[6],nz:f[7],half,low,high
        }));
        return {built:result,normal:plan(1200),mobile:plan(400)};
      }
      const a=build('before'),b=build('after');
      for (const k of ['roadSegs','trees0Mats','trees1Mats']) assert.ok(isDeepStrictEqual(a.built[k],b.built[k]),key+' '+k);
      pavement(a.built.road,b.built.road);
      collider.setChunk(ck,b.built.coll,b.built.bounds);
      collider.setRoad(ck,b.built.road,b.built.roadSegs);
      const external=row=>!ids.has(row.id);
      for (const level of ['normal','mobile']) {
        assert.deepEqual(a[level].filter(external),b[level].filter(external));
        const active=rows=>rows.filter(r=>!external(r) && r.style!==5).map(r=>[r.name,r.style,r.cat]);
        const labels=active(b[level]);
        assert.deepEqual(labels,active(a[level]));
        assert.equal(labels.filter(r=>r[1]===1).length,index?0:level==='normal'?19:7);
        if (!index && level==='normal') assert.deepEqual(labels.filter(r=>r[1]===7).map(r=>r[0]),['SG타워']);
      }
      shops.push(...b.normal.filter(r=>!external(r)));
    }
  } finally { Object.assign(globalThis,saved); }
  return {collider,shops};
}

const {collider,shops}=await stream();
function clear(x,z) {
  return !collider.hits({x,z},.38) && !collider.inTrafficLane(x,z,ground(x,z));
}
for (const sign of shops) {
  const {id,name,style,x,z,nx,nz,half,low,high}=sign;
  assert.ok(survey.next[id]);
  if (style!==5) {
    for (const r of [.7,1.25,2,3.25]) {
      const a=x+r*nx,b=z+r*nz;
      assert.ok(clear(a,b) && low<ground(a,b)+7,'shop approach '+name+' '+r);
    }
  }
  // The kiosk retains its original worker presentation. Glass is fitted
  // only to the two wings, gallery and projecting entrance.
  if (id===185) continue;
  for (let i=-5;i<=5;i++) for (let j=0;j<3;j++) {
    const u=i*(style===5?.006:half*.198), y=low+(high-low)*(.04+j*.46);
    const d=relief(x-u*nz,z+u*nx,nx,nz,y);
    assert.ok(d>.026 && d<.085,'intrusion at '+[name,style,i,j,d]);
  }
}

for (const [u,v,y] of [[-19,0,164.58],[19,0,164.58],[0,0,156],[-40,16,50.54],[-63,-3,44.91]]) {
  const [x,z]=world(u,v);
  assert.ok(collider.hits({x,z},.4));
  assert.ok(Math.abs(collider.roofAt(x,z,Infinity)-y)<.05);
}
for (const sign of [-1,1]) for (let v=11;v<32;v+=.65) for (let u=-3.9;u<4;u+=1.3) {
  const [x,z]=world(u,sign*v);
  assert.ok(clear(x,z) && collider.roofAt(x,z,Infinity)===-Infinity);
}

// Test the west forecourt against the exact terrain rather than the coarse
// building anchor. No obstacle or vehicle-lane replacement is allowed here.
let paving=0;
for (let v=-26.73;v<25.6;v+=1.05) for (let u=-60.32;u<(v<12.8?-34.65:-46.3);u+=1.05) {
  const [x,z]=world(u,v);
  assert.ok(!collider.inTrafficLane(x,z,ground(x,z)) && !collider.hits({x,z},.15),'road in court '+[u,v]);
  const g=ground(x,z)-Y;
  ray.set(new Vector3(x-X,g+1,z-Z),new Vector3(0,-1,0));
  ray.far=1.05;
  const hit=ray.intersectObjects(meshes,false)[0];
  assert.ok(hit && hit.distance>.965 && hit.distance<.98,'verify stone paving '+[u,v,hit?.distance]);
  paving++;
}
assert.ok(paving>1000);
const cast=(u,v,du,dv,h,dist=1)=>{
  const [x,z]=world(u,v), [a,b]=world(u+du,v+dv);
  return relief(x,z,a-x,b-z,Y+h,dist);
};
// The end grid projects ahead of the window. A full lit bay remains
// between successive vertical members. Roof heights agree with physics.
for (const side of [-1,1]) {
  const x=34.4*side;
  for (const h of [27.4,76.7,108]) {
    for (let j=1;j<=12;j++) {
      const mid=51.5*(j/13-.5),edge=51.5*((j-.5)/13-.5);
      const d=cast(x,mid,side,0,h),r=cast(x,edge,side,0,h);
      assert.ok(d>.16 && d<.19 && r>.31 && r<.38,'coffer relief at '+[side,h,j]);
    }
  }
  for (const f of [-1,1]) {
    const d=cast(side*18.25,f*25.75,0,f,49.18);
    assert.ok(d>.13 && d<.32);
  }
}
for (const [u,v,d,y] of [[-46,19.5,-1,5.55],[34.4,20.02,1,15.7]]) {
  for (const t of [-2,0,2]) {
    const p=cast(u,v+t,d,0,y,3);
    assert.ok(p>2.3 && p<2.55,'canopy name has a clear face');
  }
}
assert.ok(meta.emissiveNight>.65 && meta.emissiveNight<=.9);
assert.deepEqual(fit(),[]);
console.log('Grand Central', {signs:shops.length, probes,paving,tris,bytes:glb.length});
