// Check the final, watermarked GLB against the actual streamed shops,
// worker parapet, canopy, road and one building collision body.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from 'three';
import sharp from 'sharp';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { plazaSite } from '../scripts/gen-young-plaza.mjs';
import { FILES, heightAt } from '../scripts/bake-props.mjs';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { planChunkSigns } from '../src/signs.js';
import { ChunkCollider, pointInPoly } from '../src/streamer.js';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';
import { createRealChunkReader } from './helpers/real-chunks.mjs';

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url));
const chunk=n=>Uint8Array.from(read('chunks/'+n+'.bin')).buffer;
const {x,z,dem,p,point,dist,high,north,east,run,start,end,sill}=plazaSite();
const id='lotte-young-plaza',path='models/heroes/'+id+'.glb';
const db=JSON.parse(read('data/landmarks-meta.json'));
const records=db.meta.filter(m=>m.id===id || m.name==='롯데영플라자 명동점' || m.glb===path);
assert.equal(records.length,1);
const [hero]=records;
assert.ok(hero.inline && hero.approxDims && hero.approxFacade && !hero.far && !db.farShapes[id]);
assert.deepEqual(hero.coll,[]);
const {origin:o}=JSON.parse(read('chunks/manifest.json'));
assert.ok(Math.hypot((hero.lon-o.lon)*o.kx-x,(o.lat-hero.lat)*o.kz-z)<.001);
assert.ok(hero.near*.6>250 && hero.emissiveNight>.86 && hero.emissiveNight<1.22);
const world=JSON.parse(read('data/world-static.json'));
assert.ok(!world.heroLandmarks.some(m=>m.id===id));
assert.ok(Math.abs(world.landmarkDemY[id]-dem)<.001);
const arch=read('data/arch-inst/0_0.bin');
assert.equal(arch.toString('ascii',0,4),'ARCH');
for(let i=48;i<arch.length;i+=28)assert.notEqual(arch.readUInt16LE(i+26),114);

const worker=await createRealChunkReader({init:{overview:decodeTerrainOverview(chunk('terrain_overview'))}});
const {coll}=worker(0,0,{demBuf:chunk('height_0_0'),extraDemBufs:
  ['height_-1_0','height_0_-1','height_-1_-1'].map(chunk)});
const collider=new ChunkCollider();
collider.setChunk('0,0',coll);
const recordsAt=coll.filter(b=>b.pts && !b.in && pointInPoly(x,z,b.pts));
assert.equal(recordsAt.length,1);
const [body]=recordsAt;
assert.deepEqual(Array.from(body.pts),p.flat());
assert.equal(collider.roofAt(x,z,Infinity),body.top);
assert.ok(Math.abs(body.top-dem-high)<.003 && Math.abs(hero.h-high)<.001);
const rail=coll.find(b=>b.in && b.bx===body.x0 && b.bz===body.z0);
assert.ok(rail && Math.abs(rail.top-body.top-1)<.005);
const signs=planChunkSigns(JSON.parse(read('chunks/s_0_0.json')),
  {blds:coll,pip:pointInPoly,heightAt,maxSigns:1200})
  .filter(([f,t])=>pointInPoly(f[0]+t*f[8]-f[6]*.5,f[1]+t*f[9]-f[7]*.5,body.pts));
assert.ok(signs.some(([f,t])=>Math.abs(f[0]-p[4][0])<.05 && Math.abs(t-7.34)<.04));
const canopy=JSON.parse(read('chunks/bake_0_0.json')).filter(([id,u,,v])=>
  FILES[id]==='building-glass-canopy' && Math.hypot(u-331.1,v-344.7)<.5);
assert.equal(canopy.length,1);

const glb=read(path),stats=inspectGlb(glb);
assert.ok(stats.drawCalls===2 && stats.tris<6700 && stats.bytes<182*1024);
assert.deepEqual(stats.textures.map(t=>[t.w,t.h]),[[512,1024]]);
const meshes=await landmarkMeshes(hero);
const glass=meshes.find(m=>m.material.emissiveMap);
assert.ok(glass.material.userData.receiveShadow);
assert.equal(glass.material.map.source,glass.material.emissiveMap.source);
assert.equal(glass.material.map.channel,0);
assert.equal(glass.material.emissiveMap.channel,1);
const v=new Vector3();
let peak=-Infinity,terrace=0;
for(const mesh of meshes){
  const a=mesh.geometry.getAttribute('position');
  for(let i=0;i<a.count;i++){
    v.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);
    assert.ok(Math.hypot(v.x,v.z)<hero.r);
    peak=Math.max(peak,v.y);
    if(Math.abs(v.y-high-.034)<.005){
      assert.ok(pointInPoly(x+v.x,z+v.z,body.pts),'terrace outside parcel');
      assert.ok(Math.max(Math.abs(v.x),Math.abs(v.z))>5.91,'mechanical room clearance');
      terrace++;
    }
  }
}
assert.ok(terrace>190);
assert.ok(peak+dem<rail.top && peak+dem>rail.top-.08);

