// Real local roads, original chunk builder and collision data. No running
// browser, user profile, gameplay session, Unreal build or disk cache.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ChunkCollider,initTerrainOverview } from '../src/streamer.js';
import { openMap,manifest } from '../tools/pc/world/terrain.mjs';
import { localWorker } from '../tools/pc/world/local-worker.mjs';
import { railSites } from '../tools/pc/world/rail-sites.mjs';

export async function railFixture() {
  const previous={self:globalThis.self,postMessage:globalThis.postMessage};
  const map=await openMap();
  function close() {
    map.restore();
    for(const [key,value] of Object.entries(previous)) {
      if(value===undefined) delete globalThis[key];
      else globalThis[key]=value;
    }
  }
  try {
    const file=new URL('../public/'+manifest.terrain.overview,import.meta.url);
    initTerrainOverview(manifest.grid,Uint8Array.from(readFileSync(file)).buffer);
    const send=await localWorker(manifest);
    async function cell(tx,tz) {
      await map.prepare(tx,tz);
      const coll=new ChunkCollider(),roadsByChunk=new Map(),centre=new Map();
      for(let x=tx*2;x<=tx*2+1;x++) for(let z=tz*2;z<=tz*2+1;z++) {
        const data=await map.cell(x,z,'near');
        const a=await send({type:'build',id:1,...data},'built');
        assert.equal(a.key,x+','+z);
        coll.setChunk(a.key,a.coll,a.bounds);
        coll.setRoad(a.key,a.road,a.roadSegs);
        if(a.roadSegs?.length) roadsByChunk.set(a.key,a.roadSegs);
        centre.set(a.key,{coll:a.coll,bounds:a.bounds,road:a.road,roadSegs:a.roadSegs,roadCells:a.roadCells});
      }
      const options={tx,tz,map,coll,roadsByChunk,send,utc:Date.UTC(2026,8,15,4)};
      async function draw(inspect,overrides) {
        const prior={...Object.fromEntries(['window','document','fetch','requestAnimationFrame',
          'cancelAnimationFrame','setInterval','clearInterval','__game'].map(k=>[k,globalThis[k]]))};
        const buildings=new Map(coll.byChunk),extra=coll.extra.slice();
        const probes=()=>{
          const rows=[];
          for(let i=50;i<1000;i+=100) for(let j=50;j<1000;j+=100) {
            const x=tx*1000+i,z=tz*1000+j;
            rows.push([coll.hits({x,z},.29),coll.roadAt(x,z)]);
          }
          return rows;
        };
        const before=probes();
        const parts=await railSites({...options,...overrides,inspect});
        assert.deepEqual(probes(),before,'No change to physical roads or pedestrian obstructions');
        assert.deepEqual(coll.extra,extra);
        assert.equal(coll.byChunk.size,buildings.size);
        for(const [key,list] of buildings) assert.equal(coll.byChunk.get(key),list);
        for(const [k,v] of Object.entries(prior)) assert.equal(globalThis[k],v,k);
        return parts;
      }
      return {options,centre,draw};
    }
    return {cell,map,close};
  } catch(e) {close();throw e;}
}
