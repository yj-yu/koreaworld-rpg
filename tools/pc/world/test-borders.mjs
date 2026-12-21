// PC region builds and the game must agree on which side of Seoul's
// administrative boundary owns each building. Check the raw worker input
// before any native material, silhouette or distance selection.
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { openMap,manifest } from './terrain.mjs';
import { chunkInit } from '../../../src/streamer.js';
import { decodeChunk } from '../../../src/chunk-format.js';
import { createKoreaStreamer } from '../../../src/korea-stream.js';
import { setSeoulDistrictBoundaries,SEOUL_DISTRICT_BOUNDARIES_URL,
  detectSeoulDistrictStrict } from '../../../src/districts.js';

const read=name=>readFileSync(new URL('../../../public/'+name,import.meta.url));
const raw=key=>Uint8Array.from(read('chunks/'+manifest.chunks[key].file)).buffer;
const keys=process.argv.includes('--all')?Object.keys(manifest.chunks):
  ['-1,-1','24,-8','23,1','24,1','22,-13','1,-23','20,-26','23,-17','-16,-7','-34,7','-29,17','-13,29'];
const map=await openMap(),compiled=new Map();
let added=0,affected=0,base=0,corrected=0;
try {
  for (const key of keys) {
    const [x,z]=key.split(',').map(Number);
    const cell=await map.cell(x,z,'mid');
    compiled.set(key,{buffer:cell.buffer,caps:cell.caps});
  }
  const o=manifest.origin;
  const name=(x,z)=>detectSeoulDistrictStrict(o.lat-z/o.kz,o.lon+x/o.kx)?.name;
  assert.equal(name(12500,7500),'송파구');
  assert.equal(name(4500,7500),'강남구');
  // Load the same data as seoul-boot separately for the web reference.
  setSeoulDistrictBoundaries(JSON.parse(read(SEOUL_DISTRICT_BOUNDARIES_URL)));
  const web=createKoreaStreamer({scene:null,manifest,assetUrl:path=>path});
  await web.readyP;
  const signature=building=>{
    const p=building.pts,points=[];
    for(let i=0;i<p.length;i+=2) points.push(p[i]+','+p[i+1]);
    return Math.round(building.h*10)+':'+points.sort().join('/');
  };
  for (const [key,{buffer:cell,caps}] of compiled) {
    const [x,z]=key.split(',').map(Number),local=raw(key);
    const expected=await web.patchChunk(x,z,local);
    assert.equal(Buffer.compare(Buffer.from(cell),Buffer.from(expected)),0,key);
    assert.deepEqual(caps,web.roofCaps.get(expected),key);
    for (const index of Object.keys(caps??{})) {
      assert.ok(+index>=decodeChunk(local).buildings.length,key);
      corrected++;
    }
    const original=decodeChunk(local).buildings,count=original.length;
    const buildings=decodeChunk(cell).buildings;
    base+=count;
    assert.ok(buildings.length>=count);
    if (count===buildings.length) continue;
    const footprints=new Set(buildings.slice(0,count).map(signature));
    for (const building of buildings.slice(count))
      assert.equal(footprints.has(signature(building)),false,'Duplicated Seoul footprint '+key);
    affected++;
    added+=buildings.length-count;
  }
  assert.ok(added>0 && affected>0);
  const remote=await web.buildChunk(-22,518);
  const cap=web.roofCaps.get(remote.raw);
  assert.ok(cap?.[3]);
  for (const lod of ['near','mid']) {
    const region=await map.cell(-22,518,lod);
    assert.deepEqual(region.caps,cap);
    assert.deepEqual(new Uint8Array(region.buffer),new Uint8Array(remote.raw));
  }
  await checkPavement();
  console.log('[PASS] Original game and regional rendering agree',{cells:compiled.size,base,affected,added,corrected});
} finally { map.restore(); }

// Both cells had duplicate rings. Removing the second copy allowed an
// upper balcony to be built. Check the actual corner kerb and footway
// beneath it with the live worker and its street module loaded.
async function checkPavement() {
  const {loadWorkerData}=await import('../../../src/worker-init-data.js');
  const {WORKER_TABLES}=await import('../../../src/worker-tables.js');
  const {decodeTerrainOverview}=await import('../../../src/chunk-format.js');
  const props=await loadWorkerData(name=>name);
  const worker=new URL('../../../src/chunk-worker.js',import.meta.url);
  const root=new URL('../../../public/',import.meta.url);
  let reply;
  const oldSelf=globalThis.self,post=globalThis.postMessage;
  try {
    globalThis.self={location:{href:worker.href},postMessage:value=>{reply=value;}};
    globalThis.postMessage=self.postMessage;
    await import(worker.href);
    const overview=decodeTerrainOverview(Uint8Array.from(read(manifest.terrain.overview)).buffer);
    await self.onmessage({data:chunkInit(manifest,root,overview,[],{...props,tables:props.tables??WORKER_TABLES})});
    for (const [x,z,east,south] of [[-29,17,-14484.352,8718.727],[-13,29,-6429.571,14812.432]]) {
      const packet=await map.cell(x,z);
      reply=undefined;
      await self.onmessage({data:{id:1,...packet}});
      assert.equal(reply?.type,'built',packet.key);
      const p=reply.road.pos;
      let hit=false;
      for (let k=0;k<p.length;k+=3) if (Math.hypot(p[k]-east,p[k+2]-south)<.015) {
        hit=true;
        break;
      }
      assert.ok(hit,'Street edge lost below a balcony in '+packet.key);
      assert.ok(reply.coll.some(b=>b.ledge),'Upper balcony missing in '+packet.key);
    }
    console.log('[PASS] Kerb and sidewalk under raised balconies');
  } finally {
    globalThis.self=oldSelf;
    globalThis.postMessage=post;
  }
}
