// Derive an optional saltwater mask from the 40 m ESA WorldCover grid.
// node scripts/build-korea-sea.mjs --write | --check
// A connectivity estimate for the near and distant sea maps and the
// offline terrain fallback. Preserve every original land cover byte.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import {decodeTerrainOverview} from '../src/chunk-format.js';

const write=process.argv.includes('--write');
assert.notEqual(write,process.argv.includes('--check'),'Use --write or --check');
const dir=new URL('../public/korea/',import.meta.url);
const read=name=>fs.readFileSync(new URL(name,dir));
const {lcTiles}=JSON.parse(read('../data/korea-atlas.json'));
const ov=decodeTerrainOverview(new Uint8Array(read('../data/korea-overview.bin')).buffer);
const {floor,round,min,max}=Math;
const S=400,step=40,base=8+S*S,tail=S*S/8;
const tiles=[];
for(let i=0;i<lcTiles.length;i+=2) {
  const gx=lcTiles[i],gz=lcTiles[i+1];
  tiles.push({gx,gz,name:'lc_'+gx+'_'+gz+'.bin'});
}
assert.ok(tiles.length);
assert.equal(new Set(tiles.map(t=>t.name)).size,tiles.length);
const left=min(...tiles.map(t=>t.gx))*S-1,top=min(...tiles.map(t=>t.gz))*S-1;
const width=(max(...tiles.map(t=>t.gx))+1)*S-left+1;
const height=(max(...tiles.map(t=>t.gz))+1)*S-top+1;
// One-cell dry border, including outside the national extent. Flood across
// macro tile boundaries, but never across a diagonal contact or a data gap.
const mask=new Uint8Array(width*height);
let water=0;
for(const t of tiles) {
  const bytes=zlib.inflateRawSync(read(t.name));
  assert.ok(bytes.length===base||bytes.length===base+tail,t.name+' length');
  assert.equal(bytes.readUInt32LE(0),0x434c4b53,t.name);
  assert.equal(bytes.readUInt16LE(4),S,t.name);
  assert.equal(bytes.readUInt16LE(6),step,t.name);
  t.anchor=(t.gz*S-top)*width+t.gx*S-left;
  for(let j=0;j<S;j++) {
    const p=t.anchor+j*width;
    for(let i=0;i<S;i++)if(bytes[8+j*S+i]===13){mask[p+i]=1;water++;}
  }
}

// 2 = open water in the terrain overview, 1 = within two overview cells.
const near=new Uint8Array(ov.nx*ov.nz);
function open(i,j) {
  return i<0||j<0||i>=ov.nx||j>=ov.nz||ov.cover[j*ov.nx+i]===3;
}
for(let j=0;j<ov.nz;j++)for(let i=0;i<ov.nx;i++) {
  let bit=0;
  for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++)if(open(i+a,j+b))bit|=a||b?1:3;
  near[j*ov.nx+i]=bit;
}
function coast(p) {
  const x=(p%width+left+.5)*step,z=(floor(p/width)+top+.5)*step;
  const i=round((x-ov.x0)/ov.cell),j=round((z-ov.z0)/ov.cell);
  return open(i,j)?3:near[j*ov.nx+i];
}
const queue=new Uint32Array(water);
// The lock gates at Incheon disconnect the inner harbour at 40 m.
// Seed its mapped water component from an interior point of OSM way
// 37220382. The offline sea level there is an estimate, not a tide gauge.
const innerHarbour=(floor(11260/step)-top)*width+floor(-32420/step)-left;
assert.equal(mask[innerHarbour],1,'recheck the Incheon harbour seed');
let components=0;
function flood(start) {
  let n=1,sea=0,harbour=false;
  function add(p) {
    if(mask[p]===1){mask[p]=2;queue[n++]=p;}
  }
  queue[0]=start;
  mask[start]=2;
  for(let a=0;a<n;a++) {
    const p=queue[a];
    if(p===innerHarbour)harbour=true;
    if(coast(p)&2)sea++;
    add(p-1);add(p+1);add(p-width);add(p+width);
  }
  // Ignore small reservoirs and isolated noise in the overview. Require
  // over 6.55 square km in total and over 0.20 square km on open water.
  if(harbour || (n>4096&&sea>128))for(let a=0;a<n;a++) {
    const p=queue[a];
    if(coast(p))mask[p]=3;
  }
  components++;
}
for(const t of tiles)for(let j=0;j<S;j++) {
  const off=t.anchor+j*width;
  for(let i=0;i<S;i++)if(mask[off+i]===1)flood(off+i);
}
assert.equal(mask[innerHarbour],3,'inner harbour must remain coastal water');

