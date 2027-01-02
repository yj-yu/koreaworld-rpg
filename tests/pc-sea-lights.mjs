// --terrain samples all source lighthouse owners. --islands additionally
// checks the optional local survey. --visit exercises private KWR layouts.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import * as THREE from 'three';
import {LIGHTS,SEEN,MOST,REACH,beams,heading,createSeaLights} from '../public/nature/sea-lights.js';
import {decodeSurfaceTile,sampleTri} from '../src/streamer.js';
import {encodeTerrainTile} from '../src/chunk-format.js';
import {tileSeaLights} from '../tools/pc/world/sea-lights.mjs';
import {manifest,openMap} from '../tools/pc/world/terrain.mjs';
import {landmarks,placements} from '../tools/pc/world/landmarks.mjs';
const opts=new Set(process.argv.slice(2)),temp=mkdtempSync(join(tmpdir(),'koop-beacons-'));
const bin=join(temp,'project');
const o=manifest.origin,sites=LIGHTS.map(l=>landmarks.find(r=>r.id===l[0]));
const xz=(lat,lon)=>[(lon-o.lon)*o.kx,(o.lat-lat)*o.kz];
const close=(a,b,e=1e-5)=>assert(Math.abs(a-b)<e,a+' != '+b);
const run=Date.UTC(2026,8,12,18,5,39,851);

function compile() {
  const include=fileURLToPath(new URL('../apps/unreal/Source/KOOPWorld/Public',import.meta.url));
  const code=`
#include "KoopSeaLights.h"
#include <cassert>
#include <iomanip>
#include <iostream>
#include <limits>
using namespace KoopSeaLights;
int main()
{
    static_assert(Most==${MOST} && Seen==${SEEN} && Reach==${REACH});
    assert(On(.15)==0. && On(.65)==1. && std::abs(On(.4)-.5)<1e-8);
    assert(On(std::numeric_limits<double>::quiet_NaN())==0.);
    Ray R{{0.,0.,122.},10.,0.,1,0,0};
    Selection A;
    A.Add(R,{Seen,0.,0.});
    assert(A.Count==0);
    A.Add(R,{Seen-.1,0.,8000.});
    A.Add(R,{});
    assert(A.Count==1);
    R.Lamp={4.,-3.,11.};R.Priority=2;
    Selection B=A;
    B.Add(R,{});
    B.Add(A.Rays[0],{});
    assert(B.Count==1 && B.Rays[0].Lamp.U==11.);
    R.Turn=0.;assert(!R.Valid());R.Turn=15.;
    R.Behind=1.;assert(!R.Valid());R.Behind=0.;
    R.Index=10000;assert(!R.Valid());R.Index=1;
    for (int I=0;I<120;++I) {
        auto C=B;
        C.Settle(A,1./60.);
        assert(C.Count==1 && C.Rays[0].Lamp.U>=11. && C.Rays[0].Lamp.U<=A.Rays[0].Lamp.U);
        assert(std::abs(C.Rays[0].Lamp.U-A.Rays[0].Lamp.U)<14.);
        assert(Heading(C.Rays[0],1000.)==Heading(B.Rays[0],1000.));
        A=C;
    }
    assert(A.Rays[0].Lamp.U==11.);
    Selection Full;
    for (int I=99;I>=0;--I) {R.Index=I;Full.Add(R,{});}
    assert(Full.Count==Most);
    for(int I=0;I<Most;++I) assert(Full.Rays[I].Index==I);
    for(int I:Indices) assert(I>=0 && I<VertexCount);
    std::cout<<std::setprecision(17);
    Point Eye;
    double Time;
    while(std::cin>>R.Lamp.N>>R.Lamp.E>>R.Lamp.U>>R.Turn>>R.Behind>>Eye.N>>Eye.E>>Eye.U>>Time) {
        assert(R.Valid());
        Vertex V[VertexCount];
        Project(R,Eye,Time,V);
        std::cout<<Heading(R,Time);
        for(const auto& Q:V) {
            assert(Q.P.Valid());
            std::cout<<' '<<Q.P.N<<' '<<Q.P.E<<' '<<Q.P.U<<' '<<Q.X<<' '<<Q.Y<<' '<<Q.Wide<<' '<<Q.Hit;
        }
        std::cout<<'\\n';
    }
}`;
  execFileSync(process.env.CXX||'c++',['-std=c++17','-O2','-Wall','-Wextra','-Werror','-I',include,
    ...opts.has('--sanitize')?['-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all']:[],
    '-x','c++','-','-o',bin],{input:code,stdio:['pipe','inherit','inherit']});
}

