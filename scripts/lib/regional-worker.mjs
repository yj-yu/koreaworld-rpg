// Drive the real regional worker with the shipped terrain and structures.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {encodeChunk,decodeTerrainTile,decodeTerrainOverview,ROOF_PALETTE} from '../../src/chunk-format.js';
import {sampleTri,chunkTerrainOffsets,lowTiles} from '../../src/streamer.js';
import {createKoreaStreamer,roadReach} from '../../src/korea-stream.js';
import {ROAD_Y,WORKER_TABLES} from '../../src/worker-tables.js';

const url=p=>new URL('../../public/'+p,import.meta.url);
const read=p=>new Uint8Array(fs.readFileSync(url(p))).buffer;
const manifest=JSON.parse(fs.readFileSync(url('chunks/manifest.json')));
const nativeTiles=new Set(manifest.terrain.tiles);
const overview=decodeTerrainOverview(read(manifest.terrain.overview));
globalThis.fetch=async u=>{
  const f=u instanceof URL ? u : url(String(u).replace(/^\.?\//,''));
  return f.protocol==='file:' && fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response(null,{status:404});
};
let msg,observer;
globalThis.self={postMessage:v=>msg=v};
globalThis.postMessage=self.postMessage;
const kr=createKoreaStreamer({scene:null,manifest,assetUrl:p=>p,seoulOv:overview,
  seoulTile:(x,z)=>nativeTiles.has(x+','+z) && terrain(x,z).then(v=>v.t)});
await kr.readyP;
await import('../../src/chunk-worker.js');
await self.onmessage({data:{type:'init',grid:manifest.grid,tables:WORKER_TABLES,overview,hanBridges:[],
  roofPalette:ROOF_PALETTE,structs:read('data/road-structures.bin'),sm:url('structs/road-structs.js').href,
  observePavement:(...args)=>observer?.(...args)}});
assert.equal(msg.type,'ready');
const cache=new Map();
async function terrain(x,z) {
  const key=x+','+z;
  if(!cache.has(key)) {
    const data=nativeTiles.has(key) ?
      read(manifest.terrain.template.replace('{tx}',x).replace('{tz}',z)) :
      await kr.buildTerrain(x,z);
    cache.set(key,{data,t:decodeTerrainTile(data,1)});
    if(cache.size>128)cache.delete(cache.keys().next().value);
  }
  return cache.get(key);
}
// buildings and crossing (surveyed decks, pavements) are optional: most checks look at the roads alone.
export async function workerFor({tx,tz,roads,buildings=[],crossing,raw}) {
  const terrainTiles=[];
  for(const [dx,dz] of chunkTerrainOffsets(tx,tz,roadReach(tx,tz,roads)))
    terrainTiles.push(await terrain((tx>>1)+dx,(tz>>1)+dz));
  const [demBuf,...extraDemBufs]=terrainTiles.map(t=>t.data);
  const buffer=raw ?? encodeChunk(tx,tz,buildings,roads);
  function run(hd,full=false,inspect) {
    observer=inspect;
    self.onmessage({data:{type:'build',lod:'near',buffer,demBuf,extraDemBufs,hd,crossing,
      low:lowTiles([demBuf,...extraDemBufs],nativeTiles)}}); // as src/streamer.js sends them, once the river data is set
    observer=undefined;
    assert.equal(msg.type,'built',msg.message);
    return full ? msg : msg.roadSegs;
  }
  function groundAt(x,z) {
    const tile=terrainTiles.map(r=>r.t).find(t=>t.tx===Math.floor(x/1000) && t.tz===Math.floor(z/1000));
    assert.ok(tile,'Missing terrain owner at '+[tx,tz,x,z]);
    return sampleTri(tile.heights,tile.n||tile.nx,tile.n||tile.nz,tile.x0,tile.z0,tile.cell,x,z,tile.cover);
  }
  return {run,groundAt};
}
export {ROAD_Y,kr,terrain};
