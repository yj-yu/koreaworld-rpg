// A sparse extension of the existing groundcover, not a replacement for
// the camera's half-metre lawn. The four-metre cells and their clumps are
// estimated. Store admissible envelopes, never world or gameplay objects.
import {deflateSync} from 'node:zlib';
import {TERRAIN_TILE_SIZE as size,RFLAG_BRIDGE,decodeChunk} from '../../../src/chunk-format.js';
import {roadIndex,run} from '../../../src/street-props.js';
import {circleIndex} from '../../../src/props/sidewalk-props-placement.js';

export const turfStep=4,turfSide=size/turfStep,turfBytes=turfSide*turfSide/4;
const half=turfStep*.5,reach=1.98;

// Exclude the complete painted width, including any sidewalk, kerb,
// bridge, stop bay or junction not present in a centreline index.
// Use separating axes for diagonal roads. Their bounding box alone could
// erase a whole field. Kept roots lie less than two metres from the centre.
function outside(p,a,b,c,x,z,r) {
  const u=p[b]-p[a],v=p[b+2]-p[a+2],pad=(Math.abs(u)+Math.abs(v))*r;
  const d=u*(z-p[a+2])-v*(x-p[a]);
  if (Math.abs(d)<=pad) return false;
  const side=u*(p[c+2]-p[a+2])-v*(p[c]-p[a]);
  return side===0 || (d<0)!==(side<0);
}
export function clearPaving(pages,mask,ox,oz,step=turfStep) {
  const side=size/step,r=step*.5;
  for (const page of pages||[]) {
    const mesh=page.road;
    if (!mesh?.idx?.length) continue;
    const {pos:p,idx}=mesh;
    for (let i=0;i<idx.length;i+=3) {
      const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
      const left=Math.max(0,Math.floor((Math.min(p[a],p[b],p[c])-ox)/step));
      const right=Math.min(side-1,Math.floor((Math.max(p[a],p[b],p[c])-ox)/step));
      if (right<left) continue;
      const top=Math.max(0,Math.floor((Math.min(p[a+2],p[b+2],p[c+2])-oz)/step));
      const bottom=Math.min(side-1,Math.floor((Math.max(p[a+2],p[b+2],p[c+2])-oz)/step));
      for (let j=top;j<=bottom;j++) {
        const z=oz+j*step+r;
        for (let u=left;u<=right;u++) {
          const k=j*side+u;
          if (!mask[k]) continue;
          const x=ox+u*step+r;
          if (!outside(p,a,b,c,x,z,r) && !outside(p,b,c,a,x,z,r) && !outside(p,c,a,b,x,z,r)) mask[k]=0;
        }
      }
    }
  }
}

export function turfMask({tx,tz,coll,roads,pages,blocked,coverAt,heightAt,avoid},
    {tufts=[],occupied=circleIndex(avoid||[]),rd=run(roadIndex(roads,9,undefined,half))}={}) {
  const ox=tx*size,oz=tz*size,width=turfSide;
  const near=new Uint8Array(width*width),mask=new Uint8Array(width*width);
  // Only an actual source tuft from hill-cover.js may recruit taller
  // neighbours or sparse undergrowth in rocky ground and shaded woodland.
  for (const {x,z} of tufts) {
    const i=Math.floor((x-ox)/turfStep),j=Math.floor((z-oz)/turfStep);
    if (i>=0 && i<width && j>=0 && j<width) near[j*width+i]=coverAt(x,z);
  }
  let count=0;
  for (let j=0;j<width;j++) for (let i=0;i<width;i++) {
    const k=j*width+i,x=ox+i*turfStep+half,z=oz+j*turfStep+half,c=coverAt(x,z);
    if (c!==2 && c!==5 && !((c===1 || c===12) && near[k]===c)) continue;
    if (coverAt(x-reach,z-reach)!==c || coverAt(x+reach,z-reach)!==c ||
        coverAt(x-reach,z+reach)!==c || coverAt(x+reach,z+reach)!==c) continue;
    mask[k]=c===5?2:c===2?(near[k]===2?3:2):1;
    count++;
  }
  if (!count) return;
  clearPaving(pages,mask,ox,oz);
  let used=0;
  for (let k=0;k<mask.length;k++) {
    if (!mask[k]) continue;
    const x=ox+k%width*turfStep+half,z=oz+Math.floor(k/width)*turfStep+half;
    const h=heightAt(x,z),dx=heightAt(x+.5,z)-h,dz=heightAt(x,z+.5)-h;
    if (!(Math.abs(dx)+Math.abs(dz)<=.29) || rd(x,z,half,9) || occupied.hits(x,z,half) ||
        coll.kindAt(x,z) || coll.onTrack(x,z,half) || blocked(x,z,half)) mask[k]=0;
    else used++;
  }
  if (used) return mask;
}

// The owner of a crossing can be a neighbouring chunk, even when only
// this tile is loaded. Reuse the worker's search margins, including wide
// pedestrian corners, and the original segment width (src/chunk-worker.js).
// Only the twelve already eligible neighbours of the four owner chunks.
function crossing(mask,ox,oz,{pts,c,w,flags}) {
  const r=w*.5+(c<=4 && !(flags&RFLAG_BRIDGE)?14:7)+half*Math.SQRT2;
  for (let n=2;n<pts.length;n+=2) {
    const x=pts[n-2]-ox,z=pts[n-1]-oz,a=pts[n]-ox,b=pts[n+1]-oz;
    const lo=Math.max(0,Math.floor((Math.min(x,a)-r)/turfStep));
    const hi=Math.min(turfSide-1,Math.floor((Math.max(x,a)+r)/turfStep));
    if (lo>hi) continue;
    const top=Math.max(0,Math.floor((Math.min(z,b)-r)/turfStep));
    const end=Math.min(turfSide-1,Math.floor((Math.max(z,b)+r)/turfStep));
    const u=a-x,v=b-z,len=u*u+v*v||1;
    for (let j=top;j<=end;j++) for (let i=lo;i<=hi;i++) {
      const k=j*turfSide+i;
      if (!mask[k]) continue;
      const p=i*turfStep+half-x,q=j*turfStep+half-z;
      const f=Math.max(0,Math.min(1,(p*u+q*v)/len));
      if ((p-u*f)**2+(q-v*f)**2<=r*r) mask[k]=0;
    }
  }
}

export async function publishTurf(mask,tx,tz,map,lake) {
  if (!mask) return;
  const ox=tx*size,oz=tz*size;
  // Lake polygons have their own shore and can differ from the 10 m
  // nearest cover. Include the full triangle, just as for paving.
  if (lake?.idx?.length) clearPaving([{road:lake}],mask,ox,oz);
  for (let i=-1;i<=2;i++) for (let j=-1;j<=2;j++) {
    if (i>=0 && i<2 && j>=0 && j<2) continue;
    const raw=await map.neighbour(2*tx+i,2*tz+j);
    if (raw) for (const road of decodeChunk(raw,true).roads) crossing(mask,ox,oz,road);
  }
  if (!mask.some(Boolean)) return;
  const packed=Buffer.alloc(turfBytes);
  for (let k=0;k<mask.length;k+=4)
    packed[k>>2]=mask[k]|mask[k+1]<<2|mask[k+2]<<4|mask[k+3]<<6;
  // Fixed decoded size, using the engine's existing zlib and Base64
  // readers. No new per-frame record, sidecar, timer or network service.
  return deflateSync(packed,{level:1}).toString('base64');
}
