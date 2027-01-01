// Exercise the post-watermark GLB and the streamed building beneath it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from 'three';
import sharp from 'sharp';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { hanjinSite } from '../scripts/gen-hanjin-main.mjs';
import { heightAt } from '../scripts/bake-props.mjs';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { planChunkSigns } from '../src/signs.js';
import { ChunkCollider, pointInPoly } from '../src/streamer.js';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';
import { createRealChunkReader } from './helpers/real-chunks.mjs';

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url));
const chunk=n=>Uint8Array.from(read('chunks/'+n+'.bin')).buffer;
const {x,z,dem,p,edges,base,top,pitch,high}=hanjinSite();
const id='hanjin-main',path='models/heroes/'+id+'.glb';
const db=JSON.parse(read('data/landmarks-meta.json'));
const records=db.meta.filter(m=>m.id===id || m.name==='한진빌딩 본관' || m.glb===path);
assert.equal(records.length,1);
const [hero]=records;
assert.ok(hero.inline && hero.approxDims && hero.approxFacade && !hero.far && !db.farShapes[id]);
assert.deepEqual(hero.coll,[]);
const {origin:o}=JSON.parse(read('chunks/manifest.json'));
assert.ok(Math.hypot((hero.lon-o.lon)*o.kx-x,(o.lat-hero.lat)*o.kz-z)<.001);
assert.ok(hero.near*.6>250 && hero.emissiveNight>1 && hero.emissiveNight<1.7);
const world=JSON.parse(read('data/world-static.json'));
assert.ok(!world.heroLandmarks.some(m=>m.id===id));
assert.ok(Math.abs(world.landmarkDemY[id]-dem)<.001);
const arch=read('data/arch-inst/0_0.bin');
assert.equal(arch.toString('ascii',0,4),'ARCH');
for(let i=48;i<arch.length;i+=28)assert.notEqual(arch.readUInt16LE(i+26),28);

const worker=await createRealChunkReader({init:{overview:decodeTerrainOverview(chunk('terrain_overview'))}});
const {coll}=worker(0,0,{demBuf:chunk('height_0_0'),extraDemBufs:
  ['height_-1_0','height_0_-1','height_-1_-1'].map(chunk)});
const collider=new ChunkCollider();
collider.setChunk('0,0',coll);
const at=(x,z)=>coll.filter(b=>b.pts && pointInPoly(x,z,b.pts));
const main=at(x,z),annex=at(260.8,369.6);
assert.ok(main.length===1 && annex.length===1 && main[0]!==annex[0]);
const [body]=main;
assert.deepEqual(Array.from(body.pts),p.flat());
assert.equal(collider.roofAt(x,z,Infinity),body.top);
assert.ok(Math.abs(body.top-dem-high)<.003 && Math.abs(hero.h-high)<.001);
assert.ok(annex[0].top<body.top-17);
const rows=JSON.parse(read('chunks/s_0_0.json')).filter(([u,v])=>pointInPoly(u,v,body.pts));
const signs=planChunkSigns(rows,{blds:[body],pip:pointInPoly,heightAt});
assert.ok(rows.length>0 && signs.length>0);

const glb=read(path),stats=inspectGlb(glb);
assert.ok(stats.drawCalls===2 && stats.tris<6200 && stats.bytes<192*1024);
assert.deepEqual(stats.textures.map(t=>[t.w,t.h]),[[1024,512]]);
const meshes=await landmarkMeshes(hero);
const near=coll.filter(b=>b!==body && b.pts &&
  b.x1>=body.x0-1 && b.x0<=body.x1+1 && b.z1>=body.z0-1 && b.z0<=body.z1+1);
const pos=new Vector3();
let low=Infinity,peak=-Infinity;
for(const mesh of meshes){
  const a=mesh.geometry.getAttribute('position');
  for(let i=0;i<a.count;i++){
    pos.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);
    low=Math.min(low,pos.y);
    peak=Math.max(peak,pos.y);
    assert.ok(Math.hypot(pos.x,pos.z)<hero.r);
    for(const n of near)if(pos.y+dem<=n.top)
      assert.ok(!pointInPoly(x+pos.x,z+pos.z,n.pts),'overlapping another parcel');
  }
}
assert.ok(low>4.8 && signs.every(s=>s[5]+.25<low+dem));
assert.ok(peak+dem<body.top && peak>high-.09);

