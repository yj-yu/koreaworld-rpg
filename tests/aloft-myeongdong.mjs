// The finish follows the current city footprint, including its segmented
// corner. Exercise both the real sign planner and post-watermark buffers.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { Raycaster, Vector3 } from 'three';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { ChunkCollider, pointInPoly } from '../src/streamer.js';
import { planChunkSigns } from '../src/signs.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { frontage } from '../scripts/gen-aloft-myeongdong.mjs';

const {x,z,dem,h,edges}=frontage();
const read=p=>readFileSync(new URL('../public/'+p,import.meta.url));
const chunk=n=>Uint8Array.from(read('chunks/'+n+'.bin')).buffer;
const origin=JSON.parse(read('chunks/manifest.json')).origin;
const id='aloft-myeongdong';
const entries=JSON.parse(read('data/landmarks-meta.json')).meta.filter(m=>
  m.id===id || m.name==='알로프트 서울 명동' || m.glb==='models/heroes/'+id+'.glb');
assert.equal(entries.length,1);
const [hero]=entries;
assert.deepEqual(hero.coll,[]);
assert.ok(hero.inline && hero.approxFacade && !hero.far && hero.near*.6>250);
assert.ok(Math.hypot((hero.lon-origin.lon)*origin.kx-x,(origin.lat-hero.lat)*origin.kz-z)<.001);
const world=JSON.parse(read('data/world-static.json'));
assert.ok(!world.heroLandmarks.some(m=>m.id===id));
assert.ok(Math.abs(world.landmarkDemY[id]-dem)<.001);

const worker=await createRealChunkReader({init:{overview:decodeTerrainOverview(chunk('terrain_overview'))}});
const baked=worker(0,0,{demBuf:chunk('height_0_0'),extraDemBufs:
  ['height_-1_0','height_0_-1','height_-1_-1'].map(chunk)});
const collider=new ChunkCollider();
collider.setChunk('0,0',baked.coll);
const mass=baked.coll.filter(b=>b.pts && pointInPoly(x,z,b.pts));
assert.equal(mass.length,1);
const [body]=mass;
assert.equal(collider.roofAt(x,z,Infinity),body.top);
assert.ok(Math.abs(body.top-dem-h)<.005 && hero.h===h);

// Do not cover a live shop, hanging sign, or playable ground-floor entrance.
const rows=JSON.parse(read('chunks/s_0_0.json')).filter(row=>pointInPoly(row[0],row[1],body.pts));
const signs=planChunkSigns(rows,{blds:[body],pip:pointInPoly,heightAt});
assert.ok(signs.length>=3 && signs.some(s=>s[8].includes('알로프트')));
const bottom=Math.max(...signs.map(s=>s[5]-dem));
const glb=read(hero.glb);
const stats=inspectGlb(glb);
assert.ok(stats.drawCalls===2 && stats.tris<6200 && stats.bytes<144*1024);
assert.deepEqual(stats.textures.map(t=>[t.w,t.h]),[[256,256]]);
const meshes=await landmarkMeshes(hero);
assert.equal(meshes.length,2);
const p=new Vector3();
// A party wall on the southern return sits just 5 cm from the next lot.
const neighbours=baked.coll.filter(b=>b!==body && b.pts && b.x1>=x-20 && b.x0<=x+20 &&
  b.z1>=z-20 && b.z0<=z+20);
assert.ok(neighbours.length);
let lowest=Infinity, highest=-Infinity;
for(const m of meshes){
  const pos=m.geometry.getAttribute('position');
  for(let i=0;i<pos.count;i++){
    p.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld);
    lowest=Math.min(lowest,p.y);
    highest=Math.max(highest,p.y);
    assert.ok(Math.hypot(p.x,p.z)<hero.r);
    for(const b of neighbours) if(p.y+dem<=b.top){
      assert.ok(!pointInPoly(p.x+x,p.z+z,b.pts),'hotel finish intersects neighbouring building');
    }
  }
}
assert.ok(lowest>Math.max(bottom+.08,4.8) && highest+dem<body.top && highest>h-.12);

