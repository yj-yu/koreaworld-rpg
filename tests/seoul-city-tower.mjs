// Station approach, Huam-ro entry and worker roof on the real downhill parcel.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Scene, Vector3 } from 'three';
import sharp from 'sharp';
import { cityTowerSite } from '../scripts/gen-seoul-city-tower.mjs';
import { heightAt } from '../scripts/bake-props.mjs';
import { verifyGlbBuffer } from '../scripts/lib/glb-watermark.mjs';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { landmarkMeshes, localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import { decodeChunk, decodeTerrainOverview, decodeHLOD } from '../src/chunk-format.js';
import { ChunkCollider, pointInPoly } from '../src/streamer.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { planChunkSigns } from '../src/signs.js';
import '../scripts/lib/world-static.mjs';

const read=p=>readFileSync(new URL('../public/'+p,import.meta.url));
const bin=p=>Uint8Array.from(read('chunks/'+p+'.bin')).buffer;
const id='seoul-city-tower',path='models/heroes/'+id+'.glb',name='서울시티타워';
const {p,x,z,high,dem}=cityTowerSite();
const {meta,farShapes}=JSON.parse(read('data/landmarks-meta.json'));
const matches=meta.filter(m=>m.id===id||m.glb===path||m.name===name);
assert.equal(matches.length,1);
const [hero]=matches;
assert.ok(Math.abs(hero.h-high)<.0001 && hero.name===name && hero.glb===path);
assert.ok(hero.inline && !hero.far && !farShapes[id] && hero.approxDims && hero.approxFacade);
assert.ok(!JSON.parse(read('data/world-static.json')).heroLandmarks.some(m=>m.id===id));
assert.equal(JSON.parse(read('i18n/en.json'))[name],'Seoul City Tower');
assert.ok(!JSON.parse(read('data/tower-names.json')).some(([a,b])=>Math.hypot(a-x,b-z)<14),
  'a second rooftop name overlaps the raised letters');
const distant=decodeHLOD(bin('hlod')).filter(b=>Math.hypot(b.cx-x,b.cz-z)<.01);
assert.ok(distant.length===1 && Math.abs(distant[0].h-91.1)<.001);
const glb=read(path),stats=inspectGlb(glb),mark=verifyGlbBuffer(glb);
assert.ok(mark.passed && mark.mode==='layer1+layer2');
assert.equal(stats.drawCalls,2);
assert.ok(stats.tris<5800 && stats.bytes<109*1024);
assert.deepEqual(stats.textures.map(t=>[t.w,t.h]),[[512,256]]);
const meshes=await landmarkMeshes(hero);
const restore=localLandmarkFiles();
const {createLandmarkManager}=await import('../src/landmarks/index.js');
const coll=new ChunkCollider(),lm=createLandmarkManager({scene:new Scene(),coll});
restore();
const entry=lm.get(id);
assert.ok(Math.hypot(entry.x-x,entry.z-z,entry.y-dem)<.004);
assert.equal(entry.footprints.length,0);

const url=new URL('../src/chunk-worker.js',import.meta.url);
let result;
globalThis.self={postMessage:m=>{result=m;},location:{href:url.href}};
await import(url.href);
function send(data){
  self.onmessage({data});
  assert.notEqual(result.type,'error',result.message);
  return result;
}
send({type:'init',overview:decodeTerrainOverview(bin('terrain_overview')),
  tables:WORKER_TABLES,grid:JSON.parse(read('chunks/manifest.json')).grid});
const baked=send({type:'build',lod:'near',buffer:bin('c_-1_2'),demBuf:bin('height_-1_1'),
  extraDemBufs:['height_-1_0','height_0_0','height_0_1'].map(bin)});
coll.setChunk('-1,2',baked.coll);
const mass=baked.coll.filter(b=>!b.in&&b.pts&&pointInPoly(x,z,b.pts));
assert.equal(mass.length,1);
const [body]=mass;
assert.deepEqual(Array.from(body.pts),p.flat());
assert.ok(Math.abs(body.top-high-dem)<.003);
const local=(u,y,v)=>new Vector3(u-x,y,v-z);
const ray=(o,d,far=Infinity)=>new Raycaster(o,d,0,far).intersectObjects(meshes,false)[0];
for(const [u,v] of [[-356,1348],[-366,1359],[-341,1363]]){
  assert.equal(coll.roofAt(u,v,Infinity),body.top);
  assert.ok(!ray(local(u,high+1,v),new Vector3(0,-1,0)));
}
const rows=JSON.parse(read('chunks/s_-1_2.json'));
for(const maxSigns of [400,1200]){
  const signs=planChunkSigns(rows,{blds:baked.coll,shop:baked.shop,pip:pointInPoly,heightAt,maxSigns})
    .filter(([f,t])=>pointInPoly(f[0]+f[8]*t-f[6]*.5,f[1]+f[9]*t-f[7]*.5,body.pts));
  assert.equal(signs.length,1);
  const [[f,t,w,,lo,hi,floor,,text]]=signs;
  assert.equal(text,name);
  assert.equal(floor,7);
  for(const v of [lo,hi])for(const q of [t-w/2,t,t+w/2]){
    const o=local(f[0]+q*f[8]+2*f[6],v-dem,f[1]+q*f[9]+2*f[7]);
    assert.ok(!ray(o,new Vector3(-f[6],0,-f[7]),2.02),'entrance plaque covered');
  }
}
const lanes=[];
for(const {pts,w} of decodeChunk(bin('c_-1_2')).roads){
  for(let j=2;j<pts.length;j+=2){
    const u=pts[j-2],v=pts[j-1],a=pts[j],b=pts[j+1],dx=a-u,dz=b-v;
    if(Math.max(a,u)+w<x-46||Math.min(a,u)-w>x+46||Math.max(v,b)+w<z-46||Math.min(v,b)-w>z+46)continue;
    const dd=dx*dx+dz*dz;
    if(dd>.0001)lanes.push([u,v,dx,dz,dd,w*.5]);
  }
}
assert.ok(lanes.length>=3);
const q=new Vector3();
let gap=Infinity,low=Infinity;
for(const m of meshes){
  const pos=m.geometry.getAttribute('position');
  for(let i=0;i<pos.count;i++){
    q.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld);
    const u=q.x+x,v=q.z+z;
    assert.ok(Math.hypot(q.x,q.z)<hero.r && q.y<=high+.004);
    low=Math.min(low,q.y+dem-heightAt(u,v));
    for(const [a,b,dx,dz,dd,r] of lanes){
      const t=Math.min(1,Math.max(0,((u-a)*dx+(v-b)*dz)/dd));
      gap=Math.min(gap,Math.hypot(u-a-t*dx,v-b-t*dz)-r);
    }
  }
}
assert.ok(gap>.4,'street overlap '+gap);
assert.ok(low>-.22,'sunken entry '+low);