// Probe actual surfaces on the two street elevations. A blue core is a
// projecting strip with a dark gap, not a luminous office on the same plane.
const glass=meshes.find(m=>m.material.emissiveMap);
assert.ok(glass.material.userData.receiveShadow);
assert.ok(glass.material.roughness<.35 && glass.material.metalness>.16);
assert.equal(glass.material.map.source,glass.material.emissiveMap.source);
assert.equal(glass.material.map.channel,0);
assert.equal(glass.material.emissiveMap.channel,1);
const end=glb.readUInt32LE(12)+20;
const json=JSON.parse(glb.subarray(20,end).toString());
const view=json.bufferViews[json.images[0].bufferView];
const start=end+8+(view.byteOffset||0);
const pixels=await sharp(glb.subarray(start,start+view.byteLength)).removeAlpha().raw().toBuffer();
function colour(hit,night=true){
  assert.equal(hit.object,glass);
  assert.ok(hit.uv.x<.5 && Math.abs(hit.uv1.x-hit.uv.x-.5)<.001);
  const uv=night?hit.uv1:hit.uv;
  const offset=(Math.floor(uv.y*512)*1024+Math.floor(uv.x*1024))*3;
  return Array.from(pixels.subarray(offset,offset+3));
}
function probe(i,t,y){
  const {x:u,z:v,dx,dz}=edges[i];
  const origin=new Vector3(u-x+dx*t+dz*1.2,y,v-z+dz*t-dx*1.2);
  const ray=new Raycaster(origin,new Vector3(-dz,0,dx),0,1.2);
  const [hit]=ray.intersectObjects(meshes);
  assert.ok(hit,'missing finish '+[i,t,y]);
  return hit;
}
let leds=0,stone=0,lit=0,dim=0;
for(const [i,s] of [[0,2],[0,41.1],[1,2],[6,10.7],[7,2],[8,2.5]]){
  for(let j=0;j<10;j++){
    const at=t=>probe(i,s,base+2*pitch*(j+t));
    for(const t of [.085,.138]){
      const hit=at(t);
      if(i===6){
        const [r,,b]=colour(hit,false);
        assert.ok(hit.distance>1.09 && r>=136 && b-r<22,'north stone panels');
        stone++;
        continue;
      }
      const [r,g,b]=colour(hit);
      assert.ok(hit.distance>.87 && hit.distance<.92);
      assert.ok(b>224 && g>142 && b-r>64);
      leds++;
    }
    if(i===6)continue;
    const gap=at(.111);
    assert.ok(gap.distance>1.07 && colour(gap)[2]<194);
  }
}
for(const i of [0,7]){
  const {left,count,counts,unit}=edges[i];
  assert.equal(count,38);
  assert.deepEqual(counts,[12,14,12]);
  const centre=left+19*unit;
  const name=probe(i,centre+5.79,top-5.9);
  assert.ok(name.distance<.46 && colour(name).every(v=>v>224),'raised white letters');
  for(const k of [12,26]){
    const rib=probe(i,left+k*unit-.15,base+3.5*pitch);
    assert.ok(rib.object!==glass && rib.distance<.81,'recessed transom');
  }
  for(let j=0;j<count;j++){
    const s=left+(j+.5)*unit;
    for(const k of [1,3,7,12,16]){
      const pane=probe(i,s,base+(k+.52)*pitch);
      assert.ok(pane.distance>1.09 && pane.distance<1.13);
      const [r,,b]=colour(pane,false);
      assert.ok(b>r+24);
      const [,g]=colour(pane);
      if(g>65)lit++;
      if(g<30)dim++;
    }
  }
}
const returnWall=edges[6];
for(let j=1;j<17;j++){
  const t=returnWall.w*(j-.38)/16.24;
  const seam=probe(6,t,base+6.33*pitch);
  assert.ok(seam.object!==glass && seam.distance<1.096);
}
const warm=colour(probe(6,11.28,base+1.23*pitch));
assert.ok(warm[0]>warm[2]+30,'warm reflected light from Young Plaza');
assert.ok(leds===100 && stone===20 && lit>28 && lit<180 && dim>144);
const {x:u,z:v,dx,dz}=edges[7];
for(let t=2;t<38;t+=2){
  const at=d=>({x:u+dx*t+dz*d,z:v+dz*t-dx*d});
  assert.ok(collider.hits(at(-.2),.32));
  assert.ok(!collider.hits(at(1),.32));
}
console.log('Hanjin Building main wing',stats.tris,stats.bytes,{lit,dim,leds,stone,signs:signs.length});
