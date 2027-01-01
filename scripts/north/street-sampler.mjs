// Offline road profiles for northern routes. Exercise the same near
// worker, neighbour buffers, terrain and decks that the player stands on.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ChunkCollider, sampleTri, createDeckSampler, pickY } from '../../src/streamer.js';
import { decodeTerrainTile } from '../../src/chunk-decode.js';
import { WORKER_TABLES } from '../../src/worker-tables.js';
import { ROOF_PALETTE } from '../../src/chunk-format.js';

let runWorker;
export async function streetSampler(w,manifest,points,land=w.north,onRoad){
  const collider=new ChunkCollider(), trees=[], keys=new Set();
  const chunks=new Map(),tiles=new Map(),active=new Map();
  for(const [x,z] of points) {
    for(let i=Math.floor((x-48)/500);i<=Math.floor((x+48)/500);i++)
      for(let j=Math.floor((z-48)/500);j<=Math.floor((z+48)/500);j++)
        if(w.north.owns(i,j))keys.add(i+','+j);
  }
  async function chunk(x,z){
    const key=x+','+z;
    if(!chunks.has(key))chunks.set(key,(await w.buildChunk(x,z)).raw);
    return chunks.get(key);
  }
  async function tile(i,j){
    const key=i+','+j;
    if(!tiles.has(key)){
      const raw=await w.buildTerrain(i,j);
      tiles.set(key,{raw,t:decodeTerrainTile(raw)});
    }
    return tiles.get(key).raw;
  }
  let result;
  const save=globalThis.self;
  globalThis.self={postMessage(value){result=value;}};
  try{
    if(!runWorker){
      await import('../../src/chunk-worker.js?northSurfaces');
      runWorker=self.onmessage;
    }
    // The optional structure renderer also eases bridge slopes. Include
    // it here so the wheel tracks and the final road agree between piers.
    const structs=Uint8Array.from(readFileSync(new URL('../../public/data/road-structures.bin',import.meta.url))).buffer;
    const sm=new URL('../../public/structs/road-structs.js',import.meta.url).href;
    await runWorker({data:{type:'init',grid:manifest.grid,tables:WORKER_TABLES,roofPalette:ROOF_PALETTE,structs,sm}});
    assert.equal(result?.type,'ready');
    for(const key of keys){
      const [tx,tz]=key.split(',').map(Number),nbBufs=[],extraDemBufs=[];
      for(let a=tx-1;a<=tx+1;a++)for(let b=tz-1;b<=tz+1;b++)
        if((a!==tx || b!==tz) && w.north.owns(a,b))nbBufs.push(await chunk(a,b));
      const dx=tx>>1,dz=tz>>1,demBuf=await tile(dx,dz);
      for(const a of [dx,dx+(tx&1?1:-1)])for(const b of [dz,dz+(tz&1?1:-1)])
        if(a!==dx || b!==dz)extraDemBufs.push(await tile(a,b));
      result=null;
      await runWorker({data:{type:'build',lod:'near',buffer:await chunk(tx,tz),nbBufs,demBuf,extraDemBufs,
        cart:w.north.cartRoads?.(tx,tz),crossing:w.north.crossing?.(tx,tz),walls:w.north.walls(tx,tz)}});
      assert.equal(result?.type,'built',result?.message);
      w.north.clearTrees(result);
      collider.setChunk(key,result.coll);
      collider.setRoad(key,result.road,result.roadSegs);
      onRoad?.(result.road);
      active.set(key,{tx,tz,lod:'near',rs:result.roadSegs});
      for(const m of [result.trees0Mats,result.trees1Mats])if(m)
        for(let i=0;i<m.length;i+=16)trees.push([m[i+12],m[i+14]]);
    }
  }finally{
    if(save===undefined)delete globalThis.self;
    else globalThis.self=save;
  }
  const deck=createDeckSampler(active,()=>active.size);
  const field=(x,z)=>tiles.get(Math.floor(x/1000)+','+Math.floor(z/1000)).t;
  const ground=(x,z)=>{
    const t=field(x,z);
    return sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover);
  };
  const heightAt=(x,z)=>land.deck(x,z)??ground(x,z);
  const coverAt=(x,z)=>{
    if(land.deck(x,z)!=null)return 0;
    const t=field(x,z);
    return t.cover[Math.round((z-t.z0)/t.cell)*t.n+Math.round((x-t.x0)/t.cell)];
  };
  const surfaceAt=(x,z,y=Infinity,step=2.8)=>{
    const floor=heightAt(x,z),road=collider.roadAt(x,z,y+step,y);
    return Math.max(floor,pickY(pickY(floor,road,y),deck(x,z,y,step),y));
  };
  const roadsOfChunk=(tx,tz)=>active.get(tx+','+tz)?.rs;
  return {collider,ground,trees,coverAt,heightAt,surfaceAt,roadsOfChunk};
}