// A 2 km overview pixel can cut a small inlet in half, even at right
// angles across one basin (Busan North Port). Finish a short, open bay
// along connected 40 m water. Do not shift the cutoff up an entire river.
// The thresholds estimate coast shape, not a survey of water salinity.
// 2 = unexamined water, 3 = sea, 4 = candidate, 5 = measured, inland, 6 = bay surface.
const faces=[-1,1,-width,width];
function touches(p) {
  return mask[p-1]===3||mask[p+1]===3||mask[p-width]===3||mask[p+width]===3;
}
function inlet(start) {
  // First collect the whole remainder, without crossing dry ground,
  // missing cells or a diagonal. Reuse the original flood queue.
  let n=1;
  queue[0]=start;
  mask[start]=4;
  for(let i=0;i<n;i++)for(const side of faces) {
    const p=queue[i]+side;
    if(mask[p]===2){mask[p]=4;queue[n++]=p;}
  }
  // Count a continuous opening on one side, not scattered holes in
  // separate piers. Compact the cells at the mouth to the head.
  let mouth=0,end=0;
  for(let i=0;i<n;i++) {
    const p=queue[i];
    if(!touches(p))continue;
    queue[end++]=p;
    for(const side of faces)if(mask[p+side]===3) {
      const along=Math.abs(side)===1?width:1;
      if(mask[p-along]===4&&mask[p-along+side]===3)continue;
      let run=1;
      while(mask[p+run*along]===4&&mask[p+run*along+side]===3)run++;
      mouth=max(mouth,run);
    }
  }
  // Require at least one broad opening. From the nearest sea contact
  // every cell must be within two mouth widths by water and within
  // one overview cell, or the whole fragment stays put.
  if(mouth<4)return;
  for(let i=0;i<end;i++)mask[queue[i]]=5;
  const limit=min(2*mouth,floor(ov.cell/step));
  for(let i=0,d=1;i<end;d++) {
    if(d>limit)return;
    const front=end;
    for(;i<front;i++)for(const side of faces) {
      const p=queue[i]+side;
      if(mask[p]===4){mask[p]=5;queue[end++]=p;}
    }
  }
  assert.equal(end,n);
  for(let i=0;i<end;i++)mask[queue[i]]=6;
  inlets++;
  restored+=end;
}
let inlets=0,restored=0;
for(const t of tiles)for(let j=0;j<S;j++) {
  const off=t.anchor+j*width;
  for(let p=off;p<off+S;p++)if(mask[p]===2&&touches(p))inlet(p);
}

let changed=0,delta=0,files=0,marine=0;
// Keep the terrain bitmap untouched. It also sets elevations when vector
// tiles are unavailable. A handful of coastal files need extra shading
// over existing water only. Encode each patch as (skip, length) runs.
const inland=new Map(),bays={};
for(const {name,anchor,gx,gz} of tiles) {
  const bits=Buffer.alloc(tail);
  let count=0,sea=false,end=0;
  const runs=[];
  for(let j=0;j<S;j++) {
    const p=anchor+j*width;
    for(let i=0;i<S;i++) {
      if(mask[p+i]===6) {
        const k=j*S+i;
        if(!runs.length||k!==end)runs.push(k-end,1);
        else runs[runs.length-1]++;
        end=k+1;
      }
      // Only water (class 13) consumes bits. Repeat the last bit on dry
      // cells for longer deflate runs without touching any cover bytes.
      if(mask[p+i]) {
        sea=mask[p+i]===3;
        if(sea)count++;
      }
      if(!sea)continue;
      const k=j*S+i;
      bits[k>>3]|=1<<(k&7);
    }
  }
  if(count){files++;marine+=count;}
  if(runs.length)bays[gx+'_'+gz]=runs;
  const old=read(name),raw=zlib.inflateRawSync(old);
  // Mirror readLand, including no-data cells carrying a repeated sea bit.
  // A missing quadrant must never be interpreted as dry.
  let dry=15;
  if(count||runs.length)for(let k=0;k<S*S&&dry;k++) {
    if((raw[8+k]===13||raw[8+k]===255)&&(bits[k>>3]&(1<<(k&7))) ||
      runs.length&&mask[anchor+floor(k/S)*width+k%S]===6) {
      const quadrant=(k>=S*S/2?2:0)+(k%S>=S/2?1:0);
      dry&=~(1<<quadrant);
    }
  }
  if(dry) {
    if(!inland.has(gz))inland.set(gz,new Map());
    inland.get(gz).set(gx,dry);
  }
  if(count?raw.subarray(base).equals(bits):raw.length===base)continue;
  const cover=raw.subarray(0,base);
  const data=count?Buffer.concat([cover,bits]):cover;
  const packed=zlib.deflateRawSync(data,{level:9});
  changed++;
  delta+=packed.length-old.length;
  if(write)fs.writeFileSync(new URL(name,dir),packed);
}
console.log({tiles:tiles.length,water,components,marine,files,inlets,restored,changed,delta});
if(!write&&changed)throw Error('Rebuild the sea masks with --write');

// Keep the small negative index in the existing sea module. Inland players
// should not have to fetch an asset to learn they need no sea assets.
const rows={};
for(const gz of [...inland.keys()].sort((a,b)=>a-b)) {
  const row=inland.get(gz),start=min(...row.keys()),end=max(...row.keys());
  const digits=Array.from({length:end-start+1},(_,i)=>(row.get(start+i)||0).toString(16));
  rows[gz]=[start,digits.join('')];
}
const module=new URL('../nature/sea.js',dir),source=fs.readFileSync(module,'utf8');
const marker=/^const INLAND = \{[^\r\n]*\};/m;
assert.match(source,marker);
const extra=/^const INLETS = \{[^\r\n]*\};/m;
assert.match(source,extra);
assert.equal(Object.values(bays).flat().reduce((n,v,i)=>n+(i%2?v:0),0),restored);
const updated=source.replace(marker,'const INLAND = '+JSON.stringify(rows)+';')
  .replace(extra,'const INLETS = '+JSON.stringify(bays)+';');
if(source!==updated) {
  if(!write)throw Error('Rebuild the inland quadrants and bay surface index with --write');
  fs.writeFileSync(module,updated);
}
