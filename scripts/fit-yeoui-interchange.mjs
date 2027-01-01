// Yeouiharyu IC. OSM ways 204026161, 299177432, 204026171, 1506103803..5,
// 299177423, 299177426, 299177428 and adjacent junctions. Lane envelopes
// from NGII A2 on both approaches. Elevations are estimates (one DEM surface).
// Run before build-deck-ends, build-pier-veto and build-road-paint.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { prepareRoadData } from './lib/map-road-data.mjs';
import { decodeChunk, encodeChunk, decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';

const { abs, ceil, min, max, round } = Math;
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
const before = structuredClone(map);
const [arch, saveArch] = json('public/data/arch-map/index.json');
const buffer = file => Uint8Array.from(fs.readFileSync(file)).buffer;
const chunks = [];
function tile(tx) {
  const meta = map.chunks[tx + ',7'], path = 'public/chunks/' + meta.file;
  const data = decodeChunk(buffer(path));
  assert.equal(data.tx, tx);
  assert.equal(data.tz, 7);
  const encode = () => Buffer.from(encodeChunk(tx, 7, data.buildings, data.roads));
  assert.ok(fs.readFileSync(path).equals(encode()), 'Lossless chunk round trip required');
  chunks.push(() => {
    const bytes = encode(), digest = createHash('sha256').update(bytes).digest();
    stage(path, bytes);
    meta.r = data.roads.length;
    meta.bytes = bytes.length;
    const inst = 'public/data/arch-inst/' + tx + '_7.bin';
    if (fs.existsSync(inst)) {
      const a = fs.readFileSync(inst);
      digest.copy(a, 16);
      stage(inst, a);
    }
    if (arch.chunks[meta.file]) arch.chunks[meta.file].chunkSha256 = digest.toString('hex');
  });
  return data.roads;
}

const west = tile(-13), east = tile(-12);
const dm = v => round(v * 10) / 10;
const points = r => Array.from({length: r.pts.length / 2}, (_, i) => [dm(r.pts[i*2]),dm(r.pts[i*2+1])]);
const match = (x, z, X, Z) => r => dm(r.pts[0]) === x && dm(r.pts[1]) === z &&
  dm(r.pts.at(-2)) === X && dm(r.pts.at(-1)) === Z;
const find = (roads, ...args) => {
  const found = roads.filter(match(...args));
  assert.equal(found.length, 1, 'Review road ' + args);
  return found[0];
};
const u = .9323273456, v = -.361615432;
const along = (x, z) => (x+6000)*u+(z-3797)*v;
const side = ([x,z]) => (z-3797)*u-(x+6000)*v;
const road = (w, pts, flags = 2) => ({ c: 1, flags, w, pts });
const done = west.some(match(-6023.2,3805.7,-5990,3793.6));

// The four carriageways run across both tubes. Use the original joins
// everywhere else. The short eastern slip road ends at a ramp split.
function carry(r, w, shift, whole = false) {
  const src = points(r);
  const p = src.map(([x,z],i) => {
    const k = !i || i === src.length-1 ? 0 : shift*min(1,max(0,(108-abs(side([x,z])))/70));
    return [dm(x-u*k),dm(z-v*k)];
  });
  if (whole) return Object.assign(r, {w, flags:131, pts:p.flat()});
  const cuts = side(p[0]) < 0 ? [-41,37] : [37,-41];
  const parts = [[p[0]]];
  for (let i=1; i<p.length; i++) {
    const a=p[i-1], b=p[i], l=side(a), h=side(b);
    for (const cut of cuts) if ((l-cut)*(h-cut)<0) {
      const mid=a.map((x,j)=>dm(x+(b[j]-x)*(cut-l)/(h-l)));
      parts.at(-1).push(mid);
      parts.push([mid]);
    }
    parts.at(-1).push(b);
  }
  assert.equal(parts.length,3);
  const [before, over, after] = parts;
  Object.assign(r, {w, pts:before.flat()});
  west.push({...r,flags:131,pts:over.flat()}, {...r,pts:after.flat()});
}
// Round angular bends between surveyed nodes within 45 cm of the source.
// Keep every approach and branch endpoint at its original coordinate.
function smooth(r) {
  const p=points(r), out=[p[0]];
  const vec=(a,b)=>[b[0]-a[0],b[1]-a[1]];
  for(let i=1;i<p.length-1;i++) {
    const a=p[i], [x,z]=vec(a,p[i-1]), [X,Z]=vec(a,p[i+1]);
    const l=Math.hypot(x,z), h=Math.hypot(X,Z);
    const s=Math.hypot(x/l+X/h,z/l+Z/h);
    if (s<.055 || s>.83 || min(l,h)<3) { out.push(a); continue; }
    const d=min(1.66/s, .425*min(l,h)), n=max(2,ceil(d/1.5));
    for (let j=0;j<=n;j++) {
      const t=j/n, m=d*(1-t)**2/l, k=d*t*t/h;
      out.push([dm(a[0]+x*m+X*k),dm(a[1]+z*m+Z*k)]);
    }
  }
  r.pts=[...out,p.at(-1)].flat();
}
if (!done) {
  carry(find(west,-6296.9,3501.6,-6025.6,4011.2),8.5,2);
  carry(find(west,-6270.4,3504.7,-6022.2,3958.6),14.6,1.4);
  carry(find(west,-6004.7,3961,-6255.3,3491.7),14.6,.8);
  carry(find(west,-6009,3854.3,-6044.5,3770.1),8.5,.4,true);
  // Restore both missing ends of the tunnel and the small exposed spans.
  Object.assign(find(west,-6073.2,3826.3,-6023.2,3805.7),
    road(10.4,[-6078,3828.1,-6050,3817.2,-6023.2,3805.7]));
  Object.assign(find(west,-6026,3795.8,-6085.1,3820.8),
    road(10.2,[-6026,3795.8,-6053,3806.4,-6082.8,3819.6,-6085.1,3820.8]));
  const bend = find(west,-6085.1,3820.8,-6116.9,3818);
  bend.pts = [...bend.pts,-6120,3816.2,-6129.6,3807,-6135.5,3796.2];
  Object.assign(find(west,-6007.6,3800,-6000,3797.2),
    road(10.6,[-6023.2,3805.7,-6007.8,3799.8,-5990,3793.6],131));
  west.push(road(10.2,[-6012,3789.5,-6026,3795.8],131));
  east.splice(east.indexOf(find(east,-6000,3797.2,-5994.4,3795.1)),1);
}
const thru = find(west,-6078,3828.1,-6023.2,3805.7);
const span = find(west,-6023.2,3805.7,-5990,3793.6);
const other = find(west,-6012,3789.5,-6026,3795.8);
const tube = find(west,-6026,3795.8,-6085.1,3820.8);
const bend = find(west,-6085.1,3820.8,-6135.5,3796.2);
const out = find(east,-5968.5,3786.1,-5877.2,3926.1);
const back = find(east,-5872.7,3650,-5972.7,3774.3);
for (const r of [out, back, find(east,-5983.1,3954.9,-5877.2,3926.1)]) r.flags = 131;
find(east,-5983.1,3954.9,-5877.2,3926.1).w = 7.5;
// The map omits vertices on the inside of both loops. Share the actual
// turning path with vehicles, retaining rounded junctions and directed IDs.
function align(i,...roads) {
  const p=map.mapRoads[i], a=points(roads[0]);
  for (const r of roads.slice(1)) {
    const q=points(r);
    assert.deepEqual(a.at(-1),q[0]);
    a.push(...q.slice(1));
  }
  assert.deepEqual(a[0].map(round),p.slice(2,4));
  assert.deepEqual(a.at(-1).map(round),p.slice(-2));
  map.mapRoads[i]=[...p.slice(0,4),...a.slice(1,-1).flat(),...p.slice(-2)];
}
const loop = find(east,-5990,3793.6,-5999.5,3865.5);
const north = find(west,-6044.5,3770.1,-6127.3,3619.3);
const exit = find(west,-5999.5,3865.5,-6009,3854.3);
const entry = find(west,-5993.3,3887.1,-6009,3854.3);
const south = find(east,-5983.1,3954.9,-5877.2,3926.1);
const approach = find(west,-6107.4,3863.7,-6078,3828.1);
const ramp = find(west,-6090.1,3912.8,-6078,3828.1);
const inner = find(east,-5999.3,3692,-5995.5,3779.3);
const spur = find(west,-6044.5,3770.1,-5999.3,3692);
const join = find(west,-5995.5,3779.3,-6012,3789.5);
loop.w=exit.w=5.3;
entry.w=8.5;
north.w=5.6;
north.flags=exit.flags=131;
approach.w=5.6;
ramp.w=7.5;
if (!done) for (const r of [loop,out,back,south,inner,north,approach,ramp,bend]) smooth(r);
align(10188,loop,exit);
align(10168,spur,inner,join);
align(10189,south);
align(10165,find(west,-6009,3854.3,-6044.5,3770.1));
align(10163,north);
function upper(x,z,X,Z) {
  const path=[];
  for(let i=0; i<3; i++) {
    const legs=west.filter(r=>r.c===0 && dm(r.pts[0])===x && dm(r.pts[1])===z && (i!==1 || r.flags===131));
    const next=legs.find(r=>i!==0 || r.flags===2);
    assert.ok(next,'Changed upper road '+[x,z]);
    path.push(next);
    [x,z]=points(next).at(-1);
  }
  assert.deepEqual([x,z],[X,Z]);
  return path;
}
align(10099,...upper(-6296.9,3501.6,-6025.6,4011.2));
function replaceSection(i,lo,hi,parts) {
  const p=map.mapRoads[i], mid=parts.flatMap((r,j)=>points(r).slice(j?1:0));
  const a=p.findIndex((x,j)=>j>=2 && !(j%2) && x===lo[0] && p[j+1]===lo[1]);
  const b=p.findIndex((x,j)=>j>a && !(j%2) && x===hi[0] && p[j+1]===hi[1]);
  assert.ok(a>=2 && b>a);
  p.splice(a+2,b-a-2,...mid.slice(1,-1).flat());
}
replaceSection(10095,[-6270,3505],[-6022,3959],upper(-6270.4,3504.7,-6022.2,3958.6));
replaceSection(10164,[-5965,4127],[-6255,3492],upper(-6004.7,3961,-6255.3,3491.7));
// Keep the two incoming paths separate to the point where their lanes
// form a single three-lane approach. Keep the shared graph node.
for (const [i,r] of [[10191,approach],[10193,ramp]]) {
  const p=map.mapRoads[i];
  const path=points(r).slice(1,-1).filter(q=>along(...q)<-99);
  map.mapRoads[i]=[...p.slice(0,4),...path.flat(),-6086,3832,...p.slice(-2)];
}


assert.equal(map.mapRoads[10166][2], -5990);
assert.equal(map.mapRoads[10191].at(-2), -6078);
for (const [index,width] of [[10099,8.5],[10095,14.6],[10164,14.6],[10165,8.5],
  [10188,loop.w],[10189,south.w],[10191,approach.w],[10193,ramp.w],
  [10190,entry.w],[10163,north.w]]) {
  assert.ok(+map.mapOW[index]);
  map.mapW[index] = width;
}
// Only attach to the original end nodes. An intermediate node would
// connect the underpass to the motorway directly above it.
function restore(c, w, ...parts) {
  const line = [c,w,...points(parts[0]).flat()];
  for (const part of parts.slice(1)) {
    const pts = points(part);
    assert.deepEqual(line.slice(-2),pts[0]);
    line.push(...pts.slice(1).flat());
  }
  for (const j of [2,3,line.length-2,line.length-1]) line[j]=round(line[j]);
  const existing = map.oneWayLinks.find(r=>r[2]===line[2] && r[3]===line[3]);
  if (existing) assert.deepEqual(existing,line);
  else map.oneWayLinks.push(line);
}
restore(1,10.4,thru,span);
restore(1,10.2,other,tube,bend);
restore(2,9,out);
restore(2,8.4,back);

// Cut the floor in both copies of the terrain halo. Preserve cover,
// including water and stream banks. End the cut before the deck joins.
for (const tx of [-7,-6]) {
  const path = 'public/chunks/height_' + tx + '_3.bin';
  const t = decodeTerrainTile(buffer(path));
  assert.ok(fs.readFileSync(path).equals(Buffer.from(encodeTerrainTile(t))));
  for (let i=0; i<t.heights.length; i++) {
    const x=t.x0+i%t.n*t.cell, z=t.z0+Math.floor(i/t.n)*t.cell;
    const s=along(x,z), a=side([x,z]);
    if (s < -144 || s > 9 || a < -40 || a > 35 || t.cover[i] === 3) continue;
    const far = min(1,max(0,(-s-91)/19));
    const wall = max(0,a-15,-a-24)*(.52-.47*far);
    const cap = 8.95+.009*max(0,-24-s)+.066*max(0,-90-s)
      -min(4.8,.38*max(0,s+11))+wall+max(0,s-2)*.7;
    t.heights[i] = min(t.heights[i],dm(cap));
  }
  stage(path,Buffer.from(encodeTerrainTile(t)));
}
for (const save of chunks) save();
const entries = Object.values(map.chunks);
map.stats.totalChunkBytes = entries.reduce((n, c) => n + c.bytes, 0);
map.stats.roads = entries.reduce((n, c) => n + c.r, 0);
saveMap();
saveArch();
const data = prepareRoadData(before,map);
if (write) data.write();
else assert.deepEqual(data.stale, [], 'Rebuild map road tables');
for (const [file, bytes] of edits) {
  console.log(write ? 'write' : 'would change', file, bytes.length);
  if (write) fs.writeFileSync(file, bytes);
}
if (!write && edits.size) process.exitCode=1;
console.log('Yeouiharyu, four upper carriageways, two separate tubes, four one-way links');
