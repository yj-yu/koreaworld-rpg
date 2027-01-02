import { Texture } from 'three';
import { buildPark } from '../../../src/landmarks/ballpark.js';
import { TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';

// A shell made without a canvas still needs every map slot. The original
// generator then emits the same UVs, colour buckets and entrance geometry.
export function assemblePark(site) {
  const map=()=>new Texture();
  const it=buildPark(site,{turf:map,signs:map,aggregate:map,netting:map});
  let step=it.next();
  while (!step.done) step=it.next();
  return step.value;
}

// The game calls elevation synchronously. Discover all of its queries
// first, then provide actual ground on either side of the tile boundary.
// Keep only positions and heights for the cook, never a second floor rule.
export async function fitPark(site,x,z,surface) {
  const visit=assemblePark(site);
  try {
    const tile=(u,v)=>[Math.floor(u/size),Math.floor(v/size)];
    const samplers=new Map(),samples=[];
    visit.elevation(x,z,(u,v)=>{
      const pair=tile(u,v);
      samplers.set(pair.join(','),pair);
      return 0;
    });
    for (const [key,pair] of samplers) samplers.set(key,await surface(...pair));
    const y=visit.elevation(x,z,(u,v)=>{
      const ground=samplers.get(tile(u,v).join(','))(u,v);
      if (!Number.isFinite(ground)) throw Error('Missing ballpark approach '+site.id);
      samples.push([u,v,ground]);
      return ground;
    });
    if (!Number.isFinite(y) || !samples.length) throw Error('Missing ballpark datum '+site.id);
    return {y,samples};
  } finally { visit.dispose(); }
}

export function fitStairs(visit,row,bed) {
  let i=0;
  const y=visit.elevation(row.x,row.z,(x,z)=>{
    const sample=bed.samples[i++];
    if (!sample || x!==sample[0] || z!==sample[1]) throw Error('Changed park surface query '+row.id);
    return sample[2];
  });
  if (y!==bed.y || i!==bed.samples.length) throw Error('Stale stadium entrance '+row.id);
}
