// Ground ribbons use the unmodified DEM. Lake extraction and smoothing
// can raise a shoreline or put a stream above that DEM. Precompute the
// minimum extra height needed near streets and paths, in centimetres.
// node scripts/build-bank-heights.mjs --write or --check
import fs from 'node:fs';
import {waterSampler} from './lib/displayed-ground.mjs';
import assert from 'node:assert/strict';
import {decodeTerrainTile,quadFlip,decodeChunk} from '../src/chunk-format.js';
import {buildTerrainTileMesh} from '../src/streamer.js';
import {setHanRiverData} from '../src/hanriver.js';

const write=process.argv.includes('--write');
assert.ok(write!==process.argv.includes('--check'),'Use --write or --check');
const file=new URL('../public/structs/bank-heights.js',import.meta.url);
const read=f=>fs.readFileSync(new URL('../public/'+f,import.meta.url));
const {min,max,abs,floor,ceil}=Math;
setHanRiverData(JSON.parse(read('data/han-river.json')));
const mft=JSON.parse(read('chunks/manifest.json'));
const cellKey=(i,j)=>i*65536+j;

function roadCorridor(){
  // Include both sides of a miter and all four interpolation vertices.
  const size=5000,grid=new Uint8Array(size*size);
  const key=(i,j)=>(i+2500)*size+j+2500;
  for(const {file} of Object.values(mft.chunks)){
    const {roads}=decodeChunk(read('chunks/'+file),true);
    for(const {pts:p,w} of roads) {
      const r=19+w*.85;
      for(let i=2;i<p.length;i+=2) {
        const x=p[i-2],z=p[i-1],u=p[i]-x,v=p[i+1]-z,d=u*u+v*v||1;
        const l=ceil((min(x,p[i])-r)/10),h=floor((max(x,p[i])+r)/10);
        const a=ceil((min(z,p[i+1])-r)/10),b=floor((max(z,p[i+1])+r)/10);
        for(let j=a;j<=b;j++)for(let k=l;k<=h;k++){
          const dx=k*10-x,dz=j*10-z,t=max(0,min(1,(dx*u+dz*v)/d));
          if((dx-u*t)**2+(dz-v*t)**2<=r*r)grid[key(k,j)]=1;
        }
      }
    }
  }
  return (i,j)=>grid[key(i,j)];
}
const roadNearby=roadCorridor();

const changes=new Map(),axes=new Map(),tiles=[];
const value=(i,j,h)=>max(h,changes.get(cellKey(i,j))??-Infinity);
function raise(i,j,h) {
  const key=cellKey(i,j);
  if(!(h<=changes.get(key)))changes.set(key,h);
}

// Take a single maximum on shared edges. A stream ending at a tile
// boundary may be a lake or a river on the other side.
for(const name of mft.terrain.tiles) {
  const [tx,tz]=name.split(',').map(Number);
  const buf=read('chunks/height_'+tx+'_'+tz+'.bin');
  const {n,cover,heights:H}=decodeTerrainTile(buf,1);
  assert.equal(n,105);
  if(!cover.includes(3))continue;
  const {pos,idx,lake}=await buildTerrainTileMesh(buf,true,true);
  const water=new Float32Array(10201).fill(-Infinity);
  if(lake) {
    const p=lake.pos;
    for(let m=0;m<p.length;m+=3) {
      const i=(p[m]-tx*1000)/10,j=(p[m+2]-tz*1000)/10;
      // Half-grid stream vertices are cell centres, not grid corners.
      if(!Number.isInteger(i)||!Number.isInteger(j))continue;
      water[i+j*101]=max(water[i+j*101],p[m+1]);
    }
  }
  const y=new Float32Array(10201),diag=new Uint8Array(10000);
  for(let j=0;j<=100;j++)for(let i=0;i<=100;i++) {
    const k=(j+2)*105+i+2,id=j*101+i,x=tx*100+i,z=tz*100+j;
    y[id]=pos[3*id+1];
    if(i<100 && j<100){
      const q=(j*100+i)*6,p=idx[q+2];
      // Cheonggyecheon cuts individual faces out of the terrain.
      diag[j*100+i]=p ? +(p===id+102) : idx[q+5] ? +(idx[q+3]===id) : 2;
    }
    const h=max(y[id],water[id]);
    if(h>H[k]+.003 && roadNearby(x,z))raise(x,z,h);
  }
  const centre=new Float32Array(10000).fill(-Infinity);
  if(lake){
    const sample=waterSampler(lake,tx,tz);
    for(let j=0;j<100;j++)for(let i=0;i<100;i++)
      centre[100*j+i]=sample(i,j,tx*1000+i*10+5,tz*1000+j*10+5);
  }
  tiles.push({tx,tz,y,diag,H,cover,centre});
}

