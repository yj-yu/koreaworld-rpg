// Offline only. Use the same overview and tile precedence as the train
// service clock. Detailed terrain streaming must never alter a timetable.
import {readFileSync} from 'node:fs';
import {decodeChunk, decodeTerrainOverview} from '../../src/chunk-format.js';
import {pointInPoly, sampleTri} from '../../src/streamer.js';
import {createKoreaTiles} from './korea-tiles.mjs';

const {chunks,terrain,origin}=JSON.parse(readFileSync('public/chunks/manifest.json'));
export {origin};
const read=file=>{
  const b=readFileSync('public/'+file);
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
};
const city=decodeTerrainOverview(read(terrain.overview));
export const national=decodeTerrainOverview(read('data/korea-overview.bin'));
export function ground(x,z,grid=national) {
  const t=x>=city.x0 && z>=city.z0 && x<=city.x0+(city.nx-1)*city.cell &&
    z<=city.z0+(city.nz-1)*city.cell ? city : grid;
  return sampleTri(t.heights,t.nx,t.nz,t.x0,t.z0,t.cell,x,z,t===city?t.cover:undefined);
}

// A capsule against an entire ring, including long walls with no nearby vertex.
function near(x,z,a,b,c,d,r2) {
  const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));
  return (x-a-t*u)**2+(z-b-t*v)**2<=r2;
}
export function intersects(a,b,wall,r) {
  const {x,z}=a,u=b.x,v=b.z;
  if(wall.x0>Math.max(x,u)+r || wall.x1<Math.min(x,u)-r ||
     wall.z0>Math.max(z,v)+r || wall.z1<Math.min(z,v)-r) return false;
  const p=wall.p,q=r*r;
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2) {
    const l=p[j],m=p[j+1],h=p[i],k=p[i+1];
    if(near(l,m,x,z,u,v,q) || near(x,z,l,m,h,k,q) || near(u,v,l,m,h,k,q)) return true;
    if(((u-x)*(m-z)-(v-z)*(l-x))*((u-x)*(k-z)-(v-z)*(h-x))<0 &&
       ((h-l)*(z-m)-(k-m)*(x-l))*((h-l)*(v-m)-(k-m)*(u-l))<0) return true;
  }
  return pointInPoly(x,z,p);
}

export function obstacleIndex() {
  const tiles=createKoreaTiles('.'),seen=new Set(),grid=new Map();
  const cell=v=>Math.floor(v/80);
  function put(p,height) {
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
    for(let i=0;i<p.length;i+=2) {
      x0=Math.min(x0,p[i]); x1=Math.max(x1,p[i]);
      z0=Math.min(z0,p[i+1]); z1=Math.max(z1,p[i+1]);
    }
    if(x0===x1 || z0===z1) return;
    const wall={p,x0,z0,x1,z1,height};
    for(let i=cell(x0);i<=cell(x1);i++) for(let j=cell(z0);j<=cell(z1);j++) {
      const key=i*65536+j;
      if(!grid.has(key)) grid.set(key,[]);
      grid.get(key).push(wall);
    }
  }
  function load(tx,tz) {
    const key=tx+','+tz;
    if(seen.has(key)) return;
    seen.add(key);
    const entry=chunks[key];
    if(entry) {
      for(const b of decodeChunk(read('chunks/'+entry.file)).buildings) put(b.pts,b.h);
    } else tiles.loadBlds(tx,tz,put);
  }
  return (a,b,r)=>{
    const x0=Math.min(a.x,b.x)-r,x1=Math.max(a.x,b.x)+r;
    const z0=Math.min(a.z,b.z)-r,z1=Math.max(a.z,b.z)+r;
    // A long building can be stored in the adjoining tile.
    for(let x=Math.floor(x0/500)-1;x<=Math.floor(x1/500)+1;x++)
      for(let z=Math.floor(z0/500)-1;z<=Math.floor(z1/500)+1;z++) load(x,z);
    const walls=new Set();
    for(let i=cell(x0);i<=cell(x1);i++) for(let j=cell(z0);j<=cell(z1);j++)
      for(const w of grid.get(i*65536+j)||[])
        if(w.x0<=x1 && w.x1>=x0 && w.z0<=z1 && w.z1>=z0) walls.add(w);
    return [...walls];
  };
}
