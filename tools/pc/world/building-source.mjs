// Observe the original regional stream before encodeChunk drops placement
// provenance. No changes to the rows, ordering, chunk bytes or worker jobs.
import make from '../../../public/app-ext/korea-stream.js';
import { koreaStreamDeps } from '../../../src/korea-stream-deps.js';
import { observeWater } from './water-sources.mjs';

export const REGIONAL=1,VECTOR=2;
const records=new WeakMap();

function origin(b) {
  // korea-stream.assembleRegion assigns a score to both input streams.
  // Only an m_ candidate has the original slot's outline flag and bounds.
  // Exclude fitted service bases, Seoul additions and unrecognised rows.
  if(b.base || !Number.isFinite(b.score) || b.score>=1e9) return 0;
  if(typeof b.outline==='boolean' && Number.isFinite(b.cx+b.cz+b.x0+b.z0+b.x1+b.z1)) return REGIONAL;
  if(b.outline===undefined && b.cx===undefined && b.x0===undefined &&
      (b.hEst===1 || b.hEst===0)) return VECTOR;
  return 0;
}

const deps=koreaStreamDeps();
export const buildingStreamer=observeWater(make,{...deps,
  encodeChunk(tx,tz,buildings,roads) {
    const raw=deps.encodeChunk(tx,tz,buildings,roads);
    if(buildings.length) {
      const kinds=Uint8Array.from(buildings,origin);
      if(kinds.some(v=>v!==0)) records.set(raw,kinds);
    }
    return raw;
  }
});

export function buildingSources(buffer) {
  return records.get(buffer);
}
