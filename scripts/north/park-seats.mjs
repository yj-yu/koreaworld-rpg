// Run after the packed roads and districts. Confirm the smoothed surface
// (including paving) with the actual worker before choosing each foot level.
import assert from 'node:assert/strict';
import { readFileSync,writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { createKoreaStreamer } from '../../src/korea-stream.js';
import { streetSampler } from './street-sampler.mjs';

const root=new URL('../../public/',import.meta.url);
const read=name=>readFileSync(new URL(name,root));
const manifest=JSON.parse(read('chunks/manifest.json'));
const batches=new Map(),cells=new Set(),kept=[];
for(const [x,z,angle,kind] of JSON.parse(readFileSync(0,'utf8'))){
  const id=Math.floor(x/400000)*65536+Math.floor(z/400000);
  if(!batches.has(id))batches.set(id,[]);
  batches.get(id).push([x,z,angle,kind]);
}

function fit({heightAt,surfaceAt,trees,coverAt,collider},world,[u,v,angle,kind]){
  const x=u/100,z=v/100,t=angle*Math.PI/18000,c=Math.cos(t),s=Math.sin(t);
  const half=kind ? .28 : .912,depth=kind ? .28 : .32;
  for(const [a,b] of trees){
    if(Math.abs((a-x)*c+(b-z)*s)<half+.68 && Math.abs((b-z)*c-(a-x)*s)<depth+.68)return;
  }
  const y=surfaceAt(x,z);
  if(!Number.isFinite(y))return;
  let top=y,bottom=y;
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    const a=x+(c*i*half-s*j*depth)/2,b=z+(s*i*half+c*j*depth)/2;
    const h=surfaceAt(a,b);
    if(!Number.isFinite(h) || Math.abs(h-heightAt(a,b))>.065 || world.blocked(a,b,.35) ||
       coverAt(a,b)===3 || collider.push({x:a,z:b},.18,h+1.1))return;
    top=Math.max(top,h);bottom=Math.min(bottom,h);
  }
  if(top-bottom>.111)return;
  for(const sign of [-1,1]){
    const a=x-sign*s*1.02,b=z+sign*c*1.02;
    if(Math.abs(surfaceAt(a,b)-y)>.28 || collider.push({x:a,z:b},.32,y+.8))return;
  }
  // Local slope under the two footings and across the seat. Keep the
  // slab level but fit its ground shadow to the sloped walking surface.
  const rise=(a,b)=>surfaceAt(x+c*a-s*b,z+s*a+c*b);
  const gradient=(a,b)=>Math.round(500*(rise(a,b)-rise(-a,-b))/(a+b));
  return [u,v,Math.round(y*100),angle,kind,gradient(half*.77,0),gradient(0,.33)];
}

const saved=globalThis.fetch;
try{
  globalThis.fetch=async key=>{
    try{return new Response(key instanceof URL?readFileSync(key):read(key));}
    catch{return new Response(null,{status:404});}
  };
  const world=createKoreaStreamer({manifest,assetUrl:s=>s,scene:null});
  await world.readyP;
  await world.enableNorth();
  for(const rows of batches.values()){
    const deck=await streetSampler(world,manifest,rows.map(([a,b])=>[a/100,b/100]));
    for(const row of rows){
      const fitted=fit(deck,world.north,row);
      if(!fitted)continue;
      kept.push(fitted);
      cells.add(Math.floor(row[0]/50000)*65536+Math.floor(row[1]/50000));
    }
  }
}finally{ globalThis.fetch=saved; }

assert(kept.some(r=>!r[4]) && kept.some(r=>r[4]));
kept.sort((a,b)=>a[0]-b[0] || a[1]-b[1]);
const bytes=deflateRawSync(JSON.stringify(kept),{level:9});
writeFileSync(new URL('north/park-seats.bin',root),bytes);
console.log('Seats',kept.filter(r=>!r[4]).length,'bins',kept.filter(r=>r[4]).length,'bytes',bytes.length);
console.log('seatCells in north-world.js',JSON.stringify([...cells].sort((a,b)=>a-b)));
