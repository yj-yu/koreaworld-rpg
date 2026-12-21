// Offline only. Pass the survey-3d directory from the data-hdmap branch.
// Keep the index, source attribution and relative height checks with the bake.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {olderGuides} from './lib/guide-revisions.mjs';
import {surveyCrossings} from './lib/hd-crossings.mjs';
import {crossingOutlines} from './lib/crossing-outlines.mjs';
import {hdNear} from '../public/traffic-ext/hd-roads.js';
import {wgs84ToLocal} from './lib/ngii-hdmap.js';
import {busSurvey} from './lib/bus-medians.mjs';
import {busCorridors} from './lib/bus-platforms.mjs';
import {samgakjiPlatform} from './lib/samgakji-platform.mjs';

const root=process.argv[2];
assert.ok(root && !root.startsWith('-'),'node scripts/build-hd-guides.mjs /path/to/survey-3d [--write]');
const folder='public/data/hd-guides',write=process.argv.includes('--write');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const index=readFileSync(join(root,'index.json'));
const {format,origin,tiles,layers,source,licence,fetched}=JSON.parse(index);
assert.equal(format,'KO-OP survey 1');
assert.deepEqual(origin,JSON.parse(readFileSync('public/chunks/manifest.json')).origin);
assert.deepEqual(layers.B2.fields.slice(0,5),['id','kind','type','l_linkid','r_linkid']);
assert.deepEqual(layers.A2.fields.slice(1,3),['fromnodeid','tonodeid']);
assert.deepEqual(layers.A2.fields.slice(3,8),['l_linkid','r_linkid','sectionid','itslinkid','roadrank']);
assert.deepEqual(layers.A2.fields.slice(8,11),['roadtype','roadno','linktype']);
assert.equal(layers.A2.fields[11],'laneno');
assert.deepEqual(layers.B3.fields,['id','kind','type','linkid','updatedate']);
assert.deepEqual(layers.A4.fields.slice(0,2),['id','subtype']);
assert.equal(layers.A2.fields.at(-1),'updatedate');
assert.equal(layers.B2.fields[5],'updatedate');
const {abs,floor,hypot,min,max,round}=Math;

// Two passes, so a link and its marking can have different tile owners.
// Never flatten a multipart line across the gap between its components.
function scan(layer,visit) {
  let count=0;
  for(const [key,meta] of Object.entries(tiles)) {
    if(!meta.counts[layer])continue;
    const file=readFileSync(join(root,'tiles',key+'.jsonl.gz'));
    assert.equal(hash(file),meta.sha256,key);
    for(const row of gunzipSync(file).toString().split('\n')) {
      if(row.slice(2,4)!==layer)continue;
      const [code,,bounds,flags,props,parts]=JSON.parse(row);
      assert.equal(code,layer);
      count++;
      if(!(flags&7))visit(bounds,props,parts);
    }
  }
  assert.equal(count,layers[layer].counts.objects);
}

