// Ground ribbons use the unmodified DEM. Lake extraction and smoothing
// can raise a shoreline or put a stream above that DEM. Precompute the
// signed difference near streets and paths in centimetres. The road
// worker uses the higher surface at each point.
// node scripts/build-bank-heights.mjs --write or --check
import fs from 'node:fs';
import {waterSampler} from './lib/displayed-ground.mjs';
import assert from 'node:assert/strict';
import {decodeTerrainTile,quadFlip,decodeChunk} from '../src/chunk-format.js';
import {buildTerrainTileMesh,decodeSurfaceTile} from '../src/streamer.js';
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

const changes=new Map(),seams=new Map(),tiles=[];
const value=(i,j,h)=>changes.get(cellKey(i,j))??h;
function recordHeight(i,j,h) {
  const key=cellKey(i,j);
  if(h>(changes.get(key)??-Infinity))changes.set(key,h);
}

// Take a single maximum on shared edges. A stream ending at a tile
// boundary may be a lake or a river on the other side.
for(const name of mft.terrain.tiles) {
  const [tx,tz]=name.split(',').map(Number);
  const buf=read('chunks/height_'+tx+'_'+tz+'.bin');
  const {n,cover,heights:H}=decodeTerrainTile(buf,1,null,true);
  assert.equal(n,105);
  if(!cover.includes(3))continue;
  // The correction table indexes only the 10 m mesh. Keep the surveyed
  // edge elevations but do not substitute 1 m faces into its index array.
  const coarse=decodeSurfaceTile(buf);
  coarse.fine=undefined;
  const {pos,idx,lake}=await buildTerrainTileMesh(buf,true,true,null,coarse);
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
  const bank=new Float32Array(10201);
  const y=new Float32Array(10201),diag=new Uint8Array(10000);
  for(let j=0;j<=100;j++)for(let i=0;i<=100;i++) {
    const k=(j+2)*105+i+2,id=j*101+i,x=tx*100+i,z=tz*100+j;
    y[id]=pos[3*id+1];
    if(i<100 && j<100){
      const q=(j*100+i)*6,p=idx[q+2];
      // Cheonggyecheon cuts individual faces out of the terrain.
      diag[j*100+i]=p ? +(p===id+102) : idx[q+5] ? +(idx[q+3]===id) : 2;
    }
    const h=bank[id]=max(y[id],water[id]);
    if(!i || !j || i===100 || j===100) {
      const key=cellKey(x,z),e=seams.get(key);
      if(e){e.count++;e.top=max(e.top,h);}
      else seams.set(key,{top:h,count:1,sides:i%100 || j%100 ? 2 : 4});
    }
    if(h>H[k]+.003 && roadNearby(x,z))recordHeight(x,z,h);
  }
  const centre=new Float32Array(10000).fill(-Infinity);
  if(lake){
    const sample=waterSampler(lake,tx,tz);
    for(let j=0;j<100;j++)for(let i=0;i<100;i++)
      centre[100*j+i]=sample(i,j,tx*1000+i*10+5,tz*1000+j*10+5);
  }
  // Keep the top surface at each centre. Around a high positive offset
  // keep lower samples too. They locate the intersection with the raw
  // terrain rather than spreading a lift all the way to the next vertex.
  for(let j=0;j<100;j++)for(let i=0;i<100;i++) {
    const v=j*100+i,k=(j+2)*105+i+2,id=j*101+i,x=tx*100+i,z=tz*100+j;
    const land=diag[v]===2 ? -Infinity : diag[v] ? y[id]+y[id+102] : y[id+1]+y[id+101];
    const h=centre[v]=max(centre[v],land/2);
    if(!roadNearby(x,z))continue;
    const raw=quadFlip(H,cover,k,105),base=raw?H[k]+H[k+106]:H[k+1]+H[k+105];
    if(max(h-base/2,bank[id]-H[k],bank[id+1]-H[k+1],bank[id+101]-H[k+105],bank[id+102]-H[k+106])<.30)continue;
    for(let u=0;u<=1;u++)for(let w=0;w<=1;w++) {
      const top=bank[id+u+w*101];
      if(top>=H[k+u+w*105]-.12)continue;
      if(i+u && j+w && i+u<100 && j+w<100)recordHeight(x+u,z+w,top);
      else seams.get(cellKey(x+u,z+w)).needed=true;
    }
  }
  tiles.push({tx,tz,H,cover,centre});
}

