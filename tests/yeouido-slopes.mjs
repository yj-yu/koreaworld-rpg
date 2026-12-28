import assert from 'node:assert/strict';
import fs from 'node:fs';
import {heightAt} from '../scripts/bake-props.mjs';
import {setHanRiverData} from '../src/hanriver.js';
import {HAN_BRIDGE_PROFILES, deckYAt} from '../src/han-geo.js';
setHanRiverData(JSON.parse(fs.readFileSync(new URL('../public/data/han-river.json',import.meta.url))));
const b=HAN_BRIDGE_PROFILES[8],d=b.decks[0];
const road=(s,l)=>s>=d.sA ? deckYAt(d,s) :
  heightAt(b.x1+s*b.ux-l*b.uz,b.z1+s*b.uz+l*b.ux)+.135;
for(const [s,y] of [[-30,20.035],[299,20.523],[437,21.255],[570,21.61],[684,21.225],[898,20.755]])
  assert(Math.abs(road(s,11)-y)<.01);
for(const lateral of [-16,-9,9,16]){
  for(let s=-210;s<1000;s++){
    const slope=road(s+1,lateral)-road(s,lateral);
    assert(Math.abs(slope)<.05,'Mapo grade '+[s,lateral,slope]);
    if(s<100)assert(slope>-.01,'sag at '+[s,lateral,slope]);
  }
}
console.log('PASS Mapo approach, deck survey heights and longitudinal grade');

// Cover the full 1 m bake, including roads that continue across chunk edges.
const {decodeChunk,decodeTerrainTile,fineHeight}=await import('../src/chunk-format.js');
const cache=new Map();
function binary(name){
  const p=new URL('../public/chunks/'+name+'.bin',import.meta.url);
  if(fs.existsSync(p))return Uint8Array.from(fs.readFileSync(p)).buffer;
}
function ground(x,z){
  const key=Math.floor(x/1000)+'_'+Math.floor(z/1000);
  if(!cache.has(key)){
    const data=binary('height_'+key);
    cache.set(key,data&&decodeTerrainTile(data));
  }
  const t=cache.get(key);
  return t&&fineHeight(t,x,z);
}
const samples=[[],[]], nodes=new Map();
for(let i=-13;i<=-6;i++)for(let j=6;j<=11;j++){
  const data=binary('c_'+i+'_'+j);
  if(!data)continue;
  for(const {c,flags,pts} of decodeChunk(data).roads){
    if(c>=8 || flags&1)continue;
    for(let k=2;k<pts.length;k+=2){
      const x=pts[k-2],z=pts[k-1],dx=pts[k]-x,dz=pts[k+1]-z;
      const length=Math.hypot(dx,dz),u=dx/length,v=dz/length;
      if(length<.5)continue;
      for(const [a,b] of [[x,z],[x+dx,z+dz]]){
        const key=a+','+b;
        nodes.set(key,(nodes.get(key)||0)+1);
      }
      for(let s=.5;s<length;s++){
        const a=x+s*u,b=z+s*v;
        const h=[ground(a+u,b+v),ground(a-u,b-v),ground(a-v,b+u),ground(a+v,b-u)];
        if(h.every(y=>y>3.55))samples[+(c>=6)].push(Math.max(Math.abs(h[0]-h[1]),Math.abs(h[2]-h[3]))/2);
      }
    }
  }
}
const joins=[];
for(const [key,count] of nodes){
  if(count<3)continue;
  const [x,z]=key.split(',').map(Number);
  const h=[ground(x-1,z),ground(x+1,z),ground(x,z-1),ground(x,z+1)];
  if(h.every(y=>y>3.55))joins.push((Math.max(...h)-Math.min(...h))/2);
}
for(const [k,g] of [...samples,joins].entries()){
  g.sort((a,b)=>a-b);
  const q=g[Math.floor(.95*g.length)];
  assert(g.length>[44000,41000,600][k],'insufficient coverage');
  assert(q<[.08,.09,.09][k],'95th percentile grade '+[k,q]);
  assert(g.at(-1)<=.10,'maximum grade '+[k,g.at(-1)]);
  console.log(['road','path','join'][k],g.length,'p95',q,'over 10%',g.filter(v=>v>.1).length);
}
// Fixed b87405a1 locations. Never reselect samples based on the new grades.
const fixture=JSON.parse(fs.readFileSync(new URL('./yeouido-grade-samples.json',import.meta.url)));
let peakJoin=0, peakBank=0, bankCount=0;
for(const [x,z] of fixture.junctions){
  let supported=0;
  for(let i=0;i<8;i++){
    const dx=Math.cos(i*Math.PI/8), dz=Math.sin(i*Math.PI/8);
    for(const d of [-2,0,2]){
      const y1=ground(x+(d-1)*dx,z+(d-1)*dz);
      const y2=ground(x+(d+1)*dx,z+(d+1)*dz);
      if(y1==null || y2==null)continue; // Outside the original 1 m boundary.
      supported++;
      peakJoin=Math.max(peakJoin,Math.abs(y1-y2)/2);
    }
  }
  assert(supported>0 && peakJoin<=.10,'junction '+[x,z,peakJoin]);
}
for(const [x,z,u,v,n] of fixture.riverbank){
  for(let i=0;i<n;i++){
    const a=x+i*u, b=z+i*v;
    const along=ground(a+u,b+v)-ground(a-u,b-v);
    const across=ground(a-v,b+u)-ground(a+v,b-u);
    peakBank=Math.max(peakBank,Math.abs(along)/2,Math.abs(across)/2);
    assert(peakBank<=.10,'riverbank '+[a,b,peakBank]);
    bankCount++;
  }
}
assert.equal(fixture.junctions.length,30);
assert.equal(bankCount,12902);
console.log({peakJoin,peakBank,bankCount});

// Fixed positions and unit tangents from the 40388b28 inland audit.
// A road becoming submerged or losing its terrain must not remove a failure.
const inland=JSON.parse(fs.readFileSync(new URL('./yeouido-inland-samples.json',import.meta.url)));
assert.equal(inland.length,535);
let peakInland=0;
for(const [x,z,u,v] of inland){
  const h=[ground(x+u,z+v),ground(x-u,z-v),ground(x-v,z+u),ground(x+v,z-u)];
  assert(h.every(y=>Number.isFinite(y)&&y>3.55),'missing inland road '+[x,z]);
  const grade=Math.max(Math.abs(h[0]-h[1]),Math.abs(h[2]-h[3]))/2;
  assert(grade<=.10,'inland grade '+[x,z,grade]);
  peakInland=Math.max(peakInland,grade);
}
console.log({peakInland,count:inland.length});