// For each line sample one point near each end and three in between.
// Find the nearest A2 segments at the same level, including across tile
// boundaries. A link ID alone is ambiguous in the national collection.
const cell=(i,j)=>i*1e6+j;
const grid=new Map(),lines=[];
const totals={guides:0,bus:0,turns:0};
const kinds=['guides','bus','turns'];
const dedicated=busSurvey();
const island=samgakjiPlatform();
scan('B2',(_,props,parts)=>{
  island.read(props,parts);
  dedicated.boundary(props,parts);
  const [,kind,type,left,right]=props;
  const style=kind==='502' && type==='212'?2:kind==='525'?type==='212'?0:type==='312'?1:-1:-1;
  if(style<0)return;
  for(const path of parts) {
    let x=0,z=0,h=0,len=0;
    const points=[];
    for(let i=0;i<path.length;i+=3) {
      x+=path[i];z+=path[i+1];h+=path[i+2];
      if(i)len+=hypot(path[i],path[i+1]);
      points.push([x,z,h,len]);
    }
    if(len<70 || len>13000)continue;
    const samples=[];
    let j=1;
    for(const f of [.08,.25,.5,.75,.92]) {
      while(points[j][3]<len*f)j++;
      const a=points[j-1],b=points[j],t=(len*f-a[3])/(b[3]-a[3]);
      const s={x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,h:a[2]+(b[2]-a[2])*t,
        left,right,same:false,linked:false,junction:false,level:false};
      const k=cell(floor(s.x/3200),floor(s.z/3200));
      if(!grid.has(k))grid.set(k,[]);
      grid.get(k).push(s);
      samples.push(s);
    }
    lines.push({style,points,samples,date:props[5]});
  }
});
scan('A2',(_,props,parts)=>{
  island.read(props,parts);
  dedicated.add(props,parts);
  const id=props[0],junction=props[10]==='1';
  if(props[8]!=='1')return;
  for(const path of parts) {
    let x=path[0],z=path[1],h=path[2];
    for(let j=3;j<path.length;j+=3) {
      const dx=path[j],dz=path[j+1],dh=path[j+2],len=dx*dx+dz*dz;
      const i0=floor((x+min(dx,0)-1600)/3200),i1=floor((x+max(dx,0)+1600)/3200);
      const k0=floor((z+min(dz,0)-1600)/3200),k1=floor((z+max(dz,0)+1600)/3200);
      if(len)for(let i=i0;i<=i1;i++)for(let k=k0;k<=k1;k++) {
        const list=grid.get(cell(i,k));
        if(!list)continue;
        for(const s of list) {
          const a=s.x-x,b=s.z-z,t=max(0,min(1,(a*dx+b*dz)/len));
          const d2=(a-dx*t)**2+(b-dz*t)**2,dhit=abs(s.h-h-t*dh);
          if(junction && d2<=1600**2 && dhit<=45)s.level=true;
          if(d2>750**2 || dhit>95)continue;
          s.same=true;
          if(id && (s.left===id || s.right===id))s.linked=true;
          if(junction)s.junction=true;
        }
      }
      x+=dx;z+=dz;h+=dh;
    }
  }
});
grid.clear();

