// The two hotels on Namsan keep their real massing: a slim tower over a low
// podium, not a whole lot extruded to the height of the tower.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import { KHRONOS_EXTENSIONS } from '@gltf-transform/extensions';
import { decodeChunk, decodeHLOD, decodeTerrainTile } from '../src/chunk-format.js';
import { sampleTri } from '../src/streamer.js';

const read=p=>readFileSync('public/'+p), json=p=>JSON.parse(read(p));
const catalog=json('data/landmarks-meta.json'), manifest=json('chunks/manifest.json'), en=json('i18n/en.json');
const world=json('data/world-static.json'), names=json('data/tower-names.json');
const O=manifest.origin, io=new NodeIO().registerExtensions(KHRONOS_EXTENSIONS);
const area=p=>{let s=0;for(let i=0;i<p.length;i+=2){const j=(i+2)%p.length;s+=p[i]*p[j+1]-p[j]*p[i+1];}return Math.abs(s/2);};

execFileSync(process.execPath,['scripts/gen-namsan-hotels.mjs','--check'],{stdio:'pipe'});

for(const [id,{tile,name,english,top,plan,parcels,limit,bytes}] of Object.entries({
  'shilla-seoul':{tile:'4_2',name:'서울신라호텔',english:'The Shilla Seoul',top:83.2,plan:[1200,2100],parcels:{13:9,15:3,16:3},limit:18500,bytes:300},
  'grand-hyatt-seoul':{tile:'3_6',name:'그랜드 하얏트 서울',english:'Grand Hyatt Seoul',top:81.6,plan:[1700,2300],parcels:{312:10},limit:6500,bytes:116},
})) {
  const meta=catalog.meta.find(m=>m.id===id), x=(meta.lon-O.lon)*O.kx, z=(O.lat-meta.lat)*O.kz;
  assert.ok(meta.approxDims && meta.approxFacade && meta.walkableRoof && meta.h===top);
  assert.equal(en[name],english);
  assert.ok(manifest.namedBuildings.some(b=>b[3]===name && Math.hypot(b[0]-x,b[1]-z)<1));
  assert.ok(!names.some(v=>v[7]===name),'the lettering is on the model');
  const {buildings}=decodeChunk(read('chunks/c_'+tile+'.bin'));
  for(const [i,h] of Object.entries(parcels))
    assert.ok(Math.abs(buildings[i].h-h)<.06 && buildings[i].hEst,'podium '+i);
  // No old full-height block may stay in the far city either.
  const far=decodeHLOD(Uint8Array.from(read(manifest.hlod.file)).buffer);
  assert.ok(!far.some(b=>Math.hypot(b.cx-x,b.cz-z)<45 && b.h>60));
  const body=meta.coll[0];
  const a=area(body.pts.flat());
  assert.ok(a>plan[0] && a<plan[1],'tower plan '+a);
  assert.equal(catalog.skyline.walls[id].length,catalog.farShapes[id].length);
  assert.ok(catalog.farShapes[id].length<=8);
  assert.ok(Math.abs(Math.max(...catalog.farShapes[id].map(s=>s[2]+s[5]))-top)<.1,'near and far tops agree');

  const glb=read('models/heroes/'+id+'.glb');
  assert.ok(gzipSync(glb).length<bytes*1024);
  const doc=await io.readBinary(new Uint8Array(glb));
  let tris=0,low=0,high=-Infinity,reach=0;
  for(const node of doc.getRoot().listNodes()) {
    const mesh=node.getMesh();
    if(!mesh)continue;
    const [p]=mesh.listPrimitives(), n=p.getIndices().getCount(), k=node.getScale()[0], pos=p.getAttribute('POSITION').getArray();
    tris+=n/3; low+=(node.getExtras().standardCount??n)/3;
    for(let i=0;i<pos.length;i+=3){high=Math.max(high,pos[i+1]*k);reach=Math.max(reach,Math.hypot(pos[i]*k,pos[i+2]*k));}
  }
  assert.ok(tris<limit && low<tris*.8,'triangles '+tris+' / '+low);
  assert.ok(Math.abs(high-top)<3.6 && reach<meta.r+6,'extent '+high+' '+reach);
  assert.ok(Math.abs(world.landmarkDemY[id]-ground(x,z))<.02);
}

function ground(x,z) {
  const t=decodeTerrainTile(read(`chunks/height_${Math.floor(x/1000)}_${Math.floor(z/1000)}.bin`));
  return sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover);
}
// The guest house: eaves clear the hidden collision block and the pond is flat.
const inn=catalog.meta.find(m=>m.id==='shilla-seoul').coll.slice(2);
assert.equal(inn.length,2);
for(const c of inn)assert.ok(c.h-c.low>5.5 && c.h-c.low<8 && area(c.pts.flat())>450);
for(let x=2412;x<2456;x+=4)for(let z=1106;z<1140;z+=4)
  assert.ok(ground(x,z)<54.6,'false peak in the forecourt '+x+','+z+' '+ground(x,z));
console.log('namsan hotels ok');