// Probe the actual day/night texels and the raised letters after Meshopt.
const end=20+glb.readUInt32LE(12),doc=JSON.parse(glb.subarray(20,end).toString());
const tex=doc.bufferViews[doc.images[0].bufferView],start=end+8+(tex.byteOffset||0);
const pixels=await sharp(glb.subarray(start,start+tex.byteLength)).removeAlpha().raw().toBuffer();
const glass=meshes.find(m=>m.material.emissiveMap);
assert.ok(glass && !glass.material.transparent && hero.emissiveNight>0);
function light(hit){
  assert.ok(hit.object===glass && Math.abs(hit.uv1.x-hit.uv.x-.5)<.001);
  const offset=3*(Math.floor(hit.uv1.y*256)*512+Math.floor(hit.uv1.x*512));
  return pixels[offset];
}
let lit=0,unlit=0,shops=0,walks=0,ceiling=Infinity;
const names=[];
for(const [i,[a,b]] of p.entries()){
  const [c,d]=p[(i+1)%p.length],w=Math.hypot(c-a,d-b),dx=(c-a)/w,dz=(d-b)/w;
  const dir=new Vector3(-dz,0,dx);
  const at=(s,D)=>[a+dx*s+dz*D,b+dz*s-dx*D];
  const probe=(s,y,D=2)=>{
    const [u,v]=at(s,D);
    return ray(local(u,y,v),dir,D+.025);
  };
  const P=baked.shop.pos;
  for(let j=0;j<P.length;j+=12){
    if(Math.hypot(P[j]-a,P[j+2]-b)>.04||Math.hypot(P[j+3]-c,P[j+5]-d)>.04)continue;
    shops++;
    for(const t of [.1,.5,.9])for(const y of [P[j+1]+1.5,P[j+7]-.02])
      assert.ok(!probe(w*t,y-dem,.72),'worker shop covered '+i);
  }
  for(const h of [11,28,41,69,82,87]){
    const hit=probe(.55*w,h);
    assert.ok(hit && hit.distance<1.985,'missing curtain '+i+' '+h);
  }
  const plaza=i>=11&&i<=18;
  let letters=0;
  for(let s=.1;s<w;s+=.215){
    const hit=probe(s,high-9.46);
    if(hit?.object===glass&&hit.uv.x>.47&&hit.uv.y>.839&&hit.uv.y<.883){
      assert.ok(hit.distance<1.3 && light(hit)>103,'lit relief');
      letters++;
    }
  }
  if(letters)names.push(i);
  if(plaza)for(const t of [.25,.53,.79]){
    for(let j=0;j<19;j++){
      const h=6.56+(high-9.86-6.56)*(j+.5)/19;
      const hit=probe(w*t,h);
      assert.ok(hit,'missing window '+i+' '+j);
      const e=light(hit);
      if(e>80)lit++;
      if(e<19)unlit++;
    }
  }
  if(plaza||i===2){
    for(const offset of [.98,1.46,2.24])for(let t=.33;t<w;t+=.52){
      const [u,v]=at(t,offset),y=heightAt(u,v)-dem;
      assert.ok(!coll.hits({x:u,z:v},.28),'blocked walk '+i);
      const under=ray(local(u,y+.02,v),new Vector3(0,1,0),6);
      if(under)ceiling=Math.min(ceiling,under.distance+.02);
      const wall=probe(t,y+1.45,offset);
      assert.ok(!wall||wall.distance>.28,'door intrudes into walk '+i);
      walks++;
    }
  }
}
assert.equal(shops,6);
assert.ok(names.length>=4&&names.every(i=>i>=11&&i<=18),'west lettering '+names);
assert.ok(lit>70 && unlit>70,'day/night variation '+[lit,unlit]);
assert.ok(ceiling>3.8 && ceiling<5.5,'canopy clearance '+ceiling);
assert.ok(walks>440);
console.log('Seoul City Tower',shops,'shops',walks,'walk samples',ceiling.toFixed(2),'m headroom',
  gap.toFixed(2),'m road margin',lit,'lit',unlit,'dark',stats.drawCalls,'draws',stats.tris,'tris',stats.bytes,'bytes');