// Douglas-Peucker with a 5 cm tolerance in the local horizontal plane.
// Source elevations are not absolute game heights. Project the accepted
// lines onto the actual ground mesh in the worker.
function simplify(p) {
  const out=[p[0]];
  function span(i,j) {
    const [x,z]=p[i],dx=p[j][0]-x,dz=p[j][1]-z,len=dx*dx+dz*dz;
    let split,best=25;
    for(let k=i+1;k<j;k++) {
      const a=p[k][0]-x,b=p[k][1]-z,t=len?max(0,min(1,(a*dx+b*dz)/len)):0;
      const d=(a-dx*t)**2+(b-dz*t)**2;
      if(d>best){split=k;best=d;}
    }
    if(split) {
      span(i,split);
      span(split,j);
    } else out.push(p[j]);
  }
  span(0,p.length-1);
  return out;
}
const packs=new Map(),seen=new Set();
function cellRows(i,j) {
  const id=((i+16)>>5)+'_'+((j+16)>>5),slot=((i+16)&31)+32*((j+16)&31);
  if(!packs.has(id))packs.set(id,new Map());
  const pack=packs.get(id);
  if(!pack.has(slot))pack.set(slot,[]);
  return pack.get(slot);
}
const accepted=[];
for(const {style,points,samples,date} of lines) {
  const linked=samples.some(s=>s.linked),hits=samples.filter(s=>s.same).length;
  // On a broad, level intersection an outer lane can be missing from
  // A2. Allow a wider search at the ends only if all five elevations
  // agree within 45 cm and the middle touches a junction movement.
  const level=style!==2 && samples[2].junction && samples.every(s=>s.level);
  if(!level && (!samples[2].same || hits<4 || !linked && hits!==5 ||
      style!==2 && !samples.slice(1,4).some(s=>s.junction)))continue;
  const path=simplify(points);
  const end=p=>[round(p[0]/20),round(p[1]/20)].join('/');
  const key=[style,...[end(path[0]),end(path.at(-1))].sort(),end([samples[2].x,samples[2].z])].join(':');
  if(seen.has(key))continue;
  seen.add(key);
  accepted.push({style,date,points,path,i:floor(samples[2].x/50000),j:floor(samples[2].z/50000)});
}
// Never retire a usable path in favour of a rejected survey record.
const stale=olderGuides(accepted);
for(const guide of accepted) {
  if(stale.has(guide))continue;
  const {style,path,i,j}=guide;
  // HGP1. Store the original path order. Signed 2 cm offsets from
  // the 500 m cell centre keep even long curves inside Int16.
  assert.ok(path.length>=2 && path.length<=255);
  const line=Buffer.alloc(2+4*path.length);
  line[0]=style;line[1]=path.length;
  for(const [m,[x,z]] of path.entries()) {
    line.writeInt16LE(round((x-50000*i-25000)/2),2+4*m);
    line.writeInt16LE(round((z-50000*j-25000)/2),4+4*m);
  }
  cellRows(i,j).push(line);
  totals[kinds[style]]++;
}
// HGP2 adds a four-pair record. The centre and pedestrian anchor use
// the same signed 2 cm offsets as paths. Keep the normalized traffic
// axis in ten-thousandths, then the half width and depth in centimetres.
totals.bikes=0;
const city=[];
const registry=gunzipSync(readFileSync('data/ngii/seoul-crosswalks-20260824.geojson.gz'));
for(const {properties:p,geometry:g} of JSON.parse(registry).features) {
  if(!p.횡단보도종류?.startsWith('대각선'))continue;
  const [lon,lat]=g.coordinates,[x,,z]=wgs84ToLocal(lat,lon);
  city.push([+p.횡단보도관리번호.split('-')[1],100*x,100*z]);
}
const {bikes,raised,diagonals,cornersBySite}=surveyCrossings(scan,city);
const crossFile='data/roads/diagonal-crossings.json';
const pairs='[\n'+diagonals.map(a=>JSON.stringify(a)).join(',\n')+'\n]\n';
if(write)writeFileSync(crossFile,pairs);
else assert.equal(readFileSync(crossFile,'utf8'),pairs,crossFile);
for(const [a,b] of bikes) {
  const i=floor(a.x/50000),j=floor(a.z/50000),line=Buffer.alloc(18);
  line[0]=3;line[1]=4;
  const at=({x,z})=>[(x-50000*i-25000)/2,(z-50000*j-25000)/2];
  const values=[...at(a),...at(b),a.u*10000,a.v*10000,a.w,a.h];
  values.forEach((v,k)=>line.writeInt16LE(round(v),2+k*2));
  cellRows(i,j).push(line);
  totals.bikes++;
}
// HGP3 adds ground medians with dedicated bus lanes in both
// directions. The first pair gives the yellow line separation (0 for
// a single 121 feature) and estimated bus lane width, in centimetres.
// Six bits above the 9-bit width hold a conservative lower bound for
// footway clearance, in 5 cm steps from 2.7 m.
const axes=dedicated.medians(scan);
const {platforms,medians,widths}=busCorridors(scan,axes,dedicated.inferred);
island.fit(axes,platforms);
totals.medians=medians.length;
totals.corridors=widths.filter(Boolean).length;
for(const [k,run] of medians.entries()) {
  const [a,b]=run[run.length>>1],i=floor(a/50000),j=floor(b/50000);
  const {reach,refs=[]}=widths[k]||{};
  const path=refs.concat(simplify(run)),head=reach?10:6,line=Buffer.alloc(head+4*path.length);
  line[0]=reach?6:4;line[1]=(head-2)/4+path.length;
  const gap=round(run.reduce((s,p)=>s+p[2],0)/run.length);
  line.writeInt16LE(gap+256*refs.length,2);
  const space=min(...run.map(p=>p[5]));
  const width=round(run.reduce((s,p)=>s+(p[8]??p[3]+p[4]),0)/run.length);
  line.writeInt16LE(width+512*min(63,floor((space-270)/5)),4);
  // HGP5. Distances left and right of the directed 501 axis, in cm.
  // Up to two exact A4 inboard points precede the axis when required.
  if(reach)for(const [h,d] of reach.entries())line.writeInt16LE(d,6+2*h);
  for(const [m,[x,z]] of path.entries()) {
    line.writeInt16LE(round((x-50000*i-25000)/2),head+4*m);
    line.writeInt16LE(round((z-50000*j-25000)/2),head+2+4*m);
  }
  cellRows(i,j).push(line);
}
// HGP4 stores pairs of A4 kerb points ordered along the approaching
// bus. The inboard kerb comes first. A single tile owns the top and
// sides, even when the platform extends into a neighbouring tile.
totals.platforms=platforms.length;
for(const {p} of platforms) {
  const [x,z]=p[p.length>>1],i=floor(x/50000),j=floor(z/50000);
  const line=Buffer.alloc(2+8*p.length);
  line[0]=5;line[1]=2*p.length;
  for(const [k,row] of p.entries())for(let m=0;m<4;m++) {
    const origin=(m%2?j:i)*50000+25000;
    line.writeInt16LE(round((row[m]-origin)/2),2+8*k+2*m);
  }
  cellRows(i,j).push(line);
}
// HGP6. Store a complete raised crossing in one cell even when its two
// B3 polygons straddle a tile boundary. Same units as a 534 rectangle.
totals.raised=0;
for(const group of raised) {
  const i=floor(group[0].x/50000),j=floor(group[0].z/50000);
  const line=Buffer.alloc(2+12*group.length);
  line[0]=7;line[1]=3*group.length;
  let pos=2;
  for(const {x,z,u,v,w,h} of group) {
    for(const value of [(x-50000*i-25000)/2,(z-50000*j-25000)/2,u*10000,v*10000,w,h])
      pos=line.writeInt16LE(round(value),pos);
    totals.raised++;
  }
  cellRows(i,j).push(line);
}
// HGP7. Bind each polygon to a packed HDR1 row. One signed angle
// (1/10000 radian) and a support distance (mm) per clipping plane.
globalThis.fetch=async file=>new Response(readFileSync(file));
const outlines=await crossingOutlines(cornersBySite,async (x,z)=>
  (await hdNear(x,z,60,id=>assert.fail('Missing HDR1 input '+id))).crossings);