const offset=glb.readUInt32LE(12)+20;
const json=JSON.parse(glb.subarray(20,offset).toString());
const image=json.bufferViews[json.images[0].bufferView];
const pos=offset+8+(image.byteOffset||0);
const pixels=await sharp(glb.subarray(pos,pos+image.byteLength)).removeAlpha().raw().toBuffer();
function colour(hit,night=true){
  assert.equal(hit.object,glass);
  assert.ok(hit.uv.x<.5 && Math.abs(hit.uv1.x-hit.uv.x-.5)<.001);
  const uv=night?hit.uv1:hit.uv;
  const i=(Math.floor(uv.y*1024)*512+Math.floor(uv.x*512))*3;
  return Array.from(pixels.subarray(i,i+3));
}
function probe(t,y){
  const [a,,b]=point(t,y,1.2),[u,,v]=point(t,y);
  const origin=new Vector3(a-x,y,b-z);
  const ray=new Raycaster(origin,new Vector3(u-a,0,v-b).normalize(),0,1.2);
  return ray.intersectObjects(meshes)[0];
}

// The two long spans and every chord must run through one continuous
// 77 by 21 m field. A reversed or mirrored portrait UV fails this test.
assert.ok(Math.abs(dist(end,.54)-start-77)<.001);
let samples=0;
for(let i=0;i<154;i++){
  const t=start+(end-start)*(i+.5)/154;
  for(const q of [.007,.42,.993]){
    const hit=probe(t,sill+q*21);
    assert.ok(hit && hit.distance>.649 && hit.distance<.682,'screen depth '+[i,q]);
    assert.ok(Math.abs((hit.uv.x*512-2)/216-(1-q))<.001);
    assert.ok(Math.abs((hit.uv.y*1024-2)/792-(1-(dist(t,.54)-start)/77))<.001);
    colour(hit);
    samples++;
  }
}
const moon=probe(end-18.35,sill+21-8.1);
assert.ok(colour(moon)[0]>230 && colour(moon)[1]>173);
const title=probe(run-5.1,29.6);
assert.ok(title.distance<.7 && colour(title).every(c=>c>213));

// Seven north and eight avenue doorways, including the canopy and the
// existing Korean name. The connecting bridge lands above the screen.
for(const [i,n] of [[4,7],[19,8]]){
  const [a,b]=p[i],[u,v]=p[(i+1)%p.length];
  const w=Math.hypot(a-u,b-v);
  for(let j=0;j<n;j++){
    const t=(i===4?0:run-w)+(j+.5)*w/n;
    for(const y of [1.7,2.9,3.85])assert.ok(!probe(t,y),'obscured storefront');
    const at=d=>{const [x,,z]=point(t,1,d);return {x,z};};
    assert.ok(collider.hits(at(-.28),.32));
    assert.ok(!collider.hits(at(1.2),.32));
  }
}
for(const [f,t,w,,lo,hi] of signs){
  if(Math.abs(f[0]-p[4][0])>.05)continue;
  for(const u of [t-w/2,t,t+w/2])assert.ok(!probe(u,(lo+hi)/2-dem));
}
for(let t=20.57;t<26.28;t+=.45)for(let y=27.51;y<31.16;y+=.14){
  const hit=probe(t,y);
  assert.ok(hit && hit.distance>.925,'bridge overlap');
}
for(const t of [north+4,north+9,east-3])assert.ok(probe(t,5.04),'curved fascia');
// The short chords below the fascia are set back by as much as half a
// metre from the tangent fillet. Probe the actual collision line here.
for(let i=5;i<19;i++){
  const [a,b]=p[i],[u,v]=p[i+1];
  const n=new Vector3(v-b,0,a-u).normalize();
  const centre=new Vector3((a+u)/2-x,2.24,(b+v)/2-z);
  const ray=new Raycaster(centre.add(n),n.negate(),0,1);
  const [hit]=ray.intersectObjects(meshes);
  assert.ok(hit && hit.distance>.944 && hit.distance<.962,'corner panel on edge '+i);
}
console.log('Lotte Young Plaza',stats.tris,stats.bytes,{samples,terrace,signs:signs.length});
