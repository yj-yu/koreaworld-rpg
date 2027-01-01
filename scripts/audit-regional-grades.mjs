// Replay the ground-road pass on the unmodified Terrarium DEM. This is
// a controlled comparison, not the final rendered surface with buildings,
// water, bespoke landmarks and streaming fallbacks. Input: folder of z14
// x_y.bin 256x256 LE int16 decimetre tiles. Optional reference files hold
// LE float64 x,z,X,Z,rise,run records in world metres. Do not publish raw
// survey data. Run from the project root with node scripts/audit-regional-grades.mjs DIR [REF...].
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { quadH } from '../src/chunk-base.js';
import { readPacks } from './lib/regional-packs.mjs';
import { cutBores, decodeTunnels, tunnelIndex } from '../public/structs/korea-tunnels.js';
import { easeRoadGrades } from '../public/app-ext/road-grades.js';

const [dir,...files] = process.argv.slice(2);
const { origin:O, chunks } = JSON.parse(readFileSync('public/chunks/manifest.json'));
const { rTiles } = JSON.parse(readFileSync('public/data/korea-atlas.json'));
const bores = tunnelIndex(decodeTunnels(readFileSync('public/data/korea-tunnels.bin')));
const { floor, min, max, abs, hypot } = Math;
const cache = new Map(), n = 105, empty = new Uint8Array(n*n);
function sampleTile(x,z) {
  const id = x*32768+z;
  if (!cache.has(id)) {
    if (cache.size >= 128) cache.delete(cache.keys().next().value);
    const b = readFileSync(join(dir,x+'_'+z+'.bin'));
    if (b.length !== 131072) throw Error('Invalid DEM tile');
    cache.set(id,new Int16Array(b.buffer,b.byteOffset,65536));
  }
  return cache.get(id);
}
function axis(f) {
  const tile = floor(f), pixel = max(0,min(255,(f-tile)*256-.5)), a = floor(pixel);
  return { tile, a, b:min(255,a+1), t:pixel-a };
}
function grid(x,z,h) {
  const xx = Array.from({length:n},(_,i)=>axis((O.lon+(x+i*10)/O.kx+180)/360*16384));
  for (let j=0;j<n;j++) {
    const v = axis((1-Math.asinh(Math.tan((O.lat-(z+j*10)/O.kz)*Math.PI/180))/Math.PI)*8192);
    let prev, a;
    for (let i=0;i<n;i++) {
      const u=xx[i];
      if (prev!==u.tile) { prev=u.tile; a=sampleTile(prev,v.tile); }
      const p=v.a*256, q=v.b*256;
      h[j*n+i]=((1-v.t)*((1-u.t)*a[p+u.a]+u.t*a[p+u.b])+v.t*((1-u.t)*a[q+u.a]+u.t*a[q+u.b]))*.1;
    }
  }
}
function at(h,x,z) {
  const i=floor(x), j=floor(z), p=j*n+i, u=x-i, v=z-j;
  return quadH(Math.round(h[p]*10),Math.round(h[p+1]*10),Math.round(h[p+n]*10),Math.round(h[p+n+1]*10),u,v,false)/10;
}
const refs=files.map(file=>{
  const b=readFileSync(file), data=new Float64Array(b.buffer,b.byteOffset,b.length/8), index=new Map();
  if (data.length%6) throw Error('Incomplete reference');
  for(let i=0;i<data.length;i+=6) {
    const k=floor(data[i]/1000)*4096+floor(data[i+1]/1000);
    if (!index.has(k)) index.set(k,[]);
    index.get(k).push(i);
  }
  return {data,index,stats:{samples:data.length/6,used:0,changed:0,better:0,worse:0,before:0,after:0}};
});
const totals={packs:0,tiles:0,excludedSlots:0,records:0,segments:0,structures:0,ground:0,km:0,changedCells:0,
  changedRoads:0,samples:0,over20Before:0,over20After:0,newOver20:0,ms:0};
const h=new Float32Array(n*n), after=h.slice();
for(let pack=0;pack<rTiles.length;pack+=2) {
  const groups=new Map();
  for (const {tx,tz,roads} of readPacks('public/korea',rTiles.slice(pack,pack+2)).values()) {
    if(chunks[tx+','+tz]) { totals.excludedSlots++; continue; }
    const x=tx>>1,z=tz>>1,k=x*4096+z;
    if(!groups.has(k)) groups.set(k,{x,z,slots:[]});
    for(const r of roads) {
      totals.records++; totals.segments+=r.pts.length/2-1;
      r.flags=r.fl; r.w=r.w10/10;
    }
    groups.get(k).slots[(tx&1)+2*(tz&1)]=cutBores(roads,bores.at(tx,tz));
  }
  totals.packs++;
  for(const [k,{x,z,slots}] of groups) {
    totals.tiles++;
    const x0=x*1000-20,z0=z*1000-20,near=new Set();
    for(let i=-1;i<3;i++)for(let j=-1;j<3;j++)for(const t of bores.at(x*2+i,z*2+j))near.add(t);
    grid(x0,z0,h); after.set(h);
    const start=performance.now();
    totals.changedCells+=easeRoadGrades(n,x0,z0,slots,after,empty,empty,empty,near);
    totals.ms+=performance.now()-start;
    function rise(a,b,c,d,run,ref) {
      const u=(a-x0)/10,v=(b-z0)/10,U=(c-x0)/10,V=(d-z0)/10;
      if(min(u,v,U,V)<0 || max(u,v,U,V)>=104 || !(run>0)) return false;
      const f=(at(h,U,V)-at(h,u,v))/run,g=(at(after,U,V)-at(after,u,v))/run;
      if(ref) {
        const {stats:s,dy}=ref;
        s.used++;
        if(abs(f-g)>1e-7) {
          const before=abs(f-dy/run), now=abs(g-dy/run);
          s.changed++; s.before+=before; s.after+=now;
          if(now<before)s.better++;else s.worse++;
        }
      } else {
        totals.samples++;
        if(abs(f)>.200001)totals.over20Before++;
        if(abs(g)>.200001){totals.over20After++;if(abs(f)<=.200001)totals.newOver20++;}
      }
      return abs(f-g)>1e-7;
    }
    for(const {index,data:d,stats} of refs)for(const i of index.get(k)||[])
      rise(d[i],d[i+1],d[i+2],d[i+3],d[i+5],{stats,dy:d[i+4]});
    for(const roads of slots)if(roads)for(const r of roads) {
      if(r.flags&193 || r.c>5){totals.structures++;continue;}
      totals.ground++;
      const p=r.pts;
      let touched=false;
      for(let i=2;i<p.length;i+=2) {
        const a=p[i-2],b=p[i-1],dx=p[i]-a,dz=p[i+1]-b,L=hypot(dx,dz),m=Math.ceil(L/10);
        totals.km+=L/1000;
        for(let j=0;j<m;j++)if(rise(a+dx*j/m,b+dz*j/m,a+dx*(j+1)/m,b+dz*(j+1)/m,L/m))touched=true;
      }
      if(touched)totals.changedRoads++;
    }
  }
  if(totals.packs%50===0)console.error(totals.packs,totals.records);
}
console.log(JSON.stringify({totals,references:refs.map(r=>r.stats)},null,2));