totals.outlines=outlines.length;
for(const [x,z,key,planes] of outlines) {
  const i=floor(x/500),j=floor(z/500),line=Buffer.alloc(10+4*planes.length);
  line[0]=8;line[1]=2+planes.length;
  line.writeInt16LE(round(50*(x-500*i-250)),2);
  line.writeInt16LE(round(50*(z-500*j-250)),4);
  line.writeUInt32LE(key,6);
  for(const [k,[angle,d]] of planes.entries()) {
    line.writeInt16LE(angle,10+4*k);
    line.writeInt16LE(d,12+4*k);
  }
  cellRows(i,j).push(line);
}
if(write)mkdirSync(folder,{recursive:true});
function emit(file,bytes) {
  const target=join(folder,file);
  if(write)writeFileSync(target,bytes);
  else assert.ok(readFileSync(target).equals(bytes),'stale road guides '+file);
}
const ids={};
let bytes=0;
for(const [id,pack] of [...packs].sort(([a],[b])=>a<b?-1:a>b?1:0)) {
  const head=Buffer.alloc(6+6*pack.size),body=[head];
  const has=style=>[...pack.values()].some(rows=>rows.some(row=>row[0]===style));
  head.write(has(8)?'HGP7':has(7)?'HGP6':has(4) || has(6)?'HGP5':has(5)?'HGP4':has(3)?'HGP2':'HGP1');
  head.writeUInt16LE(pack.size,4);
  let start=head.length,k=6;
  for(const [slot,rows] of [...pack].sort(([a],[b])=>a-b)) {
    head.writeUInt16LE(slot,k);
    head.writeUInt32LE(start,k+2);
    k+=6;
    for(const row of rows){body.push(row);start+=row.length;}
  }
  const data=Buffer.concat(body);
  ids[id]=hash(data).slice(0,10);
  bytes+=data.length;
  emit(id+'.bin',data);
}
emit('index.json',Buffer.from(JSON.stringify({source,licence,fetched,survey:hash(index),totals,ids})));
console.log('HD guides',totals,packs.size,'packs',bytes,'bytes');
