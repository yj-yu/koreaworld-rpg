// Rebuild the Banpo-daero / Nambusunhwan-ro surface approaches after the
// general simplifier. Keep the 1 m map codec, directed IDs and junctions.
// The finer interior points and widths come from the rendered road tiles.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { decodeChunk, encodeChunk, RFLAG_ONEWAY } from '../src/chunk-format.js';
import { hdNear } from '../public/traffic-ext/hd-roads.js';
import { prepareRoadData } from './lib/map-road-data.mjs';

const root = new URL('../public/chunks/',import.meta.url);
const file = new URL('manifest.json',root);
const source = fs.readFileSync(file,'utf8');
const map = JSON.parse(source);
// The two sides of the crossing were split between tiles. Fit the road
// through the HD stop line from (3085.8,9494.8) to (3072.2,9501.2) and the measured
// lane fan. The transition points are interpolated, not surveyed elevations.
// Keep the surface graph's directed endpoints and the original lane widths.
const ribbons = [
  [18, 1, [3061.1,9470.2,3074.5,9507.1], [3061.1,9470.2,3069.9,9478.2,3073.7,9485,3079,9498,3080.6,9501.9]],
  [19, 1, [3074.5,9507.1,3081.1,9524.9], [3080.6,9501.9,3084,9509.8,3084.4,9514.2,3083.4,9519.2,3081.1,9524.9]],
  [18, 1, [3098.5,9495.9,3088,9468.8], [3095.3,9495,3091.8,9484.7,3088,9468.8]],
  [19, 1, [3105.7,9514.5,3098.5,9495.9], [3105.7,9514.5,3098.7,9503.2,3095.3,9495]],
  // The unconnected motorway stub belongs at the start of the two bores.
  // Start at the mean of four HD links. Allow the last metre to overlap
  // the mouth so openUmyeon can trim it exactly at both retaining walls.
  [18, 0, [3059.1,9436.2,3072.1,9468.6,3074.9,9474.1], [3007.8,9288.1,3015.5,9308.2]],
];
const pending = [];
// The optional building renderer keys its instance records to the entire
// tile, including the road bytes. Preserve every assignment and its order.
const indexFile = new URL('../data/arch-map/index.json',root);
const indexSource = fs.readFileSync(indexFile,'utf8');
const archive = JSON.parse(indexSource);
const hash = bytes => createHash('sha256').update(bytes).digest();
let bytesChanged = false;
const roads = [18,19].flatMap(z => {
  const name = 'c_6_'+z+'.bin';
  const path = new URL(name,root), bytes = fs.readFileSync(path);
  const {tx,tz,buildings,roads} = decodeChunk(bytes);
  assert.equal(tx,6);assert.equal(tz,z);
  const sidecar = new URL('../data/arch-inst/6_'+z+'.bin',root);
  const inst = fs.readFileSync(sidecar), ref = archive.chunks[name];
  assert.equal(inst.toString('ascii',0,4),'ARCH');
  assert.equal(inst.readUInt16LE(4),2);
  assert.equal(inst.readUInt16LE(6),48);
  assert.equal(inst.readInt16LE(8),tx);
  assert.equal(inst.readInt16LE(10),tz);
  assert.equal(inst.length,48+28*inst.readUInt16LE(12));
  assert.equal(inst.readUInt16LE(14),buildings.length);
  assert.equal(ref.count,buildings.length);
  assert.equal(ref.chunkSha256,hash(bytes).toString('hex'),name);
  assert.equal(inst.toString('hex',16,48),ref.chunkSha256,name);
  const encode = () => Buffer.from(encodeChunk(tx,tz,buildings,roads));
  assert.ok(encode().equals(bytes), 'Unexpected tile encoding for '+z);
  for(const [tile,c,before,after] of ribbons) if(tile===z) {
    const match = (r,pts) => r.pts.length===pts.length && r.pts.every((x,i)=>Math.abs(x-pts[i])<.01);
    const found = roads.filter(r=>r.c===c && (match(r,before)||match(r,after)));
    assert.equal(found.length,1,'Check the SAC ribbon at '+before);
    const expectedFlags=c===0 && match(found[0],after) ? 0 : RFLAG_ONEWAY;
    assert.equal(found[0].flags,expectedFlags,'Check the SAC direction at '+before);
    found[0].pts=after;
    if(c===0) found[0].flags&=~RFLAG_ONEWAY;
  }
  const next=encode();
  if(!next.equals(bytes)) {
    assert.deepEqual(decodeChunk(next).buildings,buildings);
    const digest=hash(next), updated=Buffer.from(inst);
    ref.chunkSha256=digest.toString('hex');
    digest.copy(updated,16);
    pending.push({path,bytes,next,sidecar,inst,updated});
  }
  const record=map.chunks['6,'+z];
  assert.ok(record.bytes===bytes.length || record.bytes===next.length);
  if(record.bytes!==next.length) bytesChanged=true;
  record.bytes=next.length;
  return roads;
})
  .filter(r=>r.c===1 && (r.flags&RFLAG_ONEWAY));
