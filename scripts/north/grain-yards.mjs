// Run grain-yards.py first in the northern source cache.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {deflateRawSync,inflateRawSync} from 'node:zlib';
import {createKoreaStreamer} from '../../src/korea-stream.js';
import {streetSampler} from './street-sampler.mjs';

// Work from the rendered surface in a ring around every candidate.
// The long edge runs parallel to the lane. Keep the apron of each
// building and both shoulders free, even before the first walkthrough.
const {floor,round,hypot,cos,sin,abs,PI}=Math;
const circle=Array.from({length:16},(_,i)=>[cos(PI*i/8),sin(PI*i/8)]);
const patchKey=(x,z)=>floor(x/1000)*2048+floor(z/1000);
const groundCodes=new Set([0,1,2,11,12]);

function perimeter(roadsOfChunk,points){
  const ways=[],sampled=new Set();
  for(const [x,z] of points){
    const u=floor(x/500),v=floor(z/500);
    for(let i=u-1;i<=u+1;i++)for(let j=v-1;j<=v+1;j++){
      const key=i*4096+j;
      if(sampled.has(key))continue;
      sampled.add(key);
      for(const r of roadsOfChunk(i,j)||[]){
        for(let n=1;n<r.pts.length;n++){
          const [a,b]=r.pts[n-1],[c,d]=r.pts[n];
          const s=c-a,t=d-b,w=r.w*.5;
          if(!Number.isFinite(w)||s*s+t*t<.001)continue;
          ways.push({a,b,s,t,w,k:r.c,
            x0:Math.min(a,c)-w-24,x1:Math.max(a,c)+w+24,
            z0:Math.min(b,d)-w-24,z1:Math.max(b,d)+w+24});
        }
      }
    }
  }
  return (x,z,angle)=>{
    let gap=23,best;
    for(const w of ways){
      if(x<w.x0||x>w.x1||z<w.z0||z>w.z1)continue;
      const dx=x-w.a,dz=z-w.b;
      const u=Math.max(0,Math.min(1,(dx*w.s+dz*w.t)/(w.s*w.s+w.t*w.t)));
      const ex=dx-u*w.s,ez=dz-u*w.t;
      const d=hypot(ex,ez)-w.w;
      if(d<gap){
        gap=d;
        best={gap:round(10*d),cls:w.k,
          facing:round(100*(cos(angle)*ez-sin(angle)*ex)/(d+w.w||1))};
      }
    }
    return best;
  };
}

async function survey(world,manifest,raw,trace){
  const zones=new Map(),north=world.north;
  for(const [farm,sites] of raw){
    for(const [x,z,angle,,road] of sites){
      if(!north.owns(floor(x/500),floor(z/500))||north.capitalAt(x,z)||north.blocked(x,z,9))continue;
      const key=patchKey(x,z);
      if(!zones.has(key))zones.set(key,[]);
      zones.get(key).push({farm,x,z,angle,road});
    }
  }
  let n=0,all=0;
  const results=[];
  for(const [key,places] of [...zones].sort(([a],[b])=>a-b)){
    const points=places.map(({x,z})=>[x,z]);
    const {collider,ground,coverAt,surfaceAt,trees,roadsOfChunk}=await streetSampler(world,manifest,points,north);
    const side=perimeter(roadsOfChunk,points);
    const solids=Array.from(collider.byChunk.values()).flat();
    for(const p of places){
      all++;
      const {x,z,angle}=p;
      if(north.deck(x,z)!=null||!groundCodes.has(coverAt(x,z)))continue;
      const face=side(x,z,angle);
      if(!face||face.gap<26||face.gap>192||face.facing<92||![4,5].includes(face.cls))continue;
      let room=99,homes=0;
      for(const b of solids){
        if(b.x0>x+48||b.x1<x-48||b.z0>z+48||b.z1<z-48)continue;
        const r=hypot(Math.max(b.x0-x,x-b.x1,0),Math.max(b.z0-z,z-b.z1,0));
        if(r<room)room=r;
        if(r<46)homes++;
      }
      if(room<5.6||room>37||trees.some(([u,v])=>(x-u)**2+(z-v)**2<19))continue;
      const ht=ground(x,z),y=round(ht*100);
      if(!Number.isFinite(y)||abs(ht-surfaceAt(x,z))>.04)continue;
      if(collider.push({x,z},2.9,ht+.44)||Number.isFinite(collider.roadAt(x,z)))continue;
      const land=circle.map(([u,v])=>coverAt(x+u*36,z+v*36));
      const fields=land.filter(k=>k===11).length;
      const built=land.filter(k=>k===0).length;
      if(fields<1||built>13)continue;
      const sx=round((ground(x+1.5,z)-ground(x-1.5,z))*500/3);
      const sz=round((ground(x,z+1.5)-ground(x,z-1.5))*500/3);
      if(hypot(sx,sz)>41)continue;
      const heading=round(angle*32768/PI)&65535;
      const a=cos(heading*PI/32768),b=sin(heading*PI/32768);
      let miss=0;
      for(const s of [-2,-1,0,1,2])for(const v of [-1.45,-.75,0,.75,1.45]){
        const dx=a*s-b*v,dz=b*s+a*v,u=x+dx,w=z+dz;
        if(north.deck(u,w)!=null||!groundCodes.has(coverAt(u,w))||
          Number.isFinite(collider.roadAt(u,w))){miss=1;continue;}
        const expected=y*.01+(dx*sx+dz*sz)/500;
        miss=Math.max(miss,abs(ground(u,w)-expected),abs(surfaceAt(u,w)-expected));
      }
      if(!(miss<.039))continue;
      results.push({...p,...face,y,sx,sz,heading,miss:Math.ceil(miss*1000),
        room:round(room*10),homes,fields,built,cover:coverAt(x,z)});
    }
    if(trace&&++n%100===1)trace(n,zones.size,all,results.length,key);
  }
  return results;
}