const north=v=>[-v.z,v.x,v.y];
// Independent evaluation in the original THREE coordinates, including
// the cross products that reverse handedness after conversion to UE.
function project(lamp,eye,angle) {
  const result=[angle],to=eye.clone().sub(lamp),away=to.length();
  to.divideScalar(Math.max(1,away));
  const dir=new THREE.Vector3(Math.sin(angle),-.004,-Math.cos(angle));
  const flat=new THREE.Vector2(to.x+1e-5,to.z+1e-5).normalize();
  const face=new THREE.Vector2(dir.x,dir.z).normalize().dot(flat);
  const hit=Math.exp(-Math.pow(Math.acos(Math.max(-1,Math.min(1,face)))/.085,2));
  for(const x of [0,1]) for(const y of [-1,0,1]) {
    const along=x*REACH,q=lamp.clone().addScaledVector(dir,along),wide=.9+along*.03;
    const side=dir.clone().cross(eye.clone().sub(q)).normalize();
    result.push(...north(q.addScaledVector(side,y*wide)),x,y*wide,wide,hit);
  }
  const right=new THREE.Vector3(0,1,0).cross(to).normalize(),up=to.clone().cross(right);
  const radius=(2.2+away*.011)*(.6+2.4*hit);
  for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
    const p=lamp.clone().addScaledVector(to,Math.min(3,away*.3))
      .addScaledVector(right,x*radius).addScaledVector(up,y*radius);
    result.push(...north(p),x,y,0,hit);
  }
  return result;
}
function direction() {
  const input=[],expected=[];
  for(const l of LIGHTS) for(const ray of beams(l)) {
    const [x,z]=xz(l[1],l[2]),lamp=new THREE.Vector3(x,l[7]+l[3]-1.6,z);
    for(const [time,delta,d] of [[run,0,500],[run+2211,.085,9000],[86399999,2,800],[86400000,-2,.4]]) {
      const angle=heading(time/1000%86400,ray.turn,ray.behind);
      const eye=lamp.clone().add(new THREE.Vector3(d*Math.sin(angle+delta),-20,-d*Math.cos(angle+delta)));
      input.push([...north(lamp),ray.turn,ray.behind,...north(eye),time].join(' '));
      expected.push(project(lamp,eye,angle));
    }
  }
  const out=execFileSync(bin,{input:input.join('\n')}).toString().trim().split('\n');
  assert.equal(out.length,input.length);
  for(const [j,row] of out.entries()) {
    const values=row.split(' ').map(Number);
    assert.equal(values.length,71);
    for(const [k,v] of values.entries()) close(v,expected[j][k],k%7===0?1e-5:.001);
  }
  console.log('[PASS]',expected.length,'source projections, grouped flashes, midnight, duplicate owners and height changes');
}

