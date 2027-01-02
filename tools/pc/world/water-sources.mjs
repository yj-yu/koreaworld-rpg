// The original terrain stream has the waterway lines and true water
// polygons in memory together. Keep only those inputs tied to the DEM
// being built, never a second map request or a location-based stale copy.
import { AsyncLocalStorage } from 'node:async_hooks';

const sources=new WeakMap();
function record(buffer,tx,tz,maps) {
  if(!maps?.length) return;
  const x=tx*1000,z=tz*1000;
  const near=r=>r.x0<=x+1030 && r.x1>=x-30 && r.z0<=z+1030 && r.z1>=z-30;
  // Same minimum width as the inland stamp in korea-stream.buildTerrain.
  const lines=[];
  for(const m of maps) for(const line of m.ww) if(line.w>=14 && near(line)) lines.push(line);
  if(!lines.length) return;
  const polygons=[];
  for(const m of maps) for(const area of m.w) if(near(area)) polygons.push(area);
  sources.set(buffer,{lines,polygons});
}

// Neighbour requests can resolve in a different order on every visit.
// The first vector box belongs to the terrain, a later one can be the
// wider seashore pass. Unrelated chunk lookups return objects, not maps.
export function observeWater(make,deps) {
  const binding=new AsyncLocalStorage();
  const {createKoreaStreamer}=make({...deps,
    async waitForMap(signal,read) {
      const result=await deps.waitForMap(signal,read);
      const context=binding.getStore();
      if(context && !context.maps && Array.isArray(result) &&
         result.every(m=>Array.isArray(m.ww) && Array.isArray(m.w))) context.maps=result;
      return result;
    }
  });
  return options=>{
    const stream=createKoreaStreamer(options),build=stream.buildTerrain;
    stream.buildTerrain=async(tx,tz,...args)=>{
      const context={};
      const buffer=await binding.run(context,build,tx,tz,...args);
      if(buffer) record(buffer,tx,tz,context.maps);
      return buffer;
    };
    return stream;
  };
}
export function waterSources(buffer) {
  return sources.get(buffer);
}
