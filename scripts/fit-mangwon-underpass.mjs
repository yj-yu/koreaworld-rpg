// Mangwon interchange. Plan from OpenStreetMap contributors (ODbL).
// Portal dimensions, road widths and all elevations are estimates.
// Rebuild roundabouts, deck profiles and pier vetoes after --write.

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { decodeChunk, encodeChunk, decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';

const { abs, ceil, floor, hypot, min, max, round } = Math;
const write = process.argv.includes('--write');
assert.ok(write !== process.argv.includes('--check'), 'Use --write or --check');
const edits = new Map();
const stage = (file, bytes) => {
  if (!fs.readFileSync(file).equals(bytes)) edits.set(file, bytes);
};
const json = file => {
  const text = fs.readFileSync(file, 'utf8'), doc = JSON.parse(text);
  return [doc, () => stage(file, Buffer.from(JSON.stringify(doc, null,
    text.startsWith('{\n  ') ? 2 : 0) + (text.endsWith('\n') ? '\n' : '')))];
};
const [map, saveMap] = json('public/chunks/manifest.json');
const [arch, saveArch] = json('public/data/arch-map/index.json');
const buffer = file => Uint8Array.from(fs.readFileSync(file)).buffer;
const chunks = [];
function tile(tx) {
  const meta = map.chunks[tx + ',2'], path = 'public/chunks/' + meta.file;
  const data = decodeChunk(buffer(path));
  assert.equal(data.tx, tx);
  assert.equal(data.tz, 2);
  const encode = () => Buffer.from(encodeChunk(tx, 2, data.buildings, data.roads));
  assert.ok(fs.readFileSync(path).equals(encode()), 'Lossless chunk round trip required');
  chunks.push(() => {
    const bytes = encode(), digest = createHash('sha256').update(bytes).digest();
    stage(path, bytes);
    meta.r = data.roads.length;
    meta.bytes = bytes.length;
    const inst = 'public/data/arch-inst/' + tx + '_2.bin';
    if (fs.existsSync(inst)) {
      const a = fs.readFileSync(inst);
      digest.copy(a, 16);
      stage(inst, a);
    }
    if (arch.chunks[meta.file]) arch.chunks[meta.file].chunkSha256 = digest.toString('hex');
  });
  return data.roads;
}


const U=.6589,V=-.7522;
const axes=(x,z)=>[(x+7207)*U+(z-1279.4)*V,(z-1279.4)*U-(x+7207)*V];
// One DEM sample per 10 m, so constrain the entire paved section and
// leave the space between carriageways for the retaining slope.
function fitTerrain(t,roads) {
  const {n,cell,x0,z0,heights:H}=t;
  const mix=(a,b,f)=>a+(b-a)*max(0,min(1,f));
  const samples=[],active=new Map();
  function condition(parts,target,weight=1) {
    const q=parts.map(([i,v])=>[i,v]).filter(([,v])=>abs(v)>.00001);
    if(q.length)samples.push([q,target,weight/q.reduce((s,v)=>s+v[1]**2,0)]);
  }
  function add(x,z,target) {
    const u=(x-x0)/cell,v=(z-z0)/cell,a=floor(u),b=floor(v),j=b*n+a,p=u-a,q=v-b;
    assert.ok(a>0&&b>0&&a<n-1&&b<n-1);
    const parts=p+q<=1 ? [[j,1-p-q],[j+1,p],[j+n,q]]
      : [[j+n+1,p+q-1],[j+1,1-q],[j+n,1-p]];
    return {parts,target};
  }
  // Blend the strip between the two ways. The path below stays covered.
  for(let s=41;s<54;s+=3)for(let v=-34;v<=43;v+=3) {
    const lower=mix(16.5,12.82,(v+25)/71);
    condition(add(-7207+s*U-v*V,1279.4+s*V+v*U).parts,mix(lower,16.7,(s-30)/(34-.17*v)),.014);
  }
  function follow(index,half,get) {
    const prior=[];
    const p=roads[index].pts;
    for(let j=2;j<p.length;j+=2) {
      const dx=p[j]-p[j-2],dz=p[j+1]-p[j-1],L=hypot(dx,dz),m=ceil(L/2);
      for(let k=0;k<=m;k++) {
        const x=p[j-2]+dx*k/m,z=p[j-1]+dz*k/m,[s,v]=axes(x,z),h=get(s,v);
        if(h==null)continue;
        for(const [a,l] of [0,-half,half].entries()) {
          const t=add(x-dz*l/L,z+dx*l/L,h);
          condition(t.parts,h,a===0 ? .044 : .023);
          if (a) {
            const center=prior[0],crossing=new Map(t.parts);
            for(const [i,w] of center.parts)crossing.set(i,(crossing.get(i)||0)-w);
            condition([...crossing],0,.13);
          }
          const b=prior[a];
          if(b && k>0) {
            const v=new Map(t.parts);
            for(const [i,w] of b.parts)v.set(i,(v.get(i)||0)-w);
            condition([...v],t.target-b.target,a===0 ? 1.1 : .34);
          }
          prior[a]=t;
        }
      }
    }
  }
  for(let i=0;i<H.length;i++) {
    const x=x0+i%n*cell,z=z0+floor(i/n)*cell,[s,v]=axes(x,z);
    if(t.cover[i]===3)continue;
    if(s> -55&&s<24&&abs(v)<99) {
      const d=max(0,-s-26,s-9-.14*max(v-20,0));
      H[i]=min(H[i],10.5+.024*max(0,v-17)+.4*d+.07*max(0,abs(v)-82));
    }
    if(s>73&&s<113&&abs(v)<27)H[i]=min(H[i],10.6+.36*max(0,78-s,abs(v)-14));
  }
  for(const j of [33,35,37])follow(j,3,()=>10.5);
  follow(51,2,(_,v)=>10.5+.007*max(0,-v-23)+.043*max(0,min(-v-87,v+163)));
  follow(31,1.5,(_,v)=>v<=46?10.5+.061*max(0,v-8):12.82-.012*min(56,v-46));
  for(const i of [41,30,1])follow(i,3.3,(_,v)=>v>150?null:
    v< -25 ? mix(16.5,11.5,(-v-48)/115) : mix(16.5,12.82,(v+25)/71)-.012*max(0,min(56,v-46)));
  for(const i of [29,40])follow(i,4,(_,v)=>v< -125?null:mix(16.7,11.4,(-v-32)/83));
  for(const v of [-7,-5,-2,0,3,5])for(const s of [-2,1,4,89,92,96]) {
    condition(add(-7207+s*U-v*V,1279.4+s*V+v*U).parts,s>40?10.6:10.5,.35);
  }
  for(const [parts,h] of samples)for(const [i,v] of parts)if(t.cover[i]!==3 && v>0 && h>8) {
    if(!active.has(i))active.set(i,[0,0]);
    const a=active.get(i);
    a[0]+=v*h;
    a[1]+=v;
  }
  for(const [i,[a,w]] of active)H[i]=a/w;
  for(let j=0;j<240;j++)for(const [parts,h,d] of samples) {
    const delta=h-parts.reduce((s,[i,v])=>s+H[i]*v,0);
    for(const [i,v] of parts)if(active.has(i))H[i]=max(10.4,min(17.1,H[i]+delta*v*.32*d));
  }
  for(let j=0;j<H.length;j++)H[j]=round(H[j]*10)/10;
}
// OSM 344056788, 599447365 and 925101309. Keep the two tube
// centre lines separate. Two terrain cuts open the paired entrances.
// Type 4 and 8 include the open aprons up to the flat ground contact.
const file='public/data/road-structures.bin';
const blob=fs.readFileSync(file);
assert.equal(blob.toString('ascii',0,4),'RSTR');
const dm=x=>round(x*10)/10;
const xy=(s,v=0)=>[dm(-7207+s*U-v*V),dm(1279.4+s*V+v*U)];
const bore=[[-7207,1279.4,10.6],[...xy(4.2),10.6],[-7152.8,1217.4,10.7],[...xy(90),10.7]];
const walk=[[...xy(-1.1,-5),10.6],[...xy(4.2,-5),10.6],[...xy(80.7,-4.9),10.7],[...xy(91,-4.8),10.7]];
const extra=[
  [4,5.6,bore,'망원나들목'],
  [8,2.6,walk,'망원지하보도'],
  [9,2.6,[walk[0],walk.at(-1)]],
  [5,10,[-.3,23].map(s=>[...xy(s,-1.8),10.6])],
  [5,10,[72,90].map(s=>[...xy(s,-1.8),10.7])]
];
const records=[],names=[];
let offset=8;
for(let j=0;j<blob.readUInt32LE(4);j++) {
  const n=4+10*blob.readUInt16LE(offset+2);
  records.push(blob.subarray(offset,offset+n));
  offset+=n;
}
const n=blob.readUInt16LE(offset);
offset+=2;
for(let j=0;j<n;j++) {
  const b=blob.subarray(offset,offset+3+blob[offset+2]);
  names.push(b);
  offset+=b.length;
}
assert.equal(offset,blob.length);
const start=records.findIndex(b=>b[0]===4 && b.readInt32LE(4)===-72070 && b.readInt32LE(8)===12794);
if(start>=0) {
  assert.equal(records[start+1][0],8);
  assert.equal(records[start+2][0],9);
  assert.equal(records[start+3][0],5);
  assert.equal(records[start+4][0],5);
}
for(const [k,[type,w,P,name]] of extra.entries()) {
  const index=start<0 ? records.length : start+k;
  const b=Buffer.alloc(4+P.length*10);
  b[0]=type;
  b[1]=round(10*w);
  b.writeUInt16LE(P.length,2);
  for(const [j,[x,z,y]] of P.entries()) {
    b.writeInt32LE(round(x*10),4+10*j);
    b.writeInt32LE(round(z*10),8+10*j);
    b.writeInt16LE(round(y*10),12+10*j);
  }
  records[index]=b;
  if(!name)continue;
  const a=Buffer.from(name),label=Buffer.alloc(3+a.length);
  label.writeUInt16LE(index);
  label[2]=a.length;
  a.copy(label,3);
  const p=names.findIndex(v=>v.readUInt16LE(0)===index);
  names[p<0 ? names.length : p]=label;
}
const header=Buffer.from(blob.subarray(0,8)),count=Buffer.alloc(2);
header.writeUInt32LE(records.length,4);
count.writeUInt16LE(names.length);
stage(file,Buffer.concat([header,...records,count,...names]));

// Remove the old surface chord across Gangbyeonbuk-ro. Preserve the
// road index and attach the short open approach to the exact north ring.
const roads=tile(-15);
assert.ok(roads.length===67 || roads.length===68);
const r=roads[66];
assert.equal(r.c,4);
assert.ok([[-7206.9,1279.5],xy(90)].some(([x,z])=>hypot(x-r.pts[0],z-r.pts[1])<.15));
r.pts=new Float32Array([...xy(90),...roads[28].pts.slice(0,2)]);
r.w=5.6;
if(roads[67])assert.equal(roads[67].c,7);
roads[67]={c:7,w:2.6,flags:0,pts:new Float32Array([...xy(91,-4.8),...xy(98.6,-3.7)])};
// Single circulating lane and one-lane ramps at the park. The old
// approach width included the striped buffer. Match traffic widths.
for(const [i,k,w] of [[31,6697,5.4],[51,6707,5.2],[33,6698,6],[35,6699,6],[37,6700,6]]) {
  const road=roads[i],p=map.mapRoads[k];
  assert.equal(road.flags,2);
  assert.ok(map.mapOW[k]);
  assert.ok(hypot(p[2]-road.pts[0],p[3]-road.pts[1])<1);
  road.w=map.mapW[k]=w;
}
const tilePath='public/chunks/height_-8_1.bin';
const terrain=decodeTerrainTile(buffer(tilePath));
assert.ok(fs.readFileSync(tilePath).equals(Buffer.from(encodeTerrainTile(terrain))));
fitTerrain(terrain,roads);
stage(tilePath,Buffer.from(encodeTerrainTile(terrain)));
for(const save of chunks)save();
const all=Object.values(map.chunks);
map.stats.totalChunkBytes=all.reduce((n,c)=>n+c.bytes,0);
map.stats.roads=all.reduce((n,c)=>n+c.r,0);
saveMap();
saveArch();
for(const [path,bytes] of edits) {
  console.log(write?'write':'would change',path,bytes.length);
  if(write)fs.writeFileSync(path,bytes);
}
if(!write && edits.size)process.exitCode=1;
console.log('Mangwon, two tubes, two rings, four portal edges');
