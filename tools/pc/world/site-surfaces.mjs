// Dispatch the original on-approach artwork only in its owner cell. A
// building spanning a seam samples the real DEM on both sides, without
// changing the centre of the scene, a collider or an interaction.
import { ChunkCollider,decodeSurfaceTile,sampleTri } from '../../../src/streamer.js';
import { TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';
import { lawnDry } from '../../../public/props-ext/plaza-season.js';
import { northernTile,validTile } from './terrain.mjs';

// Positive UV1 codes are disjoint from the district paint keys. Old KWR1
// clients will still display an ordinary prop with the source vertex RGB.
export const firstSite=32;
export function siteFinish(part,utc) {
  const {pos,col,norm,idx,uv,finish}=part;
  const count=pos?.length/3;
  if(!Number.isSafeInteger(count) || count<3 || idx?.length%3 || !idx?.length ||
    !(idx instanceof Uint32Array || idx instanceof Uint16Array) ||
    ![pos,col,norm].every(v=>v instanceof Float32Array && v.length===count*3) ||
    ![uv,finish].every(v=>v instanceof Float32Array && v.length===count*2))
    throw Error('Invalid local site geometry');
  const tags=new Float32Array(finish.length),dry=lawnDry(utc,null);
  // The renderer binds one material per section. Wires also use the
  // normal as a tangent for their screen-facing ribbon.
  const pass=k=>k===29?'wire':k===13?'roof':(k===7 || k===9)?'mask':'opaque';
  let tint=col;
  for(let i=0;i<count;i++) {
    const kind=finish[i*2],glow=finish[i*2+1];
    if(!Number.isInteger(kind) || kind<0 || kind>=32 || !Number.isFinite(glow) || glow<0 || glow>100 ||
       pass(kind)!==pass(finish[0]) || (kind===13 && glow>1) ||
       (kind===29 && (!Number.isInteger(glow) || glow>4 || Math.abs(uv[i*2])!==1 ||
        !(uv[i*2+1]>=0 && uv[i*2+1]<=1))))
      throw Error('Invalid local site finish');
    tags[i*2]=firstSite+kind;
    tags[i*2+1]=glow;
    if(kind===3) {
      // Same seasonal straw multiplier as the original lawn material.
      if(tint===col) tint=col.slice();
      tint[3*i]*=.86+.89*dry;
      tint[3*i+1]*=.90+.05*dry;
      tint[3*i+2]*=.90+.85*dry;
    }
  }
  return {...part,siteTags:tags,col:tint};
}

export async function sampleSites({map,tx,tz,coll,roads,roadsByChunk,shops,signs,utc,send,nearby},providers) {
  if(northernTile(tx,tz)) return [];
  const active=providers.filter(([near])=>near(tx,tz));
  if(!active.length) return [];
  const cache=new Map();
  function ground(x,z) {
    const cx=Math.floor(x/size),cz=Math.floor(z/size);
    const key=cx+','+cz,grid=cache.get(key);
    if(grid) return grid;
    if(!validTile(cx,cz) || northernTile(cx,cz) || Math.max(Math.abs(cx-tx),Math.abs(cz-tz))>4)
      throw RangeError('Out of range site terrain at '+key);
    throw new MissingSurface(cx,cz);
  }
  function heightAt(x,z) {
    const g=ground(x,z);
    return sampleTri(g.heights,g.n,g.n,g.x0,g.z0,g.cell,x,z,g.cover);
  }
  function coverAt(x,z) {
    const g=ground(x,z);
    return g.cover[Math.round((z-g.z0)/g.cell)*g.n+Math.round((x-g.x0)/g.cell)];
  }
  async function load(x,z) {
    const grid=decodeSurfaceTile(await map.ground(x,z));
    if(grid.tx!==x || grid.tz!==z) throw Error('Mismatched site surface');
    cache.set(x+','+z,grid);
  }
  // Neighbours were requested by the chunk worker. Only decode a new
  // buffer when the artwork actually touches it.
  await load(tx,tz);
  const keys=new Set(),out=[];
  let extended;
  const requested=new Set();
  const lastNeighbour=active.findLast(provider=>provider[2]);
  for(const provider of active) {
    const [,build,needsNeighbours,directionOnly]=provider;
    let items;
    for(;;) {
      try {
        const base={tx,tz,coll,roads,roadsByChunk,shops,signs,existing:out,utc,heightAt,coverAt,surfaceAt:ground};
        const owners=needsNeighbours?.(tx,tz,base);
        // Farm blocks only need the owner chunks within reach of the
        // original road query. Existing sites request the entire ring.
        const partial=owners instanceof Set,wide=partial ? owners.size>0 : owners;
        if(wide) {
          if(!extended) {
            const extra=new ChunkCollider();
            for(const [key,list] of coll.byChunk) extra.setChunk(key,list);
            extended={coll:extra,roads:roads.slice(),roadsByChunk:roadsByChunk && new Map(roadsByChunk),
              shops:new Map(shops),centreCollider:coll};
          }
          for(let x=tx*2-1;x<=tx*2+2;x++) for(let z=tz*2-1;z<=tz*2+2;z++) {
            const key=x+','+z,cx=Math.floor(x/2),cz=Math.floor(z/2);
            if((cx===tx && cz===tz) || requested.has(key) || (partial && !owners.has(key))) continue;
            requested.add(key);
            if(!validTile(cx,cz) || northernTile(cx,cz)) continue;
            let chunk=nearby?.get(key);
            if(!chunk) {
              const source=await map.neighbour(x,z);
              if(!source) continue;
              // A reduced owner may never be reused by a later consumer.
              const short=partial && provider===lastNeighbour && directionOnly?.(x,z,source);
              chunk=short || await send({id:1,...await map.cell(x,z,'near')},'built');
            }
            extended.coll.setChunk(key,chunk.coll,chunk.bounds);
            if(chunk.road) extended.coll.setRoad(key,chunk.road,chunk.roadSegs,chunk.roadCells);
            if(chunk.shop) extended.shops.set(key,chunk.shop);
            if(chunk.roadSegs?.length) extended.roadsByChunk?.set(key,chunk.roadSegs);
            extended.roads.push(...(chunk.roadSegs??[]));
          }
        }
        items=await build(wide?{...base,...extended}:base);
        break;
      } catch(e) {
        if(!(e instanceof MissingSurface) || cache.has(e.x+','+e.z)) throw e;
        await load(e.x,e.z);
      }
    }
    for(const {key,part,labels} of items) {
      if(typeof key!=='string' || !key || keys.has(key)) throw Error('Duplicate local site '+key);
      keys.add(key);
      out.push({key,part:siteFinish(part,utc),...(labels?.length && {labels})});
    }
  }
  return out;
}

class MissingSurface extends Error {
  constructor(x,z) {
    super('Missing site terrain');
    this.x=x;this.z=z;
  }
}
