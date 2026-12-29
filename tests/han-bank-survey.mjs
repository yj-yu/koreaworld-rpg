import assert from 'node:assert/strict';
import fs from 'node:fs';
import {checkNodeul} from './helpers/nodeul-survey.mjs';
import {decodeTerrainTile,fineHeight,quadH,quadFlip} from '../src/chunk-decode.js';
import {decodeSurfaceTile,buildTerrainTileMesh} from '../src/streamer.js';
import {setHanRiverData} from '../src/hanriver.js';

const data=new URL('../public/',import.meta.url);
const han=JSON.parse(fs.readFileSync(new URL('data/han-river.json',data)));
setHanRiverData(han);
const dir=new URL('chunks/',data), edges=new Map();
// Fixed exclusion corridors used to produce the survey, before main realigned bridges.
const corridors=JSON.parse(fs.readFileSync(new URL('./han-bank-exclusions.json',import.meta.url)));
assert.equal(corridors.length,han.packed.length);
const patches=new Map(),lattice=new Map();
let changes=0,transition;
let count=0,tiles=0,joins=0,old=0,max=0,largest;
for(const f of fs.readdirSync(dir)){
  if(!/^height_.*\.bin$/.test(f))continue;
  const buf=fs.readFileSync(new URL(f,dir));
  if(buf.length===33091)continue;
  const t=decodeSurfaceTile(buf);
  const base=decodeSurfaceTile(buf.subarray(0,33091));
  for(let k=0;k<t.heights.length;k++){
    if(t.heights[k]===base.heights[k])continue;
    if(t.cover[k]===3)assert(t.heights[k]<=3.551 && base.cover[k]===3,'submerged transition above water');
    const x=t.x0+k%t.n*10,z=t.z0+Math.floor(k/t.n)*10;
    const id=x+','+z;
    if(lattice.has(id))assert.equal(t.heights[k],lattice.get(id));
    lattice.set(id,t.heights[k]);
    changes++;transition=buf;
  }
  let n=0;
  for(const [key,h] of t.fine){
    if(h.length===2601){old++;continue;}
    n++;count++;patches.set(key,[t,h]);
    const i=Math.round(key/2048),j=key-2048*i,x=i*50+25,z=j*50+25;
    assert.equal(Math.floor(x/1000),t.tx);
    assert.equal(Math.floor(z/1000),t.tz);
    assert.equal(fineHeight(t,x,z),h[1300]/100);
    assert.equal(fineHeight(t,x,z,true),undefined);
    for(const row of corridors){
      const [,width,a,b,u,v]=row;
      const s=(x-a)*u+(z-b)*v,l=(z-b)*u-(x-a)*v;
      if(s>=Math.min(0,row[9])-145 && s<=row[13]+145)assert(Math.abs(l)>width/2+80,'bridge '+key);
    }
    for(const [edge,start,d] of [[key+'h',0,1],[(key+1)+'h',2550,1],[key+'v',0,51],[(key+2048)+'v',50,51]]){
      const border=Array.from({length:51},(_,q)=>h[start+q*d]);
      if(edges.has(edge)){
        assert.deepEqual(border,edges.get(edge),edge);
        joins++;edges.delete(edge);
      }else edges.set(edge,border);
    }
  }
  if(n){
    tiles++;
    if(n>max){max=n;largest=buf;}
  }
}
assert(changes>0);
assert.throws(()=>decodeTerrainTile(transition.subarray(0,-1)));
const invalid=Buffer.from(transition);
invalid.writeUInt16LE(65535,invalid.length-4);
assert.throws(()=>decodeTerrainTile(invalid),/transition vertex/);
let exterior=0,peakEdge=0;
// Check every exterior edge against the actual adjoining 10 m triangles.
for(const [key,[t,h]] of patches){
  const i=Math.round(key/2048),j=key-2048*i;
  for(const [offset,start,step] of [[1,2550,1],[-1,0,1],[2048,50,51],[-2048,0,51]]){
    if(patches.has(key+offset))continue;
    for(let k=0;k<51;k++){
      const q=start+k*step,x=i*50+q%51,z=j*50+Math.floor(q/51);
      const u=(x-t.x0)/10,v=(z-t.z0)/10,a=Math.floor(u),b=Math.floor(v);
      const {heights:y,n}=t,l=b*n+a;
      const level=quadH(y[l],y[l+1],y[l+n],y[l+n+1],u-a,v-b,quadFlip(y,t.cover,l,n));
      peakEdge=Math.max(peakEdge,Math.abs(level-h[q]/100));
      exterior++;
    }
  }
}
console.log({changes,exterior,peakEdge});
assert.equal(exterior,233376);
assert(peakEdge<.006);
const nodeul=decodeSurfaceTile(fs.readFileSync(new URL('height_-2_5.bin',dir)));
checkNodeul(nodeul,['-4_10','-3_10'].map(key=>fs.readFileSync(new URL('c_'+key+'.bin',dir))));
// The infill under the north path adds two shared edges. Both exposed
// edges are still tested against the neighbouring 10 m triangles above.
assert.equal(joins,19992);

