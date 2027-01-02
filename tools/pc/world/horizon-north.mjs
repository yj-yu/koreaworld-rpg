// Reuse the northern provider's graded 10 m height and cover grid. This
// retains the source's interpolation, shore, lake and district corrections.
// No separate atlas decoder and no second set of world coordinates.
import { setImmediate as turn } from 'node:timers/promises';
import { decodeSurfaceTile } from '../../../src/streamer.js';
import { TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';

const step=50,width=size/step+1,limit=2048;
const key=(x,z)=>x*65536+z;
function sample(raw,x,z) {
  const g=decodeSurfaceTile(raw),stride=step/g.cell;
  if(g.tx!==x || g.tz!==z || !Number.isInteger(stride) || (g.n-1-2*g.halo)*g.cell!==size)
    throw Error('Invalid northern terrain grid');
  // The Vista vertices are 100 m apart. Its coast shader also checks
  // neighbours at half that spacing. Discard the rest of the DEM now.
  const h=new Float32Array(width*width),c=new Uint8Array(h.length);
  for(let j=0,k=0;j<width;j++) for(let i=0;i<width;i++,k++) {
    const q=g.n*(g.halo+j*stride)+g.halo+i*stride;
    h[k]=g.heights[q];c[k]=g.cover[q];
  }
  return {h,c};
}

export function northernRelief(map) {
  const cache=new Map(),pending=new Map();
  async function prepare(tx,tz,radius=0,cancel) {
    await map.prepare(tx,tz);
    const provider=map.korea.north;
    if(!provider) return;
    // Include the normal and coastline halo. A cold sweep yields to
    // foreground districts. A cancelled move can retain completed tiles
    // but never publishes a partial backdrop. One 43 x 43 window fits.
    let next=performance.now()+2;
    for(let z=tz-radius-1;z<=tz+radius+1;z++) for(let x=tx-radius-1;x<=tx+radius+1;x++) {
      if(!provider.terrainAt(x,z)) continue;
      const id=key(x,z),entry=cache.get(id);
      if(entry) {
        cache.delete(id);cache.set(id,entry);
        continue;
      }
      if(cancel && performance.now()>=next) {
        await turn();
        if(cancel()) return;
        next=performance.now()+2;
      }
      let job=pending.get(id);
      if(!job) {
        job=Promise.resolve(map.ground(x,z)).then(raw=>sample(raw,x,z));
        pending.set(id,job);
      }
      try {cache.set(id,await job);}
      finally {pending.delete(id);}
      if(cache.size>limit) cache.delete(cache.keys().next().value);
    }
  }
  function point(x,z) {
    const tx=Math.floor(x/size),tz=Math.floor(z/size),u=(x-tx*size)/step,v=(z-tz*size)/step;
    // The positive-side tile owns a shared sample. On the last edge of
    // the atlas use the surviving tile, including a lone diagonal corner.
    for(let j=0;j<=(v===0?1:0);j++) for(let i=0;i<=(u===0?1:0);i++) {
      const tile=cache.get(key(tx-i,tz-j));
      if(!tile) continue;
      const k=(v+j*(width-1))*width+u+i*(width-1);
      return [tile.h[k],tile.c[k]];
    }
  }
  function water(x,z) {
    const p=point(x,z);
    if(p) return p[1]!==3?-1:p[0]===0?1:0;
  }
  return {prepare,point,water};
}
