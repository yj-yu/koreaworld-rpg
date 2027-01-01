// Seoul St. Mary's is a 113 m ward tower on a podium, not a cream block of
// 50 m. The SNUH main building has four splayed ward wings, a north wing and a
// low curved front, not one dark glass lump.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import { KHRONOS_EXTENSIONS } from '@gltf-transform/extensions';
import { decodeChunk, decodeHLOD, decodeTerrainTile } from '../src/chunk-format.js';
import { sampleTri } from '../src/streamer.js';

const read=p=>readFileSync('public/'+p), json=p=>JSON.parse(read(p));
const catalog=json('data/landmarks-meta.json'), manifest=json('chunks/manifest.json'), en=json('i18n/en.json'), world=json('data/world-static.json');
const O=manifest.origin, io=new NodeIO().registerExtensions(KHRONOS_EXTENSIONS);
const area=p=>{let s=0;for(let i=0;i<p.length;i+=2){const j=(i+2)%p.length;s+=p[i]*p[j+1]-p[j]*p[i+1];}return Math.abs(s/2);};
const inside=(p,x,z)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[c,d]=p[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit;}return hit;};

execFileSync(process.execPath,['scripts/gen-general-hospitals.mjs','--check'],{stdio:'pipe'});

for(const [id,{tile,name,english,top,far,lot,lotArea,hidden,cover}] of Object.entries({
  'seoul-st-marys-hospital':{tile:'4_14',name:'서울성모병원',english:"Seoul St. Mary's Hospital",top:112.64,far:1,lot:24,lotArea:[9000,11200],hidden:[],
    // Lot corners must stay behind the podium wall.
    cover:[[2300.3,7153.5],[2323.2,7149.3],[2322.2,7143.8],[2402.1,7128.4],[2421.9,7235],[2416.5,7236],[2417.5,7241.1],[2335.3,7256],[2334,7248.8],[2318.2,7251.6],[2315.1,7234.6],[2311.8,7217.2]]},
  'snuh-main-building':{tile:'3_-3',name:'서울대학교병원 본관',english:'Seoul National University Hospital main building',top:60.01,far:6,lot:108,lotArea:[250,400],hidden:[85,106],
    cover:[[1815.8,-1455.4],[1833.9,-1465.6],[1868.2,-1465.3],[1888.6,-1455.4],[1865.9,-1442],[1837.8,-1442.2]]},
})) {
  const meta=catalog.meta.find(m=>m.id===id), x=(meta.lon-O.lon)*O.kx, z=(O.lat-meta.lat)*O.kz;
  assert.ok(meta.approxDims && meta.approxFacade && meta.walkableRoof);
  assert.equal(en[name],english);
  assert.ok(manifest.namedBuildings.some(b=>b[3]===name && Math.hypot(b[0]-x,b[1]-z)<1));
  const {buildings}=decodeChunk(read('chunks/c_'+tile+'.bin'));
  const poly=buildings[lot].poly ?? buildings[lot].pts, flat=Array.isArray(poly[0])?poly.flat():[...poly];
  const a=area(flat);
  assert.ok(a>lotArea[0] && a<lotArea[1],'hidden lot '+a);
  for(let i=0;i<flat.length;i+=2)assert.ok(inside(cover,flat[i],flat[i+1]),`old wall outside the model at ${flat[i]}, ${flat[i+1]}`);
  for(const i of hidden){const q=buildings[i].poly ?? buildings[i].pts;assert.ok(area(Array.isArray(q[0])?q.flat():[...q])<1,'old house '+i);}
  assert.equal(catalog.farShapes[id].length,far);
  assert.equal(catalog.skyline.walls[id].length,far);
  assert.ok(Math.abs(Math.max(...catalog.farShapes[id].map(s=>s[2]+s[5]))-top)<.1,'near and far tops agree');
  const blocks=decodeHLOD(Uint8Array.from(read(manifest.hlod.file)).buffer);
  assert.ok(!blocks.some(b=>Math.hypot(b.cx-x,b.cz-z)<45 && b.h>52),'the old block is gone from the far city');

  const glb=read('models/heroes/'+id+'.glb');
  assert.ok(gzipSync(glb).length<95*1024);
  const doc=await io.readBinary(new Uint8Array(glb)), root=doc.getRoot();
  assert.equal(root.listMeshes().length,1); assert.equal(root.listMaterials().length,1);
  const node=root.listNodes().find(n=>n.getMesh()), [p]=node.getMesh().listPrimitives(), k=node.getScale()[0], pos=p.getAttribute('POSITION').getArray();
  const tris=p.getIndices().getCount()/3;
  assert.ok(tris<7500 && node.getExtras().standardCount/3<tris*.8,'triangles '+tris);
  let high=-Infinity,reach=0;
  for(let i=0;i<pos.length;i+=3){high=Math.max(high,pos[i+1]*k);reach=Math.max(reach,Math.hypot(pos[i]*k,pos[i+2]*k));}
  assert.ok(high>top-1 && high<top+6.5 && reach<meta.r+12,'extent '+high+' '+reach);
  assert.ok(Math.abs(world.landmarkDemY[id]-ground(x,z))<.02);
}

function ground(x,z) {
  const t=decodeTerrainTile(read(`chunks/height_${Math.floor(x/1000)}_${Math.floor(z/1000)}.bin`));
  return sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover);
}
console.log('general hospitals ok');