// Independent reference measurements in each authored model, before its
// landmark rotation, yOff and optional terrain height are applied.
const centres={
  dokdo:[.897,12.52,4.716],dodong:[3,12.539,-6.6],taeha:[0,17.05,0],
  marado:[0,29.535,0],sarabong:[-20.601,25.095,-4.399],chujado:[5.35,18.42,-3.8],
  hongdo:[0,7.53,0],gageodo:[0,5.92,0],mokpogu:[-5.998,36.9,-12.6],
  baekyado:[0,20.49,0],sorido:[0,7.275,0],odongdo:[0,24.165,0],
  somaemuldo:[0,14.075,0],yeongdo:[0,32.351,0],
  // scripts/lib/ulsan/lighthouses.mjs puts the optic at .59 of the pane
  // height and lowers the whole Ganjeolgot tower by 1.5 m.
  ganjeolgot:[20.8,13.16+1.75*.59-1.5,-1.3],
  ulgi:[0,19.2+2.05*.59,0],homigot:[0,24.59,0],jukbyeon:[0,13.685,0],
  mukho:[0,20.475,0],jumunjin:[0,11.26,0],ongdo:[-10.764,17.675,16.369],socheongdo:[3.05,15.615,2.55],
};
function checkLens(row,site) {
  const item=landmarks.find(t=>t.id===row.id),name=row.id.split('-')[1];
  const lens=new THREE.Vector3(...centres[name]).multiplyScalar(item.scale)
    .applyAxisAngle(new THREE.Vector3(0,1,0),item.ry);
  assert(row.resolved && row.mounted,'missing lantern '+row.id);
  const toleranceCm=name==='ganjeolgot'||name==='ulgi' ? .1 : 1;
  for(const [i,d] of north(lens).entries()) close(row.mounted[i],site.location[i]+d*100,toleranceCm);
}

function sourceLight(row,tx,tz,H) {
  const id=LIGHTS[row.index],scene=new THREE.Scene();
  const [x,z]=xz(id[1],id[2]),api=createSeaLights({THREE,xz,H},scene);
  try {
    api.tick(x,z,.15);assert(!api.mesh);
    api.tick(x,z,.65);
    const mesh=api.mesh,attr=mesh.geometry.getAttribute('aLit');
    assert(mesh.parent===scene && !mesh.castShadow && !mesh.receiveShadow);
    assert.equal(mesh.geometry.getIndex().count,18);
    assert.equal(mesh.geometry.getAttribute('aSea').count,10);
    const rays=[];
    for(let j=0;j<mesh.count;j++) {
      const p=mesh.instanceMatrix.array,dx=p[j*16+12]+mesh.position.x,dz=p[j*16+14]+mesh.position.z;
      if(Math.hypot(dx-x,dz-z)>.01) continue;
      for(const [u,v] of [[tz*1000-dz,row.location[0]/100],[dx-tx*1000,row.location[1]/100],[p[j*16+13],row.location[2]/100]]) close(u,v,.0001);
      close(attr.getX(j),row.turn);rays.push(attr.getY(j));
    }
    assert.equal(rays.length,row.behind.length);
    rays.forEach((v,i)=>close(v,row.behind[i],1e-6));
    api.tick(0,0,1);
    assert.equal(scene.children.length,0);
    api.tick(x,z,1);
    assert.equal(scene.children.length,1);
    api.tick(x,z,0);
    assert.equal(scene.children.length,0);
  } finally {api.dispose();}
}

async function fixtures() {
  assert.equal(await tileSeaLights(0,0,{get:()=>assert.fail('unrelated DEM')},o),undefined);
  let bytes=0,lights=0;
  for(const [index,l] of LIGHTS.entries()) {
    const {id,x,z,yOff,asset,ry,height,tile:[tx,tz]}=sites[index];
    assert.equal(id,l[0]);assert.equal(height,l[3]);
    assert.deepEqual([x,z],xz(l[1],l[2]));
    const ox=tx*1000,oz=tz*1000;
    const raw=encodeTerrainTile({tx,tz,heights:new Float32Array(105*105).fill(4),
      cover:new Uint8Array(105*105).fill(0)});
    const site={id,asset,location:[(oz-z)*100,(x-ox)*100,(4+yOff)*100],yaw:-ry*180/Math.PI,scale:[1,1,1]};
    const grids=new Map([[tx+','+tz,raw]]),old=structuredClone(site);
    const catalogue=await tileSeaLights(tx,tz,grids,o,[site]);
    bytes=Math.max(bytes,Buffer.byteLength(JSON.stringify(catalogue)));
    const row=catalogue.find(s=>s.id===id);
    assert.deepEqual(site,old);
    assert.equal(row.index,index);
    assert.equal(row.turn,l[4]);assert.equal(row.behind.length,l[5]);
    assert.equal(catalogue.length,new Set(catalogue.map(q=>q.index)).size);
    assert(catalogue.reduce((n,q)=>n+q.behind.length,0)<=MOST);
    checkLens(row,site);
    sourceLight(row,tx,tz,()=>4);
    const missing=(await tileSeaLights(tx,tz,grids,o)).find(s=>s.id===id);
    assert.equal(missing.mounted,undefined);
    assert.deepEqual(missing.location,row.location);
    const near=(await tileSeaLights(tx+1,tz,new Map(),o)).find(s=>s.id===id);
    assert(!near.resolved && !near.mounted);
    close(near.location[0],row.location[0]);close(near.location[1]+100000,row.location[1]);
    close(near.location[2],(l[7]+height-1.6)*100);
    lights++;
  }
  console.log('[PASS]',lights,'base GLB lamp mounts, source geometry, night gate, exit and return, maximum sampled metadata',bytes,'bytes');
}