// Clear both tiles at a seam. Without the other side's sample the
// original heights are the safer bound.
for(const [key,e] of seams)
  if(e.needed && e.count===e.sides && !changes.has(key))changes.set(key,e.top);

// The terrain and water triangulations can use opposite diagonals.
// Store a centre correction instead of raising two entire grid edges.
// A cell centre has no effect on any of its neighbours.
const rows=[];
let points=0,splits=0;
for(const {tx,tz,H,cover,centre} of tiles) {
  const heights=[],centres=[];
  let prev=0,last=0;
  for(let j=0;j<=100;j++)for(let i=0;i<=100;i++) {
    const k=(j+2)*105+i+2,x=tx*100+i,z=tz*100+j;
    const a=value(x,z,H[k]),rise=a-H[k];
    // A positive index delta implies the common stream offset of 25 cm.
    // A negative delta is followed by an explicit signed centimetre count.
    if(abs(rise)>.003) {
      const cm=ceil(rise*100-1e-4);
      if(cm===25)heights.push(k-prev);
      else heights.push(prev-k,cm);
      prev=k;
      points++;
    }
    if(i===100 || j===100 || !roadNearby(x,z))continue;
    const b=value(x+1,z,H[k+1]),c=value(x,z+1,H[k+105]),d=value(x+1,z+1,H[k+106]);
    const ad=quadFlip(H,cover,k,105);
    const base=(ad ? H[k]+H[k+106] : H[k+1]+H[k+105])/2;
    const high=max(rise,b-H[k+1],c-H[k+105],d-H[k+106]);
    const surface=centre[j*100+i],sum=(ad ? a+d : b+c)/2;
    if(surface<=base+.002 && high<=0)continue;
    const target=surface===-Infinity ? base : surface;
    if(sum>=target-.002 && (sum<=target+.3 || high<.3 && sum<=base+.3))continue;
    centres.push(k-last,ceil((target-sum)*100-1e-4));
    last=k;
    splits++;
  }
  if(!heights.length && !centres.length)continue;
  rows.push('  "'+cellKey(tx,tz)+'":'+JSON.stringify([heights,centres]));
}
const code='// Generated by scripts/build-bank-heights.mjs. Estimated clearance above the terrain.\n'+
  'export default {\n'+rows.join(',\n')+'\n};\n';
if(write)fs.writeFileSync(file,code);
else {
  const saved=fs.readFileSync(file,'utf8').replaceAll('\r\n','\n');
  if(saved!==code) {
    // Report changed inputs even when a table row appeared or disappeared.
    const byTile=text=>new Map([...text.matchAll(/^  "(-?\d+)":(.*?)(?:,|$)$/gm)].map(([,id,row])=>[id,row]));
    const old=byTile(saved),next=byTile(code),changed=[];
    for(const id of new Set([...old.keys(),...next.keys()])) if(old.get(id)!==next.get(id)) {
      const x=Math.round(Number(id)/65536),z=Number(id)-x*65536;
      changed.push('height_'+x+'_'+z+'.bin');
    }
    assert.fail('Rebuild bank heights with node scripts/build-bank-heights.mjs --write'+
      (changed.length?' (affected terrain tiles: '+changed.join(', ')+')':''));
  }
}
console.log('Road bank samples',points,'centres',splits,'tiles',rows.length,'bytes',code.length);