const total = Object.values(map.chunks).reduce((n,c)=>n+c.bytes,0);
if(map.stats.totalChunkBytes!==total) {
  assert.ok(Number.isSafeInteger(total));
  bytesChanged=true;
  map.stats.totalChunkBytes=total;
}
const link = (a,b) => Math.hypot(a.at(-2)-b[0],a.at(-1)-b[1]) < .8;
const junctions = new Map();
const changed = [];
for (let id = 12008; id <= 12022; id++) {
  const road = map.mapRoads[id], path = road.slice(2);
  assert.equal(road[0],1);
  assert.equal(map.mapOW[id],'1');
  const matches = [];
  for (const a of roads) {
    if (!link(path.slice(0,2),a.pts)) continue;
    const end = path.slice(-2);
    if (link(a.pts,end)) matches.push([a.w,...a.pts]);
    // The four-way split also sits on the edge between tiles 6,18 and 6,19.
    else for (const b of roads) if (a.w === b.w && link(a.pts,b.pts) && link(b.pts,end))
      matches.push([a.w,...a.pts,...b.pts.slice(2)]);
  }
  assert.equal(matches.length,1,'Check the source geometry for road '+id);
  const [width,...points] = matches[0];
  const target = points.map(Math.round);
  assert.deepEqual(target.slice(0,2),path.slice(0,2));
  assert.deepEqual(target.slice(-2),path.slice(-2));
  for (let i=2;i<target.length-2;i+=2) {
    const cell = Math.round(target[i]/4)+','+Math.round(target[i+1]/4);
    const other = junctions.get(cell);
    assert.ok(other==null || other===id,'Accidental junction '+id+' with '+other);
    junctions.set(cell,id);
  }
  const w = Math.round(width*10)/10;
  if (map.mapW[id]===w && String(target)===String(path)) continue;
  assert.ok(map.mapW[id]==null || map.mapW[id]===w,'Check the new traffic width for '+id);
  map.mapRoads[id] = [road[0],road[1],...target];
  map.mapW[id] = w;
  changed.push(id);
}
map.mapRoads.forEach((road,id)=>{
  if (road[0]>4) return;
  for (let i=2;i<road.length;i+=2) {
    const other = junctions.get(Math.round(road[i]/4)+','+Math.round(road[i+1]/4));
    assert.ok(other==null || other===id,'New branch on '+other+' near road '+id);
  }
});
// The ground ribbons also cover a cut-and-cover ramp in plan view. Their
// nominal width lets traffic choose lanes *under* the side walls. Fit signed
// kerb distances to the two measured through lanes along each side instead.
const originalFetch = globalThis.fetch;
globalThis.fetch = async url => new Response(fs.readFileSync(url));
const {links} = await hdNear(3044,9382,150).finally(()=>{globalThis.fetch=originalFetch;});
const length = Math.hypot(57,149.3), dx=57/length, dz=149.3/length;
const frame = (x,z) => [(x-3015.2)*dx+(z-9307.4)*dz, (x-3015.2)*dz-(z-9307.4)*dx];
const lines = links.map(([x,z,a,b,k])=>[...frame(x,z),...frame(a,b),k]);
const median = a => a.sort((x,y)=>x-y)[a.length>>1];
const decimetre = x => Math.round(x*10)/10;
const bounds = map.laneBounds ??= {};
let boundsChanged = false;
function setBounds(id,sides) {
  assert.equal(map.mapOW[id],'1');
  if (String(bounds[id])!==String(sides)) { bounds[id]=sides; boundsChanged=true; }
}
for (const [id,x,z] of [[12021,3086,9464],[12022,3033,9394],[12023,3006,9319],
                        [12024,2996,9279],[12025,3058,9392]]) {
  const [, ,...P]=map.mapRoads[id], side=P[1]>P.at(-1) ? 1 : -1;
  assert.deepEqual(P.slice(0,2),[x,z],'Check Umyeon surface link '+id);
  const inner=[], widths=[], axes=[];
  for(let j=0;j+3<P.length;j+=2){
    const [a,u]=frame(P[j],P[j+1]), [b,v]=frame(P[j+2],P[j+3]);
    for(let t=Math.ceil(Math.max(0,Math.min(a,b)));t<=Math.min(length,Math.max(a,b));t++){
      const axis=side*(u+(v-u)*(t-a)/(b-a)), lanes=[];
      for(const [p,h,q,w,k] of lines) {
        if((k!==1 && k!==2) || (p-q)*side<=0 || t<Math.min(p,q) || t>Math.max(p,q)) continue;
        const d=side*(h+(w-h)*(t-p)/(q-p));
        if(d>=10 && d<=16) lanes[k]=d;
      }
      if(!lanes[1] || !lanes[2]) continue;
      axes.push(axis);
      inner.push(lanes[1]-axis);
      widths.push(lanes[2]-lanes[1]);
    }
  }
  assert.ok(widths.length>=7 && widths.every(w=>w>=2.8 && w<=3.6),'Check HD lanes at '+id);
  // Estimate the kerbs at half a lane beyond each centre. Allow 2.4 m from
  // the ramp edge to the nearest lane centre, even where the graph bends.
  const w=Math.max(3,median(widths)), offset=Math.max(median(inner),11-Math.min(...axes));
  setBounds(id,[decimetre(w/2-offset), decimetre(1.5*w+offset)]);
}
// The 5.4 m connector is part of both northbound paths in buildRoadGraph.
// The measured through lanes continue into 12021. One slip lane from the
// east joins the outer lane. Both approaches used four generated lanes.
const through=map.mapRoads[12017], slip=map.mapRoads[12020];
assert.deepEqual(through.slice(-2),[3088,9469]);
assert.deepEqual(slip.slice(-4),[3110,9484,3088,9469]);
const at=(x,z)=>{
  const point=links.find(([a,b])=>Math.hypot(a-x,b-z)<.1);
  assert.ok(point,'Check the measured lane junction at '+x+','+z);
  return point;
};
const [innerX,innerZ]=at(3088.7,9469.4), [outerX,outerZ]=at(3091.7,9468.3);
const arriving=links.filter(([,,x,z])=>x===outerX && z===outerZ);
assert.deepEqual(arriving.map(r=>r[4]).sort(),[1,2],'Check the northbound merge');
const [x,z,u,v]=slip.slice(-4), half=Math.hypot(outerX-innerX,outerZ-innerZ)/2;
const centre=((outerZ-v)*(u-x)-(outerX-u)*(v-z))/Math.hypot(u-x,v-z);
setBounds(12017,bounds[12021]);
setBounds(12020,[decimetre(half-centre),decimetre(half+centre)]);
// At the south fork, the HD U-turn and the SW slip each follow a
// single chain. The wide ribbons include the swept area, not four lanes.
// Project the surveyed points onto the graph. Width follows the lane pair.
function fitBend(id,k,x,z,endX,endZ) {
  const P=map.mapRoads[id].slice(2), out=[];
  assert.deepEqual(P.slice(0,2),[3061,9470]);
  while(Math.hypot(x-endX,z-endZ)>.1) {
    const next=links.filter(([a,b,,,kind])=>kind===k && Math.hypot(a-x,b-z)<.1);
    assert.ok(next.length===1 && out.length<20,'Check HD bend '+id);
    let best=Infinity, signed;
    for(let i=2;i<P.length;i+=2) {
      const a=x-P[i-2], b=z-P[i-1], dx=P[i]-P[i-2], dz=P[i+1]-P[i-1];
      const length=Math.hypot(dx,dz), t=Math.max(0,Math.min(1,(a*dx+b*dz)/(length*length)));
      const d=Math.hypot(a-t*dx,b-t*dz);
      if(d<best) { best=d; signed=(b*dx-a*dz)/length; }
    }
    assert.ok(best<4,'Check bend shape '+id);
    out.push(signed);
    [,,x,z]=next[0];
  }
  assert.ok(out.length>=7,'Missing HD bend '+id);
  const centre=median(out);
  setBounds(id,[decimetre(half-centre),decimetre(half+centre)]);
}
fitBend(12012,1,3061.3,9469.4,3052.3,9533.1);
fitBend(12013,91,3064.3,9468.4,3085.5,9460.4);
if (process.argv.includes('--check')) {
  assert.deepEqual(changed,[]);
  assert.equal(pending.length,0);
  assert.ok(!bytesChanged);
  assert.ok(!boundsChanged,'Rebuild Umyeon surface lane bounds');
  assert.deepEqual(prepareRoadData(map,map).stale, [], 'Rebuild road tables after moving the portals');
} else if (changed.length || pending.length || bytesChanged || boundsChanged) {
  const data = prepareRoadData(JSON.parse(source),map);
  assert.equal(fs.readFileSync(file,'utf8'),source);
  assert.equal(fs.readFileSync(indexFile,'utf8'),indexSource);
  for(const {path,bytes,sidecar,inst} of pending) {
    assert.ok(fs.readFileSync(path).equals(bytes));
    assert.ok(fs.readFileSync(sidecar).equals(inst));
  }
  data.write();
  for(const {path,next,sidecar,updated} of pending) {
    fs.writeFileSync(path,next);
    fs.writeFileSync(sidecar,updated);
  }
  if(pending.length) fs.writeFileSync(indexFile,JSON.stringify(archive));
  fs.writeFileSync(file,JSON.stringify(map));
}
console.log('Seoul Arts Center, updated',changed.length,'roads and',pending.length,'tiles, lane bounds changed:',boundsChanged);