// The two UV sets use distinct daylight and emissive halves on one sheet.
// Count bright and dark room interiors through the *rendered* window slots.
const glass=meshes.find(m=>m.material.emissiveMap);
const mat=glass.material;
assert.equal(mat.map.source,mat.emissiveMap.source);
assert.equal(mat.map.channel,0);
assert.equal(mat.emissiveMap.channel,1);
assert.ok(mat.userData.receiveShadow,'sunlit stone needs the shadow pass');
const end=20+glb.readUInt32LE(12);
const json=JSON.parse(glb.subarray(20,end).toString());
const png=json.bufferViews[json.images[0].bufferView];
const start=end+8+(png.byteOffset||0);
const pixels=await sharp(glb.subarray(start,start+png.byteLength)).removeAlpha().raw().toBuffer();
function emission(hit){
  assert.equal(hit.object,glass);
  assert.ok(hit.uv.x<.5 && Math.abs(hit.uv1.x-hit.uv.x-.5)<.001);
  const ix=Math.floor(hit.uv1.x*256),iy=Math.floor(hit.uv1.y*256);
  let value=0;
  for(let dx=-4;dx<=4;dx++)for(let dy=-4;dy<=4;dy++)value+=pixels[((iy+dy)*256+ix+dx)*3];
  return value/81;
}
let on=0,off=0,count=0;
for(const {i,u,v,w,dx,dz,count:n} of edges){
  if(i<11 && i!==9) continue;
  const dir=new Vector3(-dz,0,dx);
  // Only the photographed north and south end walls have upper lettering.
  // Read the raised cool-white strokes in the finished mesh.
  let letters=0;
  for(let t=.1;t<w-.05;t+=.08){
    const a=new Vector3(u+dx*t+dz*1.2,85.71,v+dz*t-dx*1.2);
    const [hit]=new Raycaster(a,dir,0,1.2).intersectObjects(meshes);
    if(hit?.object===glass && hit.distance<.73){
      const k=(Math.floor(hit.uv1.y*256)*256+Math.floor(hit.uv1.x*256))*3;
      if(pixels[k+2]>229 && pixels[k]>196)letters++;
    }
  }
  assert.ok(i===17 || i===11 ? letters>=9 : letters===0,'upper name on wall '+i);
  for(let j=0;j<n;j++){
    const t=w*(j+.5)/n;
    const origin=new Vector3(u+dx*t+dz*1.2,0,v+dz*t-dx*1.2);
    function probe(y){
      origin.y=y;
      const hit=new Raycaster(origin,dir,0,1.2).intersectObjects(meshes)[0];
      assert.ok(hit,'missing finish at '+[i,j,y]);
      return hit;
    }
    for(let k=0;k<15;k++){
      const pane=probe(23.15+k*(79.36-21.32)/15);
      assert.ok(pane.distance>1.10 && pane.distance<1.16);
      const level=emission(pane);
      if(level>76) on++;
      if(level<15) off++;
      count++;
    }
    for(const y of [21.10,79.25,87.35]) assert.ok(emission(probe(y))>190);
    // The wash extends above the lower sill and fades up the top piers.
    for(const y of [21.54,79.57]){
      const hit=probe(y);
      assert.ok(emission(hit)>210 && hit.distance>.85);
    }
    if(i===12 || i===15){
      assert.ok(probe(5.10).distance<.5);
      assert.ok(!collider.hits({x:x+origin.x,z:z+origin.z},.34));
    }
  }
}
assert.ok(count===240 && on>count*.13 && on<count*.52 && off>count*.42);
console.log('Aloft Seoul Myeongdong',stats.tris,stats.bytes,{on,off,count,lowest,highest,signs:signs.length});