// Favour a clear view from the lane and the flattest part of each yard.
// A farmyard boundary locates a scene. It does not identify a household.
function choose(places){
  const {abs,hypot,imul,floor}=Math;
  const free=places.filter(p=>p.miss<=12&&hypot(p.sx,p.sz)<=28&&p.fields>=2&&
    p.homes>=2&&p.room>=68&&p.room<=325&&p.gap>=32&&p.gap<=158);
  function score(p){
    return p.miss*12+hypot(p.sx,p.sz)*3+abs(p.gap-62)*.74+abs(p.room-124)*.24
      +Math.max(0,6-p.fields)*6+Math.max(0,5-p.homes)*6+(100-p.facing)*2;
  }
  free.sort((a,b)=>score(a)-score(b)||a.farm-b.farm||a.x-b.x||a.z-b.z);
  const used=new Set(),chosen=[];
  for(const p of free){
    if(used.has(p.farm)||chosen.some(q=>(p.x-q.x)**2+(p.z-q.z)**2<52**2))continue;
    const seed=(imul(p.farm,0x85ebca6b)^imul(floor(p.x),0x9e3779b1))>>>0;
    const kind=p.gap<41&&p.room<97 ? 0 : seed%3;
    chosen.push({...p,kind});
    used.add(p.farm);
  }
  return chosen.sort((a,b)=>a.x-b.x||a.z-b.z);
}

// KGY1. Store the centre and grade of the same plane used by the
// walker, independent of the order in which adjacent tiles arrive.
function pack(sites){
  const buf=Buffer.alloc(4+17*sites.length);
  buf.write('KGY1');
  const cells=new Set();
  for(let i=0;i<sites.length;i++){
    const {x,y,z,heading,sx,sz,kind}=sites[i],j=4+17*i;
    buf.writeInt32LE(round(x*10),j);
    buf.writeInt32LE(y,j+4);
    buf.writeInt32LE(round(z*10),j+8);
    buf.writeUInt16LE(heading,j+12);
    buf.writeInt8(sx,j+14);
    buf.writeInt8(sz,j+15);
    buf.writeUInt8(kind,j+16);
    cells.add(floor(x/256)*8192+floor(z/256));
  }
  const sorted=[...cells].sort((a,b)=>a-b),lines=[];
  for(let j=0;j<sorted.length;j+=12)lines.push('  '+sorted.slice(j,j+12).join(','));
  const index='const yardCells=new Set([\n'+lines.join(',\n')+'\n]);';
  return {bytes:deflateRawSync(buf,{level:9}),index};
}

const base=new URL('../../public/',import.meta.url);
const read=p=>readFileSync(new URL(p,base));
const manifest=JSON.parse(read('chunks/manifest.json'));
globalThis.fetch=async p=>{
  try{return new Response(read(p));}
  catch(e){if(e.code==='ENOENT')return new Response(null,{status:404});throw e;}
};
const raw=JSON.parse(readFileSync('farmyard-edges.json'));
const world=createKoreaStreamer({manifest,assetUrl:s=>s,scene:null});
await world.readyP;
await world.enableNorth();
const sites=choose(await survey(world,manifest,raw));
world.dispose?.();
const {bytes,index}=pack(sites);
if(process.argv.includes('--check')){
  assert.deepEqual(inflateRawSync(read('north/grain-yards.bin')),inflateRawSync(bytes));
  assert.ok(read('app-ext/north-world.js').toString().includes(index));
}else{
  writeFileSync('grain-yards.bin',bytes);
  writeFileSync('yard-cells.txt',index+'\n');
}
console.log(sites.length,'farmyards,',bytes.length,'bytes');
