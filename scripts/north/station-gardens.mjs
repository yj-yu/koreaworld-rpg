// Fit the OSM station gardens to the actual walking surface and rendered
// carriageway. Store local centimetres relative to the island centre.
import { readFileSync,writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import assert from 'node:assert/strict';
import { createKoreaStreamer } from '../../src/korea-stream.js';
import { streetSampler } from './street-sampler.mjs';

const root=new URL('../../public/',import.meta.url),read=name=>readFileSync(new URL(name,root));
const manifest=JSON.parse(read('chunks/manifest.json'));
const {centre:[u,v],parks,lamps,limit}=JSON.parse(readFileSync(0,'utf8'));
const x=u/100,z=v/100,round=h=>Math.round(100*h);
const saved=globalThis.fetch;
try{
  globalThis.fetch=async key=>{
    try{return new Response(key instanceof URL?readFileSync(key):read(key));}
    catch{return new Response(null,{status:404});}
  };
  const world=createKoreaStreamer({manifest,assetUrl:s=>s,scene:null});
  await world.readyP;
  await world.enableNorth();
  const samples=[...parks.flat(),...lamps,[u,v]].map(([a,b])=>[a/100,b/100]);
  const {collider,trees,heightAt,surfaceAt,coverAt}=await streetSampler(world,manifest,samples);
  function clear(a,b,r){
    const h=heightAt(a,b);
    return Number.isFinite(h) && Math.abs(surfaceAt(a,b)-h)<.03 &&
      coverAt(a,b)!==3 && !world.north.blocked(a,b,r) &&
      !collider.push({x:a,z:b},r,h+.5);
  }
  const keep=[];
  function plant([a,b],lamp=false){
    const l=a/100,m=b/100,h=surfaceAt(l,m);
    if(trees.some(([p,q])=>Math.hypot(l-p,m-q)<(lamp?1:4.5)))return [];
    for(let j=0;j<8;j++){
      const t=Math.PI*j/4,r=lamp ? .32 : .61,p=l+Math.cos(t)*r,q=m+Math.sin(t)*r;
      if(!clear(p,q,.23) || Math.abs(h-surfaceAt(p,q))>.105)return [];
    }
    if(!clear(l,m,.35) || keep.some(([p,q])=>Math.hypot(l-p,m-q)<2.4))return [];
    keep.push([l,m]);
    // Sample the ground under diffuse shade instead of projecting the
    // whole crown onto one horizontal plane on the inclined pavement.
    const ground=[];
    if(!lamp)for(let i=0;i<8;i++){
      const t=2*Math.PI*i/8;
      ground.push(round(surfaceAt(l+2.64*Math.cos(t),m+2.64*Math.sin(t)))-round(h));
    }
    return [[a-u,b-v,round(h),...ground]];
  }
  const rows=parks.map(park=>park.flatMap(p=>plant(p)));
  const posts=lamps.flatMap(p=>plant(p,true));
  assert.equal(rows[0].length,13);

  // The game pavement reaches farther into the south-east side than the
  // OSM grass boundary. Inset the kerb there. Limit jumps between rays.
  const n=limit.length;
  function at(i,r){
    const t=i*(Math.PI*2/n);
    return [x+r*Math.cos(t),z+r*Math.sin(t)];
  }
  const free=limit.map((end,i)=>{
    for(let r=0;r<=end+44;r+=10){
      if(!clear(...at(i,r/100),.2))return r-77;
    }
    return end-18;
  });
  const raw=free.map((r,i)=>Math.min(...free.map((s,j)=>{
    const d=Math.abs(i-j);
    return s+Math.min(d,n-d)*51;
  })));
  // Ease the contour inside the measured clearance on either side.
  const edge=raw.map((r,i)=>Math.min(r,Math.round(
    (raw[(i+n-2)%n]+2*raw[(i+n-1)%n]+3*r+2*raw[(i+1)%n]+raw[(i+2)%n])/9)));
  assert(Math.min(...edge)>=800);
  const slices=edge.map((r,i)=>[r,...[.25,.5,.75,1].map(t=>round(surfaceAt(...at(i,t*r/100))))]);
  const pack={centre:[u,v,round(surfaceAt(x,z))],rows,posts,slices};
  const bytes=deflateRawSync(JSON.stringify(pack),{level:9});
  writeFileSync(new URL('north/station-gardens.bin',root),bytes);
  console.log('Parks',rows.map(r=>r.length),'lamps',posts.length,'radii',Math.min(...edge),Math.max(...edge),'bytes',bytes.length);
}finally{ globalThis.fetch=saved; }