// Two triangular height fields can cross inside a cell only along
// different diagonals. Their relative extrema are at the corners or the
// centre. Keep the collision diagonal when possible. Where switching
// would raise a whole valley, move just the two low ends of that crease.
for(const {tx,tz,y,diag,H,cover,centre} of tiles) {
  const creases=[];
  for(let j=0;j<100;j++)for(let i=0;i<100;i++) {
    const k=(j+2)*105+i+2,id=j*101+i,x=tx*100+i,z=tz*100+j;
    if(!roadNearby(x,z))continue;
    const raw=quadFlip(H,cover,k,105),flip=diag[100*j+i]===1;
    const land=diag[100*j+i]===2 ? -Infinity : flip ? y[id]+y[id+102] : y[id+1]+y[id+101];
    const surface=max(2*centre[100*j+i],land);
    const a=value(x,z,H[k]),b=value(x+1,z,H[k+1]);
    const c=value(x,z+1,H[k+105]),d=value(x+1,z+1,H[k+106]);
    const sum=raw ? a+d : b+c,extra=surface-sum;
    if(extra<=.004)continue;
    // The stream's centre vertex can be above both diagonals. Switching
    // to the opposite one would still bury the road, sometimes even deeper.
    const alternate=raw?b+c:a+d;
    if(alternate<surface || extra*2<alternate-sum) {
      if(raw) {raise(x,z,a+extra/2);raise(x+1,z+1,d+extra/2);}
      else {raise(x+1,z,b+extra/2);raise(x,z+1,c+extra/2);}
    } else creases.push(raw?-k:k);
  }
  axes.set(cellKey(tx,tz),creases);
}
const rows=[];
let points=0,turns=0;
for(const {tx,tz,H} of tiles) {
  const id=cellKey(tx,tz),creases=axes.get(id),rise=[];
  for(let j=0;j<=100;j++)for(let i=0;i<=100;i++) {
    const k=(j+2)*105+i+2;
    const h=changes.get(cellKey(tx*100+i,tz*100+j));
    if(h>H[k]+.003)rise.push(k,ceil((h-H[k])*100-1e-4));
  }
  if(!rise.length && !creases.length)continue;
  points+=rise.length/2;turns+=creases.length;
  // Most corrections are the stream surface offset of 25 cm. A
  // negative index delta introduces an explicit centimetre value.
  const heights=[],directions=[];
  let prev=0;
  for(let i=0;i<rise.length;i+=2) {
    const d=rise[i]-prev;
    if(rise[i+1]===25)heights.push(d);
    else heights.push(-d,rise[i+1]);
    prev=rise[i];
  }
  prev=0;
  for(const k of creases) {
    directions.push(k>0 ? k-prev : k+prev);
    prev=abs(k);
  }
  rows.push('  "'+id+'":'+JSON.stringify([heights,directions]));
}
const code='// Generated by scripts/build-bank-heights.mjs. Estimated clearance above the terrain.\n'+
  'export default {\n'+rows.join(',\n')+'\n};\n';
if(write)fs.writeFileSync(file,code);
else assert.ok(fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')===code,'Rebuild bank heights');
console.log('Road bank samples',points,'diagonals',turns,'tiles',rows.length,'bytes',code.length);
