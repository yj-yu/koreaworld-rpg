// Where two streets meet at a sharp angle their estimated zebras must not lie across each other: one moves back along its
// own street, still on the carriageway. Bars lengthened to a curved kerb stay out of the zebra of the other street.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { getWorkerBridges, setHanBridgePacked } from '../src/han-geo.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { hdChunk } from '../public/traffic-ext/hd-roads.js';

const url=name=>new URL('../public/'+name,import.meta.url);
const ab=name=>new Uint8Array(fs.readFileSync(url(name))).buffer;
const json=name=>JSON.parse(fs.readFileSync(url(name)));
const manifest=json('chunks/manifest.json');
let msg;
globalThis.self={postMessage:m=>{msg=m;}};
await import('../src/chunk-worker.js');
const river=json('data/han-river.json');
setHanBridgePacked(river.packed,river.rail);
await self.onmessage({data:{type:'init',grid:manifest.grid,tables:WORKER_TABLES,
  overview:decodeTerrainOverview(ab(manifest.terrain.overview)),hanBridges:getWorkerBridges(),
  roofPalette:ROOF_PALETTE,structs:ab('data/road-structures.bin'),sm:url('structs/road-structs.js').href}});
assert.equal(msg.type,'ready',msg.message);


const {abs,hypot}=Math;
const near=async(tx,tz)=>{
  const file=(x,z)=>{const c=manifest.chunks[x+','+z];return c && ab('chunks/'+c.file);},nbBufs=[];
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)if((i||j) && file(tx+i,tz+j))nbBufs.push(file(tx+i,tz+j));
  await self.onmessage({data:{type:'build',key:tx+','+tz,lod:'near',buffer:file(tx,tz),nbBufs,hd:await hdChunk({tx,tz}),
    demBuf:ab(`chunks/height_${tx>>1}_${tz>>1}.bin`)}});
  assert.equal(msg.type,'built',msg.message);
  return msg.road;
};
// Marks and the carriageway at a point: the direction of every zebra there, and whether asphalt lies below.
const at=({pos:p,idx,uv,detail:d},x,z)=>{
  const axes=[];
  let asphalt=false;
  for(let m=0;m<idx.length;m+=3) {
    const [i,j,k]=idx.subarray(m,m+3),a=3*i,b=3*j,c=3*k;
    if(d[i]!==2 && d[i]!==0 && d[i]<10 || abs(p[a]-x)>60 || abs(p[a+2]-z)>60)continue;
    const bx=p[b]-p[a],bz=p[b+2]-p[a+2],cx=p[c]-p[a],cz=p[c+2]-p[a+2],det=bx*cz-bz*cx;
    const q=((x-p[a])*cz-(z-p[a+2])*cx)/det,r=(bx*(z-p[a+2])-bz*(x-p[a]))/det;
    if(!(q>=0 && r>=0 && q+r<=1))continue;
    if(d[i]!==2) {asphalt=true;continue;}
    const f=n=>uv[2*i+n]*(1-q-r)+uv[2*j+n]*q+uv[2*k+n]*r;
    if(f(1)<0 || f(1)>3.6)continue;
    const db=uv[2*j+1]-uv[2*i+1],dc=uv[2*k+1]-uv[2*i+1],ux=bx*dc-cx*db,uz=bz*dc-cz*db,l=hypot(ux,uz);
    if(l>.001)axes.push([ux/l,uz/l]);
  }
  return {axes,asphalt};
};
for(const [name,tx,tz,x,z,zebras] of [
  ['Sadang, south-west arm',0,19,306,9911,2],
  ['lengthened bars across a street mouth',16,-21,8262,-10239,2]
]) {
  const road=await near(tx,tz),seen=[];
  for(let dx=-12;dx<=12;dx+=.5)for(let dz=-12;dz<=12;dz+=.5) {
    const {axes,asphalt}=at(road,x+dx,z+dz);
    if(!axes.length)continue;
    assert.ok(axes.every(a=>abs(a[0]*axes[0][0]+a[1]*axes[0][1])>.97),name+': two zebras cross at '+[x+dx,z+dz]);
    const known=seen.find(s=>abs(s.a[0]*axes[0][0]+s.a[1]*axes[0][1])>.97);
    if(known) {known.n++;known.on+=asphalt;}
    else seen.push({a:axes[0],n:1,on:+asphalt});
  }
  const large=seen.filter(s=>s.n>40);
  assert.ok(large.length>=zebras,name+': both streets keep their zebra '+JSON.stringify(seen));
  for(const s of large)assert.ok(s.on/s.n>.9,name+': on the carriageway '+s.on+' of '+s.n);
}
console.log('[PASS] Zebras of two streets at a sharp corner stay apart');