async function terrain(pack) {
  const map=await openMap(pack);
  let checked=0;
  try {
    for(const t of sites) {
      const {id,tile:[tx,tz]}=t;
      if(pack && !/dokdo|marado/.test(id)) continue;
      await map.prepare(tx,tz);
      const raw=await map.ground(tx,tz),g=decodeSurfaceTile(raw);
      const H=(x,z)=>sampleTri(g.heights,g.n,g.n,g.x0,g.z0,g.cell,x,z,g.cover);
      const list=placements(tx,tz,await map.mesh(tx,tz)),site=list.find(r=>r.id===id);
      const rows=await tileSeaLights(tx,tz,new Map([[tx+','+tz,g]]),o,list);
      const row=rows.find(r=>r.id===id);
      sourceLight(row,tx,tz,H);
      checkLens(row,site);
      if(pack) {
        assert(Math.abs(site.location[2]/100-t.yOff-t.y)<1.5,'missing selected island DEM');
        assert(Math.abs(row.location[2]-row.mounted[2])<300);
      }
      checked++;
    }
  } finally {map.restore();}
  assert.equal(checked,pack?2:LIGHTS.length);
  console.log('[PASS]',checked,'actual terrain and placement transforms,',pack||'base');
}

async function visit(pack) {
  const {buildRegion,liveRegions}=await import('../tools/pc/world/region.mjs');
  const previous=process.env.KOOP_MAP_PACK;
  const queue=liveRegions(),dir=join(temp,pack||'base');
  if(pack) process.env.KOOP_MAP_PACK=pack;
  else delete process.env.KOOP_MAP_PACK;
  function layout(tx,tz) {
    const stem=join(dir,tx+'_'+tz);
    assert.equal(readFileSync(stem+'.kwr').toString('ascii',0,4),'KWR1');
    return JSON.parse(readFileSync(stem+'.json')).layout;
  }
  try {
    const {id,asset,tile:[tx,tz]}=sites[pack?0:14];
    const {inputs}=await buildRegion(tx,tz,dir,true,null,run);
    for(const f of ['public/nature/sea-lights.js','tools/pc/world/sea-lights.mjs','public/'+asset+'.glb'])
      assert(inputs.includes(f),'missing lamp art input '+f);
    const sample=layout(tx,tz),entry=sample.seaLights.find(p=>p.id===id);
    checkLens(entry,sample.instances.find(p=>p.id===id));
    await queue.build(0,0,dir,run);
    assert.equal(layout(0,0).seaLights,undefined);
    await queue.build(tx,tz,dir,run);
    const current=layout(tx,tz),again=current.seaLights.find(p=>p.id===id);
    assert.deepEqual(again,entry);
    checkLens(again,current.instances.find(p=>p.id===id));
    console.log('[PASS] Inspection, inactive tile, live return and tracked lens',id,pack||'base');
  } finally {
    await queue.stop();
    if(previous===undefined) delete process.env.KOOP_MAP_PACK;
    else process.env.KOOP_MAP_PACK=previous;
  }
}

try {
  compile();
  direction();
  await fixtures();
  if(opts.has('--terrain')) await terrain(null);
  if(opts.has('--islands')) await terrain('islands');
  if(opts.has('--visit')) {
    await visit(null);
    if(opts.has('--islands')) await visit('islands');
  }
} finally {
  rmSync(temp,{recursive:true,force:true});
}
