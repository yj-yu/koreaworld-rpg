// Build the same near road strips and deck masks as the client, offline.
// Buildings do not enter vertical alignment. Omit their meshes and keep
// only the terrain cache and lightweight road records for the next pass.
import fs from 'node:fs';
import { decodeTerrainTile,fineHeight,decodeTerrainOverview,decodeChunk,encodeChunk,ROOF_PALETTE } from '../../src/chunk-format.js';
import { getWorkerBridges } from '../../src/han-geo.js';
import { sampleTri,chunkTerrainOffsets } from '../../src/streamer.js';
import { WORKER_TABLES } from '../../src/worker-tables.js';
import './han-river.mjs';

const root=new URL('../../public/',import.meta.url);
const read=file=>Uint8Array.from(fs.readFileSync(new URL(file,root))).buffer;
export const manifest=JSON.parse(fs.readFileSync(new URL('chunks/manifest.json',root)));
const tiles=new Map();
function terrain(tx,tz) {
  const key=tx+','+tz;
  if (!tiles.has(key)) {
    const file='chunks/height_'+tx+'_'+tz+'.bin';
    if(!fs.existsSync(new URL(file,root))) tiles.set(key,null);
    else {
      const data=read(file);
      tiles.set(key,{data,...decodeTerrainTile(data,1,null,true)});
    }
  }
  return tiles.get(key);
}
export function terrainY(x,z) {
  const t=terrain(Math.floor(x/1000),Math.floor(z/1000));
  return t ? fineHeight(t,x,z) ?? sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover) : null;
}
export function water(x,z) {
  const t=terrain(Math.floor(x/1000),Math.floor(z/1000));
  return t && t.cover[Math.round((z-t.z0)/t.cell)*t.n+Math.round((x-t.x0)/t.cell)]===3;
}

export async function roadWorker(options={}) {
  let reply;
  const url=new URL('../../src/chunk-worker.js',import.meta.url);
  globalThis.self={postMessage:m=>{reply=m;},location:{href:url.href}};
  globalThis.postMessage=self.postMessage;
  await import(url.href);
  await self.onmessage({data:{
    type:'init', grid:manifest.grid, overview:decodeTerrainOverview(read(manifest.terrain.overview)),
    hanBridges:getWorkerBridges(),roofPalette:ROOF_PALETTE,tables:WORKER_TABLES,
    structs:read('data/road-structures.bin'),sm:new URL('structs/road-structs.js',root).href,
    ...options,
  }});
  if(reply?.type!=='ready')throw Error(reply?.message || 'Worker failed to initialize');
  // The first tile by a Han bridge needs the detailed survey. Build an empty one now, so that the builds below stay synchronous.
  await self.onmessage({data:{type:'build',id:0,key:'-4,9',lod:'near',buffer:encodeChunk(-4,9,[],[])}});
  if(reply?.type!=='built')throw Error(reply?.message || 'Worker failed to load the Han bridge module');
  return function build(tx,tz,withGround,hd) {
    const key=tx+','+tz,cell=manifest.chunks[key];
    if(!cell)return null;
    const {roads}=decodeChunk(read('chunks/'+cell.file),true);
    if(!options.observePavement && !roads.some(r=>r.flags&1 && r.c<=4))return withGround ? {roads} : null;
    const [demBuf,...extra]=chunkTerrainOffsets(tx,tz).map(([i,j])=>terrain((tx>>1)+i,(tz>>1)+j)?.data);
    reply=null;
    const pending=self.onmessage({data:{
      type:'build',id:1,key,lod:'near',buffer:encodeChunk(tx,tz,[],roads),hd,
      demBuf,extraDemBufs:extra.filter(Boolean),
    }});
    function result() {
      if(reply?.type!=='built')throw Error('Road worker '+key+' '+reply?.message);
      return {roads,roadSegs:reply.roadSegs,road:reply.road};
    }
    // The surface audit includes station tiles that import a span mesh.
    return options.observePavement ? pending.then(result) : result();
  };
}