// Compare all 81 perimeter patches on the same original dry mask. Sample
// across neighbouring patches, including the coarse side of a transition.
const rim=JSON.parse(fs.readFileSync(new URL('./han-bank-rim.json',import.meta.url)));
assert.equal(rim.length,81);
function coarse(t,x,z){
  const u=(x-t.x0)/10,v=(z-t.z0)/10,a=Math.floor(u),b=Math.floor(v);
  const {heights:h,n}=t,l=b*n+a;
  return quadH(h[l],h[l+1],h[l+n],h[l+n+1],u-a,v-b,quadFlip(h,t.cover,l,n));
}
function level(t,x,z){return fineHeight(t,x,z)??coarse(t,x,z);}
// Bit mask from the original 441576d5 DEM, in rim order (x, then z).
const mask=fs.readFileSync(new URL('./han-bank-dry.bin',import.meta.url));
assert.equal(mask.length,Math.ceil(81*2500/8));
let bit=0;
let dry=0;
const excess=[0,0,0,0],limits=[.1,.2,.4,1];
// The last two fields store the count over 20% in 13e3aac9 and
// whether this patch regressed in the preceding terrain update.
let recovered=0;
for(const [i,j,prior,regressed] of rim){
  const start=excess[1];
  const [t]=patches.get(i*2048+j);
  for(let x=i*50;x<i*50+50;x++)for(let z=j*50;z<j*50+50;z++){
    const b=bit++;
    if(!(mask[b>>3] & (1<<(b&7))))continue;
    dry++;
    const dx=x===t.tx*1000?level(t,x+1,z)-level(t,x,z):(level(t,x+1,z)-level(t,x-1,z))/2;
    const dz=z===t.tz*1000?level(t,x,z+1)-level(t,x,z):(level(t,x,z+1)-level(t,x,z-1))/2;
    const g=Math.hypot(dx,dz);
    limits.forEach((v,k)=>{if(g>v)excess[k]++;});
  }
  const current=excess[1]-start;
  assert(current<=prior,'steeper transition '+[i,j,prior,current]);
  if(regressed && current<prior)recovered++;
}
console.log({dry,excess,recovered});
assert.equal(recovered,32);
assert(dry>190000);
assert(excess.every((v,k)=>v<[135042,97530,43164,23][k]));
for(const [x,z,h,maxGap] of [[-8424,1950,45,20],[-8396,1950,45,12],[11900,724,90,8],[11460,722,90,7.63]]){
  const [t]=patches.get(Math.floor(x/50)*2048+Math.floor(z/50))??
    patches.get(Math.floor(x/50)*2048+Math.floor(z/50)-1)??
    patches.get((Math.floor(x/50)-1)*2048+Math.floor(z/50));
  assert(Math.abs(level(t,x,z)-h)<maxGap);
}
assert.equal(han.packed.length,27);
assert.equal(old,1242); // 1,209 park cells and 33 interpolated approach cells.
// These are calibration residuals, not unseen elevation error.
// Re-run scripts/han_bank.py with --holdout for the 69 excluded points.
const anchors=JSON.parse(fs.readFileSync(new URL('./han-bank-anchors.json',import.meta.url)));
assert.equal(anchors.length,348);
const extension=JSON.parse(fs.readFileSync(new URL('./han-bank-extension.json',import.meta.url)));
assert.equal(extension.length,49);
const cache=new Map();
let peak=0;
for(const [x,z,y] of [...anchors,...extension]){
  const f='height_'+Math.floor(x/1000)+'_'+Math.floor(z/1000)+'.bin';
  if(!cache.has(f))cache.set(f,decodeTerrainTile(fs.readFileSync(new URL(f,dir))));
  const error=Math.abs(fineHeight(cache.get(f),x,z)-y);
  assert(error<0.006,'bank anchor '+[x,z,y,error]);
  peak=Math.max(peak,error);
}
console.log({peak});
assert.equal(count,11140);
assert.equal(tiles,105);
assert.throws(()=>decodeTerrainTile(largest.subarray(0,-1)));
const mesh=await buildTerrainTileMesh(largest,true,true);
// The largest survey has 126 additional vertical faces. The full
// ground triangulation keeps the original vertex and index ranges.
const size=decodeTerrainTile(largest).fine.size;
const first=60000+14850*size,top=101*101+2601*size;
assert.equal(mesh.idx.length,first+3*126);
assert.equal(mesh.pos.length,3*(top+144));
assert(mesh.idx.subarray(0,first).every(i=>i<top));
assert(mesh.idx.subarray(first).every(i=>i>=top && mesh.norm[3*i+1]===0));
for(const a of [mesh.pos,mesh.norm,mesh.col])assert(a.every(Number.isFinite));
console.log({count,tiles,joins,old,max});
