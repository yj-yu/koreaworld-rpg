// Use the original sign planner, including its fit to the wall and priority
// for competing tenants. Only the resulting room kind enters the PC mesh.
import { existsSync,readFileSync } from './build-inputs.mjs';
import { planChunkSigns,setSignBrands } from '../../../src/signs.js';
import { shopRows } from '../../../src/worker-init-data.js';
import { pointInPoly,sampleTri,decodeSurfaceTile } from '../../../src/streamer.js';
import { SEOUL_HERO_LANDMARKS,SEOUL_ORIGIN,heroLandmarkExclusion,inHeroLandmarkExclusion } from '../../../src/districts.js';
import { windowCoordinates } from './windows.mjs';

const root=new URL('../../../public/',import.meta.url);
const catalogue=new URL('data/sign-brands.json',root);
const projected=new WeakMap();
let exclusions;

export function prepareShopStyles() {
  if (!existsSync(catalogue)) return false;
  if (!exclusions) {
    const {brands,look}=JSON.parse(readFileSync(catalogue)),origin=SEOUL_ORIGIN;
    setSignBrands(brands,look);
    const east=lon=>(lon-origin.lon)*origin.kx,south=lat=>(origin.lat-lat)*origin.kz;
    const sites=SEOUL_HERO_LANDMARKS.map(l=>heroLandmarkExclusion(l,east,south)).filter(Boolean);
    exclusions={sites,models:look.models};
  }
  return true;
}

function plainNear(tx,tz) {
  prepareShopStyles();
  // Same exceptions for authored fronts as sCtx in streamer.js.
  const {sites,models}=exclusions,x=tx*500+250,z=tz*500+250;
  const near=sites.filter(p=>Math.abs(p.x-x)<450 && Math.abs(p.z-z)<450);
  for(let i=0;i<models?.length;i+=3) if (Math.abs(models[i]-x)<400 && Math.abs(models[i+1]-z)<400)
    near.push({x:models[i],z:models[i+1],r:models[i+2]});
  return q=>!near.some(l=>inHeroLandmarkExclusion(l,(q.x0+q.x1)/2,(q.z0+q.z1)/2));
}

// Read just the DEMs already supplied to this chunk. Cache with the source
// buffer, so that a new terrain generation cannot reuse the previous one.
function heightSampler(job) {
  const grids=[job.demBuf,...job.extraDemBufs].filter(Boolean).map(buf=>{
    if (!projected.has(buf)) projected.set(buf,decodeSurfaceTile(buf));
    return projected.get(buf);
  });
  return (x,z)=>{
    const t=grids.find(t=>t.tx===Math.floor(x/1000) && t.tz===Math.floor(z/1000)) || grids[0];
    return sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover);
  };
}

export function shopRooms(chunk,job,manifest,worker,regional,signs) {
  if (job.lod!=='near' || !chunk.shop?.idx?.length || !chunk.coll?.length) return;
  const {key}=job,entry=manifest.chunks[key];
  let rows=regional;
  if (entry?.sFile) {
    if (!/^s_-?\d+_-?\d+\.json$/.test(entry.sFile)) throw Error('Invalid shop input');
    const file=new URL('chunks/'+entry.sFile,root);
    if (existsSync(file)) rows=JSON.parse(readFileSync(file));
  }
  const shops=shopRows(worker.commSigns?.get(key),rows);
  if (!shops?.length || !existsSync(catalogue)) return;
  let rooms;
  const fitted=planChunkSigns(shops,{
    plain:plainNear(...key.split(',').map(Number)),shop:chunk.shop,blds:chunk.coll,pip:pointInPoly,
    heightAt:heightSampler(job),signFaces:worker.signFaces?.get(key),signMountCm:manifest.signMountCm?.[key],
    rooms:packed=>{rooms=packed;}
  });
  // Keep the original face, owner and mounting depth until the near
  // tile is baked. Never run a second placement pass for lettering.
  if (signs) for (const item of fitted) signs.push(item);
  return rooms;
}

// putRoom in signs.js stores ten 4-bit trades as two float32 integers.
// Neither an 8-bit colour nor a half-precision UV can retain those words.
// Store two kinds per face in UV1.y, indexed by the ORIGINAL bay parity.
// Split only where another bay of the same parity needs a different kind.
// A blank bay stays blank. Old readers still see y>=2, a shop.
export function shopBays(part,local) {
  const {idx,uv,rooms}=part,count=local.length/12;
  if (!rooms || !Number.isInteger(count) || idx.length!==count*6) return {...part,pos:local};
  const cuts=[];
  for(let i=0;i<count;i++) {
    const u=uv[8*i],n=uv[8*i+2]-u,at=i*12;
    if (rooms[at]>=-.5 || !(n>0) || !Number.isInteger(n) || !Number.isInteger(u)) {
      cuts.push([i,0,1,0]);
      continue;
    }
    let code=0,used=0,first=0;
    // Two empty positions after the ten named ones clear both parities.
    for(let j=0;j<Math.min(n,12);j++) {
      const kind=j<10?(rooms[at+(j<5?1:2)]>>((j%5)*4))&15:0;
      const shift=((u+j)&1)*4,mask=15<<shift,bits=kind<<shift;
      if ((used&mask) && (code&mask)!==bits) {
        cuts.push([i,first,j/n,code]);
        first=j/n;
        used=code=0;
      }
      used|=mask;
      code|=bits;
    }
    cuts.push([i,first,1,code]);
  }
  const result={...part,pos:local};
  if (cuts.length!==count) {
    // Interpolate in tile space to avoid losing centimetres at the far
    // ends of the country. The worker's quads run A B C D around the pane.
    result.idx=new Uint32Array(cuts.length*6);
    const channels=[];
    for(const [name,size] of [['pos',3],['uv',2],['col',3],['norm',3],['detail',1]]) {
      if (!result[name]) continue;
      const source=result[name],target=new Float32Array(cuts.length*4*size);
      channels.push({source,target,size});
      result[name]=target;
    }
    for(let i=0;i<cuts.length;i++) {
      const [face,lo,hi]=cuts[i];
      for(let j=0;j<6;j++) {
        const corner=idx[face*6+j]-face*4;
        if (corner<0 || corner>=4) return {...part,pos:local};
        result.idx[i*6+j]=i*4+corner;
      }
      for(const {source,target,size} of channels) for(let j=0;j<4;j++) {
        const start=(face*4+(j<2?0:3))*size,end=(face*4+(j<2?1:2))*size;
        const t=j===0 || j===3?lo:hi;
        for(let k=0;k<size;k++) {
          const a=source[start+k],b=source[end+k];
          target[(i*4+j)*size+k]=!t || a===b?a:t===1?b:a+(b-a)*t;
        }
      }
    }
  }
  result.windows=windowCoordinates('shop',result.uv);
  const {tag}=result.windows;
  for(let i=0;i<cuts.length;i++) for(let j=1;j<8;j+=2) if (tag[i*8+j]===2) tag[i*8+j]+=cuts[i][3];
  return result;
}
