import { readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk, decodeHLOD, BFLAG_ROOF_SHIFT } from '../src/chunk-format.js';
import { minAreaRect, polygonArea } from '../src/footprint-metrics.js';

// Intermediate night LOD. Preserve source chunk ownership for streaming masks.
// Footprints are area-adjusted boxes, heights include source estimates.
const root = new URL('../public/', import.meta.url);
const read = name => Uint8Array.from(readFileSync(new URL(name, root))).buffer;
const manifest = JSON.parse(readFileSync(new URL('chunks/manifest.json', root)));
const key = (x,z) => Math.round(x)*65536 + Math.round(z);
const towers = new Set();
for (const b of decodeHLOD(read(manifest.hlod.file))) {
  for (let i=-2;i<=2;i++) for (let j=-2;j<=2;j++) towers.add(key(b.cx+i,b.cz+j));
}
const data = Buffer.alloc(18*manifest.stats.buildings + 4*manifest.stats.chunkCount);
let offset = 0, count = 0, wings = 0;
function write(x,z,w,d,h,yaw,kind) {
  data.writeInt16LE(Math.round(x),offset);
  data.writeInt16LE(Math.round(z),offset+2);
  data[offset+4]=Math.round(w);
  data[offset+5]=Math.round(d);
  data[offset+6]=Math.round(h);
  data[offset+7]=Math.round(yaw*256/Math.PI)&255;
  data[offset+8]=kind;
  offset+=9;
}
// Fit two adjacent rectangles to concave plans. Try splits at the original
// wall coordinates, in both local axes, retaining the smallest combined area.
function fitWings(b, pts, area) {
  const c=Math.cos(b.yaw), s=Math.sin(b.yaw), local=[];
  for(let i=0;i<pts.length;i+=2){
    const x=pts[i]-b.cx,z=pts[i+1]-b.cz;
    local.push([x*c+z*s,z*c-x*s]);
  }
  let best=null, limit=b.w*b.d*.89;
  for(const axis of [0,1]){
    const span=axis?b.d:b.w;
    for(const v of local){
      const cut=v[axis];
      if(Math.abs(cut)>span/2-4) continue;
      const lo=[Infinity,Infinity], hi=[-Infinity,-Infinity];
      for(let i=0;i<local.length;i++){
        const p=local[i],q=local[(i+1)%local.length];
        const a=p[axis]-cut,b=q[axis]-cut,side=+(a>0),y=p[1-axis];
        if(Math.abs(a)>.001){
          lo[side]=Math.min(lo[side],y); hi[side]=Math.max(hi[side],y);
        }
        if(a*b<0){
          const mid=y+(q[1-axis]-y)*a/(a-b);
          for(const j of [0,1]){lo[j]=Math.min(lo[j],mid);hi[j]=Math.max(hi[j],mid);}
        }
      }
      const widths=[span/2+cut,span/2-cut],depths=[hi[0]-lo[0],hi[1]-lo[1]];
      const size=widths[0]*depths[0]+widths[1]*depths[1];
      if(Math.min(...depths)<3 || size<area*.97 || size>=limit) continue;
      limit=size;
      best=[0,1].map(j=>{
        const u=cut+(j-.5)*widths[j], v=(hi[j]+lo[j])*.5;
        const x=axis?v:u,z=axis?u:v;
        return [b.cx+c*x-s*z,b.cz+s*x+c*z,axis?depths[j]:widths[j],axis?widths[j]:depths[j]];
      });
    }
  }
  return best;
}
for (const {tx,tz,file} of Object.values(manifest.chunks)) {
  if (Math.abs(tx)>43 || Math.abs(tz)>43) continue;
  const start = offset;
  offset += 4;
  for (const {pts,h,k,flags} of decodeChunk(read('chunks/'+file)).buildings) {
    if (h < 2.8 || pts.length < 6) continue;
    const area = polygonArea(pts);
    if (area < 20) continue;
    let x=0, z=0;
    for (let i=0;i<pts.length;i+=2) { x+=pts[i]; z+=pts[i+1]; }
    const b = minAreaRect(pts);
    if (towers.has(key(x*2/pts.length,z*2/pts.length)) || towers.has(key(b.cx,b.cz))) continue;
    const scale = Math.min(1,Math.sqrt(area/(b.w*b.d)));
    const w = Math.round(b.w*scale), d = Math.round(b.d*scale);
    if (Math.min(w,d)<3 || Math.max(w,d,h)>255) continue;
    const roof=flags>>BFLAG_ROOF_SHIFT;
    const type=(k&7)|((roof<32?roof:0)<<3);
    const parts=area>95 && scale<.93 && pts.length>=12 && pts.length<=64 && Math.max(b.w,b.d)<255 && fitWings(b,pts,area);
    if (parts) {
      for (const part of parts) write(...part,h,b.yaw,type);
      wings++;
    } else write(b.cx,b.cz,w,d,h,b.yaw,type);
    count++;
  }
  data.writeInt8(tx,start);
  data.writeInt8(tz,start+1);
  data.writeUInt16LE((offset-start-4)/9,start+2);
}
writeFileSync(new URL('data/seoul-night-buildings.bin',root),data.subarray(0,offset));
console.log(count,wings,'additional Seoul buildings,',offset,'bytes');
